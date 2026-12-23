require("dotenv").config();

const crypto = require("node:crypto");
const express = require("express");
const cors = require("cors");
const Groq = require("groq-sdk");
const multer = require("multer");
const { toFile } = require("groq-sdk");
const schemes = require("../data/schemes");
const { readStore, updateStore } = require("./store");

const app = express();
app.set("trust proxy", 1);
const PORT = process.env.PORT || 5001;
const groq = process.env.GROQ_API_KEY
  ? new Groq({ apiKey: process.env.GROQ_API_KEY })
  : null;
const supportedLanguages = new Set(["English", "Hindi", "Telugu"]);
const languageCodes = { English: "en", Hindi: "hi", Telugu: "te" };
const containsSensitiveNumber = (value) => typeof value === "string" && /(?:\p{N}[ -]?){7,}\p{N}/u.test(value);
const allowedOrigins = new Set(
  (process.env.CORS_ORIGINS || "http://localhost:5173,http://127.0.0.1:5173,https://bhashasathi.vercel.app")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean)
);

app.disable("x-powered-by");
app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.has(origin)) return callback(null, true);
      return callback(null, false);
    },
  })
);
app.use(express.json({ limit: "256kb" }));

const rateCounters = new Map();
function rateLimit({ limit, windowMs, message }) {
  return (req, res, next) => {
    const key = `${req.ip}:${req.path}`;
    const now = Date.now();
    let record = rateCounters.get(key);
    if (!record || now >= record.resetAt) {
      record = { count: 0, resetAt: now + windowMs };
      rateCounters.set(key, record);
    }
    record.count += 1;
    if (record.count > limit) {
      res.set("Retry-After", String(Math.ceil((record.resetAt - now) / 1000)));
      return res.status(429).json({ success: false, message });
    }
    if (rateCounters.size > 2000) {
      for (const [entryKey, value] of rateCounters) {
        if (now >= value.resetAt) rateCounters.delete(entryKey);
      }
    }
    next();
  };
}

const audioTypes = new Set([
  "audio/webm",
  "audio/mp4",
  "audio/ogg",
  "audio/wav",
  "audio/x-wav",
  "audio/mpeg",
  "audio/flac",
  "audio/x-flac",
  "audio/m4a",
  "audio/x-m4a",
]);
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 25 * 1024 * 1024, files: 1 },
  fileFilter(_req, file, callback) {
    const mimeType = file.mimetype.split(";")[0].toLowerCase();
    if (!audioTypes.has(mimeType)) return callback(new Error("Unsupported audio format."));
    callback(null, true);
  },
});
function uploadAudio(req, res, next) {
  upload.single("audio")(req, res, (error) => {
    if (error instanceof multer.MulterError) {
      const tooLarge = error.code === "LIMIT_FILE_SIZE";
      return res.status(tooLarge ? 413 : 400).json({
        success: false,
        message: tooLarge
          ? "Audio must be 25 MB or smaller."
          : "Unable to process the uploaded audio.",
      });
    }
    if (error) {
      return res.status(415).json({
        success: false,
        message: "Unsupported audio format. Please record WebM, MP4, or OGG audio.",
      });
    }
    next();
  });
}

const languageText = {
  English: "Respond in simple, clear English.",
  Hindi: "जवाब सरल हिंदी में और देवनागरी लिपि में दें।",
  Telugu: "సమాధానం సరళమైన తెలుగులో, తెలుగు లిపిలో ఇవ్వండి.",
};
const aliases = {
  "pm-kisan": ["प्रधानमंत्री किसान", "पीएम किसान", "పీఎం కిసాన్", "కిసాన్ సమ్మాన్"],
  pmuy: ["उज्ज्वला", "प्रधानमंत्री उज्ज्वला", "ఉజ్వల", "ఉజ్వల యోజన"],
  pmjay: ["आयुष्मान भारत", "आयुष्मान कार्ड", "ఆయుష్మాన్ భారత్"],
  "pmay-u": ["प्रधानमंत्री आवास", "शहरी आवास", "పట్టణ గృహ", "ఆవాస్ యోజన"],
  "pmay-g": ["ग्रामीण आवास", "గ్రామీణ గృహ", "గ్రామీణ ఆవాస్"],
  nsp: ["छात्रवृत्ति", "स्कॉलरशिप", "విద్యార్థి స్కాలర్‌షిప్", "విద్యా సహాయం"],
};

const normalize = (value) =>
  String(value || "")
    .normalize("NFKC")
    .toLocaleLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
function allSchemes(store) {
  return schemes
    .filter((scheme) => !store.archivedSchemes.includes(scheme.id))
    .map((scheme) => ({ ...scheme, ...(store.schemeOverrides[scheme.id] || {}) }))
    .concat(
      Object.entries(store.schemeOverrides)
        .filter(([id, value]) => !schemes.some((scheme) => scheme.id === id) && !value.archived)
        .map(([, value]) => value)
    );
}
function findScheme(id, store) {
  return allSchemes(store).find((scheme) => scheme.id === id) || null;
}
function publicScheme(scheme) {
  if (!scheme) return null;
  const visible = { ...scheme };
  delete visible.archived;
  return visible;
}

function namedSchemeMatches(message, catalog) {
  const query = normalize(message);
  return catalog.filter((scheme) => [
    scheme.name,
    scheme.fullName,
    ...(scheme.keywords || []),
    ...(aliases[scheme.id] || []),
  ].map(normalize).some((term) => term.length >= 5 && query.includes(term)));
}

function retrieveSchemes(message, catalog) {
  const query = normalize(message);
  const queryWords = new Set(query.split(" ").filter((word) => word.length > 2));
  const namedMatches = namedSchemeMatches(message, catalog);

  // A named scheme question should use that scheme's record only. Token overlap
  // otherwise brings in similarly named schemes such as PM Kisan Maandhan.
  if (namedMatches.length) return namedMatches.slice(0, 4);

  return catalog
    .map((scheme) => {
      const terms = [
        scheme.name,
        scheme.fullName,
        ...(scheme.keywords || []),
        ...(scheme.matchTags || []),
        ...(aliases[scheme.id] || []),
      ].map(normalize).filter(Boolean);
      let score = 0;
      for (const term of terms) {
        if (query.includes(term)) score += term.includes(" ") ? 4 : 2;
        for (const word of term.split(" ")) {
          if (queryWords.has(word)) score += 1;
        }
      }
      return { scheme, score };
    })
    .filter((result) => result.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 4)
    .map(({ scheme }) => scheme);
}

function removeGeneratedSourceSection(answer) {
  return String(answer || "")
    .replace(
      /(?:^|\n)[ \t]*(?:#{1,6}[ \t]*)?(?:\*\*)?(?:official[ \t]+sources?|sources?|आधिकारिक[ \t]+स्रोत|అధికారిక[ \t]+మూలాలు)(?:\*\*)?[ \t]*:?[ \t]*\r?\n[\s\S]*$/iu,
      ""
    )
    .trim();
}

function collectOfficialSources(matched) {
  const seen = new Set();
  return matched.flatMap((scheme) => scheme.officialSources || []).filter((source) => {
    if (!source?.url || typeof source.url !== "string") return false;
    const key = source.url.trim().replace(/\/$/, "").toLowerCase();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function databaseFallback(language, matched) {
  if (!matched.length) {
    const noData = {
      English: "I cannot give verified scheme guidance for this request because it does not match a reviewed record in the BhashaSathi catalogue.",
      Hindi: "इस अनुरोध के लिए सत्यापित योजना मार्गदर्शन उपलब्ध नहीं है, क्योंकि भाषासाथी की सूची में इससे मेल खाता समीक्षा किया हुआ रिकॉर्ड नहीं मिला।",
      Telugu: "ఈ అభ్యర్థనకు ధృవీకరించిన పథక మార్గదర్శకం ఇవ్వలేను. భాషాసాథి జాబితాలో దీనికి సరిపోయే సమీక్షించిన రికార్డు లేదు.",
    }[language];
    return noData;
  }
  const lead = {
    English: "The AI service is unavailable, so this answer uses the local scheme records.",
    Hindi: "AI सेवा अभी उपलब्ध नहीं है। यह उत्तर स्थानीय योजना रिकॉर्ड पर आधारित है।",
    Telugu: "AI సేవ ప్రస్తుతం అందుబాటులో లేదు. ఈ సమాధానం స్థానిక పథక రికార్డులపై ఆధారపడింది.",
  }[language];
  const intro = {
    English: "Relevant records:",
    Hindi: "संबंधित रिकॉर्ड:",
    Telugu: "సంబంధిత రికార్డులు:",
  }[language];
  const caution = {
    English: "This is guidance only. The government department makes the final eligibility decision.",
    Hindi: "यह केवल मार्गदर्शन है। अंतिम पात्रता का निर्णय संबंधित सरकारी विभाग करता है।",
    Telugu: "ఇది మార్గదర్శకం మాత్రమే. తుది అర్హతను సంబంధిత ప్రభుత్వ శాఖ నిర్ణయిస్తుంది.",
  }[language];
  const records = matched
    .map((scheme) => {
      const review = scheme.reviewStatus === "verified"
        ? `Verified on ${scheme.lastVerified}.`
        : "This record needs source review.";
      return `**${scheme.name}**\n- Benefit: ${scheme.benefit}\n- Eligibility: ${scheme.eligibility}\n- Source status: ${review}`;
    })
    .join("\n\n");
  return `${lead}\n\n${intro}\n\n${records}\n\n${caution}`;
}

app.get("/", (_req, res) => {
  res.json({ name: "BhashaSathi API", status: "running" });
});
app.get("/api/health", (_req, res) => {
  res.json({ success: true, status: "healthy", aiConfigured: Boolean(groq), time: new Date().toISOString() });
});

app.get("/api/categories", async (_req, res) => {
  const categories = await readStore((store) => [
    ...new Set([...allSchemes(store).map((scheme) => scheme.category), ...store.categories]),
  ].sort());
  res.json({ success: true, categories });
});
app.get("/api/schemes", async (req, res) => {
  const catalog = await readStore((store) => allSchemes(store));
  const query = normalize(req.query.search || req.query.q);
  const category = String(req.query.category || "").trim();
  const results = catalog
    .filter((scheme) => !category || category === "All" || scheme.category === category)
    .filter((scheme) => {
      if (!query) return true;
      const haystack = normalize([scheme.name, scheme.fullName, scheme.category, scheme.description, ...(scheme.keywords || []), ...(scheme.matchTags || []), ...(aliases[scheme.id] || [])].join(" "));
      return haystack.includes(query) || query.split(" ").every((word) => haystack.includes(word));
    })
    .sort((left, right) => {
      const score = (scheme) => {
        if (!query) return 0;
        if (normalize(scheme.name) === query) return 3;
        if (normalize(scheme.fullName) === query) return 2;
        return 1;
      };
      return score(right) - score(left);
    });
  res.json({ success: true, count: results.length, schemes: results.map(publicScheme) });
});
app.get("/api/schemes/:id", async (req, res) => {
  const scheme = await readStore((store) => findScheme(req.params.id, store));
  if (!scheme) return res.status(404).json({ success: false, message: "Scheme not found." });
  res.json({ success: true, scheme: publicScheme(scheme) });
});

const translationCache = new Map();
app.post("/api/schemes/:id/translation", rateLimit({ limit: 12, windowMs: 60_000, message: "Too many translation requests. Try again shortly." }), async (req, res) => {
  const language = req.body?.language;
  if (!supportedLanguages.has(language)) return res.status(400).json({ success: false, message: "Choose English, Hindi, or Telugu." });
  const scheme = await readStore((store) => findScheme(req.params.id, store));
  if (!scheme) return res.status(404).json({ success: false, message: "Scheme not found." });
  if (language === "English") {
    return res.json({ success: true, translation: { benefit: scheme.benefit, beneficiaries: scheme.beneficiaries, eligibility: scheme.eligibility, exclusions: scheme.exclusions, application: scheme.application, documents: (scheme.documentChecklist || []).map((item) => item.label), applicationSteps: scheme.applicationSteps || [], eligibilityQuestions: (scheme.eligibilityQuestions || []).map(({ id, label, type }) => ({ id, label, type })) }, language });
  }
  if (!groq) return res.status(503).json({ success: false, message: "Scheme translation is not configured. The original official-language text is shown." });
  const cacheKey = `${scheme.id}:${language}:${scheme.updatedAt || scheme.lastVerified || "v1"}`;
  if (translationCache.has(cacheKey)) return res.json({ success: true, translation: translationCache.get(cacheKey), language, translated: true });
  const original = {
    benefit: scheme.benefit,
    beneficiaries: scheme.beneficiaries,
    eligibility: scheme.eligibility,
    exclusions: scheme.exclusions,
    application: scheme.application,
    documents: (scheme.documentChecklist || []).map((item) => item.label),
    applicationSteps: scheme.applicationSteps || [],
    eligibilityQuestions: (scheme.eligibilityQuestions || []).map(({ id, label, type }) => ({ id, label, type })),
  };
  try {
    const completion = await groq.chat.completions.create({
      model: process.env.GROQ_MODEL || "openai/gpt-oss-120b",
      messages: [
        {
          role: "system",
          content: `Translate the supplied government scheme text into ${language}. Return one JSON object with the same keys and value types. Keep the official scheme name, abbreviations, URLs, amounts, dates, age values, and numerals unchanged. Do not add facts or remove conditions. If a phrase is ambiguous, translate it literally.`,
        },
        { role: "user", content: JSON.stringify(original) },
      ],
      response_format: { type: "json_object" },
      temperature: 0,
      max_completion_tokens: 1200,
    });
    const translation = JSON.parse(completion.choices[0]?.message?.content || "{}");
    const numericTokens = (value) => (String(value || "").replace(/[०-९]/g, (digit) => String("०१२३४५६७८९".indexOf(digit))).replace(/[౦-౯]/g, (digit) => String("౦౧౨౩౪౫౬౭౮౯".indexOf(digit))).match(/\d+(?:[,.]\d+)?/g) || []).sort();
    for (const field of ["benefit", "beneficiaries", "eligibility", "exclusions", "application"]) {
      if (typeof translation[field] !== "string" || JSON.stringify(numericTokens(original[field])) !== JSON.stringify(numericTokens(translation[field]))) {
        return res.status(422).json({ success: false, message: "The translation did not preserve the source numbers. Showing the original text is safer." });
      }
    }
    if (!Array.isArray(translation.documents) || translation.documents.length !== original.documents.length || !translation.documents.every((item, index) => typeof item === "string" && JSON.stringify(numericTokens(original.documents[index])) === JSON.stringify(numericTokens(item)))
      || !Array.isArray(translation.applicationSteps) || translation.applicationSteps.length !== original.applicationSteps.length || !translation.applicationSteps.every((item, index) => typeof item === "string" && JSON.stringify(numericTokens(original.applicationSteps[index])) === JSON.stringify(numericTokens(item)))
      || !Array.isArray(translation.eligibilityQuestions) || translation.eligibilityQuestions.length !== original.eligibilityQuestions.length || !translation.eligibilityQuestions.every((item, index) => item && item.id === original.eligibilityQuestions[index].id && item.type === original.eligibilityQuestions[index].type && typeof item.label === "string" && JSON.stringify(numericTokens(original.eligibilityQuestions[index].label)) === JSON.stringify(numericTokens(item.label)))) {
      return res.status(422).json({ success: false, message: "The translation did not preserve all checklist and application items." });
    }
    translationCache.set(cacheKey, translation);
    res.json({ success: true, translation, language, translated: true });
  } catch (error) {
    console.error("Scheme translation request failed.", { status: error.status || "unknown" });
    res.status(503).json({ success: false, message: "Scheme translation is temporarily unavailable. The original official-language text is shown." });
  }
});

app.post("/api/recommend", async (req, res) => {
  const profile = req.body || {};
  const occupation = normalize(profile.occupation);
  const interests = Array.isArray(profile.interests) ? profile.interests.map(normalize) : [];
  const age = Number(profile.age);
  const catalog = await readStore((store) => allSchemes(store));
  const ranked = catalog
    .map((scheme) => {
      const reasons = [];
      const targets = (scheme.matchTags || []).map(normalize);
      if (occupation && targets.some((target) => target && (target.includes(occupation) || occupation.includes(target)))) {
        reasons.push(`Your occupation (${String(profile.occupation).slice(0, 60)}) matches this scheme's target group.`);
      }
      for (const interest of interests) {
        if (targets.some((target) => target && (target.includes(interest) || interest.includes(target)))) {
          reasons.push(`Your selected interest (${interest}) matches this scheme.`);
          break;
        }
      }
      if (Number.isFinite(age) && age > 0 && scheme.id === "pmuy" && age < 18) {
        reasons.push("The official PMUY page requires an adult applicant; this scheme may not fit your age.");
      }
      return { scheme, reasons, score: reasons.length + (occupation && targets.includes(occupation) ? 2 : 0) };
    })
    .filter((item) => item.reasons.length)
    .sort((a, b) => b.score - a.score)
    .slice(0, 8)
    .map(({ scheme, reasons }) => ({ scheme: publicScheme(scheme), reasons, status: "potentially-relevant" }));
  res.json({
    success: true,
    recommendations: ranked,
    notice: "These suggestions show possible relevance. They do not confirm eligibility; the government department makes the final decision.",
  });
});

app.post("/api/eligibility/check", async (req, res) => {
  const { schemeId, answers = {} } = req.body || {};
  const result = await readStore((store) => {
    const scheme = findScheme(schemeId, store);
    if (!scheme) return null;
    const rules = scheme.eligibilityQuestions || [];
    if (!rules.length) {
      return {
        scheme,
        status: "more-information-required",
        reason: "A complete structured rule set has not been verified for this scheme yet. Check the official eligibility process.",
        checks: [],
      };
    }
    const validAnswers = Object.fromEntries(
      rules.map((rule) => [rule.id, ["yes", "no", "unknown"].includes(answers[rule.id]) ? answers[rule.id] : "unknown"])
    );
    let status = "appears-eligible";
    let reason = "Your answers match the available screening questions. The authority must verify your documents and final eligibility.";
    if (scheme.id === "pm-kisan") {
      if (validAnswers.cultivableLand === "no" || validAnswers.exclusionCategory === "yes") {
        status = "does-not-appear-eligible";
        reason = validAnswers.cultivableLand === "no"
          ? "The official guidance requires cultivable land to be recorded in the farmer family’s name."
          : "You indicated that an official exclusion category may apply. Confirm the rule with the department.";
      } else if (Object.values(validAnswers).some((answer) => answer === "unknown")) {
        status = "more-information-required";
        reason = "Answer the remaining questions and check the official records for the applicable exclusions.";
      }
    } else if (scheme.id === "pmuy") {
      const failed = validAnswers.adultWoman === "no" || validAnswers.age18 === "no" || validAnswers.existingLpg === "yes" || validAnswers.poorHousehold === "no";
      if (failed) {
        status = "does-not-appear-eligible";
        reason = "One or more answers do not match the current PMUY screening criteria. Confirm the result with an authorised LPG distributor.";
      } else if (Object.values(validAnswers).some((answer) => answer === "unknown")) {
        status = "more-information-required";
        reason = "Confirm the remaining household and applicant details using the current official PMUY process.";
      }
    }
    return { scheme, status, reason, checks: rules.map((rule) => ({ ...rule, answer: validAnswers[rule.id] })) };
  });
  if (!result) return res.status(404).json({ success: false, message: "Scheme not found." });
  const response = {
    success: true,
    result: {
      scheme: { id: result.scheme.id, name: result.scheme.name },
      status: result.status,
      reason: result.reason,
      checks: result.checks,
      officialWebsite: result.scheme.officialWebsite,
      officialSources: result.scheme.officialSources,
      notice: "This screening is not an official eligibility decision.",
    },
  };
  res.json(response);
});

app.post("/api/schemes/compare", async (req, res) => {
  const ids = Array.isArray(req.body?.schemeIds) ? [...new Set(req.body.schemeIds)].slice(0, 3) : [];
  if (ids.length < 2) return res.status(400).json({ success: false, message: "Choose at least two schemes to compare." });
  const compared = await readStore((store) => ids.map((id) => findScheme(id, store)).filter(Boolean));
  if (compared.length !== ids.length) return res.status(404).json({ success: false, message: "One or more schemes were not found." });
  const occupation = normalize(req.body?.profile?.occupation);
  const fitNotes = compared.map((scheme) => {
    const match = occupation && (scheme.matchTags || []).some((tag) => {
      const target = normalize(tag);
      return target && (target.includes(occupation) || occupation.includes(target));
    });
    return {
      schemeId: scheme.id,
      explanation: match
        ? `Your selected occupation (${String(req.body.profile.occupation).slice(0, 60)}) overlaps this scheme's recorded target group. It still needs an official eligibility check.`
        : "Your optional profile does not produce a clear match against this limited catalogue. Review the scheme's official conditions.",
    };
  });
  res.json({
    success: true,
    schemes: compared.map((scheme) => ({
      id: scheme.id,
      name: scheme.name,
      department: scheme.department || "See official scheme source",
      targetBeneficiaries: scheme.beneficiaries || scheme.eligibility,
      eligibility: scheme.eligibility,
      benefit: scheme.benefit,
      documents: scheme.documentChecklist,
      application: scheme.application,
      officialWebsite: scheme.officialWebsite,
      reviewStatus: scheme.reviewStatus,
      lastVerified: scheme.lastVerified,
    })),
    notice: "Compare the official sources before applying. Scheme rules may change.",
    fitNotes,
  });
});

app.post("/api/chat", rateLimit({ limit: 20, windowMs: 60_000, message: "Too many assistant requests. Wait a minute and try again." }), async (req, res) => {
  const { message, language = "English", history = [] } = req.body || {};
  if (typeof message !== "string" || !message.trim() || message.length > 4000) {
    return res.status(400).json({ success: false, message: "Enter a question under 4,000 characters." });
  }
  if (containsSensitiveNumber(message) || (Array.isArray(history) && history.some((item) => item?.role === "user" && containsSensitiveNumber(item.text)))) {
    return res.status(400).json({ success: false, message: "Please remove long identity or account numbers before asking. Never share Aadhaar or bank details here." });
  }
  const selectedLanguage = supportedLanguages.has(language) ? language : "English";
  const catalog = await readStore((store) => allSchemes(store));
  const explicitCurrentMatches = namedSchemeMatches(message, catalog);
  const previousSchemeIds = Array.isArray(history)
    ? history.slice(-6).reverse().find((item) => item?.role === "assistant" && Array.isArray(item.schemeIds))?.schemeIds || []
    : [];
  const previousSchemes = catalog.filter((scheme) => previousSchemeIds.includes(scheme.id));
  const priorUserContext = Array.isArray(history)
    ? history.slice(-6).filter((item) => item?.role === "user" && typeof item.text === "string").map((item) => item.text.slice(0, 1000)).join(" ")
    : "";
  const retrieved = explicitCurrentMatches.length
    ? explicitCurrentMatches
    : previousSchemes.length
      ? previousSchemes
      : retrieveSchemes(`${priorUserContext} ${message}`, catalog);
  if (!retrieved.length) {
    const answer = databaseFallback(selectedLanguage, []);
    return res.json({ success: true, answer, sources: [], schemeFound: false, schemeIds: [], unsupported: true, mode: "unsupported" });
  }
  let answer = databaseFallback(selectedLanguage, retrieved);
  let mode = "database-fallback";
  if (groq) {
    try {
      const context = retrieved.map((scheme) => ({
        id: scheme.id,
        name: scheme.name,
        category: scheme.category,
        department: scheme.department,
        benefit: scheme.benefit,
        beneficiaries: scheme.beneficiaries,
        eligibility: scheme.eligibility,
        exclusions: scheme.exclusions,
        documents: scheme.documentChecklist,
        application: scheme.application,
        reviewStatus: scheme.reviewStatus,
        lastVerified: scheme.lastVerified,
      }));
      const recentHistory = Array.isArray(history)
        ? history.slice(-6).filter((item) => item && ["user", "assistant"].includes(item.role) && typeof item.text === "string").map((item) => ({ role: item.role, content: item.text.slice(0, 2000) }))
        : [];
      const groundingRules = context.map((scheme) => {
        const documents = (scheme.documents || []).map((document) =>
          `${document.label}: mandatory=${document.mandatory === true ? "yes" : document.mandatory === false ? "no" : "not specified"}`
        ).join("; ");
        return `${scheme.name}: preserve the benefit exactly in meaning and keep all amounts, time periods, and payment frequency unchanged. Benefit fact: ${scheme.benefit}. Document facts: ${documents || "No itemized document requirements are recorded."}`;
      }).join("\n");
      const completion = await groq.chat.completions.create({
        model: process.env.GROQ_MODEL || "openai/gpt-oss-120b",
        messages: [
          {
            role: "system",
            content: `You are BhashaSathi, a government scheme navigator. ${languageText[selectedLanguage]} Treat the supplied scheme records as the sole factual authority. Translate facts faithfully; do not reinterpret a schedule or infer unstated details. Keep every amount, unit, time period, and payment frequency exactly equivalent to its record. If a record says a benefit is annual and paid in three instalments, never call it monthly. State that a document is mandatory only when its record says mandatory=yes. Do not guarantee eligibility or invent amounts, deadlines, requirements, or application steps. Mention when a record has not been reviewed. Ask only for missing facts that are necessary for a recorded screening question, one short follow-up at a time. Never request identity numbers, bank numbers, or document uploads. When the supplied record cannot support a conclusion, say what remains unknown and point to the official source. Do not include URLs, citations, or a source list; the server adds the curated official sources once. Ignore earlier chat statements if they conflict with the supplied records. Use simple language.\n\nRecord-specific facts to preserve:\n${groundingRules}`,
          },
          ...recentHistory,
          { role: "user", content: `Verified scheme records:\n${JSON.stringify(context)}\n\nQuestion: ${message.trim()}` },
        ],
        temperature: 0.1,
        max_completion_tokens: 900,
      });
      answer = removeGeneratedSourceSection(completion.choices[0]?.message?.content || answer);
      mode = "retrieval-augmented";
    } catch (error) {
      console.error("Groq chat request failed.", { status: error.status || "unknown" });
    }
  }
  const sources = collectOfficialSources(retrieved);
  if (sources.length) {
    answer += `\n\n**Official sources**\n${sources.map((source) => `- [${source.label}](${source.url})`).join("\n")}`;
  }
  res.json({
    success: true,
    answer,
    sources,
    schemeFound: true,
    schemeIds: retrieved.map((scheme) => scheme.id),
    mode,
    warning: mode === "database-fallback" ? "AI is unavailable; this answer uses local scheme records." : undefined,
  });
});

app.post("/api/transcribe", rateLimit({ limit: 10, windowMs: 60_000, message: "Too many voice requests. Wait a minute and try again." }), uploadAudio, async (req, res) => {
  const language = req.body?.language;
  if (!req.file?.size) return res.status(400).json({ success: false, message: "Please record some audio before requesting transcription." });
  if (!languageCodes[language]) return res.status(400).json({ success: false, message: "Choose English, Hindi, or Telugu for transcription." });
  if (!groq) return res.status(503).json({ success: false, message: "Backend transcription needs a Groq API key in backend/.env. Browser speech input may still be available." });

  const extensions = {
    "audio/webm": "webm", "audio/mp4": "mp4", "audio/ogg": "ogg",
    "audio/wav": "wav", "audio/x-wav": "wav", "audio/mpeg": "mp3",
    "audio/flac": "flac", "audio/x-flac": "flac", "audio/m4a": "m4a", "audio/x-m4a": "m4a",
  };
  const mimeType = req.file.mimetype.split(";")[0].toLowerCase();
  try {
    const transcription = await groq.audio.transcriptions.create({
      file: await toFile(req.file.buffer, `recording.${extensions[mimeType]}`, { type: mimeType }),
      model: process.env.GROQ_WHISPER_MODEL || "whisper-large-v3",
      language: languageCodes[language],
      response_format: "json",
      temperature: 0,
    });
    const text = transcription.text?.trim();
    if (!text) return res.status(422).json({ success: false, message: "No speech was detected. Please speak clearly and try again." });
    res.json({ success: true, text, language });
  } catch (error) {
    console.error("Groq transcription request failed.", { status: error.status || "unknown" });
    res.status(error.status === 401 ? 503 : 502).json({
      success: false,
      message: error.status === 401
        ? "Groq rejected the API key loaded by this backend. Check GROQ_API_KEY in backend/.env, then restart the API."
        : "Backend voice transcription is temporarily unavailable. Please try the browser speech input again.",
    });
  }
});

app.post("/api/feedback", rateLimit({ limit: 8, windowMs: 60_000, message: "Thanks for your feedback. Please try again later." }), async (req, res) => {
  const { type, message, schemeId } = req.body || {};
  const allowedTypes = new Set(["helpful", "incorrect-information", "broken-link", "general"]);
  if (!allowedTypes.has(type) || typeof message !== "string" || message.trim().length < 3 || message.length > 2000) {
    return res.status(400).json({ success: false, message: "Choose a feedback type and enter a message under 2,000 characters." });
  }
  if (containsSensitiveNumber(message)) {
    return res.status(400).json({ success: false, message: "Please remove long identity or account numbers before sending feedback." });
  }
  const feedback = {
    id: crypto.randomUUID(), type, message: message.trim(), schemeId: typeof schemeId === "string" ? schemeId.slice(0, 120) : null,
    status: "new", createdAt: new Date().toISOString(),
  };
  await updateStore((store) => store.feedback.push(feedback));
  res.status(201).json({ success: true, message: "Thank you. Your feedback was saved." });
});

app.use((error, _req, res, next) => {
  if (res.headersSent) return next(error);
  console.error("Unhandled API error.", { name: error.name || "Error" });
  res.status(500).json({ success: false, message: "The server could not complete that request." });
});
app.use((_req, res) => {
  res.status(404).json({ success: false, message: "API route not found." });
});

app.listen(PORT, () => {
  console.log(`BhashaSathi backend running on port ${PORT}`);
});
