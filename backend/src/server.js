
const express = require("express");
const cors = require("cors");
const Groq = require("groq-sdk");
require("dotenv").config();

const schemes = require("../data/schemes");

const app = express();
const PORT = process.env.PORT || 5001;

// Middleware
app.use(cors());
app.use(express.json());

// Groq AI configuration
const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY,
});

// Supported languages and writing instructions
const languageInstructions = {
  English: `
    Respond ONLY in English.
    Use simple, clear Indian English.
    Do not switch to Hindi or Telugu.
  `,

  Hindi: `
    Respond ONLY in Hindi.
    IMPORTANT: Write all explanations in Devanagari script (हिंदी).
    Do not write Hindi using English letters.
    Do not respond in English, except for official scheme names,
    abbreviations and website URLs.
    Translate headings, explanations and bullet points into Hindi.
  `,

  Telugu: `
    Respond ONLY in Telugu.
    IMPORTANT: Write all explanations in Telugu script (తెలుగు).
    Do not write Telugu using English letters.
    Do not respond in English, except for official scheme names,
    abbreviations and website URLs.
    Translate headings, explanations and bullet points into Telugu.
  `,
};

// Welcome route
app.get("/", (req, res) => {
  res.json({
    message: "Welcome to BhashaSathi API!",
    status: "Backend is running successfully",
  });
});

// Health check
app.get("/api/health", (req, res) => {
  res.json({
    success: true,
    message: "BhashaSathi server is healthy",
  });
});

// AI Chatbot route
app.post("/api/chat", async (req, res) => {
  try {
    const { message, language } = req.body;

    // Validate message
    if (
      !message ||
      typeof message !== "string" ||
      !message.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "Please enter a question.",
      });
    }

    // Validate selected language
    const selectedLanguage = languageInstructions[language]
      ? language
      : "English";

    // Find matching scheme
    const normalisedMessage = message
      .toLowerCase()
      .replace(/[^a-z0-9]/g, "");

    const matchedScheme = schemes.find((scheme) => {
      const searchTerms = [
        scheme.id,
        scheme.name,
        scheme.fullName,
        ...(scheme.keywords || []),
      ].filter(Boolean);

      return searchTerms.some((term) => {
        const normalisedTerm = term
          .toLowerCase()
          .replace(/[^a-z0-9]/g, "");

        return (
          normalisedTerm &&
          normalisedMessage.includes(normalisedTerm)
        );
      });
    });

    // Prepare scheme information
    const schemeContext = matchedScheme
      ? JSON.stringify(matchedScheme, null, 2)
      : "No matching scheme was found in the local scheme database.";

    // Language-specific prompt
    const systemPrompt = `
You are BhashaSathi, a multilingual Indian Central Government
scheme assistant.

YOUR RESPONSE LANGUAGE IS: ${selectedLanguage}

STRICT LANGUAGE INSTRUCTIONS:
${languageInstructions[selectedLanguage]}

These language instructions are mandatory.
The language of the user's message does NOT override the
selected language.

For example:
- If selected language is Hindi, even an English question
  must receive a Hindi answer in Devanagari script.
- If selected language is Telugu, even an English question
  must receive a Telugu answer in Telugu script.
- If selected language is English, answer in English.

DATABASE INFORMATION:
${schemeContext}

IMPORTANT RULES:
1. Use supplied database information when answering about a matched scheme.
2. Do not invent eligibility criteria, income limits, payment dates or documents.
3. Do not add unsupported information.
4. If information is unavailable, clearly say it needs official verification.
5. Direct users to the official scheme website when available.
6. If no matching scheme is found, explain that the local database
   does not yet contain the requested scheme.
7. Never guarantee that a user is eligible.
8. Keep the answer simple and understandable.
9. Translate headings, explanations, tables and bullet points
   into the selected language.
10. Preserve official scheme names, abbreviations and website URLs.
11. Before responding, check that the entire explanation uses
    the selected language and its correct writing script.
`;

    // Ask Groq AI
    const completion = await groq.chat.completions.create({
      model: process.env.GROQ_MODEL || "openai/gpt-oss-120b",

      messages: [
        {
          role: "system",
          content: systemPrompt,
        },
        {
          role: "user",
          content: `
Selected response language: ${selectedLanguage}

Answer this question strictly in ${selectedLanguage}:

${message.trim()}
          `,
        },
      ],

      temperature: 0.1,
      max_completion_tokens: 900,
    });

    const answer =
      completion.choices[0]?.message?.content ||
      "Sorry, I could not generate a response.";

    res.json({
      success: true,
      answer,
      language: selectedLanguage,
      schemeFound: Boolean(matchedScheme),
      schemeId: matchedScheme?.id || null,
    });

  } catch (error) {
    console.error("Groq API error:", error.message);

    res.status(500).json({
      success: false,
      message: "The AI assistant is temporarily unavailable.",
    });
  }
});

// Start backend
app.listen(PORT, () => {
  console.log(`BhashaSathi backend running on port ${PORT}`);
});
