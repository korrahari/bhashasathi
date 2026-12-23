require("dotenv").config();

const crypto = require("node:crypto");
const express = require("express");
const cors = require("cors");
const Groq = require("groq-sdk");
const multer = require("multer");
const { toFile } = require("groq-sdk");
const schemes = require("../data/schemes");
const { readStore, updateStore } = require("./store");
const {
  hashPassword,
  verifyPassword,
  signToken,
  verifyToken,
  constantTimeTextEqual,
  authConfigured,
} = require("./security");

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
const safeUser = (user) => {
  if (!user) return null;
  const { id, name, email, language, occupation, state, age, incomeRange, createdAt } = user;
  return { id, name, email, language, occupation, state, age, incomeRange, createdAt };
};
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
function validateScheme(input, id) {
  if (!input || typeof input !== "object" || Array.isArray(input)) return "Send a scheme object.";
  const name = String(input.name || "").trim();
  const category = String(input.category || "").trim();
  const officialWebsite = String(input.officialWebsite || "").trim();
  if (!name || name.length > 180) return "Scheme name is required and must be under 180 characters.";
  if (!category || category.length > 80) return "Choose a category under 80 characters.";
  try {
    const url = new URL(officialWebsite);
    if (url.protocol !== "https:") return "Official scheme links must use HTTPS.";
  } catch {
    return "Enter a valid official HTTPS URL.";
  }
  const reviewStatus = input.reviewStatus === "verified" ? "verified" : "needs-review";
  const lastVerified = typeof input.lastVerified === "string" ? input.lastVerified : "";
  if (reviewStatus === "verified" && !/^\d{4}-\d{2}-\d{2}$/.test(lastVerified)) {
    return "Add the source verification date before marking this scheme reviewed.";
  }
  const officialSources = Array.isArray(input.officialSources) && input.officialSources.length
    ? input.officialSources
    : [{ label: "Official scheme portal", url: officialWebsite }];
  if (officialSources.some((source) => !source || typeof source.label !== "string" || typeof source.url !== "string" || !source.url.startsWith("https://"))) {
    return "Each source needs a label and an HTTPS URL.";
  }
  const generatedId = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const schemeId = id || String(input.id || generatedId || `scheme-${crypto.randomUUID().slice(0, 8)}`);
  if (!/^[a-z0-9][a-z0-9-]{1,119}$/i.test(schemeId)) return "Scheme ID may contain letters, numbers, and hyphens only.";
  return {
    ...input,
    id: schemeId,
    name,
    category,
    officialWebsite,
    updatedAt: new Date().toISOString().slice(0, 10),
    officialSources: officialSources.map((source) => ({ ...source, checkedOn: reviewStatus === "verified" ? lastVerified : source.checkedOn || null })),
    lastVerified: reviewStatus === "verified" ? lastVerified : null,
    reviewStatus,
  };
}

async function requireAuth(req, res, next) {
  const match = req.get("authorization")?.match(/^Bearer\s+(.+)$/i);
  const claims = match ? verifyToken(match[1]) : null;
  if (!claims || claims.role !== "user" || !claims.sub) {
    return res.status(401).json({ success: false, message: "Sign in to continue." });
  }
  try {
    const user = await readStore((store) => store.users.find((entry) => entry.id === claims.sub));
    if (!user || user.tokenVersion !== claims.tv) {
      return res.status(401).json({ success: false, message: "Your session has expired. Sign in again." });
    }
    req.user = user;
    next();
  } catch {
    res.status(500).json({ success: false, message: "Unable to read your account." });
  }
}
async function optionalAuth(req, _res, next) {
  const match = req.get("authorization")?.match(/^Bearer\s+(.+)$/i);
  const claims = match ? verifyToken(match[1]) : null;
  if (claims?.role === "user") {
    try {
      req.authUser = await readStore((store) => store.users.find((entry) => entry.id === claims.sub && entry.tokenVersion === claims.tv));
    } catch {
      req.authUser = null;
    }
  }
  next();
}
function requireAdmin(req, res, next) {
  const match = req.get("authorization")?.match(/^Bearer\s+(.+)$/i);
  const claims = match ? verifyToken(match[1]) : null;
  if (!claims || claims.role !== "admin") {
    return res.status(401).json({ success: false, message: "Admin sign-in is required." });
  }
  next();
}

function retrieveSchemes(message, catalog) {
  const query = normalize(message);
  const queryWords = new Set(query.split(" ").filter((word) => word.length > 2));
  const namedMatches = catalog.filter((scheme) => [
    scheme.name,
    scheme.fullName,
    ...(scheme.keywords || []),
    ...(aliases[scheme.id] || []),
  ].map(normalize).some((term) => term.length >= 5 && query.includes(term)));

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
  const lead = {
    English: "The AI service is unavailable, so this answer uses the local scheme records.",
    Hindi: "AI सेवा अभी उपलब्ध नहीं है। यह उत्तर स्थानीय योजना रिकॉर्ड पर आधारित है।",
    Telugu: "AI సేవ ప్రస్తుతం అందుబాటులో లేదు. ఈ సమాధానం స్థానిక పథక రికార్డులపై ఆధారపడింది.",
  }[language];
  if (!matched.length) {
    const noData = {
      English: "The local database does not contain a verified record for that scheme yet. Please check the official government portal.",
      Hindi: "स्थानीय डेटाबेस में अभी इस योजना का सत्यापित रिकॉर्ड नहीं है। कृपया आधिकारिक सरकारी पोर्टल देखें।",
      Telugu: "స్థానిక డేటాబేస్‌లో ఈ పథకానికి ధృవీకరించిన సమాచారం ఇంకా లేదు. అధికారిక ప్రభుత్వ పోర్టల్‌ను చూడండి.",
    }[language];
    return `${lead}\n\n${noData}`;
  }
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
app.get("/api/schemes", optionalAuth, async (req, res) => {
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
  if (req.authUser && query && !containsSensitiveNumber(query)) {
    await updateStore((store) => {
      const user = store.users.find((entry) => entry.id === req.authUser.id);
      if (user) user.recentSearches = [{ query: query.slice(0, 80), at: new Date().toISOString() }, ...(user.recentSearches || [])].slice(0, 20);
    });
  }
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
    return res.json({ success: true, translation: { benefit: scheme.benefit, beneficiaries: scheme.beneficiaries, eligibility: scheme.eligibility, exclusions: scheme.exclusions, application: scheme.application, documents: (scheme.documentChecklist || []).map((item) => item.label), applicationSteps: scheme.applicationSteps || [] }, language });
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
      || !Array.isArray(translation.applicationSteps) || translation.applicationSteps.length !== original.applicationSteps.length || !translation.applicationSteps.every((item, index) => typeof item === "string" && JSON.stringify(numericTokens(original.applicationSteps[index])) === JSON.stringify(numericTokens(item)))) {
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

app.post("/api/eligibility/check", optionalAuth, async (req, res) => {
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
  if (req.authUser) {
    await updateStore((store) => {
      const user = store.users.find((entry) => entry.id === req.authUser.id);
      if (user) user.eligibilityHistory = [{ ...response.result, checkedAt: new Date().toISOString() }, ...(user.eligibilityHistory || [])].slice(0, 50);
    });
  }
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
  const retrieved = retrieveSchemes(message, catalog);
  if (!retrieved.length) {
    const answer = databaseFallback(selectedLanguage, []);
    return res.json({ success: true, answer, sources: [], schemeFound: false, mode: "database-fallback" });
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
            content: `You are BhashaSathi, a government scheme navigator. ${languageText[selectedLanguage]} Treat the supplied scheme records as the sole factual authority. Translate facts faithfully; do not reinterpret a schedule or infer unstated details. Keep every amount, unit, time period, and payment frequency exactly equivalent to its record. If a record says a benefit is annual and paid in three instalments, never call it monthly. State that a document is mandatory only when its record says mandatory=yes. Do not guarantee eligibility or invent amounts, deadlines, requirements, or application steps. Mention when a record has not been reviewed. Do not include URLs, citations, or a source list; the server adds the curated official sources once. Ignore earlier chat statements if they conflict with the supplied records. Use simple language.\n\nRecord-specific facts to preserve:\n${groundingRules}`,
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

app.post("/api/auth/register", rateLimit({ limit: 8, windowMs: 15 * 60_000, message: "Too many account requests. Try again later." }), async (req, res) => {
  const { name, email, password, language = "English" } = req.body || {};
  const cleanName = typeof name === "string" ? name.trim().slice(0, 80) : "";
  const cleanEmail = typeof email === "string" ? email.trim().toLowerCase() : "";
  if (cleanName.length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    return res.status(400).json({ success: false, message: "Enter your name and a valid email address." });
  }
  if (containsSensitiveNumber(cleanName)) return res.status(400).json({ success: false, message: "Do not include long identity or account numbers in your name." });
  if (typeof password !== "string" || password.length < 12 || password.length > 200) {
    return res.status(400).json({ success: false, message: "Use a password with at least 12 characters." });
  }
  if (!authConfigured) {
    return res.status(503).json({ success: false, message: "Account authentication is not configured on this server." });
  }
  const user = {
    id: crypto.randomUUID(),
    name: cleanName,
    email: cleanEmail,
    passwordHash: await hashPassword(password),
    language: supportedLanguages.has(language) ? language : "English",
    occupation: "",
    state: "",
    age: null,
    incomeRange: "",
    savedSchemes: [],
    recentSearches: [],
    checklists: {},
    eligibilityHistory: [],
    chatHistory: [],
    tokenVersion: 0,
    createdAt: new Date().toISOString(),
  };
  const created = await updateStore((store) => {
    if (store.users.some((entry) => entry.email === cleanEmail)) return false;
    store.users.push(user);
    return true;
  });
  if (!created) return res.status(409).json({ success: false, message: "An account already exists for that email." });
  res.status(201).json({ success: true, token: signToken({ sub: user.id, role: "user", tv: user.tokenVersion }), user: safeUser(user) });
});

app.post("/api/auth/login", rateLimit({ limit: 10, windowMs: 15 * 60_000, message: "Too many sign-in attempts. Try again later." }), async (req, res) => {
  const email = typeof req.body?.email === "string" ? req.body.email.trim().toLowerCase() : "";
  const password = typeof req.body?.password === "string" ? req.body.password : "";
  const user = await readStore((store) => store.users.find((entry) => entry.email === email));
  if (!user || !(await verifyPassword(password, user.passwordHash))) {
    return res.status(401).json({ success: false, message: "Email or password is incorrect." });
  }
  res.json({ success: true, token: signToken({ sub: user.id, role: "user", tv: user.tokenVersion }), user: safeUser(user) });
});

app.post("/api/admin/login", rateLimit({ limit: 8, windowMs: 15 * 60_000, message: "Too many admin sign-in attempts. Try again later." }), (req, res) => {
  if (!authConfigured) return res.status(503).json({ success: false, message: "Admin authentication is not configured on this server." });
  const configuredEmail = process.env.ADMIN_EMAIL;
  const configuredPassword = process.env.ADMIN_PASSWORD;
  if (!configuredEmail || !configuredPassword) {
    return res.status(503).json({ success: false, message: "Admin sign-in is not configured on this server." });
  }
  if (!constantTimeTextEqual(req.body?.email || "", configuredEmail) || !constantTimeTextEqual(req.body?.password || "", configuredPassword)) {
    return res.status(401).json({ success: false, message: "Email or password is incorrect." });
  }
  res.json({ success: true, token: signToken({ sub: "admin", role: "admin" }), user: { email: configuredEmail, role: "admin" } });
});

app.get("/api/user/profile", requireAuth, (req, res) => {
  res.json({ success: true, user: safeUser(req.user) });
});
app.patch("/api/user/profile", requireAuth, async (req, res) => {
  const allowed = ["name", "language", "occupation", "state", "age", "incomeRange"];
  const updates = {};
  for (const field of allowed) {
    if (req.body?.[field] !== undefined) updates[field] = req.body[field];
  }
  if (updates.name !== undefined && (typeof updates.name !== "string" || updates.name.trim().length < 2 || updates.name.length > 80)) {
    return res.status(400).json({ success: false, message: "Name must be between 2 and 80 characters." });
  }
  if (updates.language !== undefined && !supportedLanguages.has(updates.language)) {
    return res.status(400).json({ success: false, message: "Choose English, Hindi, or Telugu." });
  }
  for (const field of ["name", "occupation", "state", "incomeRange"]) {
    if (updates[field] !== undefined && (typeof updates[field] !== "string" || updates[field].length > 80 || containsSensitiveNumber(updates[field]))) {
      return res.status(400).json({ success: false, message: "Profile text must be under 80 characters and cannot contain long identity or account numbers." });
    }
  }
  if (updates.age !== undefined && updates.age !== null && (!Number.isInteger(Number(updates.age)) || Number(updates.age) < 13 || Number(updates.age) > 120)) {
    return res.status(400).json({ success: false, message: "Enter an age between 13 and 120." });
  }
  const user = await updateStore((store) => {
    const found = store.users.find((entry) => entry.id === req.user.id);
    if (!found) return null;
    for (const [key, value] of Object.entries(updates)) found[key] = key === "name" ? value.trim() : value;
    return found;
  });
  res.json({ success: true, user: safeUser(user) });
});
app.delete("/api/user/account", requireAuth, async (req, res) => {
  await updateStore((store) => {
    store.users = store.users.filter((entry) => entry.id !== req.user.id);
  });
  res.json({ success: true, message: "Your account and saved progress were deleted." });
});

app.get("/api/user/saved-schemes", requireAuth, async (req, res) => {
  const result = await readStore((store) => {
    const user = store.users.find((entry) => entry.id === req.user.id);
    const catalog = allSchemes(store);
    return (user?.savedSchemes || []).map((id) => catalog.find((scheme) => scheme.id === id)).filter(Boolean);
  });
  res.json({ success: true, schemes: result.map(publicScheme) });
});
app.post("/api/user/saved-schemes", requireAuth, async (req, res) => {
  const schemeId = String(req.body?.schemeId || "");
  const result = await updateStore((store) => {
    if (!findScheme(schemeId, store)) return "missing";
    const user = store.users.find((entry) => entry.id === req.user.id);
    user.savedSchemes = [...new Set([...(user.savedSchemes || []), schemeId])];
    return user.savedSchemes;
  });
  if (result === "missing") return res.status(404).json({ success: false, message: "Scheme not found." });
  res.json({ success: true, schemeIds: result });
});
app.delete("/api/user/saved-schemes/:id", requireAuth, async (req, res) => {
  const schemeIds = await updateStore((store) => {
    const user = store.users.find((entry) => entry.id === req.user.id);
    user.savedSchemes = (user.savedSchemes || []).filter((id) => id !== req.params.id);
    return user.savedSchemes;
  });
  res.json({ success: true, schemeIds });
});
app.get("/api/user/checklists", requireAuth, (req, res) => {
  res.json({ success: true, checklists: req.user.checklists || {} });
});
app.put("/api/user/checklists/:schemeId", requireAuth, async (req, res) => {
  const items = Array.isArray(req.body?.completed) ? [...new Set(req.body.completed.filter((item) => typeof item === "string").slice(0, 100))] : [];
  const exists = await readStore((store) => Boolean(findScheme(req.params.schemeId, store)));
  if (!exists) return res.status(404).json({ success: false, message: "Scheme not found." });
  const checklists = await updateStore((store) => {
    const user = store.users.find((entry) => entry.id === req.user.id);
    user.checklists = { ...(user.checklists || {}), [req.params.schemeId]: items };
    return user.checklists;
  });
  res.json({ success: true, checklists });
});
app.get("/api/user/history", requireAuth, (req, res) => {
  res.json({ success: true, eligibility: req.user.eligibilityHistory || [], chats: req.user.chatHistory || [], searches: req.user.recentSearches || [] });
});
app.post("/api/user/chat-history", requireAuth, async (req, res) => {
  const entries = Array.isArray(req.body?.messages) ? req.body.messages.slice(-40) : [];
  if (entries.some((entry) => !entry || !["user", "assistant"].includes(entry.role) || typeof entry.text !== "string" || entry.text.length > 4000 || (entry.role === "user" && containsSensitiveNumber(entry.text)))) {
    return res.status(400).json({ success: false, message: "Chat history contains an invalid message." });
  }
  const chatHistory = await updateStore((store) => {
    const user = store.users.find((entry) => entry.id === req.user.id);
    user.chatHistory = entries.map((entry) => ({ role: entry.role, text: entry.text, at: new Date().toISOString() }));
    return user.chatHistory;
  });
  res.json({ success: true, count: chatHistory.length });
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

app.get("/api/admin/schemes", requireAdmin, async (_req, res) => {
  const catalog = await readStore((store) => allSchemes(store));
  res.json({ success: true, schemes: catalog.map(publicScheme) });
});
app.post("/api/admin/schemes", requireAdmin, async (req, res) => {
  const scheme = validateScheme(req.body);
  if (typeof scheme === "string") return res.status(400).json({ success: false, message: scheme });
  if (!scheme.id) return res.status(400).json({ success: false, message: "Scheme ID could not be generated." });
  const created = await updateStore((store) => {
    if (findScheme(scheme.id, store)) return false;
    store.schemeOverrides[scheme.id] = scheme;
    store.archivedSchemes = store.archivedSchemes.filter((id) => id !== scheme.id);
    return true;
  });
  if (!created) return res.status(409).json({ success: false, message: "A scheme with that ID already exists." });
  res.status(201).json({ success: true, scheme });
});
app.put("/api/admin/schemes/:id", requireAdmin, async (req, res) => {
  const current = await readStore((store) => findScheme(req.params.id, store));
  if (!current) return res.status(404).json({ success: false, message: "Scheme not found." });
  const scheme = validateScheme({ ...current, ...req.body }, req.params.id);
  if (typeof scheme === "string") return res.status(400).json({ success: false, message: scheme });
  await updateStore((store) => {
    store.schemeOverrides[req.params.id] = scheme;
    store.archivedSchemes = store.archivedSchemes.filter((id) => id !== req.params.id);
  });
  res.json({ success: true, scheme });
});
app.delete("/api/admin/schemes/:id", requireAdmin, async (req, res) => {
  const archived = await updateStore((store) => {
    if (!findScheme(req.params.id, store)) return false;
    store.archivedSchemes = [...new Set([...store.archivedSchemes, req.params.id])];
    if (store.schemeOverrides[req.params.id]) store.schemeOverrides[req.params.id].archived = true;
    return true;
  });
  if (!archived) return res.status(404).json({ success: false, message: "Scheme not found." });
  res.json({ success: true, message: "Scheme archived." });
});
app.get("/api/admin/categories", requireAdmin, async (_req, res) => {
  const categories = await readStore((store) => store.categories);
  res.json({ success: true, categories });
});
app.post("/api/admin/categories", requireAdmin, async (req, res) => {
  const name = typeof req.body?.name === "string" ? req.body.name.trim().slice(0, 80) : "";
  if (name.length < 2) return res.status(400).json({ success: false, message: "Category name must be at least 2 characters." });
  const categories = await updateStore((store) => {
    store.categories = [...new Set([...store.categories, name])];
    return store.categories;
  });
  res.status(201).json({ success: true, categories });
});
app.delete("/api/admin/categories/:name", requireAdmin, async (req, res) => {
  const name = decodeURIComponent(req.params.name);
  const inUse = await readStore((store) => allSchemes(store).some((scheme) => scheme.category === name));
  if (inUse) return res.status(409).json({ success: false, message: "Move schemes to another category before removing this one." });
  const categories = await updateStore((store) => {
    store.categories = store.categories.filter((item) => item !== name);
    return store.categories;
  });
  res.json({ success: true, categories });
});
app.get("/api/admin/feedback", requireAdmin, async (_req, res) => {
  const feedback = await readStore((store) => store.feedback.slice().reverse());
  res.json({ success: true, feedback });
});
app.patch("/api/admin/feedback/:id", requireAdmin, async (req, res) => {
  const status = ["new", "reviewing", "resolved"].includes(req.body?.status) ? req.body.status : null;
  if (!status) return res.status(400).json({ success: false, message: "Choose a supported feedback status." });
  const item = await updateStore((store) => {
    const found = store.feedback.find((entry) => entry.id === req.params.id);
    if (found) found.status = status;
    return found;
  });
  if (!item) return res.status(404).json({ success: false, message: "Feedback item not found." });
  res.json({ success: true, feedback: item });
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
