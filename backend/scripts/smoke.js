const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const fs = require("node:fs/promises");
const os = require("node:os");
const path = require("node:path");
const { spawn } = require("node:child_process");

const port = 5417;
const dataFile = path.join(os.tmpdir(), `bhashasathi-smoke-${process.pid}.json`);
const adminEmail = `admin-${crypto.randomUUID()}@example.test`;
const adminPassword = `smoke-${crypto.randomBytes(16).toString("hex")}`;
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function main() {
  const server = spawn(process.execPath, ["src/server.js"], {
    cwd: path.join(__dirname, ".."),
    env: {
      ...process.env,
      PORT: String(port),
      DATA_FILE: dataFile,
      NODE_ENV: "test",
      JWT_SECRET: `smoke-${crypto.randomBytes(32).toString("hex")}`,
      GROQ_API_KEY: "",
      ADMIN_EMAIL: adminEmail,
      ADMIN_PASSWORD: adminPassword,
    },
    stdio: ["ignore", "pipe", "pipe"],
  });
  let serverOutput = "";
  server.stdout.on("data", (chunk) => { serverOutput += chunk.toString(); });
  server.stderr.on("data", (chunk) => { serverOutput += chunk.toString(); });

  async function request(route, { method = "GET", body, token } = {}) {
    const headers = {};
    if (token) headers.Authorization = `Bearer ${token}`;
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

    const testEmail = `user-${crypto.randomUUID()}@example.test`;
    const testPassword = `test-${crypto.randomBytes(12).toString("hex")}`;
    const registration = await request("/api/auth/register", {
      method: "POST",
      body: { name: "Smoke Test", email: testEmail, password: testPassword, language: "English" },
    });
    assert.equal(registration.response.status, 201);
    const userToken = registration.data.token;
    assert.ok(userToken);
    assert.equal("passwordHash" in registration.data.user, false);
    const userLogin = await request("/api/auth/login", { method: "POST", body: { email: testEmail, password: testPassword } });
    assert.equal(userLogin.response.status, 200);
    const profile = await request("/api/user/profile", { token: userToken, method: "PATCH", body: { occupation: "farmer", age: 35 } });
    assert.equal(profile.response.status, 200);
    const privateNumberProfile = await request("/api/user/profile", { token: userToken, method: "PATCH", body: { occupation: "123456789012" } });
    assert.equal(privateNumberProfile.response.status, 400);
    const privateNumberHistory = await request("/api/user/chat-history", { token: userToken, method: "POST", body: { messages: [{ role: "user", text: "My number is 123456789012" }] } });
    assert.equal(privateNumberHistory.response.status, 400);
    await request("/api/user/saved-schemes", { token: userToken, method: "POST", body: { schemeId: "pm-kisan" } }).then(({ response }) => assert.equal(response.status, 200));
    const saved = await request("/api/user/saved-schemes", { token: userToken });
    assert.equal(saved.data.schemes[0].id, "pm-kisan");
    const checklist = await request("/api/user/checklists/pm-kisan", { token: userToken, method: "PUT", body: { completed: ["land-record"] } });
    assert.equal(checklist.response.status, 200);
    const checklistRead = await request("/api/user/checklists", { token: userToken });
    assert.deepEqual(checklistRead.data.checklists["pm-kisan"], ["land-record"]);
    await request("/api/eligibility/check", { token: userToken, method: "POST", body: { schemeId: "pm-kisan", answers: { cultivableLand: "yes", exclusionCategory: "no" } } });
    await request("/api/schemes?search=farmer", { token: userToken });
    const history = await request("/api/user/history", { token: userToken });
    assert.equal(history.data.eligibility.length, 1);
    assert.equal(history.data.searches[0].query, "farmer");
    const deletion = await request("/api/user/account", { token: userToken, method: "DELETE" });
    assert.equal(deletion.response.status, 200);
    const expiredSession = await request("/api/user/profile", { token: userToken });
    assert.equal(expiredSession.response.status, 401);

    const adminLogin = await request("/api/admin/login", { method: "POST", body: { email: adminEmail, password: adminPassword } });
    assert.equal(adminLogin.response.status, 200);
    const adminToken = adminLogin.data.token;
    const addedCategory = await request("/api/admin/categories", { token: adminToken, method: "POST", body: { name: "Smoke Category" } });
    assert.ok(addedCategory.data.categories.includes("Smoke Category"));
    const newScheme = await request("/api/admin/schemes", {
      token: adminToken,
      method: "POST",
      body: { name: "Smoke Scheme", category: "Smoke Category", benefit: "Test benefit", eligibility: "Check official rules", officialWebsite: "https://example.gov.in/smoke", officialSources: [{ label: "Test official source", url: "https://example.gov.in/smoke" }] },
    });
    assert.equal(newScheme.response.status, 201);
    const editedScheme = await request(`/api/admin/schemes/${newScheme.data.scheme.id}`, {
      token: adminToken,
      method: "PUT",
      body: { ...newScheme.data.scheme, benefit: "Updated smoke benefit" },
    });
    assert.equal(editedScheme.response.status, 200);
    assert.equal(editedScheme.data.scheme.benefit, "Updated smoke benefit");
    const archived = await request(`/api/admin/schemes/${newScheme.data.scheme.id}`, { token: adminToken, method: "DELETE" });
    assert.equal(archived.response.status, 200);
    const removedCategory = await request("/api/admin/categories/Smoke%20Category", { token: adminToken, method: "DELETE" });
    assert.equal(removedCategory.response.status, 200);
    const adminFeedback = await request("/api/admin/feedback");
    assert.equal(adminFeedback.response.status, 401);
    const feedbackList = await request("/api/admin/feedback", { token: adminToken });
    assert.equal(feedbackList.data.feedback.length, 1);
    const feedbackUpdate = await request(`/api/admin/feedback/${feedbackList.data.feedback[0].id}`, { token: adminToken, method: "PATCH", body: { status: "resolved" } });
    assert.equal(feedbackUpdate.data.feedback.status, "resolved");

    const missingAudio = new FormData();
    missingAudio.append("language", "English");
    const missingAudioResult = await request("/api/transcribe", { method: "POST", body: missingAudio });
    assert.equal(missingAudioResult.response.status, 400);
    const unsupportedAudio = new FormData();
    unsupportedAudio.append("language", "English");
    unsupportedAudio.append("audio", new Blob(["not audio"], { type: "text/plain" }), "not-audio.txt");
    const unsupportedAudioResult = await request("/api/transcribe", { method: "POST", body: unsupportedAudio });
    assert.equal(unsupportedAudioResult.response.status, 415);

    console.log("Backend smoke checks passed: discovery, recommendations, eligibility, comparison, grounded chat fallback, privacy guards, feedback, auth, saved progress, admin, and audio validation.");
  } finally {
    server.kill();
    await fs.rm(dataFile, { force: true }).catch(() => {});
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
