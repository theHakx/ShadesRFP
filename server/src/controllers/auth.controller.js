import bcrypt from 'bcrypt'
import jwt from 'jsonwebtoken'
import env from '../config/env.js'
import User from '../models/user.model.js'
import Org from '../models/org.model.js'

function signAccessToken(user) {
  return jwt.sign(
    {
      sub: user._id.toString(),
      orgId: user.orgId.toString(),
      roles: user.roles,
      name: user.name,
      email: user.email,
    },
    env.JWT_SECRET,
    { expiresIn: env.JWT_EXPIRES }
  )
}

export async function register(req, res, next) {
  try {
    const { orgName, name, email, password } = req.body
    if (!orgName || !name || !email || !password) {
      return res.status(400).json({ message: 'orgName, name, email, password are required' })
    }

    const exists = await User.findOne({ email })
    if (exists) {
      return res.status(409).json({ message: 'Email already exists' })
    }

    const org = await Org.create({ name: orgName })
    const passwordHash = await bcrypt.hash(password, 10)

    const user = await User.create({
      name,
      email,
      passwordHash,
      orgId: org._id,
      roles: ['admin'], // creator is admin
    })

    const token = signAccessToken(user)
    return res.status(201).json({
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        roles: user.roles,
        orgId: user.orgId,
      },
      token,
    })
  } catch (err) {
    next(err)
  }
}

export async function registerApplicant(req, res, next) {
  try {
    const { companyName, name, email, password } = req.body || {}
    if (!companyName || !name || !email || !password) {
      return res.status(400).json({ message: 'companyName, name, email, password are required' })
    }

    const exists = await User.findOne({ email })
    if (exists) {
      return res.status(409).json({ message: 'Email already exists' })
    }

    const org = await Org.create({ name: companyName })
    const passwordHash = await bcrypt.hash(password, 10)

    const user = await User.create({
      name,
      email,
      passwordHash,
      orgId: org._id,
      roles: ['applicant'],
    })

    const token = signAccessToken(user)
    return res.status(201).json({
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        roles: user.roles,
        orgId: user.orgId,
      },
      token,
    })
  } catch (err) {
    next(err)
  }
}

export async function login(req, res, next) {
  try {
    const { email, password } = req.body
    if (!email || !password) {
      return res.status(400).json({ message: 'email and password required' })
    }

    const user = await User.findOne({ email })
    if (!user) return res.status(401).json({ message: 'Invalid credentials' })

    const ok = await bcrypt.compare(password, user.passwordHash)
    if (!ok) return res.status(401).json({ message: 'Invalid credentials' })

    if (user.status === 'disabled') {
      return res.status(403).json({ message: 'Account disabled. Contact your admin.' })
    }

    const token = signAccessToken(user)
    return res.json({
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        roles: user.roles,
        orgId: user.orgId,
      },
      token,
    })
  } catch (err) {
    next(err)
  }
}

export async function me(req, res, next) {
  try {
    return res.json({ user: req.user })
  } catch (err) {
    next(err)
  }
}

export async function updateMe(req, res, next) {
  try {
    const { name } = req.body || {}
    if (!name || !String(name).trim()) {
      return res.status(400).json({ message: 'name is required' })
    }

    const user = await User.findById(req.user.sub)
    if (!user) return res.status(404).json({ message: 'User not found' })

    if (String(user.orgId) !== String(req.user.orgId)) {
      return res.status(403).json({ message: 'Forbidden' })
    }

    user.name = String(name).trim()
    await user.save()

    return res.json({
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        roles: user.roles,
        orgId: user.orgId,
      },
    })
  } catch (err) {
    next(err)
  }
}

export async function changePassword(req, res, next) {
  try {
    const { currentPassword, newPassword } = req.body || {}
    if (!currentPassword || !newPassword) {
      return res.status(400).json({ message: 'currentPassword and newPassword are required' })
    }
    if (String(newPassword).length < 6) {
      return res.status(400).json({ message: 'newPassword must be at least 6 characters' })
    }

    const user = await User.findById(req.user.sub)
    if (!user) return res.status(404).json({ message: 'User not found' })

    if (String(user.orgId) !== String(req.user.orgId)) {
      return res.status(403).json({ message: 'Forbidden' })
    }

    const ok = await bcrypt.compare(currentPassword, user.passwordHash)
    if (!ok) {
      return res.status(401).json({ message: 'Current password is incorrect' })
    }

    user.passwordHash = await bcrypt.hash(newPassword, 10)
    await user.save()

    return res.json({ message: 'Password updated' })
  } catch (err) {
    next(err)
  }
}