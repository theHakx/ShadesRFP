import { Router } from 'express'
import { requireAuth, requireRoles } from '../middlewares/auth.js'
import { createUser, listOrgUsers, updateUserRoles, updateUserStatus, deleteUser } from '../controllers/users.controller.js'

const router = Router()

// Admin can view users in their org
router.get('/users', requireAuth, requireRoles('admin'), listOrgUsers)

// Admin can create a new user in their org (simple flow)
router.post('/users', requireAuth, requireRoles('admin'), createUser)

// Admin can change roles of users in the same org
router.patch('/users/:id/roles', requireAuth, requireRoles('admin'), updateUserRoles)

// Admin can enable/disable users in their org
router.patch('/users/:id/status', requireAuth, requireRoles('admin'), updateUserStatus)

// Admin can hard-delete a user in their org
router.delete('/users/:id', requireAuth, requireRoles('admin'), deleteUser)

export default router
