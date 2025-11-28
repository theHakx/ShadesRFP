import { useEffect, useMemo, useState } from 'react'

import { Link } from 'react-router-dom'
import { fetchRfps, createRfp, deleteRfp } from '@/features/rfp/api'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { ConfirmDialog } from '@/components/ui/confirm-dialog'
import { useAuth } from '@/contexts/AuthContext'

export default function RfpList() {
  const { user } = useAuth()

  const [rfps, setRfps] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [statusFilter, setStatusFilter] = useState('all') // all | active | submitted | archived
  const [sortBy, setSortBy] = useState('dueSoon') // dueSoon | newest | oldest
  const [creating, setCreating] = useState(false)
  const [createError, setCreateError] = useState('')
  const [showCreate, setShowCreate] = useState(false)

  const [newTitle, setNewTitle] = useState('')
  const [newBuyer, setNewBuyer] = useState('')
  const [newSummary, setNewSummary] = useState('')
  const [newCategory, setNewCategory] = useState('')
  const [newDepartment, setNewDepartment] = useState('')
  const [newBudget, setNewBudget] = useState('')
  const [newLocation, setNewLocation] = useState('')
  const [newIsPublic, setNewIsPublic] = useState(false)

  const [deleteId, setDeleteId] = useState('')
  const [deleting, setDeleting] = useState(false)

  useEffect(() => {
    let mounted = true
    fetchRfps()
      .then((list) => {
        if (!mounted) return
        setRfps(list)
      })
      .catch((e) => {
        if (!mounted) return
        setError(e?.response?.data?.message || 'Failed to load RFPs')
      })
      .finally(() => {
        if (!mounted) return
        setLoading(false)
      })
    return () => {
      mounted = false
    }
  }, [])

  const visibleRfps = useMemo(() => {
    const normalizeStatus = (value) => (value || 'draft').toLowerCase()

    let filtered = rfps
    if (statusFilter === 'active') {
      filtered = rfps.filter((r) => {
        const s = normalizeStatus(r.status)
        return !['submitted', 'won', 'lost', 'archived', 'trashed'].includes(s)
      })
    } else if (statusFilter === 'submitted') {
      filtered = rfps.filter((r) => normalizeStatus(r.status) === 'submitted')
    } else if (statusFilter === 'archived') {
      filtered = rfps.filter((r) => {
        const s = normalizeStatus(r.status)
        return ['archived', 'trashed'].includes(s)
      })
    }

    const sorted = [...filtered]
    if (sortBy === 'dueSoon') {
      sorted.sort((a, b) => {
        const da = a.dueAt ? new Date(a.dueAt).getTime() : Number.POSITIVE_INFINITY
        const db = b.dueAt ? new Date(b.dueAt).getTime() : Number.POSITIVE_INFINITY
        return da - db
      })
    } else if (sortBy === 'newest') {
      sorted.sort((a, b) => {
        const ca = a.createdAt ? new Date(a.createdAt).getTime() : 0
        const cb = b.createdAt ? new Date(b.createdAt).getTime() : 0
        return cb - ca
      })
    } else if (sortBy === 'oldest') {
      sorted.sort((a, b) => {
        const ca = a.createdAt ? new Date(a.createdAt).getTime() : 0
        const cb = b.createdAt ? new Date(b.createdAt).getTime() : 0
        return ca - cb
      })
    }

    return sorted
  }, [rfps, statusFilter, sortBy])

  if (loading) {
    return (
      <div className="w-full px-4 sm:px-6 lg:px-8 py-8">
        <p className="text-muted-foreground">Loading RFPs…</p>
      </div>
    )
  }

  if (error) {
    return (
      <div className="w-full px-4 sm:px-6 lg:px-8 py-8">
        <p className="text-destructive">{error}</p>
      </div>
    )
  }

  const isAdmin = !!user && (user.roles || []).includes('admin')

  return (
    <div className="w-full px-4 sm:px-6 lg:px-8 py-8">
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-2xl font-semibold">RFPs</h1>
        <div className="flex flex-wrap gap-2 items-center text-xs sm:text-sm">
          <Button
            type="button"
            size="sm"
            className="cursor-pointer bg-violet-600 hover:bg-violet-500 text-white border-violet-500 text-xs px-3"
            onClick={() => setShowCreate((prev) => !prev)}
          >
            {showCreate ? 'Close' : 'Create new RFP'}
          </Button>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="bg-background border border-violet-700/40 rounded-md px-2 py-1 text-xs sm:text-sm text-foreground cursor-pointer"
          >
            <option value="all">All statuses</option>
            <option value="active">Active</option>
            <option value="submitted">Submitted</option>
            <option value="archived">Archived</option>
          </select>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="bg-background border border-violet-700/40 rounded-md px-2 py-1 text-xs sm:text-sm text-foreground cursor-pointer"
          >
            <option value="dueSoon">Sort by due date</option>
            <option value="newest">Newest first</option>
            <option value="oldest">Oldest first</option>
          </select>
        </div>
      </div>
      {showCreate && (
        <Card className="p-4 bg-violet-950/20 border border-violet-700/40 max-w-xl mb-6">
          <h2 className="text-sm font-medium text-foreground mb-1">Create a new RFP</h2>
          {visibleRfps.length === 0 && (
            <p className="text-xs text-muted-foreground mb-3">
              Start by creating an RFP. You can then upload documents, use AI for summaries and compliance, and assign team members.
            </p>
          )}
          <form
            onSubmit={async (e) => {
              e.preventDefault()
              setCreateError('')
              if (!newTitle.trim()) {
                setCreateError('Title is required')
                return
              }
              try {
                setCreating(true)
                const payload = {
                  title: newTitle.trim(),
                  buyer: newBuyer.trim() || '',
                  summary: newSummary.trim() || '',
                  category: newCategory.trim() || '',
                  department: newDepartment.trim() || '',
                  location: newLocation.trim() || '',
                }

                if (newBudget.trim()) {
                  const parsed = Number(newBudget.trim())
                  if (!Number.isNaN(parsed)) {
                    payload.estimatedBudget = parsed
                  }
                }

                if (newIsPublic) {
                  payload.public = { isPublished: true }
                }

                const created = await createRfp(payload)
                setRfps((prev) => [created, ...prev])
                setNewTitle('')
                setNewBuyer('')
                setNewSummary('')
                setNewCategory('')
                setNewDepartment('')
                setNewBudget('')
                setNewLocation('')
                setNewIsPublic(false)
              } catch (e) {
                console.error(e)
                setCreateError(e?.response?.data?.message || 'Failed to create RFP')
              } finally {
                setCreating(false)
              }
            }}
            className="flex flex-col gap-2 sm:flex-row sm:items-end sm:gap-3 mt-2"
          >
            <div className="flex-1 flex flex-col gap-1">
              <label className="text-[11px] text-muted-foreground">Title</label>
              <input
                type="text"
                className="bg-background border border-violet-700/40 rounded-md px-2 py-1 text-xs sm:text-sm"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="RFP title"
              />
            </div>
            <div className="flex-1 flex flex-col gap-1">
              <label className="text-[11px] text-muted-foreground">Buyer (optional)</label>
              <input
                type="text"
                className="bg-background border border-violet-700/40 rounded-md px-2 py-1 text-xs sm:text-sm"
                value={newBuyer}
                onChange={(e) => setNewBuyer(e.target.value)}
                placeholder="Client or buyer name"
              />
            </div>
            <div className="flex-1 flex flex-col gap-1">
              <label className="text-[11px] text-muted-foreground">Summary (optional)</label>
              <input
                type="text"
                className="bg-background border border-violet-700/40 rounded-md px-2 py-1 text-xs sm:text-sm"
                value={newSummary}
                onChange={(e) => setNewSummary(e.target.value)}
                placeholder="Short description of this RFP"
              />
            </div>
            <div className="flex-1 flex flex-col gap-1">
              <label className="text-[11px] text-muted-foreground">Category (optional)</label>
              <input
                type="text"
                className="bg-background border border-violet-700/40 rounded-md px-2 py-1 text-xs sm:text-sm"
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value)}
                placeholder="e.g. IT, Marketing"
              />
            </div>
            <div className="flex-1 flex flex-col gap-1">
              <label className="text-[11px] text-muted-foreground">Department (optional)</label>
              <input
                type="text"
                className="bg-background border border-violet-700/40 rounded-md px-2 py-1 text-xs sm:text-sm"
                value={newDepartment}
                onChange={(e) => setNewDepartment(e.target.value)}
                placeholder="Owning team or department"
              />
            </div>
            <div className="flex-1 flex flex-col gap-1">
              <label className="text-[11px] text-muted-foreground">Estimated budget (optional)</label>
              <input
                type="number"
                className="bg-background border border-violet-700/40 rounded-md px-2 py-1 text-xs sm:text-sm"
                value={newBudget}
                onChange={(e) => setNewBudget(e.target.value)}
                placeholder="e.g. 50000"
              />
            </div>
            <div className="flex-1 flex flex-col gap-1">
              <label className="text-[11px] text-muted-foreground">Location (optional)</label>
              <input
                type="text"
                className="bg-background border border-violet-700/40 rounded-md px-2 py-1 text-xs sm:text-sm"
                value={newLocation}
                onChange={(e) => setNewLocation(e.target.value)}
                placeholder="City / region or remote"
              />
            </div>
            <div className="flex flex-col gap-1 sm:w-auto">
              <label className="flex items-center gap-1 text-[11px] text-muted-foreground">
                <input
                  type="checkbox"
                  className="h-3 w-3 cursor-pointer"
                  checked={newIsPublic}
                  onChange={(e) => setNewIsPublic(e.target.checked)}
                />
                <span>Make public</span>
              </label>
            </div>
            <div className="flex flex-col gap-1 sm:w-auto">
              <Button
                type="submit"
                size="sm"
                className="cursor-pointer bg-violet-600 hover:bg-violet-500 text-white border-violet-500 text-xs px-3"
                disabled={creating}
              >
                {creating ? 'Creating…' : 'Create RFP'}
              </Button>
              {createError && (
                <p className="text-[11px] text-destructive max-w-xs">{createError}</p>
              )}
            </div>
          </form>
        </Card>
      )}
      {visibleRfps.length === 0 ? (
        <p className="text-sm text-muted-foreground mt-2">No RFPs yet.</p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {visibleRfps.map((rfp) => (
            <Card key={rfp._id} className="p-4 bg-violet-700/10 border border-violet-600/30 flex flex-col gap-2">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <Link
                    to={`/rfps/${rfp._id}`}
                    className="font-medium hover:underline text-foreground"
                  >
                    {rfp.title || 'Untitled RFP'}
                  </Link>
                  <p className="text-sm text-muted-foreground mt-1">
                    {rfp.buyer || 'Unknown buyer'}
                  </p>
                  {rfp.summary && (
                    <p className="text-xs text-muted-foreground mt-1 line-clamp-2">
                      {rfp.summary}
                    </p>
                  )}
                  <p className="text-xs text-muted-foreground mt-1">
                    Owner:{' '}
                    {(() => {
                      const createdBy = rfp.createdBy
                      const createdById =
                        createdBy && typeof createdBy === 'object' ? createdBy._id : createdBy
                      if (user && createdById && String(createdById) === String(user._id)) {
                        return 'You'
                      }
                      if (createdBy && typeof createdBy === 'object') {
                        return createdBy.name || createdBy.email || 'Team member'
                      }
                      return 'Team member'
                    })()}
                  </p>
                </div>
                <div className="flex flex-col items-end gap-2">
                  <div className="flex flex-wrap gap-1 justify-end">
                    <Badge variant="secondary">
                      {rfp.status || 'draft'}
                    </Badge>
                    <Badge variant="outline" className="text-[10px] uppercase tracking-wide">
                      {rfp.public?.isPublished ? 'Public' : 'Internal'}
                    </Badge>
                  </div>
                  {isAdmin && (
                    <div className="flex flex-col gap-1 items-end">
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        className="cursor-pointer text-xs px-2 py-1 border border-red-500/60 bg-background text-red-300 hover:bg-red-900/30"
                        onClick={() => setDeleteId(rfp._id)}
                      >
                        Delete
                      </Button>
                      <Link
                        to={`/rfps/${rfp._id}/publish`}
                        className="text-[11px] text-violet-300 hover:text-violet-100 underline-offset-2 hover:underline"
                      >
                        Publishing
                      </Link>
                    </div>
                  )}
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
      <ConfirmDialog
        open={!!deleteId}
        onOpenChange={(open) => {
          if (!open) setDeleteId('')
        }}
        title="Delete RFP"
        description="Are you sure you want to delete this RFP and all of its files and notes? This cannot be undone."
        confirmLabel="Delete RFP"
        confirmVariant="destructive"
        loading={deleting}
        onConfirm={async () => {
          if (!deleteId) return
          const id = deleteId
          try {
            setDeleting(true)
            await deleteRfp(id)
            setRfps((prev) => prev.filter((r) => String(r._id) !== String(id)))
            setDeleteId('')
          } catch (e) {
            console.error(e)
            alert(e?.response?.data?.message || 'Failed to delete RFP')
          } finally {
            setDeleting(false)
          }
        }}
      />
    </div>
  )
}