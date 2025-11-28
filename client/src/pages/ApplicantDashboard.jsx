import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { fetchPublicRfps, fetchMyApplications } from '@/features/rfp/api'

export default function ApplicantDashboard() {
  const [publicRfps, setPublicRfps] = useState([])
  const [publicLoading, setPublicLoading] = useState(true)
  const [publicError, setPublicError] = useState('')

  const [applications, setApplications] = useState([])
  const [appsLoading, setAppsLoading] = useState(true)
  const [appsError, setAppsError] = useState('')

  useEffect(() => {
    let cancelled = false

    async function loadPublic() {
      setPublicError('')
      try {
        const data = await fetchPublicRfps()
        if (!cancelled) setPublicRfps(data || [])
      } catch (err) {
        if (!cancelled) setPublicError(err?.response?.data?.message || 'Failed to load RFPs')
      } finally {
        if (!cancelled) setPublicLoading(false)
      }
    }

    async function loadApps() {
      setAppsError('')
      try {
        const { applications: items = [] } = await fetchMyApplications()
        if (!cancelled) setApplications(items)
      } catch (err) {
        if (!cancelled) setAppsError(err?.response?.data?.message || 'Failed to load submissions')
      } finally {
        if (!cancelled) setAppsLoading(false)
      }
    }

    loadPublic()
    loadApps()

    return () => {
      cancelled = true
    }
  }, [])

  return (
    <div className="w-full px-4 sm:px-6 lg:px-8 py-8 flex justify-center">
      <div className="w-full max-w-5xl space-y-8">
        <h1 className="text-2xl font-semibold">Opportunities & Submissions</h1>

        <section className="space-y-3">
          <h2 className="text-lg font-medium">Available RFPs from Shades</h2>
          {publicLoading ? (
            <p className="text-sm text-muted-foreground">Loading RFPs…</p>
          ) : publicError ? (
            <p className="text-sm text-destructive">{publicError}</p>
          ) : publicRfps.length === 0 ? (
            <Card className="p-4 bg-card border-border text-sm text-muted-foreground">
              No RFP uploaded.
            </Card>
          ) : (
            <div className="grid gap-3">
              {publicRfps.map((rfp) => (
                <Card key={rfp._id} className="p-4 bg-card border-border flex items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <h3 className="font-medium">{rfp.title}</h3>
                      {rfp.status && (
                        <Badge variant="outline" className="text-xs capitalize">
                          {rfp.status}
                        </Badge>
                      )}
                    </div>
                    {rfp.buyer && (
                      <p className="text-xs text-muted-foreground">Buyer: {rfp.buyer}</p>
                    )}
                    {rfp.dueAt && (
                      <p className="text-xs text-muted-foreground">
                        Due: {new Date(rfp.dueAt).toLocaleDateString()}
                      </p>
                    )}
                  </div>
                  <Link
                    to={`/public/rfps/${rfp._id}`}
                    className="text-xs font-medium text-primary hover:underline whitespace-nowrap"
                  >
                    View details
                  </Link>
                </Card>
              ))}
            </div>
          )}
        </section>

        <section className="space-y-3">
          <h2 className="text-lg font-medium">My submitted proposals</h2>
          {appsLoading ? (
            <p className="text-sm text-muted-foreground">Loading submissions…</p>
          ) : appsError ? (
            <p className="text-sm text-destructive">{appsError}</p>
          ) : applications.length === 0 ? (
            <Card className="p-4 bg-card border-border text-sm text-muted-foreground">
              You have not submitted any proposals yet.
            </Card>
          ) : (
            <div className="space-y-3">
              {applications.map((app) => (
                <Card key={app.applicationId} className="p-4 bg-card border-border flex flex-col gap-1">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="font-medium">{app.rfpTitle}</p>
                      {app.rfpBuyer && (
                        <p className="text-xs text-muted-foreground">Buyer: {app.rfpBuyer}</p>
                      )}
                    </div>
                    <Badge variant="outline" className="text-xs capitalize">
                      {app.rfpStatus || 'in review'}
                    </Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Submitted on {new Date(app.createdAt).toLocaleDateString()}
                  </p>
                </Card>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  )
}
