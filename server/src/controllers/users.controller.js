import mongoose from 'mongoose'
import bcrypt from 'bcrypt'
import User from '../models/user.model.js'

const ALLOWED_ROLES = ['admin', 'manager', 'contributor']

export async function listOrgUsers(req, res, next) {
  try {
    const users = await User.find({ orgId: req.user.orgId })
      .select('_id name email roles orgId status createdAt updatedAt')
      .sort({ createdAt: -1 })

    return res.json({
      users: users.map((u) => ({
        id: u._id,
        name: u.name,
        email: u.email,
        roles: u.roles,
        orgId: u.orgId,
        status: u.status,
        createdAt: u.createdAt,
        updatedAt: u.updatedAt,
      })),
    })
  } catch (err) {
    next(err)
  }
}

export async function updateUserRoles(req, res, next) {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: 'Invalid user id' })
    }
    const { roles } = req.body || {}
    if (!Array.isArray(roles) || roles.length === 0) {
      return res.status(400).json({ message: 'roles (non-empty array) is required' })
    }
    const unique = Array.from(new Set(roles.map(r => String(r).toLowerCase())))
    const invalid = unique.filter(r => !ALLOWED_ROLES.includes(r))
    if (invalid.length) {
      return res.status(400).json({ message: `Invalid roles: ${invalid.join(', ')}` })
    }

    const target = await User.findById(req.params.id)
    if (!target) return res.status(404).json({ message: 'User not found' })

    // Enforce same org
    if (String(target.orgId) !== String(req.user.orgId)) {
      return res.status(403).json({ message: 'Forbidden: different organization' })
    }

    // Prevent removing your own last admin
    const actingUserId = String(req.user.sub)
    const isSelf = String(target._id) === actingUserId
    if (isSelf && !unique.includes('admin')) {
      // Make sure there is at least another admin in org
      const otherAdmin = await User.findOne({ _id: { $ne: target._id }, orgId: target.orgId, roles: { $in: ['admin'] } })
      if (!otherAdmin) {
        return res.status(400).json({ message: 'Cannot remove your own admin role as the last org admin' })
      }
    }

    target.roles = unique
    await target.save()

    return res.json({
      user: {
        id: target._id,
        name: target.name,
        email: target.email,
        roles: target.roles,
        orgId: target.orgId,
        status: target.status,
      }
    })
  } catch (err) {
    next(err)
  }
}

export async function updateUserStatus(req, res, next) {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: 'Invalid user id' })
    }
    const { status } = req.body || {}
    if (!['active', 'disabled'].includes(status)) {
      return res.status(400).json({ message: 'status must be "active" or "disabled"' })
    }

    const target = await User.findById(req.params.id)
    if (!target) return res.status(404).json({ message: 'User not found' })

    if (String(target.orgId) !== String(req.user.orgId)) {
      return res.status(403).json({ message: 'Forbidden: different organization' })
    }

    target.status = status
    await target.save()

    return res.json({
      user: {
        id: target._id,
        name: target.name,
        email: target.email,
        roles: target.roles,
        orgId: target.orgId,
        status: target.status,
      },
    })
  } catch (err) {
    next(err)
  }
}

export async function deleteUser(req, res, next) {
  try {
    const { id } = req.params

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Invalid user id' })
    }

    const target = await User.findById(id)
    if (!target) {
      return res.status(404).json({ message: 'User not found' })
    }

    // Enforce same org
    if (String(target.orgId) !== String(req.user.orgId)) {
      return res.status(403).json({ message: 'Forbidden: different organization' })
    }

    // Do not allow deleting yourself via this endpoint
    if (String(target._id) === String(req.user.sub)) {
      return res.status(400).json({ message: 'You cannot delete your own account from here' })
    }

    await target.deleteOne()

    return res.status(204).send()
  } catch (err) {
    next(err)
  }
}

export async function createUser(req, res, next) {
  try {
    const { name, email, password, roles } = req.body || {}
    if (!name || !email || !password) {
      return res.status(400).json({ message: 'name, email, and password are required' })
    }

    const roleList = Array.isArray(roles) && roles.length ? roles : ['contributor']
    const uniqueRoles = Array.from(new Set(roleList.map((r) => String(r).toLowerCase())))
    const invalid = uniqueRoles.filter((r) => !ALLOWED_ROLES.includes(r))
    if (invalid.length) {
      return res.status(400).json({ message: `Invalid roles: ${invalid.join(', ')}` })
    }

    const existing = await User.findOne({ email: String(email).toLowerCase() })
    if (existing) {
      return res.status(400).json({ message: 'User with that email already exists' })
    }

    const passwordHash = await bcrypt.hash(password, 10)

    const user = await User.create({
      name,
      email: String(email).toLowerCase(),
      passwordHash,
      roles: uniqueRoles,
      orgId: req.user.orgId,
    })

    return res.status(201).json({
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        roles: user.roles,
        orgId: user.orgId,
        status: user.status,
      },
    })
  } catch (err) {
    next(err)
  }
}
