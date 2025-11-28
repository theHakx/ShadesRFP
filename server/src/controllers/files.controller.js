// keep your ESM imports
import crypto from 'crypto'
import Rfp from '../models/rfp.model.js'
import { createHash } from 'crypto'
import { promises as fs } from 'fs'
import path from 'path'
import { putObject, getSignedUrl, deleteObject } from '../services/storage.service.js'

// add this to require CJS libs
import { createRequire } from 'module'
const require = createRequire(import.meta.url)
const mammoth = require('mammoth')

function ensureRfpInOrg(rfp, orgId) {
  if (!rfp || rfp.orgId.toString() !== orgId.toString()) {
    const err = new Error('Not found')
    err.status = 404
    throw err
  }
}

function canManageRfpFiles(reqUser, rfp) {
  const roles = reqUser.roles || []
  const isAdminOrManager = roles.includes('admin') || roles.includes('manager')
  const isOwner = String(rfp.createdBy) === String(reqUser.sub)
  const isAssignee = (rfp.assignees || []).some((id) => String(id) === String(reqUser.sub))
  return isAdminOrManager || isOwner || isAssignee
}

function sha256(str) {
  return createHash('sha256').update(str).digest('hex')
}

function computeWordCount(text) {
  return (text || '').trim().split(/\s+/).filter(Boolean).length
}

export async function uploadRfpFile(req, res, next) {
  try {
    const rfp = await Rfp.findById(req.params.id)
    ensureRfpInOrg(rfp, req.user.orgId)

    if (!canManageRfpFiles(req.user, rfp)) {
      return res.status(403).json({ message: 'Not allowed to manage files for this RFP' })
    }

    if (!req.file) return res.status(400).json({ message: 'No file uploaded' })
    const { originalname, mimetype, buffer, size } = req.file

    const ext = originalname.split('.').pop() || ''
    const key = `rfps/${rfp._id}/${crypto.randomUUID()}.${ext}`

    await putObject({ key, body: buffer, contentType: mimetype })

    const meta = { key, name: originalname, size, type: mimetype, source: 'internal', uploadedBy: req.user.sub }
    await Rfp.updateOne({ _id: rfp._id }, { $push: { files: meta } })

    res.status(201).json(meta)
  } catch (err) {
    next(err)
  }
}

// Applicant-facing upload: allow external applicants to attach files to a public RFP.
// Files are stored in the same files array but tagged as source: 'external'.
export async function uploadExternalRfpFile(req, res, next) {
  try {
    const rfp = await Rfp.findById(req.params.id)
    if (!rfp) {
      return res.status(404).json({ message: 'RFP not found' })
    }

    // only allow uploads for published public RFPs
    if (!rfp.public?.isPublished) {
      return res.status(403).json({ message: 'Files can only be uploaded to published public RFPs' })
    }

    if (!req.file) return res.status(400).json({ message: 'No file uploaded' })
    const { originalname, mimetype, buffer, size } = req.file

    const ext = originalname.split('.').pop() || ''
    const key = `rfps/${rfp._id}/${crypto.randomUUID()}.${ext}`

    await putObject({ key, body: buffer, contentType: mimetype })

    const meta = { key, name: originalname, size, type: mimetype, source: 'external', uploadedBy: req.user.sub }
    await Rfp.updateOne({ _id: rfp._id }, { $push: { files: meta } })

    res.status(201).json(meta)
  } catch (err) {
    next(err)
  }
}

export async function listRfpFiles(req,res,next) {
    try {
        const rfp = await Rfp.findById(req.params.id)
        ensureRfpInOrg(rfp,req.user.orgId)
        res.json(rfp.files || [])
    } catch (error) {
        next(error)
    }
}

export async function getRfpFileSignedUrl(req, res, next) {
  try {
    const rfp = await Rfp.findById(req.params.id)
    ensureRfpInOrg(rfp, req.user.orgId)

    const file = (rfp.files || []).find(f => f.key === req.params.key)
    if (!file) return res.status(404).json({ message: 'File not found' })

    const url = await getSignedUrl(file.key, 60) // 60s
    res.json({ url, expiresIn: 60 })
  } catch (err) {
    next(err)
  }
}

export async function deleteRfpFile(req, res, next) {
  try {
    const rfp = await Rfp.findById(req.params.id)
    ensureRfpInOrg(rfp, req.user.orgId)

    if (!canManageRfpFiles(req.user, rfp)) {
      return res.status(403).json({ message: 'Not allowed to manage files for this RFP' })
    }

    const key = req.params.key
    const exists = (rfp.files || []).some(f => f.key === key)
    if (!exists) return res.status(404).json({ message: 'File not found' })

    await deleteObject(key)
    await Rfp.updateOne({ _id: rfp._id }, { $pull: { files: { key } } })

    res.status(200).json({ message: 'File deleted' })
  } catch (error) {
    next(error)
  }
}

export async function streamLocalFile(req, res, next) {
  try {
    const encodedKey = req.params.key
    const key = decodeURIComponent(encodedKey)

    const rfp = await Rfp.findOne(
      { orgId: req.user.orgId, 'files.key': key },
      { files: 1 }
    )
    if (!rfp) return res.status(404).json({ message: 'File not found' })

    const fileMeta = (rfp.files || []).find((f) => f.key === key)
    if (!fileMeta) return res.status(404).json({ message: 'File not found' })

    const uploadsBaseDir = path.join(process.cwd(), 'uploads')
    const safeSegments = key.split('/').filter(Boolean)
    const absPath = path.join(uploadsBaseDir, ...safeSegments)
    if (!absPath.startsWith(uploadsBaseDir)) {
      return res.status(400).json({ message: 'Invalid file path' })
    }

    try {
      await fs.access(absPath)
    } catch {
      return res.status(404).json({ message: 'File not found on disk' })
    }

    if (fileMeta.type) {
      res.setHeader('Content-Type', fileMeta.type)
    }
    return res.sendFile(absPath)
  } catch (err) {
    next(err)
  }
}

export async function parseRfpFile(req, res, next) {
  try {
    const rfp = await Rfp.findById(req.params.id)
    ensureRfpInOrg(rfp, req.user.orgId)

    const encodedKey = req.params.key
    const key = decodeURIComponent(encodedKey)

    const fileMeta = (rfp.files || []).find(f => f.key === key)
    if (!fileMeta) return res.status(404).json({ message: 'File not found' })

    // Resolve original file path under uploads/
    const uploadsBaseDir = path.join(process.cwd(), 'uploads')
    const safeSegments = key.split('/').filter(Boolean)
    const absPath = path.join(uploadsBaseDir, ...safeSegments)
    if (!absPath.startsWith(uploadsBaseDir)) {
      return res.status(400).json({ message: 'Invalid file path' })
    }
    try { await fs.access(absPath) } catch { return res.status(404).json({ message: 'File not found on disk' }) }

    // Extract text
    let text = ''
    let pages
    if ((fileMeta.type || '').includes('pdf') || absPath.toLowerCase().endsWith('.pdf')) {
      // Pure JS via pdfjs-dist legacy build for Node. No workerSrc manipulation.
      const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs')
      const data = new Uint8Array(await fs.readFile(absPath))
      const loadingTask = pdfjs.getDocument({ data, disableWorker: true })
      const doc = await loadingTask.promise
      const numPages = doc.numPages
      const chunks = []
      for (let i = 1; i <= numPages; i++) {
        const page = await doc.getPage(i)
        const content = await page.getTextContent()
        const pageText = (content.items || []).map((it) => it.str || '').join(' ')
        chunks.push(pageText)
      }
      await doc.destroy()
      text = chunks.join('\n')
      pages = numPages
    } else if ((fileMeta.type || '').includes('word') || absPath.toLowerCase().endsWith('.docx')) {
      const result = await mammoth.extractRawText({ path: absPath })
      text = result.value || ''
    } else {
      return res.status(415).json({ message: 'Unsupported file type for parsing' })
    }

    const wordCount = computeWordCount(text)
    const checksum = sha256(text)

    // Write parsed text to disk under uploads/parsed/<rfpId>/<uuid>.txt
    const outDir = path.join(uploadsBaseDir, 'parsed', String(rfp._id))
    await fs.mkdir(outDir, { recursive: true })
    const outName = `${crypto.randomUUID()}.txt`
    const outPath = path.join(outDir, outName)
    await fs.writeFile(outPath, text, 'utf-8')

    const extractedPath = path.relative(uploadsBaseDir, outPath).replace(/\\/g, '/')

    // Update this file’s metadata
    await Rfp.updateOne(
      { _id: rfp._id, 'files.key': key },
      {
        $set: {
          'files.$.extractedPath': extractedPath,
          'files.$.textChecksum': checksum,
          'files.$.parsed': {
            status: 'succeeded',
            pages: pages || undefined,
            wordCount,
            updatedAt: new Date()
          }
        }
      }
    )

    return res.json({
      status: 'succeeded',
      pages: pages || undefined,
      wordCount,
      extractedPath
    })
  } catch (err) {
    // Optionally set parsed status failed on errors
    try {
      const rfp = await Rfp.findById(req.params.id)
      if (rfp) {
        const key = decodeURIComponent(req.params.key || '')
        await Rfp.updateOne(
          { _id: rfp._id, 'files.key': key },
          { $set: { 'files.$.parsed': { status: 'failed', error: err.message, updatedAt: new Date() } } }
        )
      }
    } catch (_) {}
    next(err)
  }
}