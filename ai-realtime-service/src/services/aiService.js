const VALID_CATEGORIES = ['BILLING', 'TECHNICAL', 'ACCOUNT', 'FEATURE_REQUEST', 'GENERAL'];
const VALID_PRIORITIES = ['LOW', 'MEDIUM', 'HIGH', 'URGENT'];

function buildPrompt({ title, description, customerName }) {
  return `You are an expert customer support triage assistant for QueryFlow.
Analyze the following support ticket and respond ONLY with valid JSON (no markdown fences) with these exact keys:
- "suggestedCategory": one of ${VALID_CATEGORIES.join(', ')}
- "suggestedPriority": one of ${VALID_PRIORITIES.join(', ')}
- "summary": concise 1-2 sentence summary of the issue
- "suggestedReply": polite, empathetic, actionable draft response addressed to ${customerName || 'the customer'}
- "confidenceScore": number between 0.5 and 0.99

Ticket Title: ${title}
Ticket Description: ${description}`;
}

function normalizeResult(raw, provider) {
  const cat = String(raw.suggestedCategory || 'GENERAL').toUpperCase();
  const pri = String(raw.suggestedPriority || 'MEDIUM').toUpperCase();
  return {
    suggestedCategory: VALID_CATEGORIES.includes(cat) ? cat : 'GENERAL',
    suggestedPriority: VALID_PRIORITIES.includes(pri) ? pri : 'MEDIUM',
    summary: String(raw.summary || 'Customer submitted a support request.'),
    suggestedReply: String(raw.suggestedReply || 'Thank you for contacting QueryFlow Support. We are reviewing your request and will update you shortly.'),
    confidenceScore: typeof raw.confidenceScore === 'number' ? raw.confidenceScore : 0.88,
    provider,
  };
}

async function analyzeWithGemini(ticket) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error('GEMINI_API_KEY not configured');

  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ parts: [{ text: buildPrompt(ticket) }] }],
      generationConfig: { responseMimeType: 'application/json' },
    }),
  });

  if (!res.ok) throw new Error(`Gemini API error: ${res.status}`);
  const data = await res.json();
  const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) throw new Error('Empty Gemini response');
  return normalizeResult(JSON.parse(text), 'gemini');
}

async function analyzeWithOpenAI(ticket) {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) throw new Error('OPENAI_API_KEY not configured');

  const res = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: 'gpt-4o-mini',
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: 'You output strict JSON for customer support ticket triage.' },
        { role: 'user', content: buildPrompt(ticket) },
      ],
    }),
  });

  if (!res.ok) throw new Error(`OpenAI API error: ${res.status}`);
  const data = await res.json();
  const text = data?.choices?.[0]?.message?.content;
  if (!text) throw new Error('Empty OpenAI response');
  return normalizeResult(JSON.parse(text), 'openai');
}

function analyzeWithMock({ title = '', description = '', customerName = 'Customer' }) {
  const text = `${title} ${description}`.toLowerCase();

  let suggestedCategory = 'GENERAL';
  if (/invoice|charge|refund|payment|billing|card|subscription|price/.test(text)) {
    suggestedCategory = 'BILLING';
  } else if (/error|bug|502|500|crash|api|webhook|timeout|broken|fail|slow|latency/.test(text)) {
    suggestedCategory = 'TECHNICAL';
  } else if (/login|password|account|2fa|sso|locked|access|permission|profile/.test(text)) {
    suggestedCategory = 'ACCOUNT';
  } else if (/feature|dark mode|export|request|enhancement|would be great|add support/.test(text)) {
    suggestedCategory = 'FEATURE_REQUEST';
  }

  let suggestedPriority = 'MEDIUM';
  if (/urgent|outage|down|production|502|critical|immediately|security|breach/.test(text)) {
    suggestedPriority = 'URGENT';
  } else if (/double charge|refund|cannot login|blocked|broken|failed|error/.test(text)) {
    suggestedPriority = 'HIGH';
  } else if (/feature|enhancement|suggestion|dark mode|nice to have|question/.test(text)) {
    suggestedPriority = 'LOW';
  }

  const summary = `${customerName} reported a ${suggestedCategory.toLowerCase().replace('_', ' ')} issue: "${title.trim()}".`;

  const replyTemplates = {
    BILLING: `Hi ${customerName}, thank you for reaching out regarding your billing inquiry ("${title}"). I am reviewing your account transactions now and will follow up with an update or refund confirmation shortly.`,
    TECHNICAL: `Hi ${customerName}, I'm sorry you're experiencing technical trouble with "${title}". I've escalated the diagnostics to our engineering team and will update you as soon as we identify the root cause.`,
    ACCOUNT: `Hi ${customerName}, thanks for contacting us about your account access ("${title}"). I've verified your ticket and am checking your account security settings so we can restore normal access right away.`,
    FEATURE_REQUEST: `Hi ${customerName}, thank you for sharing your idea ("${title}")! I have logged this enhancement request with our product team for review in an upcoming release.`,
    GENERAL: `Hi ${customerName}, thank you for contacting QueryFlow Support regarding "${title}". An agent is reviewing the details and will get back to you shortly.`,
  };

  return {
    suggestedCategory,
    suggestedPriority,
    summary,
    suggestedReply: replyTemplates[suggestedCategory],
    confidenceScore: 0.89,
    provider: 'mock',
  };
}

async function analyzeTicket(ticket) {
  const provider = (process.env.AI_PROVIDER || 'mock').toLowerCase();
  try {
    if (provider === 'gemini') return await analyzeWithGemini(ticket);
    if (provider === 'openai') return await analyzeWithOpenAI(ticket);
  } catch (err) {
    console.warn(`[AI Fallback] ${provider} failed (${err.message}), using mock intelligence.`);
  }
  return analyzeWithMock(ticket);
}

module.exports = { analyzeTicket };
