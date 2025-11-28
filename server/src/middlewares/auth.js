import jwt from 'jsonwebtoken'
import env from '../config/env.js'

export function requireAuth(req, res, next) {
  try {
    const header = req.headers.authorization || ''
    const token = header.startsWith('Bearer ') ? header.slice(7) : null
    if (!token) {
      return res.status(401).json({ message: 'Missing token' })
    }
    const payload = jwt.verify(token, env.JWT_SECRET)
    req.user = payload
    next()
  } catch (err) {
    return res.status(401).json({ message: 'Invalid or expired token' })
  }
}

export function requireRoles(...allowed) {
  return (req, res, next) => {
    const roles = req.user?.roles || []
    const ok = roles.some((r) => allowed.includes(r))
    if (!ok) {
      return res.status(403).json({ message: 'Forbidden' })
    }
    next()
  }
}