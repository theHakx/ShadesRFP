const BASE = process.env.OLLAMA_BASE_URL || 'http://localhost:11434'
const MODEL = process.env.OLLAMA_MODEL || 'llama3.1:8b'

async function ollamaGenerate({ model, prompt }) {
  const timeoutMs = Number(process.env.AI_TIMEOUT_MS || 30000)
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(new Error('AI request timed out')), timeoutMs)
  let res
  try {
    res = await fetch(`${BASE}/api/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ model, prompt, stream: false }),
      signal: controller.signal
    })
  } catch (e) {
    clearTimeout(timer)
    if (e && String(e).includes('timed out')) {
      throw new Error(`Ollama request timed out after ${timeoutMs}ms`)
    }
    throw e
  }
  clearTimeout(timer)
  if (!res.ok) {
    const errText = await res.text().catch(() => '')
    throw new Error(`Ollama error ${res.status}: ${errText}`)
  }
  const data = await res.json()
  return data.response || ''
}

function buildSummarizePrompt(text) {
  return [
    'You are an assistant for RFP analysis.',
    'Task: Summarize the document and extract 3-7 key highlights.',
    'Return ONLY valid JSON with this exact shape and no extra text:',
    '{"summary": "<concise summary>", "highlights": ["<bullet 1>", "<bullet 2>", "<bullet 3>"]}',
    'Guidelines:',
    '- Keep summary brief and factual.',
    '- Highlights should be short bullets capturing requirements, scope, dates, or evaluation criteria.',
    '',
    'Document:',
    text
  ].join('\n')
}

function buildCompliancePrompt(text) {
  return [
    'You are an assistant for RFP compliance analysis.',
    'Task: Produce a compliance checklist from the document. Identify concrete requirements and assess status.',
    'Return ONLY valid JSON with this exact shape and no extra text:',
    '{"items": [{"title": "<short label>", "requirement": "<verbatim or paraphrased requirement>", "status": "pass|at_risk|missing", "notes": "<short rationale>"}]}',
    'Guidelines:',
    '- Use pass if the document clearly states compliance/availability.',
    '- Use at_risk if unclear, partial, or conditional.',
    '- Use missing if the requirement is expected but absent.',
    '',
    'Document:',
    text
  ].join('\n')
}

function buildQuestionsPrompt(text) {
  return [
    'You are an assistant for RFP analysis.',
    'Task: Generate 5-10 concise clarifying questions that help resolve ambiguities, risks, timelines, deliverables, compliance, and evaluation.',
    'Return ONLY valid JSON with this exact shape and no extra text:',
    '{"questions": ["<q1>", "<q2>", "<q3>"]}',
    '',
    'Document:',
    text
  ].join('\n')
}

export default {
  name: 'ollama',
  model: MODEL,
  async summarize({ text }) {
    const prompt = buildSummarizePrompt(text)
    const output = await ollamaGenerate({ model: MODEL, prompt })
    // Normalize: strip Markdown code fences and try to parse JSON
    let candidate = output.trim()
    const fence = candidate.match(/```[a-zA-Z]*\s*([\s\S]*?)```/)
    if (fence && fence[1]) {
      candidate = fence[1].trim()
    }
    // If still not clean JSON, try to extract the first JSON object
    if (!(candidate.startsWith('{') && candidate.endsWith('}'))) {
      const jsonBlock = candidate.match(/\{[\s\S]*\}/)
      if (jsonBlock && jsonBlock[0]) candidate = jsonBlock[0]
    }
    try {
      const json = JSON.parse(candidate)
      const summary = typeof json.summary === 'string' ? json.summary.trim() : ''
      const highlights = Array.isArray(json.highlights)
        ? json.highlights.filter(x => typeof x === 'string' && x.trim()).map(x => x.trim())
        : []
      if (summary || highlights.length) {
        return { summary, highlights }
      }
    } catch (_) {}

    // Fallback: extract bullets from free-form text
    const lines = output.split(/\r?\n/)
    const bullets = lines
      .map(l => l.trim())
      .filter(l => /^(?:[-*•]|\d+[.)])\s+/.test(l))
      .map(l => l.replace(/^(?:[-*•]|\d+[.)])\s+/, '').trim())
      .filter(Boolean)

    const fallbackSummary = (fence && fence[1] ? fence[1] : output).trim()
    return {
      summary: fallbackSummary,
      highlights: bullets
    }
  },
  async questions({ text }) {
    const prompt = buildQuestionsPrompt(text)
    const output = await ollamaGenerate({ model: MODEL, prompt })

    // Normalize fenced JSON if present
    let candidate = output.trim()
    const fence = candidate.match(/```[a-zA-Z]*\s*([\s\S]*?)```/)
    if (fence && fence[1]) candidate = fence[1].trim()
    if (!(candidate.startsWith('{') && candidate.endsWith('}'))) {
      const jsonBlock = candidate.match(/\{[\s\S]*\}/)
      if (jsonBlock && jsonBlock[0]) candidate = jsonBlock[0]
    }

    try {
      const json = JSON.parse(candidate)
      const questions = Array.isArray(json.questions)
        ? json.questions.filter(x => typeof x === 'string' && x.trim()).map(x => x.trim())
        : []
      if (questions.length) return { questions }
    } catch (_) {}

    // Fallback: grab bullet lines
    const lines = output.split(/\r?\n/)
    const bullets = lines
      .map(l => l.trim())
      .filter(l => /^(?:[-*•]|\d+[.)])\s+/.test(l))
      .map(l => l.replace(/^(?:[-*•]|\d+[.)])\s+/, '').trim())
      .filter(Boolean)

    // Ensure they look like questions
    const questions = (bullets.length ? bullets : [output.trim()])
      .map(s => s.endsWith('?') ? s : s + '?')
      .slice(0, 10)

    return { questions }
  },
  async compliance({ text }) {
    const prompt = buildCompliancePrompt(text)
    const output = await ollamaGenerate({ model: MODEL, prompt })

    // Normalize fenced JSON if present
    let candidate = output.trim()
    const fence = candidate.match(/```[a-zA-Z]*\s*([\s\S]*?)```/)
    if (fence && fence[1]) candidate = fence[1].trim()
    if (!(candidate.startsWith('{') && candidate.endsWith('}'))) {
      const jsonBlock = candidate.match(/\{[\s\S]*\}/)
      if (jsonBlock && jsonBlock[0]) candidate = jsonBlock[0]
    }

    try {
      const json = JSON.parse(candidate)
      const items = Array.isArray(json.items) ? json.items : []
      const normalized = items
        .map(it => ({
          title: typeof it.title === 'string' ? it.title.trim() : '',
          requirement: typeof it.requirement === 'string' ? it.requirement.trim() : '',
          status: typeof it.status === 'string' ? it.status.trim().toLowerCase() : '',
          notes: typeof it.notes === 'string' ? it.notes.trim() : ''
        }))
        .filter(it => it.title || it.requirement)
        .map(it => ({
          ...it,
          status: ['pass','at_risk','missing'].includes(it.status) ? it.status : 'at_risk'
        }))
      if (normalized.length) return { items: normalized }
    } catch (_) {}

    // Fallback: derive simple bullets as items with at_risk status
    const lines = output.split(/\r?\n/)
    const bullets = lines
      .map(l => l.trim())
      .filter(l => /^(?:[-*•]|\d+[.)])\s+/.test(l))
      .map(l => l.replace(/^(?:[-*•]|\d+[.)])\s+/, '').trim())
      .filter(Boolean)
      .slice(0, 10)

    const items = bullets.map(b => ({ title: b.slice(0, 80), requirement: b, status: 'at_risk', notes: '' }))
    return { items }
  }
}
