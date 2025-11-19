const BASE = 'http://localhost:5001';

async function register(email, password, name = 'Test User') {
  const res = await fetch(`${BASE}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name, email, password })
  });
  const text = await res.text();
  try { return { status: res.status, json: JSON.parse(text) }; } catch { return { status: res.status, text }; }
}

async function login(email, password) {
  const res = await fetch(`${BASE}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password })
  });
  const text = await res.text();
  try { return { status: res.status, json: JSON.parse(text) }; } catch { return { status: res.status, text }; }
}

async function startAI(token) {
  const res = await fetch(`${BASE}/api/interviews/start-ai`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
    body: JSON.stringify({ source: 'topic', topic: 'JavaScript', difficulty: 'medium' })
  });
  const text = await res.text();
  try { return { status: res.status, json: JSON.parse(text) }; } catch { return { status: res.status, text }; }
}

(async function run() {
  try {
    // health
    const ping = await fetch(`${BASE}/ping`);
    console.log('Ping:', ping.status);

    const email = `test_${Date.now()}@example.com`;
    const password = 'TestPass123!';

    const reg = await register(email, password);
    console.log('Register:', reg.status, reg.json || reg.text);

    const loginResp = await login(email, password);
    console.log('Login:', loginResp.status);
    if (loginResp.status !== 200 || !loginResp.json?.token) {
      console.error('Login failed:', loginResp);
      process.exit(1);
    }

    const token = loginResp.json.token;
    const ai = await startAI(token);
    console.log('Start-AI status:', ai.status);
    if (ai.json?.interview?.questions) {
      const qs = ai.json.interview.questions;
      console.log('Questions returned:', qs.length);
      console.log('First question sample:', qs[0]);
    } else {
      console.log('Response:', ai.json || ai.text);
    }
  } catch (e) {
    console.error('Test error:', e);
    process.exit(1);
  }
})();
