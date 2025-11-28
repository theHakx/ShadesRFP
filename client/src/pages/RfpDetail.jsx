import { useEffect, useMemo, useState } from 'react'

import { useParams } from 'react-router-dom'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { ConfirmDialog } from '@/components/ui/confirm-dialog'

import { api } from '@/lib/api'
import { useAuth } from '@/contexts/AuthContext'
import { fetchOrgUsers } from '@/features/admin/api'

import {
  complianceRfp,
  fetchRfp,
  parseRfpFile,
  questionsRfp,
  summarizeRfp,
  uploadRfpFile,
  deleteRfpFile,
  updateRfpStatus,
  fetchRfpNotes,
  addRfpNote,
  updateRfpNote,
  deleteRfpNote,
  updateRfp,
} from '@/features/rfp/api'

export default function RfpDetail() {
  const { id } = useParams()
  const { user } = useAuth()

  const [rfp, setRfp] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [uploading, setUploading] = useState(false)
  const [parsingKey, setParsingKey] = useState('')
  const [parseMessage, setParseMessage] = useState('')

  const [aiFileKey, setAiFileKey] = useState('')
  const [aiLoading, setAiLoading] = useState(false)
  const [aiLoadingType, setAiLoadingType] = useState('') // 'summary' | 'questions' | 'compliance'

  const [aiError, setAiError] = useState('')
  const [summary, setSummary] = useState(null)
  const [questions, setQuestions] = useState([])
  const [compliance, setCompliance] = useState(null)
  const [lastAiAction, setLastAiAction] = useState('') // 'summary' | 'questions' | 'compliance'

  const [statusSaving, setStatusSaving] = useState(false)
  const [statusError, setStatusError] = useState('')

  const [notes, setNotes] = useState([])
  const [notesLoading, setNotesLoading] = useState(false)
  const [notesError, setNotesError] = useState('')
  const [newNote, setNewNote] = useState('')
  const [noteSubmitting, setNoteSubmitting] = useState(false)
  const [editingNoteId, setEditingNoteId] = useState('')
  const [editingText, setEditingText] = useState('')
  const [noteUpdating, setNoteUpdating] = useState(false)
  const [deleteTargetId, setDeleteTargetId] = useState('')
  const [fileDeleteKey, setFileDeleteKey] = useState('')

  const [orgUsers, setOrgUsers] = useState([])
  const [orgUsersLoading, setOrgUsersLoading] = useState(false)
  const [orgUsersError, setOrgUsersError] = useState('')
  const [activeTab, setActiveTab] = useState('files')

  const [selectedApplicationId, setSelectedApplicationId] = useState('')

  const people = useMemo(() => {
    const byId = new Map()

    // from notes
    for (const note of notes || []) {
      const id = note.author?.id || note.userId
      if (!id) continue
      if (!byId.has(id)) {
        const roles = Array.isArray(note.author?.roles) ? note.author.roles : []
        const primaryRole = roles[0] || ''
        byId.set(id, {
          id: String(id),
          name: note.author?.name || 'Team member',
          email: note.author?.email || '',
          role: primaryRole,
        })
      }
    }

    // from assignees (use populated assignee objects when available)
    if (Array.isArray(rfp?.assignees)) {
      for (const rawId of rfp.assignees) {
        const id =
          rawId && typeof rawId === 'object'
            ? String(rawId._id || rawId.id)
            : String(rawId)
        if (byId.has(id)) continue

        const fromAssignee = rawId && typeof rawId === 'object' ? rawId : null
        const fromOrg =
          fromAssignee || (orgUsers || []).find((u) => String(u.id || u._id) === id)
        const roles = Array.isArray(fromOrg?.roles) ? fromOrg.roles : []
        const primaryRole = roles[0] || ''

        byId.set(id, {
          id,
          name: fromOrg?.name || fromOrg?.email || 'Team member',
          email: fromOrg?.email || '',
          role: primaryRole,
        })
      }
    }

    return Array.from(byId.values())
  }, [notes, rfp, orgUsers])

  const peopleCount = people.length

  const isOwner = !!(
    user &&
    rfp?.createdBy &&
    String(
      typeof rfp.createdBy === 'object' ? rfp.createdBy._id : rfp.createdBy
    ) === String(user._id)
  )

  const isAssignee = user && rfp && Array.isArray(rfp.assignees) && rfp.assignees.some((u) => String(u) === String(user._id))
  const isAdminOrManager = user && (user.roles?.includes('admin') || user.roles?.includes('manager'))

  useEffect(() => {
    let mounted = true
    setLoading(true)
    setError('')
    fetchRfp(id)
      .then((data) => {
        if (!mounted) return
        setRfp(data)
      })
      .catch((e) => {
        if (!mounted) return
        setError(e?.response?.data?.message || 'Failed to load RFP')
      })
      .finally(() => {
        if (!mounted) return
        setLoading(false)
      })
    return () => {
      mounted = false
    }
  }, [id])

  useEffect(() => {
    let mounted = true
    setNotesLoading(true)
    setNotesError('')
    fetchRfpNotes(id)
      .then((data) => {
        if (!mounted) return
        setNotes(data.notes || [])
      })
      .catch((e) => {
        if (!mounted) return
        setNotesError(e?.response?.data?.message || 'Failed to load notes')
      })
      .finally(() => {
        if (!mounted) return
        setNotesLoading(false)
      })
    return () => {
      mounted = false
    }
  }, [id])

  useEffect(() => {
    if (!isAdminOrManager) return
    let mounted = true
    setOrgUsersLoading(true)
    setOrgUsersError('')
    fetchOrgUsers()
      .then((list) => {
        if (!mounted) return
        setOrgUsers(list)
      })
      .catch((e) => {
        if (!mounted) return
        setOrgUsersError(e?.response?.data?.message || 'Failed to load team members')
      })
      .finally(() => {
        if (!mounted) return
        setOrgUsersLoading(false)
      })
    return () => {
      mounted = false
    }
  }, [isAdminOrManager])

  const externalApplications = useMemo(
    () =>
      rfp?.externalApplications && Array.isArray(rfp.externalApplications)
        ? rfp.externalApplications
        : [],
    [rfp]
  )

  const selectedApplication = useMemo(
    () => {
      if (!selectedApplicationId) return null
      return (
        externalApplications.find(
          (app) => String(app._id || '') === String(selectedApplicationId)
        ) || null
      )
    },
    [externalApplications, selectedApplicationId]
  )

  useEffect(() => {
    if (!externalApplications.length) {
      setSelectedApplicationId('')
      return
    }
    setSelectedApplicationId((prev) => {
      if (prev) return prev
      const first = externalApplications[0]
      return first && first._id ? String(first._id) : ''
    })
  }, [externalApplications])

  const files = useMemo(() => rfp?.files || [], [rfp])

  const companyFiles = useMemo(() => {
    if (!selectedApplication || !selectedApplication.userId) return []
    return files.filter(
      (f) =>
        f.source === 'external' &&
        f.uploadedBy &&
        String(f.uploadedBy) === String(selectedApplication.userId)
    )
  }, [files, selectedApplication])

  const companyComplianceScore = useMemo(() => {
    if (!selectedApplication || !selectedApplication.userId) return null
    const scores = companyFiles
      .map((f) => (f.aiCompliance && typeof f.aiCompliance.score === 'number' ? f.aiCompliance.score : null))
      .filter((s) => s !== null)
    if (!scores.length) return null
    return scores[scores.length - 1]
  }, [companyFiles, selectedApplication])

  const parsedFiles = useMemo(() => {
    const base = files.filter(
      (f) => f.parsed?.status === 'succeeded' || f.extractedPath
    )
    if (isAdminOrManager && selectedApplication && selectedApplication.userId) {
      return base.filter(
        (f) =>
          f.source === 'external' &&
          f.uploadedBy &&
          String(f.uploadedBy) === String(selectedApplication.userId)
      )
    }
    return base
  }, [files, isAdminOrManager, selectedApplication])

  useEffect(() => {
    if (!isAdminOrManager) return
    // When switching between external companies, reset AI + parsing UI state
    setAiFileKey('')
    setSummary(null)
    setQuestions([])
    setCompliance(null)
    setLastAiAction('')
    setAiError('')
    setParseMessage('')
    setParsingKey('')
  }, [selectedApplicationId, isAdminOrManager])

  useEffect(() => {
    if (!aiFileKey && parsedFiles.length > 0) {
      setAiFileKey(parsedFiles[0].key)
    }
  }, [parsedFiles, aiFileKey])

  useEffect(() => {
    if (!aiFileKey) return
    const current = files.find((f) => f.key === aiFileKey)
    if (!current) return
    if (current.aiSummary) setSummary(current.aiSummary)
    if (current.aiQuestions) setQuestions(current.aiQuestions.questions || [])
    if (current.aiCompliance) {
      setCompliance(current.aiCompliance)
      // keep overview in sync with latest compliance score
      if (typeof current.aiCompliance.score === 'number') {
        setRfp((prev) => (prev ? { ...prev, complianceScore: current.aiCompliance.score } : prev))
      }
    }
  }, [aiFileKey, files])

  const handleStatusChange = async (event) => {
    const next = event.target.value
    if (!rfp) return
    try {
      setStatusSaving(true)
      setStatusError('')
      const updated = await updateRfpStatus(id, next)
      setRfp(updated)
    } catch (e) {
      console.error(e)
      setStatusError(e?.response?.data?.message || 'Failed to update status')
    } finally {
      setStatusSaving(false)
    }
  }

  const handleFileUpload = async (event) => {
    const file = event.target.files?.[0]
    if (!file) return
    try {
      setUploading(true)
      const meta = await uploadRfpFile(id, file)
      setRfp((prev) => {
        if (!prev) return prev
        const nextFiles = [...(prev.files || []), meta]
        return { ...prev, files: nextFiles }
      })
    } catch (e) {
      console.error(e)
      alert(e?.response?.data?.message || 'Failed to upload file')
    } finally {
      setUploading(false)
      // reset input so same file can be chosen again if needed
      event.target.value = ''
    }
  }

  const handleParse = async (key) => {
    try {
      setParsingKey(key)
      setParseMessage('')
      const result = await parseRfpFile(id, key)
      setRfp((prev) => {
        if (!prev) return prev
        const nextFiles = (prev.files || []).map((f) => {
          if (f.key !== key) return f
          return {
            ...f,
            extractedPath: result.extractedPath || f.extractedPath,
            parsed: {
              ...(f.parsed || {}),
              status: result.status || 'succeeded',
              pages: result.pages ?? f.parsed?.pages,
              wordCount: result.wordCount ?? f.parsed?.wordCount,
            },
          }
        })
        return { ...prev, files: nextFiles }
      })
      setParseMessage('Parsing succeeded')
    } catch (e) {
      console.error(e)
      alert(e?.response?.data?.message || 'Failed to parse file')
    } finally {
      setParsingKey('')
    }
  }

  const handleView = async (key, name) => {
    try {
      const res = await api.get(`/files/raw/${encodeURIComponent(key)}`, {
        responseType: 'blob',
      })
      const blobUrl = URL.createObjectURL(res.data)
      const win = window.open(blobUrl, '_blank')
      if (!win) {
        alert('Popup blocked. Please allow popups for this site to view files.')
      }
    } catch (e) {
      console.error(e)
      alert(e?.response?.data?.message || 'Failed to open file')
    }
  }

  const handleConfirmDeleteFile = async () => {
    if (!fileDeleteKey) return
    try {
      await deleteRfpFile(id, fileDeleteKey)
      setRfp((prev) => {
        if (!prev) return prev
        const nextFiles = (prev.files || []).filter((f) => f.key !== fileDeleteKey)
        return { ...prev, files: nextFiles }
      })
      setFileDeleteKey('')
    } catch (e) {
      console.error(e)
      alert(e?.response?.data?.message || 'Failed to delete file')
    }
  }

  const runAi = async (type) => {
    if (!aiFileKey) {
      setAiError('Select a parsed file first')
      return
    }
    setAiLoading(true)
    setAiLoadingType(type)
    setAiError('')
    setLastAiAction(type)

    try {
      if (type === 'summary') {
        const data = await summarizeRfp(id, aiFileKey)
        setSummary(data)
      } else if (type === 'questions') {
        const data = await questionsRfp(id, aiFileKey)
        setQuestions(data.questions || [])
      } else if (type === 'compliance') {
        const data = await complianceRfp(id, aiFileKey)
        setCompliance(data)
        if (typeof data.score === 'number') {
          setRfp((prev) => (prev ? { ...prev, complianceScore: data.score } : prev))
        }
      }
    } catch (e) {
      console.error(e)
      setAiError(e?.response?.data?.message || 'AI request failed')
    } finally {
      setAiLoading(false)
      setAiLoadingType('')
    }
  }

  const handleAddNote = async (event) => {
    event.preventDefault()
    if (!newNote.trim()) return
    try {
      setNoteSubmitting(true)
      setNotesError('')
      const data = await addRfpNote(id, newNote.trim())
      setNotes(data.notes || [])
      setNewNote('')
    } catch (e) {
      console.error(e)
      setNotesError(e?.response?.data?.message || 'Failed to add note')
    } finally {
      setNoteSubmitting(false)
    }
  }

  const handleStartEditNote = (note) => {
    setEditingNoteId(note._id)
    setEditingText(note.text || '')
  }

  const handleCancelEditNote = () => {
    setEditingNoteId('')
    setEditingText('')
  }

  const handleUpdateNote = async (event) => {
    event.preventDefault()
    if (!editingNoteId || !editingText.trim()) return
    try {
      setNoteUpdating(true)
      setNotesError('')
      const data = await updateRfpNote(id, editingNoteId, editingText.trim())
      setNotes(data.notes || [])
      setEditingNoteId('')
      setEditingText('')
    } catch (e) {
      console.error(e)
      setNotesError(e?.response?.data?.message || 'Failed to update note')
    } finally {
      setNoteUpdating(false)
    }
  }

  const handleDeleteNote = async () => {
    if (!deleteTargetId) return
    try {
      setNoteUpdating(true)
      setNotesError('')
      const data = await deleteRfpNote(id, deleteTargetId)
      setNotes(data.notes || [])
      if (editingNoteId === deleteTargetId) {
        setEditingNoteId('')
        setEditingText('')
      }
      setDeleteTargetId('')
    } catch (e) {
      console.error(e)
      setNotesError(e?.response?.data?.message || 'Failed to delete note')
    } finally {
      setNoteUpdating(false)
    }
  }

  if (loading) {
    return (
      <div className="w-full px-4 sm:px-6 lg:px-8 py-8">
        <p className="text-muted-foreground">Loading RFP…</p>
      </div>
    )
  }

  if (error || !rfp) {
    return (
      <div className="w-full px-4 sm:px-6 lg:px-8 py-8">
        <p className="text-destructive">{error || 'RFP not found'}</p>
      </div>
    )
  }

  return (
    <div className="w-full px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 mb-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold text-foreground break-words">
            {rfp.title || 'Untitled RFP'}
          </h1>
          <div className="flex flex-wrap gap-2 items-center text-xs text-muted-foreground">
            <span>Buyer: {rfp.buyer || 'Unknown buyer'}</span>
            <span className="inline-flex items-center gap-1">
              <span className="w-1 h-1 rounded-full bg-muted-foreground" />
              <span>{rfp.public?.isPublished ? 'Public' : 'Internal'}</span>
            </span>
            {typeof rfp.externalApplications?.length === 'number' && rfp.externalApplications.length > 0 && (
              <span className="inline-flex items-center gap-1">
                <span className="w-1 h-1 rounded-full bg-muted-foreground" />
                <span>{rfp.externalApplications.length} external application{rfp.externalApplications.length === 1 ? '' : 's'}</span>
              </span>
            )}
          </div>
          {(rfp.summary || rfp.category || rfp.department || rfp.location || typeof rfp.estimatedBudget === 'number') && (
            <div className="mt-1 space-y-0.5 text-xs text-muted-foreground">
              {rfp.summary && <p>{rfp.summary}</p>}
              <div className="flex flex-wrap gap-2">
                {rfp.category && <span>Category: {rfp.category}</span>}
                {rfp.department && <span>Department: {rfp.department}</span>}
                {rfp.location && <span>Location: {rfp.location}</span>}
                {typeof rfp.estimatedBudget === 'number' && (
                  <span>Budget: {rfp.estimatedBudget.toLocaleString()}</span>
                )}
              </div>
            </div>
          )}
        </div>
        <div className="flex flex-col items-start sm:items-end gap-2 text-sm">
          <div className="flex flex-wrap gap-2 items-center">
            <span className="text-xs text-muted-foreground">Status</span>
            <select
              value={rfp.status || 'draft'}
              onChange={handleStatusChange}
              disabled={statusSaving}
              className="bg-violet-950/60 border border-violet-700 rounded-md px-2 py-1 text-xs text-violet-50 cursor-pointer"
            >
              <option value="draft">Draft</option>
              <option value="published">Published</option>
              <option value="evaluation">Evaluation</option>
              <option value="closed">Closed</option>
              <option value="awarded">Awarded</option>
            </select>
          </div>
          {statusError && (
            <p className="text-xs text-destructive max-w-xs text-right">{statusError}</p>
          )}
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="mt-4">
        <TabsList>
          <TabsTrigger value="overview" className="cursor-pointer">Overview</TabsTrigger>
          <TabsTrigger value="files" className="cursor-pointer">Files</TabsTrigger>
          {isAdminOrManager && externalApplications.length > 0 && (
            <TabsTrigger value="applications" className="cursor-pointer">
              Applications ({externalApplications.length})
            </TabsTrigger>
          )}
          <TabsTrigger value="ai" className="cursor-pointer">AI</TabsTrigger>
          <TabsTrigger value="notes" className="cursor-pointer">Notes</TabsTrigger>
          <TabsTrigger value="people" className="cursor-pointer">
            People{peopleCount > 0 ? ` (${peopleCount})` : ''}
          </TabsTrigger>
          {isAdminOrManager && selectedApplication && (
            <div className="ml-2 px-2 py-1 rounded-md border border-border text-[11px] text-muted-foreground bg-background/60 max-w-[220px] truncate">
              Company: {selectedApplication.companyName || 'Selected applicant'}
            </div>
          )}
        </TabsList>

        <TabsContent value="overview" className="mt-4 space-y-4">
          {isAdminOrManager && selectedApplication && (
            <p className="text-[11px] text-muted-foreground mb-1">
              Viewing overview in context of{' '}
              <span className="font-medium text-foreground">
                {selectedApplication.companyName || 'selected applicant'}
              </span>
            </p>
          )}
          <Card className="p-4 bg-card border-border">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 text-sm">
              <div>
                <p className="text-xs text-muted-foreground">Buyer</p>
                <p className="text-foreground">{rfp.buyer || 'Unknown buyer'}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Owner</p>
                <p className="text-foreground">
                  {rfp.createdBy?.name || rfp.createdBy?.email || 'Team member'}
                </p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Status</p>
                <p
                  className={(() => {
                    const s = (rfp.status || 'draft').toLowerCase()
                    if (s === 'awarded') return 'text-emerald-400 capitalize'
                    if (s === 'closed') return 'text-red-400 capitalize'
                    if (s === 'published') return 'text-amber-400 capitalize'
                    if (s === 'evaluation') return 'text-sky-400 capitalize'
                    if (s === 'draft') return 'text-muted-foreground capitalize'
                    return 'text-muted-foreground capitalize'
                  })()}
                >
                  {rfp.status || 'draft'}
                </p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Due date</p>
                <p className="text-foreground">
                  {rfp.dueAt ? new Date(rfp.dueAt).toLocaleDateString() : 'Not set'}
                </p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Files</p>
                <p className="text-foreground">{files.length} file{files.length === 1 ? '' : 's'}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Parsed files</p>
                <p className="text-foreground">{parsedFiles.length}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Compliance score</p>
                <p className="text-foreground">
                  {typeof companyComplianceScore === 'number'
                    ? `${companyComplianceScore}%`
                    : typeof rfp.complianceScore === 'number'
                      ? `${rfp.complianceScore}%`
                      : 'Not evaluated'}
                </p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Notes</p>
                <p className="text-foreground">{notes.length}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Assigned</p>
                <p className="text-foreground">
                  {Array.isArray(rfp.assignees) && rfp.assignees.length > 0
                    ? `${rfp.assignees.length} team member${rfp.assignees.length === 1 ? '' : 's'}`
                    : 'None'}
                </p>
              </div>
            </div>
          </Card>
          <Card className="p-4 bg-card border-border text-xs text-muted-foreground">
            <p>
              Created{' '}
              {rfp.createdAt ? new Date(rfp.createdAt).toLocaleString() : 'N/A'}
              {rfp.updatedAt && (
                <>
                  {' '}· Last updated {new Date(rfp.updatedAt).toLocaleString()}
                </>
              )}
            </p>
            {(isOwner || isAssignee) && (
              <p className="mt-1 text-[11px] text-violet-300">
                Assigned to you
              </p>
            )}
          </Card>
        </TabsContent>

        {isAdminOrManager && externalApplications.length > 0 && (
          <TabsContent value="applications" className="mt-4 space-y-4">
            <Card className="p-4 bg-card border-border">
              <div className="flex flex-col lg:flex-row gap-4">
                <div className="w-full lg:w-1/2 space-y-2">
                  <h2 className="font-medium text-sm">External applications</h2>
                  <p className="text-xs text-muted-foreground">
                    {externalApplications.length} compan{externalApplications.length === 1 ? 'y has' : 'ies have'} applied to this public RFP.
                  </p>
                  <div className="mt-2 space-y-2 max-h-72 overflow-y-auto pr-1 custom-scrollbar">
                    {externalApplications.map((app) => {
                      const id = String(app._id || '')
                      const isSelected = id && id === selectedApplicationId
                      return (
                        <button
                          key={id}
                          type="button"
                          onClick={() => setSelectedApplicationId(id)}
                          className={
                            'w-full text-left border rounded-md px-3 py-2 text-xs cursor-pointer ' +
                            (isSelected
                              ? 'border-violet-500 bg-violet-950/40 text-foreground'
                              : 'border-border bg-background hover:bg-muted/40')
                          }
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="min-w-0">
                              <p className="font-medium truncate">
                                {app.companyName || 'Unknown company'}
                              </p>
                              <p className="text-[11px] text-muted-foreground truncate">
                                {app.contactName || app.contactEmail || 'No contact specified'}
                              </p>
                            </div>
                            <div className="text-[11px] text-muted-foreground whitespace-nowrap">
                              {app.createdAt ? new Date(app.createdAt).toLocaleDateString() : ''}
                            </div>
                          </div>
                        </button>
                      )
                    })}
                  </div>
                </div>

                <div className="w-full lg:w-1/2 space-y-2">
                  <h2 className="font-medium text-sm">Selected application</h2>
                  {(() => {
                    const selected = externalApplications.find((app) =>
                      String(app._id || '') === String(selectedApplicationId)
                    )
                    if (!selected) {
                      return (
                        <p className="text-xs text-muted-foreground">
                          Select a company on the left to view their details.
                        </p>
                      )
                    }

                    const filesForCompany = files.filter(
                      (f) =>
                        f.source === 'external' &&
                        selected.userId &&
                        f.uploadedBy &&
                        String(f.uploadedBy) === String(selected.userId)
                    )

                    return (
                      <div className="space-y-3 text-xs">
                        <div>
                          <p className="text-muted-foreground">Company</p>
                          <p className="text-foreground font-medium">
                            {selected.companyName || 'Unknown company'}
                          </p>
                        </div>
                        <div className="grid gap-2 sm:grid-cols-2">
                          <div>
                            <p className="text-muted-foreground">Contact name</p>
                            <p className="text-foreground">{selected.contactName || 'Not provided'}</p>
                          </div>
                          <div>
                            <p className="text-muted-foreground">Contact email</p>
                            <p className="text-foreground">{selected.contactEmail || 'Not provided'}</p>
                          </div>
                        </div>
                        <div>
                          <p className="text-muted-foreground">Message</p>
                          <p className="text-foreground whitespace-pre-wrap border border-border rounded-md px-2 py-1 bg-background/60 min-h-[40px]">
                            {selected.message || 'No message provided'}
                          </p>
                        </div>
                        <div>
                          <p className="text-muted-foreground">Files uploaded by this company</p>
                          <p className="text-foreground">
                            {filesForCompany.length}{' '}
                            file{filesForCompany.length === 1 ? '' : 's'} attached. You can parse them from the Files tab.
                          </p>
                        </div>
                      </div>
                    )
                  })()}
                </div>
              </div>
            </Card>
          </TabsContent>
        )}

        <TabsContent value="files" className="mt-4 space-y-4">
          {isAdminOrManager && selectedApplication && (
            <p className="text-[11px] text-muted-foreground mb-1">
              Showing files uploaded by{' '}
              <span className="font-medium text-foreground">
                {selectedApplication.companyName || 'selected applicant'}
              </span>
              . Uploading new files here will attach them to the RFP (not to the applicant).
            </p>
          )}
          <Card className="p-4 bg-card border-border">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <h2 className="font-medium">Files</h2>
                <p className="text-sm text-muted-foreground">
                  Upload PDF or DOCX files and parse them into text for AI.
                </p>
              </div>
              <div>
                <Input
                  type="file"
                  accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                  onChange={handleFileUpload}
                  disabled={uploading}
                  className="cursor-pointer"
                />
              </div>
            </div>
            {parseMessage && (
              <p className="mt-2 text-xs text-emerald-400">{parseMessage}</p>
            )}
          </Card>

          <Card className="p-4 bg-card border-border">
            {(selectedApplication && companyFiles.length === 0) || (!selectedApplication && files.length === 0) ? (
              <p className="text-sm text-muted-foreground">No files uploaded yet.</p>
            ) : (
              <div className="space-y-3">
                {(selectedApplication && companyFiles.length > 0 ? companyFiles : files).map((file) => {
                  const parsed = file.parsed || {}
                  const isParsed = parsed.status === 'succeeded' || file.extractedPath

                  const fromExternalApp =
                    file.source === 'external'
                      ? externalApplications.find((app) =>
                          app.userId && file.uploadedBy && String(app.userId) === String(file.uploadedBy)
                        )
                      : null

                  const isParsing = parsingKey === file.key
                  return (
                    <div
                      key={file.key}
                      className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-border/60 pb-2 last:border-b-0 last:pb-0"
                    >
                      <div>
                        <p className="font-medium text-sm text-foreground">
                          {file.name}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {file.type} · {Math.round((file.size || 0) / 1024)} KB
                        </p>
                        {fromExternalApp && (
                          <p className="text-[11px] text-amber-400 mt-0.5">
                            External file from {fromExternalApp.companyName || 'applicant'}
                          </p>
                        )}
                        {isParsed && (
                          <p className="text-xs text-muted-foreground mt-1">
                            Parsed: {parsed.pages ? `${parsed.pages} pages` : ''}{' '}
                            {parsed.wordCount ? `· ${parsed.wordCount} words` : ''}
                          </p>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        {isParsed ? (
                          <Badge variant="secondary" className="text-xs">
                            Parsed
                          </Badge>
                        ) : (
                          <Button
                            size="sm"
                            variant="outline"
                            className="cursor-pointer bg-violet-600 hover:bg-violet-500 text-white border-violet-500"
                            disabled={isParsing}
                            onClick={() => handleParse(file.key)}
                          >
                            {isParsing ? 'Parsing…' : 'Parse'}
                          </Button>
                        )}
                        <Button
                          size="sm"
                          variant="outline"
                          className="cursor-pointer bg-violet-950/60 hover:bg-violet-900/60 text-violet-50 border-violet-700"
                          onClick={() => handleView(file.key, file.name)}
                        >
                          View
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          className="cursor-pointer bg-red-900/40 hover:bg-red-800/60 text-red-200 border-red-500/70"
                          onClick={() => setFileDeleteKey(file.key)}
                        >
                          Delete
                        </Button>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </Card>
        </TabsContent>

        <TabsContent value="ai" className="mt-4 space-y-4">
          <Card className="p-4 bg-card border-border space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <h2 className="font-medium">AI Analysis</h2>
                <p className="text-sm text-muted-foreground">
                  Choose a parsed file and run summary, questions, or compliance checks.
                </p>
              </div>
              <div className="flex flex-col sm:flex-row gap-2 sm:items-center">
                <select
                  value={aiFileKey}
                  onChange={(e) => setAiFileKey(e.target.value)}
                  className="bg-violet-950/60 border border-violet-700 rounded-md px-2 py-1 text-sm text-violet-50"
                >
                  <option value="">Select parsed file…</option>
                  {parsedFiles.map((f) => (
                    <option key={f.key} value={f.key}>
                      {f.name}
                    </option>
                  ))}
                </select>
                <div className="flex flex-wrap gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    className="cursor-pointer bg-violet-600/50 hover:bg-violet-500 text-white border-violet-500"
                    disabled={aiLoading}
                    onClick={() => runAi('summary')}
                  >
                    Summary
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    className="cursor-pointer bg-violet-600/50 hover:bg-violet-500 text-white border-violet-500"
                    disabled={aiLoading}
                    onClick={() => runAi('questions')}
                  >
                    Questions
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    className="cursor-pointer bg-violet-600/50 hover:bg-violet-500 text-white border-violet-500"
                    disabled={aiLoading}
                    onClick={() => runAi('compliance')}
                  >
                    Compliance
                  </Button>
                </div>
              </div>
            </div>
            {aiLoading && !aiError && (
              <p className="text-xs text-violet-300">
                {aiLoadingType === 'summary' && 'Generating summary…'}
                {aiLoadingType === 'questions' && 'Generating questions…'}
                {aiLoadingType === 'compliance' && 'Checking compliance…'}
                {!aiLoadingType && 'AI is thinking… this may take a few seconds.'}
              </p>
            )}
            {aiError && (
              <div className="flex flex-col gap-1 text-sm">
                <p className="text-destructive">
                  {aiError.includes('timeout') || aiError.includes('timed out')
                    ? 'The AI request took too long (over 60 seconds) and was cancelled. Try again or choose a smaller / shorter file.'
                    : aiError}
                </p>
                {lastAiAction && (
                  <div className="flex items-center gap-2 mt-1">
                    <Button
                      size="xs"
                      variant="outline"
                      className="cursor-pointer bg-violet-900/40 hover:bg-violet-800/60 text-violet-50 border-violet-600/60"
                      disabled={aiLoading}
                      onClick={() => runAi(lastAiAction)}
                    >
                      Retry {lastAiAction}
                    </Button>
                  </div>
                )}
              </div>
            )}
          </Card>

          {aiLoading && aiLoadingType === 'summary' && (
            <Card className="p-4 bg-card border-border space-y-3">
              <Skeleton className="h-4 w-32" />
              <Skeleton className="h-3 w-full" />
              <Skeleton className="h-3 w-5/6" />
              <Skeleton className="h-3 w-2/3" />
            </Card>
          )}

          {aiLoading && aiLoadingType === 'questions' && (
            <Card className="p-4 bg-card border-border space-y-3">
              <Skeleton className="h-4 w-40" />
              <Skeleton className="h-3 w-full" />
              <Skeleton className="h-3 w-11/12" />
              <Skeleton className="h-3 w-10/12" />
            </Card>
          )}

          {aiLoading && aiLoadingType === 'compliance' && (
            <Card className="p-4 bg-card border-border space-y-3">
              <Skeleton className="h-4 w-32" />
              <Skeleton className="h-3 w-2/3" />
              <Skeleton className="h-3 w-full" />
              <Skeleton className="h-3 w-5/6" />
            </Card>
          )}

          {summary && (
            <Card className="p-4 bg-violet-900/10 border border-violet-700/20 space-y-2 text-violet-50">
              <h3 className="font-medium text-violet-50">Summary</h3>
              <p className="text-sm whitespace-pre-wrap">
                {summary.summary}
              </p>
              {Array.isArray(summary.highlights) && summary.highlights.length > 0 && (
                <ul className="list-disc list-inside text-sm text-violet-100 mt-2">
                  {summary.highlights.map((h, i) => (
                    <li key={i}>{h}</li>
                  ))}
                </ul>
              )}
            </Card>
          )}

          {questions.length > 0 && (
            <Card className="p-4 bg-violet-900/10 border border-violet-700/20 space-y-2 text-violet-50">
              <h3 className="font-medium text-violet-50">Clarifying questions</h3>
              <ul className="list-disc list-inside text-sm text-violet-100">
                {questions.map((q, i) => (
                  <li key={i}>{q}</li>
                ))}
              </ul>
            </Card>
          )}

          {compliance && (
            <Card className="p-4 bg-violet-900/10 border border-violet-700/20 space-y-3 text-violet-50">
              {typeof compliance.score === 'number' && (
                <div className="flex items-baseline gap-2 flex-wrap">
                  <span className="text-xl sm:text-2xl font-semibold text-violet-50">
                    {compliance.score}%
                  </span>
                  <span className="text-[10px] sm:text-xs uppercase tracking-wide text-violet-200 whitespace-nowrap">
                    Compliance score
                  </span>
                </div>
              )}
              {Array.isArray(compliance.gaps) && compliance.gaps.length > 0 && (
                <div className="mt-2 space-y-1">
                  <p className="text-sm font-medium text-violet-100">Gaps / risks:</p>
                  <ul className="list-disc list-inside text-sm text-violet-100">
                    {compliance.gaps.map((g, i) => (
                      <li key={i}>{g}</li>
                    ))}
                  </ul>
                </div>
              )}
              {Array.isArray(compliance.items) && compliance.items.length > 0 && (
                <div className="mt-3 space-y-2">
                  <p className="text-sm font-medium text-violet-100">Checklist</p>
                  <div className="space-y-2 max-h-72 overflow-y-auto pr-1 custom-scrollbar">
                    {compliance.items.map((item, idx) => (
                      <div
                        key={idx}
                        className="border border-violet-700/30 rounded-md px-3 py-2 text-xs bg-violet-950/40"
                      >
                        <div className="flex items-center justify-between gap-2 mb-1">
                          <p className="font-medium text-violet-50 truncate">
                            {item.title || item.requirement || `Item ${idx + 1}`}
                          </p>
                          <StatusBadge status={item.status} />
                        </div>
                        {item.requirement && (
                          <p className="text-[11px] text-violet-100 whitespace-pre-wrap">
                            {item.requirement}
                          </p>
                        )}
                        {item.notes && (
                          <p className="mt-1 text-[11px] text-violet-200 italic whitespace-pre-wrap">
                            {item.notes}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </Card>
          )}
        </TabsContent>

        <TabsContent value="notes" className="mt-4 space-y-4">
          <Card className="p-4 bg-card border-border space-y-4">
            <div>
              <h2 className="font-medium">Internal notes</h2>
              <p className="text-sm text-muted-foreground">
                Keep internal comments about this RFP here. Notes are only visible to your organisation.
              </p>
            </div>

            {notesError && (
              <p className="text-sm text-destructive">{notesError}</p>
            )}

            {notesLoading ? (
              <div className="space-y-2">
                <Skeleton className="h-3 w-40" />
                <Skeleton className="h-3 w-full" />
                <Skeleton className="h-3 w-5/6" />
              </div>
            ) : (
              <div className="space-y-3 max-h-64 overflow-y-auto pr-1 custom-scrollbar">
                {notes && notes.length > 0 ? (
                  notes
                    .slice()
                    .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0))
                    .map((note) => (
                      <div
                        key={note._id}
                        className="rounded-md px-3 py-2 text-sm bg-gray-950/30 border border-violet-700/20"
                      >
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <div className="flex flex-col">
                          <span className="text-xs text-foreground">
                            {note.author?.name || note.author?.email || 'Team member'}
                          </span>
                          <span className="text-[10px] text-muted-foreground flex items-center gap-1">
                            {(() => {
                              const roles = Array.isArray(note.author?.roles) ? note.author.roles : []
                              if (roles.includes('admin')) return 'admin'
                              if (roles.includes('manager')) return 'manager'
                              if (roles.includes('contributor')) return 'contributor'
                              const first = roles[0]
                              return first || 'contributor'
                            })()}
                            {Array.isArray(rfp.assignees) &&
                              rfp.assignees.some((assignedId) => String(assignedId) === String(note.userId)) && (
                                <span className="text-[10px] text-violet-300 font-medium">
                                  - Assigned
                                </span>
                              )}
                          </span>
                        </div>
                        <span className="text-[10px] text-muted-foreground">
                          {note.createdAt ? new Date(note.createdAt).toLocaleString() : ''}
                        </span>
</div>                        {editingNoteId === note._id ? (
                          <form onSubmit={handleUpdateNote} className="space-y-2 mt-1">
                            <textarea
                              value={editingText}
                              onChange={(e) => setEditingText(e.target.value)}
                              rows={3}
                              className="w-full rounded-md border border-border bg-background px-3 py-2 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-violet-600/15 focus:border-violet-600/20"
                            />
                            <div className="flex items-center justify-end gap-2">
                              <Button
                                type="button"
                                size="xs"
                                variant="outline"
                                className="cursor-pointer"
                                onClick={handleCancelEditNote}
                                disabled={noteUpdating}
                              >
                                Cancel
                              </Button>
                              <Button
                                type="submit"
                                size="xs"
                                className="cursor-pointer bg-violet-600 hover:bg-violet-500 text-white border-violet-500"
                                disabled={noteUpdating || !editingText.trim()}
                              >
                                {noteUpdating ? 'Saving…' : 'Save'}
                              </Button>
                            </div>
                          </form>
                        ) : (
                          <>
                            <p className="text-foreground whitespace-pre-wrap text-xs mb-1">
                              {note.text}
                            </p>
                            {user && (
                              <div className="flex items-center justify-end gap-2">
                                {String(note.userId) === String(user._id) && (
                                  <Button
                                    type="button"
                                    size="xs"
                                    variant="outline"
                                    className="cursor-pointer"
                                    onClick={() => handleStartEditNote(note)}
                                    disabled={noteUpdating}
                                  >
                                    Edit
                                  </Button>
                                )}
                                {(String(note.userId) === String(user._id) ||
                                  user.roles?.includes('admin') ||
                                  user.roles?.includes('manager')) && (
                                  <Button
                                    type="button"
                                    size="xs"
                                    variant="outline"
                                    className="cursor-pointer text-destructive border-destructive/40 p-1"
                                    onClick={() => setDeleteTargetId(note._id)}
                                    disabled={noteUpdating}
                                  >
                                    Delete
                                  </Button>
                                )}
                              </div>
                            )}
                          </>
                        )}
                      </div>
                    ))
                ) : (
                  <p className="text-sm text-muted-foreground">No notes yet.</p>
                )}
              </div>
            )}

            <form onSubmit={handleAddNote} className="space-y-2">
              <textarea
                value={newNote}
                onChange={(e) => setNewNote(e.target.value)}
                rows={3}
                placeholder="Add a note about this RFP…"
                className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-violet-600/15 focus:border-violet-600/20"
              />
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs text-muted-foreground">
                  Notes are internal only and not shared with vendors.
                </p>
                <Button
                  type="submit"
                  size="sm"
                  className="cursor-pointer bg-violet-600 hover:bg-violet-500 text-white border-violet-500"
                  disabled={noteSubmitting || noteUpdating || !newNote.trim()}
                >
                  {noteSubmitting ? 'Saving…' : 'Add note'}
                </Button>
              </div>
            </form>
          </Card>
        </TabsContent>

        <TabsContent value="people" className="mt-4 space-y-4">
          <Card className="p-4 bg-card border-border space-y-4">
            <div>
              <h2 className="font-medium">People working on this RFP</h2>
              <p className="text-sm text-muted-foreground">
                Based on team members who have added notes for this RFP.
              </p>
            </div>

            {notesLoading ? (
              <div className="space-y-2">
                <Skeleton className="h-3 w-40" />
                <Skeleton className="h-3 w-full" />
                <Skeleton className="h-3 w-5/6" />
              </div>
            ) : peopleCount > 0 ? (
              <div className="space-y-2">
                {people.map((person) => (
                  <div
                    key={person.id}
                    className="flex items-center justify-between gap-2 border border-border/60 rounded-md px-3 py-2 text-sm bg-background/60"
                  >
                    <div>
                      <p className="text-foreground text-sm font-medium">
                        {person.name || 'Team member'}
                      </p>
                      {person.role && (
                        <p className="text-xs text-muted-foreground capitalize">
                          {person.role}
                        </p>
                      )}
                      {person.email && (
                        <p className="text-xs text-muted-foreground">{person.email}</p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">
                No active collaborators yet. As your team adds notes, they will appear here.
              </p>
            )}
          </Card>
        </TabsContent>
      </Tabs>

      {isAdminOrManager && (activeTab === 'overview' || activeTab === 'people') && (
        <div className="mt-6 max-w-xl">
          <Card className="p-4 bg-card border-border space-y-3">
            <h2 className="font-medium text-sm">Assign team members</h2>
            <p className="text-xs text-muted-foreground">
              Choose who is actively responsible for working on this RFP.
            </p>
            {orgUsersError && (
              <p className="text-xs text-destructive">{orgUsersError}</p>
            )}
            {orgUsersLoading ? (
              <div className="space-y-2">
                <Skeleton className="h-3 w-40" />
                <Skeleton className="h-3 w-full" />
              </div>
            ) : (
              <div className="flex flex-wrap gap-2 text-xs">
                {orgUsers.map((u) => {
                  const normalizeId = (value) => {
                    if (!value) return ''
                    if (typeof value === 'object') return String(value._id || value.id || '')
                    return String(value)
                  }

                  const checked =
                    Array.isArray(rfp.assignees) &&
                    rfp.assignees.some((assignedId) => normalizeId(assignedId) === String(u.id || u._id))

                  return (
                    <button
                      key={u.id || u._id}
                      type="button"
                      className={
                        'cursor-pointer rounded-md px-2 py-1 border border-violet-700/40 ' +
                        (checked
                          ? 'bg-violet-600/70 text-white'
                          : 'bg-background text-violet-200 hover:bg-violet-900/40')
                      }
                      onClick={async () => {
                        try {
                          const current = Array.isArray(rfp.assignees)
                            ? rfp.assignees.map((a) => normalizeId(a)).filter(Boolean)
                            : []
                          const userId = String(u.id || u._id)
                          const nextIds = checked
                            ? current.filter((x) => x !== userId)
                            : [...current, userId]
                          const updated = await updateRfp(rfp._id, { assignees: nextIds })
                          setRfp(updated)
                        } catch (e) {
                          console.error(e)
                          alert(e?.response?.data?.message || 'Failed to update assignees')
                        }
                      }}
                    >
                      {u.name || u.email || 'User'}
                    </button>
                  )
                })}
              </div>
            )}
          </Card>
        </div>
      )}

      <ConfirmDialog
        open={!!deleteTargetId}
        onOpenChange={(open) => {
          if (!open) setDeleteTargetId('')
        }}
        title="Delete note"
        description="Are you sure you want to delete this note? This action cannot be undone."
        confirmLabel="Delete"
        confirmVariant="destructive"
        loading={noteUpdating}
        onConfirm={handleDeleteNote}
      />

      <ConfirmDialog
        open={!!fileDeleteKey}
        onOpenChange={(open) => {
          if (!open) setFileDeleteKey('')
        }}
        title="Delete file"
        description="Are you sure you want to delete this file from the RFP? This action cannot be undone."
        confirmLabel="Delete file"
        confirmVariant="destructive"
        loading={false}
        onConfirm={handleConfirmDeleteFile}
      />
    </div>
  )
}

function StatusBadge({ status }) {
  const value = (status || '').toLowerCase()
  if (value === 'pass') {
    return <Badge className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs">Pass</Badge>
  }
  if (value === 'missing') {
    return <Badge className="bg-red-600 hover:bg-red-700 text-white text-xs">Missing</Badge>
  }
  return <Badge className="bg-amber-600 hover:bg-amber-700 text-white text-xs">At risk</Badge>
}