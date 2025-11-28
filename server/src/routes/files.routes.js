import { Router } from 'express'
import multer from 'multer'
import { requireAuth, requireRoles } from '../middlewares/auth.js'
import { uploadRfpFile, uploadExternalRfpFile, listRfpFiles, deleteRfpFile, getRfpFileSignedUrl,streamLocalFile } from '../controllers/files.controller.js'
import { parseRfpFile /* ...others... */ } from '../controllers/files.controller.js'

// memory storage is fine for moderate files; for huge files consider streaming
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 30 * 1024 * 1024 }, // 30MB
  fileFilter: (req, file, cb) => {
    const allowed = [
      'application/pdf',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/msword'
    ]
    if (!allowed.includes(file.mimetype)) {
      return cb(new Error('Unsupported file type'))
    }
    cb(null, true)
  }
})

const router = Router()

// list files for an RFP
router.get('/rfps/:id/files', requireAuth, listRfpFiles)

// upload a file to an RFP (internal users)
router.post('/rfps/:id/files', requireAuth, requireRoles('admin', 'manager', 'contributor'), upload.single('file'), uploadRfpFile)

// upload a file to an RFP as an external applicant (for published public RFPs)
router.post('/rfps/:id/files/external', requireAuth, requireRoles('applicant'), upload.single('file'), uploadExternalRfpFile)

// get a signed URL to download a file
router.get('/rfps/:id/files/:key/signed-url', requireAuth, getRfpFileSignedUrl)

// delete a file from an RFP (permissions enforced in controller)
router.delete('/rfps/:id/files/:key', requireAuth, deleteRfpFile)

// stream a local file securely (auth required)
router.get('/files/raw/:key', requireAuth, streamLocalFile)

// trigger parsing on-demand
router.post('/rfps/:id/files/:key/parse', requireAuth, parseRfpFile)
export default router