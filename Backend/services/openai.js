// Robust Gemini wrapper for Generative Language API
// - Reads API key from env (GEMINI_API_KEY, GENERATIVE_API_KEY or GOOGLE_API_KEY)
// - Calls generateContent on chosen model, retries with fallback on 404 using listModels
// - Returns structured { ok, raw, error, status, modelUsed } result

const fetch = require('node-fetch'); // ensure package.json has node-fetch; if project uses axios, adapt to axios
const GENERATIVE_API_BASE = process.env.GENERATIVE_API_BASE || 'https://generativelanguage.googleapis.com/v1beta';
const PRIMARY_MODEL = process.env.GEMINI_MODEL || process.env.GENERATIVE_MODEL_NAME || process.env.GEMINI_GRADER_MODEL || 'models/gemini-2.0-flash';
const FALLBACK_MODELS = (process.env.GENAI_FALLBACK_MODELS || '').split(',').map(s => s.trim()).filter(Boolean);

function getApiKey() {
  return process.env.GEMINI_API_KEY || process.env.GENERATIVE_API_KEY || process.env.GOOGLE_API_KEY || null;
}

function apiKeyHeader() {
  const key = getApiKey();
  if (!key) return null;
  // Prefer query param if required. We'll send key as query param to avoid needing OAuth flow:
  // Many quick setups support ?key=API_KEY on these endpoints.
  return key;
}

// List models helper (returns parsed JSON or null)
async function listModels(apiKey) {
  try {
    const key = apiKey || apiKeyHeader();
    if (!key) return null;
    const url = `${GENERATIVE_API_BASE}/models?key=${encodeURIComponent(key)}`;
    const resp = await fetch(url, { method: 'GET' });
    const text = await resp.text();
    if (!resp.ok) {
      console.error('listModels failed', resp.status, text.substring(0, 500));
      return null;
    }
    try {
      return JSON.parse(text);
    } catch (e) {
      console.error('listModels parse failed', e.message);
      return null;
    }
  } catch (e) {
    console.error('listModels exception', e);
    return null;
  }
}

function pickModelFromList(modelsResp) {
  if (!modelsResp) return null;
  const arr = modelsResp.models || modelsResp; // depending on API shape
  if (!Array.isArray(arr)) return null;
  // prefer models that look like "gemini" or "text-bison"
  for (const m of arr) {
    if (!m || !m.name) continue;
    const name = m.name;
    if (name.toLowerCase().includes('gemini') || name.toLowerCase().includes('bison') || name.toLowerCase().includes('gemini-pro')) {
      return name;
    }
  }
  // fallback to first model name
  if (arr.length && arr[0].name) return arr[0].name;
  return null;
}

// Core function: call generateContent and on 404 try to list models and retry with fallback
async function generateContentWithFallback(payload, modelName) {
  const key = getApiKey();
  if (!key) {
    return { ok: false, error: 'GEMINI_API_KEY is not set', raw: null };
  }

  const model = modelName || PRIMARY_MODEL;
  const url = `${GENERATIVE_API_BASE}/${model}:generateContent?key=${encodeURIComponent(key)}`;
  try {
    const resp = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
    const text = await resp.text();
    if (resp.ok) {
      return { ok: true, raw: text, status: resp.status, modelUsed: model };
    } else {
      // 404 -> try listModels and a fallback once
      if (resp.status === 404) {
        console.warn(`generateContent 404 for model ${model}. Attempting ListModels and fallback.`);
        const modelsResp = await listModels(key);
        const picked = pickModelFromList(modelsResp) || (FALLBACK_MODELS.length ? FALLBACK_MODELS[0] : null);
        if (picked && picked !== model) {
          const retryUrl = `${GENERATIVE_API_BASE}/${picked}:generateContent?key=${encodeURIComponent(key)}`;
          const retryResp = await fetch(retryUrl, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
          const retryText = await retryResp.text();
          if (retryResp.ok) {
            return { ok: true, raw: retryText, status: retryResp.status, modelUsed: picked };
          } else {
            console.error('generateContent retry failed', retryResp.status, retryText.substring(0, 1000));
            return { ok: false, error: `retry failed status ${retryResp.status}`, raw: retryText, modelUsed: picked };
          }
        } else {
          return { ok: false, error: 'no fallback model available', raw: text, status: resp.status };
        }
      }
      // 429 -> quota exceeded, return specific error
      if (resp.status === 429) {
        console.error('Gemini API quota exceeded (429)');
        return { ok: false, error: 'QUOTA_EXCEEDED', raw: text, status: resp.status };
      }
      // other non-OK: return details
      return { ok: false, error: `API error ${resp.status}`, raw: text, status: resp.status, modelUsed: model };
    }
  } catch (err) {
    console.error('generateContentWithFallback exception', err);
    return { ok: false, error: err.message || String(err), raw: null };
  }
}

// Safer JSON extraction: balanced substring scan; no destructive repairs
function parseJsonFromText(maybeJsonText) {
  if (!maybeJsonText || typeof maybeJsonText !== 'string') {
    console.error('AI response empty or not a string.');
    return null;
  }
  let text = maybeJsonText.trim();
  console.info('parseJsonFromText: preview ->', text.substring(0, 1500));
  const fenceMatch = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenceMatch && fenceMatch[1]) {
    text = fenceMatch[1].trim();
    console.info('parseJsonFromText: stripped code fence preview ->', text.substring(0, 1500));
  }
  function findBalancedSubstring(s) {
    for (let i = 0; i < s.length; i++) {
      if (s[i] !== '{' && s[i] !== '[') continue;
      const openChar = s[i];
      const closeChar = openChar === '{' ? '}' : ']';
      let depth = 0;
      for (let j = i; j < s.length; j++) {
        const c = s[j];
        if (c === '"' || c === '\'') {
          const quote = c; j++;
          while (j < s.length && s[j] !== quote) { if (s[j] === '\\') j++; j++; }
          continue;
        }
        if (c === openChar) depth++;
        else if (c === closeChar) depth--;
        if (depth === 0) return { start: i, end: j + 1 };
      }
    }
    return null;
  }
  const balanced = findBalancedSubstring(text);
  if (!balanced) {
    console.warn('parseJsonFromText: no balanced JSON substring found (len', text.length, ')');
    return null;
  }
  const candidate = text.substring(balanced.start, balanced.end).trim();
  try {
    return JSON.parse(candidate);
  } catch (e) {
    console.error('parseJsonFromText: JSON.parse failed:', e.message);
    console.error('parseJsonFromText: candidate preview:', candidate.substring(0, 1500));
    return null;
  }
}

// Chat completion function that uses the robust wrapper
async function chatCompletion(messages, opts = {}) {
  // messages: [{role:'system'|'user'|'assistant', content: '...'}]
  const key = getApiKey();
  if (!key) {
    console.error('GEMINI_API_KEY is not set');
    return '';
  }

  // Combine messages into one prompt (Gemini single-turn)
  const prompt = messages.map(m => `${m.role.toUpperCase()}: ${m.content}`).join('\n\n');

  const payload = {
    contents: [{ role: 'user', parts: [{ text: prompt }] }],
    generationConfig: {
      temperature: opts.temperature ?? 0.2,
      maxOutputTokens: opts.max_tokens ?? 800,
      responseMimeType: opts.response_mime,
      responseSchema: opts.response_schema
    },
    safetySettings: opts.safetySettings
  };

  // Use the robust wrapper with fallback
  const result = await generateContentWithFallback(payload, opts.model || PRIMARY_MODEL);
  
  if (!result.ok) {
    console.error('Gemini generateContent failed:', result.error);
    if (result.error === 'QUOTA_EXCEEDED') {
      console.warn('Gemini API quota exceeded - using fallback questions');
    }
    return '';
  }

  // Parse the response
  try {
    const responseData = JSON.parse(result.raw);
    let text = null;
    
    // Extract text from various response formats
    if (responseData.candidates && responseData.candidates[0]) {
      const candidate = responseData.candidates[0];
      if (candidate.content && candidate.content.parts) {
        text = candidate.content.parts.map(p => p.text).filter(Boolean).join('\n');
      }
    }
    
    return text || '';
  } catch (e) {
    console.error('Failed to parse Gemini response:', e);
    return '';
  }
}

// Generate interview questions with robust error handling
async function generateInterviewQuestions(source, resumeText = null, topic = null, difficulty = "medium", opts = {}) {
  const roleOrder = source === 'resume'
    ? ['warmup', 'behavioral', 'resume', 'resume']
    : ['warmup', 'behavioral', 'dsa', 'dsa'];

  const systemPrompt = `You are an interview question generator. Generate exactly 4 interview questions as VALID JSON ONLY (no markdown, no prose). Produce them in THIS ORDER with roles:
${roleOrder.map((r, i) => `${i + 1}) ${r}`).join('\n')}

Rules:
- No markdown or backticks anywhere
- Keep each field under 200 characters
- expected_answer MUST be a single line (no newlines); use semicolons to separate points
- rubric MUST be exactly 3 short phrases
${source === 'resume' ? "- Do NOT include DSA/coding problems; focus on the candidate's resume (skills, projects, impact, architecture, trade-offs)" : '- Include coding/DSA questions as appropriate'}

Each object MUST have this shape:
{
  "qid": "unique-string",
  "role": "warmup|behavioral|dsa|resume",
  "prompt": "question text",
  "languageHint": "optional string or null",
  "expected_answer": "short bullet points as a single string",
  "rubric": ["bullet1","bullet2","bullet3"]
}`;

  const userPrompt = `Context for questions:\nSource: ${source}\n${source === 'resume' ? ('Resume (truncated): ' + (resumeText || '').substring(0, 1500) + '...') : ('Topic: ' + (topic || ''))}\nDifficulty: ${difficulty}\nFollow the rules strictly.`;

  // Call model
  const response = await chatCompletion([
    { role: 'system', content: systemPrompt },
    { role: 'user', content: userPrompt }
  ], { 
    max_tokens: 1200, 
    temperature: opts.temperature ?? 0,
    model: opts.model || PRIMARY_MODEL,
    ...opts 
  });

  try {
    // Parse to array
    let questions = parseJsonFromText(response);
    if (!questions) questions = [];
    if (!Array.isArray(questions) && questions && Array.isArray(questions.questions)) {
      questions = questions.questions;
    }
    if (!Array.isArray(questions)) {
      questions = questions ? [questions] : [];
    }

    // Normalize items
    const stripCodeFormatting = (s) => {
      if (!s || typeof s !== 'string') return s;
      // remove fenced blocks
      s = s.replace(/```[\s\S]*?```/g, ' ');
      // remove inline backticks
      s = s.replace(/`+/g, '');
      // collapse whitespace
      return s.replace(/\s+/g, ' ').trim();
    };
    const classifyRole = (q) => {
      const roleText = (q.role || '').toString().toLowerCase();
      const text = [q.prompt, q.expected_answer].filter(Boolean).join(' ').toLowerCase();
      if (roleText.includes('warmup') || /introduce|about yourself|background|overview|experience overview|tell me about/i.test(text)) {
        return 'warmup';
      }
      if (roleText.includes('behavior') || /team|conflict|challenge|stakeholder|deadline|communication|lead|worked with|bug you faced|how did you/i.test(text)) {
        return 'behavioral';
      }
      if (source === 'resume') return 'resume';
      return 'dsa';
    };

    questions.forEach(q => {
      if (q.prompt) q.prompt = stripCodeFormatting(q.prompt);
      if (q.expected_answer) q.expected_answer = stripCodeFormatting(q.expected_answer);
      if (q.languageHint) q.languageHint = stripCodeFormatting(q.languageHint);
      if (q.expected_answer && Array.isArray(q.expected_answer)) q.expected_answer = q.expected_answer.join('; ');
      if (!q.qid) q.qid = `q_${Date.now()}_${Math.random()}`;
      if (!q.prompt) q.prompt = 'Question text missing';
      if (!q.expected_answer) q.expected_answer = 'Expected answer missing';
      if (!Array.isArray(q.rubric)) q.rubric = ['Clarity', 'Relevance', 'Completeness'];
      else q.rubric = q.rubric.map(x => stripCodeFormatting(String(x)));
      q.role = classifyRole(q);
    });

    // Final deep sanitize to ensure no backticks/markdown slipped through
    questions = questions.map(q => {
      const out = { ...q };
      for (const k of Object.keys(out)) {
        if (typeof out[k] === 'string') out[k] = stripCodeFormatting(out[k]);
        if (Array.isArray(out[k])) out[k] = out[k].map(v => (typeof v === 'string' ? stripCodeFormatting(v) : v));
      }
      return out;
    });

    // Enforce distribution
    const quota = source === 'resume'
      ? ['warmup', 'behavioral', 'resume', 'resume']
      : ['warmup', 'behavioral', 'dsa', 'dsa'];
    const buckets = { warmup: [], behavioral: [], dsa: [], resume: [] };
    questions.forEach((q, idx) => { if (buckets[q.role]) buckets[q.role].push({ q, idx }); });

    const reassigned = new Set();
    for (let i = 0; i < Math.min(questions.length, quota.length); i++) {
      const want = quota[i];
      if (questions[i].role === want) continue;
      const pool = buckets[want];
      const candidate = pool?.find(p => !reassigned.has(p.idx));
      if (candidate) {
        questions[i].role = want;
        reassigned.add(candidate.idx);
      }
    }
    for (let i = 0; i < Math.min(questions.length, quota.length); i++) {
      const want = quota[i];
      if (questions[i].role !== want) questions[i].role = want;
    }

    // Ensure exactly 4 with fillers
    if (!Array.isArray(questions)) questions = [];
    if (questions.length > 4) questions = questions.slice(0, 4);
    if (questions.length < 4) {
      const topicLabel = topic || (source === 'resume' ? 'resume-based' : 'general');
      const resumeFillers = [
        { qid: `warmup_${Date.now()}`, role: 'warmup', prompt: `Give a brief overview of your background and key strengths relevant to ${topicLabel}.`, languageHint: '', expected_answer: 'Concise background; key projects; core skills', rubric: ['Relevance','Clarity','Impact'] },
        { qid: `behavioral_${Date.now()}`, role: 'behavioral', prompt: 'Tell me about a challenging project from your resume. What was your role and what impact did you deliver?', languageHint: '', expected_answer: 'Context; specific contributions; measurable impact', rubric: ['Ownership','Outcome','Communication'] },
        { qid: `resume1_${Date.now()}`, role: 'resume', prompt: 'From your resume, describe one project in detail: architecture, key technical decisions, and trade-offs.', languageHint: '', expected_answer: 'High-level design; rationale; trade-offs; results', rubric: ['Architecture','Rationale','Results'] },
        { qid: `resume2_${Date.now()}`, role: 'resume', prompt: 'Pick a core skill from your resume (e.g., React/Node/AWS) and discuss a challenging issue you solved with it.', languageHint: '', expected_answer: 'Problem; approach; tools; outcome', rubric: ['Problem-solving','Technical depth','Outcome'] }
      ];
      const dsaFillers = [
        { qid: `warmup_${Date.now()}`, role: 'warmup', prompt: `Tell me briefly about your experience related to ${topicLabel}.`, languageHint: '', expected_answer: 'Concise overview; relevant projects; key skills', rubric: ['Relevant summary','Clear communication','Highlights impact'] },
        { qid: `behavioral_${Date.now()}`, role: 'behavioral', prompt: 'Describe a challenging problem you faced and how you resolved it.', languageHint: '', expected_answer: 'STAR format; concrete actions; measurable outcome', rubric: ['Situation/Task','Action','Result'] },
        { qid: `dsa1_${Date.now()}`, role: 'dsa', prompt: 'DSA: Implement Two Sum and discuss time/space.', languageHint: 'Any', expected_answer: 'Hash map O(n); edge cases; complexity', rubric: ['Correctness','Complexity','Edge cases'] },
        { qid: `dsa2_${Date.now()}`, role: 'dsa', prompt: 'DSA: Longest substring without repeating characters.', languageHint: 'Any', expected_answer: 'Sliding window O(n); track last index', rubric: ['Correctness','Complexity','Clarity'] }
      ];
      const fillers = source === 'resume' ? resumeFillers : dsaFillers;
      while (questions.length < 4) questions.push(fillers[questions.length]);
    }

    console.log('Successfully parsed questions:', questions.length);
    return { questions, aiRaw: response };
  } catch (error) {
    console.error('Failed to parse interview questions JSON:', error);
    console.error('Raw response that failed:', response);
    const topicLabel = topic || (source === 'resume' ? 'resume-based' : 'general');
    const resumeFillers = [
      { qid: `warmup_${Date.now()}`, role: 'warmup', prompt: `Give a brief overview of your background and key strengths relevant to ${topicLabel}.`, languageHint: '', expected_answer: 'Concise background; key projects; core skills', rubric: ['Relevance','Clarity','Impact'] },
      { qid: `behavioral_${Date.now()}`, role: 'behavioral', prompt: 'Tell me about a challenging project from your resume. What was your role and what impact did you deliver?', languageHint: '', expected_answer: 'Context; specific contributions; measurable impact', rubric: ['Ownership','Outcome','Communication'] },
      { qid: `resume1_${Date.now()}`, role: 'resume', prompt: 'From your resume, describe one project in detail: architecture, key technical decisions, and trade-offs.', languageHint: '', expected_answer: 'High-level design; rationale; trade-offs; results', rubric: ['Architecture','Rationale','Results'] },
      { qid: `resume2_${Date.now()}`, role: 'resume', prompt: 'Pick a core skill from your resume (e.g., React/Node/AWS) and discuss a challenging issue you solved with it.', languageHint: '', expected_answer: 'Problem; approach; tools; outcome', rubric: ['Problem-solving','Technical depth','Outcome'] }
    ];
    const dsaFillers = [
      { qid: `warmup_${Date.now()}`, role: 'warmup', prompt: `Tell me briefly about your experience related to ${topicLabel}.`, languageHint: '', expected_answer: 'Concise overview; relevant projects; key skills', rubric: ['Relevant summary','Clear communication','Highlights impact'] },
      { qid: `behavioral_${Date.now()}`, role: 'behavioral', prompt: 'Describe a challenging problem you faced and how you resolved it.', languageHint: '', expected_answer: 'STAR format; concrete actions; measurable outcome', rubric: ['Situation/Task','Action','Result'] },
      { qid: `dsa1_${Date.now()}`, role: 'dsa', prompt: 'DSA: Implement Two Sum and discuss time/space.', languageHint: 'Any', expected_answer: 'Hash map O(n); edge cases; complexity', rubric: ['Correctness','Complexity','Edge cases'] },
      { qid: `dsa2_${Date.now()}`, role: 'dsa', prompt: 'DSA: Longest substring without repeating characters.', languageHint: 'Any', expected_answer: 'Sliding window O(n); track last index', rubric: ['Correctness','Complexity','Clarity'] }
    ];
    const fillers = source === 'resume' ? resumeFillers : dsaFillers;
    return { questions: fillers, aiRaw: response };
  }
}

// Grade interview answers with robust error handling
async function gradeInterviewAnswers(questions, opts = {}) {
  const systemPrompt = `You are an automated grader. Input is a JSON array of items with: { "qid", "prompt", "expected_answer", "userApproach", "userCode" }.
For each item return an object: { "qid", "score", "feedback" }.
- score: number between 0 and 1 (float).
- feedback: 1-3 lines, actionable improvement suggestions.
Return a JSON array only. Do not output any prose, preamble, or code fences. Ensure the response is valid JSON and not empty.`;

  const userPrompt = JSON.stringify(questions);

  let response;
  try {
    response = await chatCompletion([
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt }
    ], { 
      max_tokens: 800, 
      temperature: 0.1,
      model: opts.model || PRIMARY_MODEL,
      ...opts 
    });
  } catch (apiError) {
    console.error('Grader API error:', apiError?.message || apiError);
    return questions.map(q => ({ qid: q.qid, score: null, feedback: 'needs_manual_review' }));
  }

  if (!response || typeof response !== 'string' || response.trim().length === 0) {
    console.warn('Raw Gemini response: null');
    return questions.map(q => ({ qid: q.qid, score: null, feedback: 'needs_manual_review' }));
  }

  try {
    const parsed = parseJsonFromText(response);
    if (!parsed || !Array.isArray(parsed)) {
      console.warn('Failed to parse grading response as array');
      return questions.map(q => ({ qid: q.qid, score: null, feedback: 'needs_manual_review' }));
    }
    return parsed;
  } catch (error) {
    console.error('Failed to parse grading JSON:', error);
    console.error('Raw response that failed:', response);
    return questions.map(q => ({ qid: q.qid, score: null, feedback: 'needs_manual_review' }));
  }
}

// Helper function for resume-based questions
async function generateResumeQuestions(resumeText, jobTitle = null, opts = {}) {
  const systemPrompt = `You are an expert interviewer. Generate 5 relevant interview questions based on the candidate's resume. 
  // ... (rest of the code remains the same)
  
  Guidelines:
  - Questions should be specific to the candidate's experience and skills
  - Mix of technical and behavioral questions
  - Questions should be clear and actionable
  - Focus on recent experience and key skills
  
  ${jobTitle ? 'Target role: ' + jobTitle : ''}
  
  Return only the questions, one per line, numbered 1-5.`;

  const userPrompt = `Resume content:
${resumeText}

Generate 5 interview questions:`;

  return await chatCompletion([
    { role: 'system', content: systemPrompt },
    { role: 'user', content: userPrompt }
  ], { max_tokens: 600, temperature: 0.3, ...opts });
}

// Helper function for skill extraction
async function extractSkillsFromResume(resumeText, opts = {}) {
  const systemPrompt = `Extract technical skills and technologies from the resume. 
    
  Return a JSON array of skills, categorized as:
  - Programming Languages
  - Frameworks & Libraries
  - Databases
  - Tools & Platforms
  - Other Skills
  
  Format: {"programming": [], "frameworks": [], "databases": [], "tools": [], "other": []}`;

  const userPrompt = `Extract skills from this resume:
${resumeText}`;

  const response = await chatCompletion([
    { role: 'system', content: systemPrompt },
    { role: 'user', content: userPrompt }
  ], { max_tokens: 400, temperature: 0.1, ...opts });

  try {
    return parseJsonFromText(response);
  } catch (error) {
    console.error('Failed to parse skills JSON:', error);
    return { programming: [], frameworks: [], databases: [], tools: [], other: [] };
  }
}

// Helper function for interview feedback
async function generateInterviewFeedback(question, userAnswer, resumeContext = '', opts = {}) {
  const systemPrompt = `You are an expert interviewer providing constructive feedback on interview responses.
  
  Provide feedback that is:
  - Constructive and helpful
  - Specific to the answer given
  - Encouraging but honest
  - Actionable for improvement
  
  Keep feedback concise (2-3 sentences).`;

  const userPrompt = `Question: ${question}
Answer: ${userAnswer}
${resumeContext ? ('Resume Context: ' + resumeContext) : ''}

Provide feedback:`;

  return await chatCompletion([
    { role: 'system', content: systemPrompt },
    { role: 'user', content: userPrompt }
  ], { max_tokens: 200, temperature: 0.4, ...opts });
}

// Parse resume and extract skills + projects
async function parseResumeSkillsAndProjects(resumeText, opts = {}) {
  const systemPrompt = `You are a structured resume parser. Given a candidate resume text, return strictly JSON with:
{
  "skills": ["skill1","skill2", ...],
  "projects": [
    {
      "title": "Short project title",
      "description": "One-sentence description of what the project does and candidate's role",
      "technologies": ["tech1","tech2"],
      "focus": "backend|frontend|fullstack|ml|data|devops|other",
      "link": "optional URL or null"
    }
  ]
}
Only output valid JSON. Make skills concise and prioritize the most important ones (languages, frameworks, infra).`;

  const userPrompt = `Parse this resume and extract skills and projects:
${resumeText}`;

  const response = await chatCompletion([
    { role: 'system', content: systemPrompt },
    { role: 'user', content: userPrompt }
  ], { max_tokens: 800, temperature: 0.1, ...opts });

  try {
    return parseJsonFromText(response);
  } catch (error) {
    console.error('Failed to parse resume JSON:', error);
    return { skills: [], projects: [] };
  }
}

// Generate structured questions for resume-based quiz
async function generateResumeQuizQuestions(skills, projects, opts = {}) {
  const systemPrompt = `You are an interview question generator. Input: JSON with "skills" and "projects". Output: a JSON array of exactly 5 question objects. Each object must contain:
{ "qid":"unique-string", "question":"the question text", "topic":"single topic", "difficulty":"easy|medium|hard", "expected_answer":"short bullet-summary of expected points", "rubric_points":["point1","point2","point3"] }
Return JSON only.`;

  const userPrompt = `Generate 5 questions based on these skills and projects:
Skills: ${JSON.stringify(skills)}
Projects: ${JSON.stringify(projects)}`;

  const response = await chatCompletion([
    { role: 'system', content: systemPrompt },
    { role: 'user', content: userPrompt }
  ], { max_tokens: 800, temperature: 0.3, ...opts });

  try {
    return parseJsonFromText(response);
  } catch (error) {
    console.error('Failed to parse questions JSON:', error);
    return [];
  }
}

// Generate structured questions for topic-based quiz
async function generateTopicQuizQuestions(topics, opts = {}) {
  const systemPrompt = `You are an interview question generator. Input: array of topics. Output: a JSON array of exactly 5 question objects. Each object must contain:
{ "qid":"unique-string", "question":"the question text", "topic":"single topic", "difficulty":"easy|medium|hard", "expected_answer":"short bullet-summary of expected points", "rubric_points":["point1","point2","point3"] }
Return JSON only.`;

  const userPrompt = `Generate 5 questions covering these topics:
Topics: ${JSON.stringify(topics)}`;

  const response = await chatCompletion([
    { role: 'system', content: systemPrompt },
    { role: 'user', content: userPrompt }
  ], { max_tokens: 800, temperature: 0.3, ...opts });

  try {
    return parseJsonFromText(response);
  } catch (error) {
    console.error('Failed to parse topic questions JSON:', error);
    return [];
  }
}

// Grade test answers
async function gradeTestAnswers(questions, opts = {}) {
  const systemPrompt = `You are an automated grader. Input: JSON array of items {qid, question, expected_answer, userAnswer}.
For each item return { "qid": "string", "score": number, "feedback": "string" } where score is a float between 0 and 1. Feedback is 1-2 lines of improvement suggestions. Output valid JSON array only.`;

  const userPrompt = `Grade these answers:
${JSON.stringify(questions)}`;

  const response = await chatCompletion([
    { role: 'system', content: systemPrompt },
    { role: 'user', content: userPrompt }
  ], { max_tokens: 600, temperature: 0.1, ...opts });

  try {
    return parseJsonFromText(response);
  } catch (error) {
    console.error('Failed to parse grading JSON:', error);
    return questions.map(q => ({ qid: q.qid, score: null, feedback: 'needs_manual_review' }));
  }
}

// Generate hint for a question
async function generateQuestionHint(question, opts = {}) {
  const systemPrompt = `You are a helpful interviewer providing hints. Given a question, provide a brief, helpful hint (1-2 sentences) that guides the candidate without giving away the answer. Keep it encouraging and actionable.`;

  const userPrompt = `Question: ${question}`;

  const response = await chatCompletion([
    { role: 'system', content: systemPrompt },
    { role: 'user', content: userPrompt }
  ], { max_tokens: 150, temperature: 0.3, ...opts });

  return response;
}

// Expose functions used by repo
module.exports = { 
  generateContentWithFallback,
  listModels,
  getApiKey,
  pickModelFromList,
  chatCompletion, 
  generateResumeQuestions, 
  extractSkillsFromResume, 
  generateInterviewFeedback,
  parseResumeSkillsAndProjects,
  generateResumeQuizQuestions,
  generateTopicQuizQuestions,
  gradeTestAnswers,
  generateInterviewQuestions,
  gradeInterviewAnswers,
  generateQuestionHint
};
