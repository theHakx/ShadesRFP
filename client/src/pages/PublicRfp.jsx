import { useEffect, useState } from 'react'
import { useParams, Link, useLocation } from 'react-router-dom'

import { Card } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { Badge } from '@/components/ui/badge'
import { fetchPublicRfp, applyToPublicRfp, uploadExternalRfpFile } from '@/features/rfp/api'
import { useAuth } from '@/contexts/AuthContext'
import { api } from '@/lib/api'

export default function PublicRfp() {
  const { id } = useParams()
  const location = useLocation()
  const { user, token } = useAuth()

  const [rfp, setRfp] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [companyName, setCompanyName] = useState('')
  const [contactName, setContactName] = useState('')
  const [contactEmail, setContactEmail] = useState('')
  const [message, setMessage] = useState('')
  const [files, setFiles] = useState([])
  const [applyLoading, setApplyLoading] = useState(false)
  const [applyError, setApplyError] = useState('')
  const [applySuccess, setApplySuccess] = useState('')

  useEffect(() => {
    if (!(token && user && (user.roles || []).includes('applicant'))) return

    let cancelled = false
    async function loadProfile() {
      try {
        const { data } = await api.get('/auth/applicant/profile')
        if (cancelled) return
        const { user: u, company } = data || {}
        setCompanyName(company?.name || '')
        setContactName(u?.name || '')
        setContactEmail(u?.email || '')
      } catch (e) {
        // silent fail – applicant can still type manually if needed later
      }
    }

    loadProfile()
    return () => {
      cancelled = true
    }
  }, [token, user])

  useEffect(() => {
    let mounted = true
    setLoading(true)
    setError('')
    fetchPublicRfp(id)
      .then((data) => {
        if (!mounted) return
        setRfp(data)
      })
      .catch((e) => {
        if (!mounted) return
        setError(e?.response?.data?.message || 'RFP not found or not published')
      })
      .finally(() => {
        if (!mounted) return
        setLoading(false)
      })
    return () => {
      mounted = false
    }
  }, [id])

  return (
    <div className="w-full px-4 sm:px-6 lg:px-8 py-8 flex justify-center">
      <div className="w-full max-w-3xl">
        {loading ? (
          <Card className="p-4 bg-card border-border space-y-3">
            <Skeleton className="h-6 w-48" />
            <Skeleton className="h-4 w-32" />
            <Skeleton className="h-4 w-24" />
          </Card>
        ) : error ? (
          <Card className="p-4 bg-card border-border">
            <p className="text-sm text-destructive">{error}</p>
          </Card>
        ) : !rfp ? (
          <Card className="p-4 bg-card border-border">
            <p className="text-sm text-muted-foreground">RFP not found.</p>
          </Card>
        ) : (
          <Card className="p-6 bg-card border-border space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
              <div>
                <h1 className="text-2xl font-semibold">{rfp.title || 'Untitled RFP'}</h1>
                <p className="text-sm text-muted-foreground mt-1">
                  Buyer: {rfp.buyer || 'Unknown buyer'}
                </p>
              </div>
              <div className="flex flex-col items-start sm:items-end gap-2 text-sm">
                <Badge variant="secondary" className="capitalize">
                  {rfp.status || 'draft'}
                </Badge>
                <div className="text-xs text-muted-foreground">
                  <p>
                    Due date:{' '}
                    <span className="text-foreground">
                      {rfp.dueAt ? new Date(rfp.dueAt).toLocaleDateString() : 'Not specified'}
                    </span>
                  </p>
                </div>
              </div>
            </div>

            <div className="text-sm text-muted-foreground space-y-3">
              {rfp.summary && (
                <p className="text-foreground/90">{rfp.summary}</p>
              )}
              <div className="grid gap-2 sm:grid-cols-2 text-xs">
                <div>
                  <p className="text-muted-foreground">Category</p>
                  <p className="text-foreground">{rfp.category || 'Not specified'}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Department</p>
                  <p className="text-foreground">{rfp.department || 'Not specified'}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Location</p>
                  <p className="text-foreground">{rfp.location || 'Not specified'}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Estimated budget</p>
                  <p className="text-foreground">
                    {typeof rfp.estimatedBudget === 'number'
                      ? rfp.estimatedBudget.toLocaleString()
                      : 'Not specified'}
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-6 border-t border-border pt-4">
              <h2 className="text-base font-medium text-foreground mb-2">Apply to this RFP</h2>
              <p className="text-xs text-muted-foreground mb-3">
                Submit your company details to express interest in this opportunity. The buyer will
                review your information and follow up with next steps.
              </p>

              {!(token && user && (user.roles || []).includes('applicant')) ? (
                <div className="space-y-2 text-xs text-muted-foreground">
                  <p>
                    To apply, please create an applicant account or sign in if you already have one.
                  </p>
                  <div className="flex flex-wrap gap-2 mt-1">
                    <Link
                      to="/login"
                      state={{ from: location.pathname }}
                      className="inline-flex items-center justify-center rounded-md bg-violet-600 hover:bg-violet-500 text-white text-xs px-3 py-1.5"
                    >
                      Sign in
                    </Link>
                    <Link
                      to="/apply/register"
                      state={{ from: location.pathname }}
                      className="inline-flex items-center justify-center rounded-md border border-violet-600 text-violet-200 hover:bg-violet-900/40 text-xs px-3 py-1.5"
                    >
                      Create applicant account
                    </Link>
                  </div>
                </div>
              ) : (
              <form
                onSubmit={async (e) => {
                  e.preventDefault()
                  setApplyError('')
                  setApplySuccess('')

                  if (!companyName.trim()) {
                    setApplyError('Company name is required')
                    return
                  }
                  if (!contactEmail.trim()) {
                    setApplyError('Contact email is required')
                    return
                  }

                  try {
                    setApplyLoading(true)
                    await applyToPublicRfp(id, {
                      companyName: companyName.trim(),
                      contactName: contactName.trim() || undefined,
                      contactEmail: contactEmail.trim(),
                      message: message.trim() || undefined,
                    })

                    // upload up to 3 files, if any selected
                    const toUpload = (files || []).slice(0, 3)
                    for (const file of toUpload) {
                      try {
                        await uploadExternalRfpFile(id, file)
                      } catch (err) {
                        console.error('Failed to upload external file', err)
                      }
                    }

                    setApplySuccess('Application submitted. Thank you for applying.')
                    setMessage('')
                    setFiles([])
                  } catch (e) {
                    console.error(e)
                    setApplyError(e?.response?.data?.message || 'Failed to submit application')
                  } finally {
                    setApplyLoading(false)
                  }
                }}
                className="space-y-3 mt-2"
              >
                <div className="flex flex-col gap-1">
                  <label className="text-[11px] text-muted-foreground">Company name</label>
                  <input
                    type="text"
                    className="bg-muted/40 border border-violet-700/40 rounded-md px-2 py-1 text-xs sm:text-sm"
                    value={companyName}
                    readOnly
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-[11px] text-muted-foreground">Contact name</label>
                  <input
                    type="text"
                    className="bg-muted/40 border border-violet-700/40 rounded-md px-2 py-1 text-xs sm:text-sm"
                    value={contactName}
                    readOnly
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-[11px] text-muted-foreground">Contact email</label>
                  <input
                    type="email"
                    className="bg-muted/40 border border-violet-700/40 rounded-md px-2 py-1 text-xs sm:text-sm"
                    value={contactEmail}
                    readOnly
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-[11px] text-muted-foreground">Message (optional)</label>
                  <textarea
                    className="bg-background border border-violet-700/40 rounded-md px-2 py-1 text-xs sm:text-sm min-h-[80px]"
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Briefly describe your interest or attach context."
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-[11px] text-muted-foreground">Supporting files (optional, up to 3)</label>
                  <input
                    type="file"
                    multiple
                    className="bg-background border border-violet-700/40 rounded-md px-2 py-1 text-xs sm:text-sm"
                    onChange={(e) => {
                      const selected = Array.from(e.target.files || [])
                      if (selected.length > 3) {
                        setFiles(selected.slice(0, 3))
                      } else {
                        setFiles(selected)
                      }
                    }}
                  />
                  {files && files.length > 0 && (
                    <p className="text-[11px] text-muted-foreground">
                      {files.length} file{files.length === 1 ? '' : 's'} selected (max 3)
                    </p>
                  )}
                </div>
                {applyError && (
                  <p className="text-[11px] text-destructive">{applyError}</p>
                )}
                {applySuccess && (
                  <p className="text-[11px] text-emerald-400">{applySuccess}</p>
                )}
                <button
                  type="submit"
                  disabled={applyLoading}
                  className="inline-flex items-center justify-center rounded-md bg-violet-600 hover:bg-violet-500 text-white text-xs sm:text-sm px-3 py-1.5 disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {applyLoading ? 'Submitting…' : 'Submit application'}
                </button>
              </form>
              )}
            </div>
          </Card>
        )}
      </div>
    </div>
  )
}
