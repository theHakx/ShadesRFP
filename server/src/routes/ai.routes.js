import { Router } from 'express'
import { requireAuth } from '../middlewares/auth.js'
import { summarizeRfp, generateQuestions,generateCompliance } from '../controllers/ai.controller.js'

const router = Router()

router.post('/rfps/:id/ai/summarize', requireAuth, summarizeRfp)
router.post('/rfps/:id/ai/questions', requireAuth, generateQuestions)
router.post('/rfps/:id/ai/compliance', requireAuth, generateCompliance)

export default router
