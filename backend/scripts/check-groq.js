const path = require("node:path");
require("dotenv").config({ path: path.join(__dirname, "..", ".env") });

async function main() {
  const key = process.env.GROQ_API_KEY?.trim();
  if (!key) {
    console.error("GROQ_API_KEY is missing from backend/.env or the backend host environment.");
    process.exitCode = 1;
    return;
  }

  try {
    const response = await fetch("https://api.groq.com/openai/v1/models", {
      headers: { Authorization: `Bearer ${key}` },
      signal: AbortSignal.timeout(10_000),
    });
    if (response.ok) {
      console.log("Groq accepted the key loaded by this backend.");
      return;
    }
    console.error(`Groq rejected the key loaded by this backend (HTTP ${response.status}).`);
    if (response.status === 401) console.error("Check that backend/.env contains the current complete Groq API key, then restart the backend.");
    process.exitCode = 1;
  } catch (error) {
    console.error(`Could not reach Groq (${error.name || "network error"}). Check network access and try again.`);
    process.exitCode = 1;
  }
}

main();
