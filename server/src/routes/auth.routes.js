import { Router } from 'express'
import { register, registerApplicant, login, me, updateMe, changePassword } from '../controllers/auth.controller.js'
import { getApplicantProfile, updateApplicantProfile } from '../controllers/applicant.controller.js'
import { requireAuth } from '../middlewares/auth.js'

const router = Router()

router.post('/register', register)
router.post('/register-applicant', registerApplicant)
router.post('/login', login)
router.get('/me', requireAuth, me)
router.put('/me', requireAuth, updateMe)
router.post('/change-password', requireAuth, changePassword)

// Applicant profile (for applicant or any user tied to an org)
router.get('/applicant/profile', requireAuth, getApplicantProfile)
router.put('/applicant/profile', requireAuth, updateApplicantProfile)

export default router
