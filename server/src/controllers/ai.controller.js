import path from 'path'
import { promises as fs } from 'fs'
import mongoose from 'mongoose'
import Rfp from '../models/rfp.model.js'
import { getProvider } from '../services/ai/index.js'

function ensureRfpInOrg(rfp, orgId) {
  if (!rfp || rfp.orgId.toString() !== orgId.toString()) {
    const err = new Error('Not found')
    err.status = 404
    throw err
  }
}

export async function generateCompliance(req, res, next) {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: 'Invalid RFP id' })
    }
    const rfp = await Rfp.findById(req.params.id)
    ensureRfpInOrg(rfp, req.user.orgId)

    const fileKey = (req.query.fileKey || '').toString()
    const { text, error } = await readParsedTextForRfp(rfp, fileKey)
    if (error) return res.status(error.status || 400).json({ message: error.message })
    if (!text) return res.status(400).json({ message: 'No parsed text available. Parse a file first.' })

    const maxChars = Number(
      process.env.AI_COMPLIANCE_MAX_INPUT_CHARS ||
      process.env.AI_MAX_INPUT_CHARS ||
      8000
    )
    const input = text.slice(0, maxChars)

    const provider = await getProvider()
    const result = await provider.compliance({ text: input })

    const items = Array.isArray(result.items) ? result.items : []

    // derive a simple numeric score and gaps list from items
    let score = 0
    let gaps = []
    if (items.length > 0) {
      const passCount = items.filter((it) => (it.status || '').toLowerCase() === 'pass').length
      score = Math.round((passCount / items.length) * 100)
      gaps = items
        .filter((it) => (it.status || '').toLowerCase() !== 'pass')
        .map((it) => it.title || it.requirement || '')
        .filter(Boolean)
    }

    // persist on the selected file
    const files = Array.isArray(rfp.files) ? rfp.files : []
    const file = files.find((f) => f.extractedPath && (!fileKey || f.key === fileKey))
    if (file) {
      await Rfp.updateOne(
        { _id: rfp._id, 'files.key': file.key },
        {
          $set: {
            complianceScore: score,
            'files.$.aiCompliance': {
              score,
              gaps,
              items,
              createdAt: new Date(),
            },
          },
        }
      )
    }

    res.json({ provider: provider.name, model: provider.model, score, gaps, items })
  } catch (err) {
    next(err)
  }
}

async function readParsedTextForRfp(rfp, fileKey = '') {
  const files = Array.isArray(rfp.files) ? rfp.files : []
  let f
  if (fileKey) {
    f = files.find(x => x.key === fileKey)
    if (!f) return { text: '', error: { status: 404, message: 'File not found on this RFP' } }
    if (!f.extractedPath) return { text: '', error: { status: 400, message: 'Selected file is not parsed yet. Parse it first.' } }
  } else {
    f = files.find(x => x.extractedPath)
    if (!f) return { text: '', error: { status: 400, message: 'No parsed files found for this RFP. Parse a file first.' } }
  }

  const base = path.join(process.cwd(), 'uploads')
  const abs = path.join(base, ...String(f.extractedPath).split('/'))
  if (!abs.startsWith(base)) return { text: '', error: { status: 400, message: 'Invalid parsed file path' } }
  try {
    const buf = await fs.readFile(abs, 'utf-8')
    return { text: buf || '' }
  } catch {
    return { text: '', error: { status: 404, message: 'Parsed text file missing on disk' } }
  }
}

export async function summarizeRfp(req, res, next) {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: 'Invalid RFP id' })
    }
    const rfp = await Rfp.findById(req.params.id)
    ensureRfpInOrg(rfp, req.user.orgId)

    const fileKey = (req.query.fileKey || '').toString()
    const { text, error } = await readParsedTextForRfp(rfp, fileKey)
    if (error) return res.status(error.status || 400).json({ message: error.message })
    if (!text) return res.status(400).json({ message: 'No parsed text available. Parse a file first.' })

    const maxChars = Number(process.env.AI_MAX_INPUT_CHARS || 20000)
    const input = text.slice(0, maxChars)

    const provider = await getProvider()
    const result = await provider.summarize({ text: input })

    const files = Array.isArray(rfp.files) ? rfp.files : []
    const file = files.find((f) => f.extractedPath && (!fileKey || f.key === fileKey))
    if (file) {
      await Rfp.updateOne(
        { _id: rfp._id, 'files.key': file.key },
        {
          $set: {
            'files.$.aiSummary': {
              summary: result.summary,
              highlights: Array.isArray(result.highlights) ? result.highlights : [],
              createdAt: new Date(),
            },
          },
        }
      )
    }

    res.json({ provider: provider.name, model: provider.model, ...result })
  } catch (err) {
    next(err)
  }
}

export async function generateQuestions(req, res, next) {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: 'Invalid RFP id' })
    }
    const rfp = await Rfp.findById(req.params.id)
    ensureRfpInOrg(rfp, req.user.orgId)

    const fileKey = (req.query.fileKey || '').toString()
    const { text, error } = await readParsedTextForRfp(rfp, fileKey)
    if (error) return res.status(error.status || 400).json({ message: error.message })
    if (!text) return res.status(400).json({ message: 'No parsed text available. Parse a file first.' })

    const maxChars = Number(process.env.AI_MAX_INPUT_CHARS || 20000)
    const input = text.slice(0, maxChars)

    const provider = await getProvider()
    const result = await provider.questions({ text: input })

    const files = Array.isArray(rfp.files) ? rfp.files : []
    const file = files.find((f) => f.extractedPath && (!fileKey || f.key === fileKey))
    if (file) {
      await Rfp.updateOne(
        { _id: rfp._id, 'files.key': file.key },
        {
          $set: {
            'files.$.aiQuestions': {
              questions: Array.isArray(result.questions) ? result.questions : [],
              createdAt: new Date(),
            },
          },
        }
      )
    }

    res.json({ provider: provider.name, model: provider.model, ...result })
  } catch (err) {
    next(err)
  }
}
