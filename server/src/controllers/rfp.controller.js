import Rfp from '../models/rfp.model.js'

export async function listRfps(req, res, next) {
  try {
    const roles = req.user.roles || []
    const isAdminOrManager = roles.includes('admin') || roles.includes('manager')

    const baseFilter = { orgId: req.user.orgId }

    let filter = baseFilter
    if (!isAdminOrManager) {
      // Contributors: only see RFPs they created or are assigned to
      filter = {
        ...baseFilter,
        $or: [
          { createdBy: req.user.sub },
          { assignees: req.user.sub },
        ],
      }
    }

    const rfps = await Rfp.find(filter)
      .sort({ createdAt: -1 })
      .populate('createdBy', 'name email')
      .populate('assignees', 'name email roles')

    res.json(rfps)
  } catch (error) {
    next(error)
  }
}

export async function createRfp(req,res,next) {
    try {
        const {title, buyer, dueAt, summary, category, department, estimatedBudget, location, public: publicConfig} = req.body

        if(!title){
            return res.status(400).json({message: 'Title is required'})
        }

        const doc = {
            orgId:req.user.orgId,
            createdBy:req.user.sub,
            assignees:[req.user.sub],
            title,
            buyer:buyer || '',
            dueAt: dueAt ? new Date(dueAt): undefined,
            summary: summary || '',
            category: category || '',
            department: department || '',
            estimatedBudget: typeof estimatedBudget === 'number' ? estimatedBudget : undefined,
            location: location || '',
        }

        if (publicConfig && typeof publicConfig === 'object') {
          doc.public = {}
          if (typeof publicConfig.isPublished !== 'undefined') {
            doc.public.isPublished = !!publicConfig.isPublished
          }
        }

        const rfp = await Rfp.create(doc)
        res.status(201).json(rfp)
    } catch (error) { next (error)}
}

export async function getRfp(req,res,next) {
    try {
        const rfp = await Rfp.findOne({ _id: req.params.id, orgId: req.user.orgId })
          .populate('createdBy', 'name email')
          .populate('assignees', 'name email roles')

        if(!rfp) {
            return res.status(404).json({message:'RFP not found'})
        }
        res.json(rfp)
    } catch (error) {
        next(error)
    }
}

export async function updateRfp(req,res,next) {
    try {
        const { title, buyer, dueAt, status, assignees, public: publicConfig } = req.body

        const rfp = await Rfp.findOne({ _id: req.params.id, orgId: req.user.orgId })

        if (!rfp) {
          return res.status(404).json({ message: 'Not found' })
        }

        const roles = req.user.roles || []
        const isAdminOrManager = roles.includes('admin') || roles.includes('manager')
        const isOwner = String(rfp.createdBy) === String(req.user.sub)
        const isAssignee = (rfp.assignees || []).some((id) => String(id) === String(req.user.sub))

        // Only admin/manager+owner/assignee can touch this RFP at all
        if (!isAdminOrManager && !isOwner && !isAssignee) {
          return res.status(403).json({ message: 'Not allowed to update this RFP' })
        }

        // Admin/manager can update everything in allowed fields.
        // Owner/assignees can only change status.
        if (typeof status !== 'undefined') {
          rfp.status = status
        }

        if (isAdminOrManager) {
          if (typeof title !== 'undefined') rfp.title = title
          if (typeof buyer !== 'undefined') rfp.buyer = buyer
          if (typeof dueAt !== 'undefined') rfp.dueAt = dueAt ? new Date(dueAt) : undefined
          if (Array.isArray(assignees)) rfp.assignees = assignees

          if (publicConfig && typeof publicConfig === 'object') {
            if (!rfp.public) rfp.public = {}
            if (typeof publicConfig.isPublished !== 'undefined') {
              rfp.public.isPublished = !!publicConfig.isPublished
            }
          }
        }

        await rfp.save()

        // Re-populate createdBy and assignees so the frontend can display owner and people names
        const populated = await Rfp.findById(rfp._id)
          .populate('createdBy', 'name email')
          .populate('assignees', 'name email roles')

        res.json(populated || rfp)
    } catch (error) {
        next(error)
    }
}

export async function deleteRfp(req,res,next) {
    try {
        const result = await Rfp.findOneAndDelete({
            _id: req.params.id,
            orgId:req.user.orgId
        })
        if (!result){
            return res.status(404).json({message: 'Not Found'})
        }
        return res.status(204).json({message: 'Proposal deleted'})
    } catch (error) {
        next(error)
    }
  
}

export async function listRfpNotes(req, res, next) {
  try {
    const rfp = await Rfp.findOne({ _id: req.params.id, orgId: req.user.orgId })
      .select('notes')
      .populate('notes.userId', 'name email roles')

    if (!rfp) {
      return res.status(404).json({ message: 'RFP not found' })
    }

    const notes = (rfp.notes || []).map((n) => ({
      _id: n._id,
      text: n.text,
      createdAt: n.createdAt,
      userId: n.userId && typeof n.userId === 'object' ? n.userId._id : n.userId,
      author: n.userId && typeof n.userId === 'object'
        ? { id: n.userId._id, name: n.userId.name, email: n.userId.email, roles: n.userId.roles || [] }
        : null,
    }))

    res.json({ notes })
  } catch (error) {
    next(error)
  }
}

export async function addRfpNote(req, res, next) {
  try {
    const { text } = req.body
    if (!text || !text.trim()) {
      return res.status(400).json({ message: 'Note text is required' })
    }

    const rfp = await Rfp.findOne({ _id: req.params.id, orgId: req.user.orgId })
    if (!rfp) {
      return res.status(404).json({ message: 'RFP not found' })
    }

    const note = {
      userId: req.user.sub,
      text: text.trim(),
      createdAt: new Date(),
    }

    rfp.notes.push(note)
    await rfp.save()

    await rfp.populate('notes.userId', 'name email roles')

    const notes = (rfp.notes || []).map((n) => ({
      _id: n._id,
      text: n.text,
      createdAt: n.createdAt,
      userId: n.userId && typeof n.userId === 'object' ? n.userId._id : n.userId,
      author: n.userId && typeof n.userId === 'object'
        ? { id: n.userId._id, name: n.userId.name, email: n.userId.email, roles: n.userId.roles || [] }
        : null,
    }))

    res.status(201).json({ notes })
  } catch (error) {
    next(error)
  }
}

export async function updateRfpNote(req, res, next) {
  try {
    const { text } = req.body
    if (!text || !text.trim()) {
      return res.status(400).json({ message: 'Note text is required' })
    }

    const rfp = await Rfp.findOne({ _id: req.params.id, orgId: req.user.orgId })
    if (!rfp) {
      return res.status(404).json({ message: 'RFP not found' })
    }

    const note = rfp.notes.id(req.params.noteId)
    if (!note) {
      return res.status(404).json({ message: 'Note not found' })
    }

    const isAuthor = String(note.userId) === String(req.user.sub)
    if (!isAuthor) {
      return res.status(403).json({ message: 'Only the author can edit this note' })
    }

    note.text = text.trim()
    await rfp.save()

    await rfp.populate('notes.userId', 'name email roles')

    const notes = (rfp.notes || []).map((n) => ({
      _id: n._id,
      text: n.text,
      createdAt: n.createdAt,
      userId: n.userId && typeof n.userId === 'object' ? n.userId._id : n.userId,
      author: n.userId && typeof n.userId === 'object'
        ? { id: n.userId._id, name: n.userId.name, email: n.userId.email, roles: n.userId.roles || [] }
        : null,
    }))

    res.json({ notes })
  } catch (error) {
    next(error)
  }
}

export async function deleteRfpNote(req, res, next) {
  try {
    const rfp = await Rfp.findOne({ _id: req.params.id, orgId: req.user.orgId })
    if (!rfp) {
      return res.status(404).json({ message: 'RFP not found' })
    }

    const note = rfp.notes.id(req.params.noteId)
    if (!note) {
      return res.status(404).json({ message: 'Note not found' })
    }

    const roles = req.user.roles || []
    const isAdminOrManager = roles.includes('admin') || roles.includes('manager')
    const isAuthor = String(note.userId) === String(req.user.sub)

    if (!isAuthor && !isAdminOrManager) {
      return res.status(403).json({ message: 'Not allowed to delete this note' })
    }

    note.deleteOne()
    await rfp.save()

    await rfp.populate('notes.userId', 'name email roles')

    const notes = (rfp.notes || []).map((n) => ({
      _id: n._id,
      text: n.text,
      createdAt: n.createdAt,
      userId: n.userId && typeof n.userId === 'object' ? n.userId._id : n.userId,
      author: n.userId && typeof n.userId === 'object'
        ? { id: n.userId._id, name: n.userId.name, email: n.userId.email, roles: n.userId.roles || [] }
        : null,
    }))

    res.json({ notes })
  } catch (error) {
    next(error)
  }
}

export async function getPublicRfp(req, res, next) {
  try {
    const rfp = await Rfp.findById(req.params.id).select(
      'title buyer status dueAt public summary category department estimatedBudget location complianceScore'
    )

    if (!rfp || !rfp.public?.isPublished) {
      return res.status(404).json({ message: 'RFP not found or not published' })
    }

    res.json(rfp)
  } catch (error) {
    next(error)
  }
}

export async function applyPublicRfp(req, res, next) {
  try {
    const { companyName, contactName, contactEmail, message } = req.body || {}

    if (!companyName || !companyName.trim()) {
      return res.status(400).json({ message: 'Company name is required' })
    }
    if (!contactEmail || !contactEmail.trim()) {
      return res.status(400).json({ message: 'Contact email is required' })
    }

    const rfp = await Rfp.findById(req.params.id)

    if (!rfp || !rfp.public?.isPublished) {
      return res.status(404).json({ message: 'RFP not found or not published' })
    }

    rfp.externalApplications = rfp.externalApplications || []
    rfp.externalApplications.push({
      userId: req.user?.sub,
      companyName: companyName.trim(),
      contactName: contactName?.trim() || '',
      contactEmail: contactEmail.trim(),
      message: message?.trim() || '',
    })

    await rfp.save()

    return res.status(201).json({ message: 'Application received' })
  } catch (error) {
    next(error)
  }
}

// Public list of all published RFPs (limited fields, no org restriction so applicants can see Shades RFPs)
export async function listPublicRfps(req, res, next) {
  try {
    const rfps = await Rfp.find({ 'public.isPublished': true })
      .select('title buyer status dueAt public')
      .sort({ createdAt: -1 })

    res.json(rfps)
  } catch (error) {
    next(error)
  }
}

// Authenticated applicant endpoint to list their own submissions
export async function listMyApplications(req, res, next) {
  try {
    const userId = req.user.sub

    const rfps = await Rfp.find({ 'externalApplications.userId': userId })
      .select('title buyer status dueAt externalApplications public')
      .sort({ createdAt: -1 })

    const items = []

    rfps.forEach((rfp) => {
      (rfp.externalApplications || []).forEach((app) => {
        if (String(app.userId) === String(userId)) {
          items.push({
            rfpId: rfp._id,
            rfpTitle: rfp.title,
            rfpBuyer: rfp.buyer,
            rfpStatus: rfp.status,
            applicationId: app._id,
            companyName: app.companyName,
            contactName: app.contactName,
            contactEmail: app.contactEmail,
            message: app.message,
            createdAt: app.createdAt,
          })
        }
      })
    })

    res.json({ applications: items })
  } catch (error) {
    next(error)
  }
}