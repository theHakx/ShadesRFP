import { Router } from "express";
import { requireAuth, requireRoles } from "../middlewares/auth.js";
import { listRfps,createRfp,getRfp,updateRfp,deleteRfp,listRfpNotes,addRfpNote,updateRfpNote,deleteRfpNote,getPublicRfp,applyPublicRfp,listPublicRfps,listMyApplications } from "../controllers/rfp.controller.js";

const router =  Router()

// Public access to a list of all published RFPs (limited fields)
router.get('/public', listPublicRfps)
// Public access to a single published RFP (limited fields)
router.get('/public/:id', getPublicRfp)
// Public apply endpoint for a published RFP (login as applicant required)
router.post('/public/:id/apply', requireAuth, requireRoles('applicant'), applyPublicRfp)

// Applicant-only endpoint to view their own submissions
router.get('/my/applications', requireAuth, requireRoles('applicant'), listMyApplications)

router.get('/',requireAuth,listRfps)
router.get('/:id',requireAuth,getRfp)

router.post('/',requireAuth,requireRoles('admin','manager','contributor'),createRfp)
router.put('/:id',requireAuth,updateRfp)
router.delete('/:id',requireAuth,requireRoles('admin'),deleteRfp)

// RFP internal notes
router.get('/:id/notes', requireAuth, listRfpNotes)
router.post('/:id/notes', requireAuth, addRfpNote)
router.patch('/:id/notes/:noteId', requireAuth, updateRfpNote)
router.delete('/:id/notes/:noteId', requireAuth, deleteRfpNote)

export default router