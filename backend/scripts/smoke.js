const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const os = require("node:os");
const path = require("node:path");
const { spawn } = require("node:child_process");

const port = 5417;
const dataFile = path.join(os.tmpdir(), `bhashasathi-smoke-${process.pid}.json`);
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function main() {
  const server = spawn(process.execPath, ["src/server.js"], {
    cwd: path.join(__dirname, ".."),
    env: {
      ...process.env,
      PORT: String(port),
      DATA_FILE: dataFile,
      NODE_ENV: "test",
      GROQ_API_KEY: "",
    },
    stdio: ["ignore", "pipe", "pipe"],
  });
  let serverOutput = "";
  server.stdout.on("data", (chunk) => { serverOutput += chunk.toString(); });
  server.stderr.on("data", (chunk) => { serverOutput += chunk.toString(); });

  async function request(route, { method = "GET", body } = {}) {
    const headers = {};
    if (body && !(body instanceof FormData)) headers["Content-Type"] = "application/json";
    const response = await fetch(`http://127.0.0.1:${port}${route}`, {
      method,
      headers,
      body: body instanceof FormData ? body : body === undefined ? undefined : JSON.stringify(body),
    });
    const data = await response.json().catch(() => ({}));
    return { response, data };
  }

  try {
    for (let attempt = 0; attempt < 60 && !serverOutput.includes(`running on port ${port}`); attempt += 1) {
      if (server.exitCode !== null) throw new Error(`API server exited early: ${serverOutput}`);
      await wait(100);
    }
    assert.ok(serverOutput.includes(`running on port ${port}`), `API server did not start: ${serverOutput}`);

    const health = await request("/api/health");
    assert.equal(health.response.status, 200);
    assert.equal(health.data.status, "healthy");
    assert.equal(health.data.aiConfigured, false);

    const list = await request("/api/schemes?search=PM-KISAN");
    assert.equal(list.response.status, 200);
    assert.ok(list.data.count >= 1);
    assert.ok(list.data.schemes.some((scheme) => scheme.id === "pm-kisan"));
    const categories = await request("/api/categories");
    assert.ok(categories.data.categories.includes("Agriculture"));

    const recommendation = await request("/api/recommend", { method: "POST", body: { occupation: "farmer", state: "Telangana", age: 35 } });
    assert.equal(recommendation.response.status, 200);
    assert.ok(recommendation.data.recommendations.some((item) => item.scheme.id === "pm-kisan"));
    assert.match(recommendation.data.notice, /do not confirm eligibility/i);

    const eligibility = await request("/api/eligibility/check", {
      method: "POST",
      body: { schemeId: "pmuy", answers: { adultWoman: "yes", age18: "yes", existingLpg: "no", poorHousehold: "yes" } },
    });
    assert.equal(eligibility.response.status, 200);
    assert.equal(eligibility.data.result.status, "appears-eligible");
    const comparison = await request("/api/schemes/compare", { method: "POST", body: { schemeIds: ["pm-kisan", "pmfby"], profile: { occupation: "farmer" } } });
    assert.equal(comparison.response.status, 200);
    assert.equal(comparison.data.schemes.length, 2);
    assert.match(comparison.data.fitNotes[0].explanation, /farmer/);

    const chat = await request("/api/chat", { method: "POST", body: { message: "Tell me about PM-KISAN", language: "Hindi" } });
    assert.equal(chat.response.status, 200);
    assert.equal(chat.data.mode, "database-fallback");
    assert.ok(chat.data.sources.some((source) => source.url.includes("pmkisan.gov.in")));
    const unsupportedChat = await request("/api/chat", { method: "POST", body: { message: "What is the capital of Estonia?", language: "English" } });
    assert.equal(unsupportedChat.response.status, 200);
    assert.equal(unsupportedChat.data.unsupported, true);
    assert.deepEqual(unsupportedChat.data.schemeIds, []);
    assert.match(unsupportedChat.data.answer, /does not match a reviewed record/i);
    const privateNumberChat = await request("/api/chat", { method: "POST", body: { message: "My number is 123456789012" } });
    assert.equal(privateNumberChat.response.status, 400);
    const privateIndicNumberChat = await request("/api/chat", { method: "POST", body: { message: "मेरा नंबर १२३४५६७८९०१२ है" } });
    assert.equal(privateIndicNumberChat.response.status, 400);
    const translationWithoutKey = await request("/api/schemes/pm-kisan/translation", { method: "POST", body: { language: "Hindi" } });
    assert.equal(translationWithoutKey.response.status, 503);
    const feedback = await request("/api/feedback", { method: "POST", body: { type: "broken-link", message: "Test link report" } });
    assert.equal(feedback.response.status, 201);
    const privateNumberFeedback = await request("/api/feedback", { method: "POST", body: { type: "general", message: "Number 123456789012" } });
    assert.equal(privateNumberFeedback.response.status, 400);

    const registrationRoute = await request("/api/auth/register", { method: "POST", body: {} });
    assert.equal(registrationRoute.response.status, 404);
    const adminLoginRoute = await request("/api/admin/login", { method: "POST", body: {} });
    assert.equal(adminLoginRoute.response.status, 404);
    const adminRoute = await request("/api/admin/schemes");
    assert.equal(adminRoute.response.status, 404);
    const accountRoute = await request("/api/user/profile");
    assert.equal(accountRoute.response.status, 404);

    const missingAudio = new FormData();
    missingAudio.append("language", "English");
    const missingAudioResult = await request("/api/transcribe", { method: "POST", body: missingAudio });
    assert.equal(missingAudioResult.response.status, 400);
    const unsupportedAudio = new FormData();
    unsupportedAudio.append("language", "English");
    unsupportedAudio.append("audio", new Blob(["not audio"], { type: "text/plain" }), "not-audio.txt");
    const unsupportedAudioResult = await request("/api/transcribe", { method: "POST", body: unsupportedAudio });
    assert.equal(unsupportedAudioResult.response.status, 415);

    console.log("Backend smoke checks passed: discovery, recommendations, eligibility, comparison, grounded chat fallback, privacy guards, feedback, no-login API, and audio validation.");
  } finally {
    server.kill();
    await fs.rm(dataFile, { force: true }).catch(() => {});
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
