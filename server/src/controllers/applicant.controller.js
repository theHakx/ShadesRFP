import Org from '../models/org.model.js'
import User from '../models/user.model.js'

export async function getApplicantProfile(req, res, next) {
  try {
    const user = await User.findById(req.user.sub)
    if (!user) return res.status(404).json({ message: 'User not found' })

    const org = await Org.findById(user.orgId)
    if (!org) return res.status(404).json({ message: 'Company not found' })

    const company = {
      id: org._id,
      name: org.name,
      about: org.settings?.about || '',
      website: org.settings?.website || '',
    }

    return res.json({
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        roles: user.roles,
        orgId: user.orgId,
      },
      company,
    })
  } catch (err) {
    next(err)
  }
}

export async function updateApplicantProfile(req, res, next) {
  try {
    const { name, companyName, about, website } = req.body || {}

    const user = await User.findById(req.user.sub)
    if (!user) return res.status(404).json({ message: 'User not found' })

    const org = await Org.findById(user.orgId)
    if (!org) return res.status(404).json({ message: 'Company not found' })

    if (name && String(name).trim()) {
      user.name = String(name).trim()
    }

    if (companyName && String(companyName).trim()) {
      org.name = String(companyName).trim()
    }

    const nextSettings = { ...(org.settings || {}) }
    if (typeof about !== 'undefined') nextSettings.about = about
    if (typeof website !== 'undefined') nextSettings.website = website
    org.settings = nextSettings

    await user.save()
    await org.save()

    return res.json({
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        roles: user.roles,
        orgId: user.orgId,
      },
      company: {
        id: org._id,
        name: org.name,
        about: org.settings?.about || '',
        website: org.settings?.website || '',
      },
    })
  } catch (err) {
    next(err)
  }
}
