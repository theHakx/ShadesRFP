import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '@/contexts/AuthContext'
import { fetchRfps } from '@/features/rfp/api'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'

export default function Home() {
  const { user } = useAuth()
  const [rfps, setRfps] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!user) return
    let mounted = true
    setLoading(true)
    setError('')
    fetchRfps()
      .then((data) => {
        if (!mounted) return
        setRfps(Array.isArray(data) ? data : data?.rfps || [])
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
  }, [user])

  if (!user) {
    return (
      <div className="w-full px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        <div className="w-full rounded-xl bg-gradient-to-r from-violet-700 via-violet-600 to-fuchsia-600 text-violet-50 p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-6">
          <div className="space-y-2 max-w-xl">
            <p className="text-xs uppercase tracking-wide text-violet-100/80">
              Shades · RFP workspace
            </p>
            <h1 className="text-2xl sm:text-3xl font-semibold">
              Welcome to Shades.
            </h1>
            <p className="text-sm sm:text-base text-violet-100/90">
              Centralise your RFPs, collaborate with your team, and use AI to summarise, ask questions,
              and check compliance all in one place.
            </p>
            <p className="text-xs text-violet-100/80">
              Choose how you want to use Shades:
            </p>
            <ul className="text-[11px] text-violet-100/90 space-y-0.5 list-disc list-inside">
              <li>Internal teams: manage and analyse your organisations RFPs.</li>
              <li>Vendors / applicants: discover public opportunities and submit proposals.</li>
            </ul>
            <div className="flex flex-wrap gap-3 pt-3">
              <Button asChild size="sm" className="bg-violet-50 text-violet-800 hover:bg-white">
                <Link to="/login">
                  Sign in as internal team
                </Link>
              </Button>
              <Button
                asChild
                size="sm"
                variant="outline"
                className="border-violet-100 text-violet-50 hover:bg-violet-700/40"
              >
                <Link to="/login" state={{ from: '/apply/dashboard' }}>
                  Sign in as a vendor / applicant
                </Link>
              </Button>
            </div>
          </div>
        </div>
      </div>
    )
  }

  const total = rfps.length
  const open = rfps.filter((r) => r.status !== 'closed' && r.status !== 'awarded').length
  const mine = rfps.filter((r) => user && Array.isArray(r.assignees) && r.assignees.some((id) => String(id) === String(user.id || user._id))).length

  const topRfps = rfps.slice(0, 3)

  return (
    <div className="w-full px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="w-full rounded-xl bg-gradient-to-r from-violet-700 via-violet-600 to-fuchsia-600 text-violet-50 p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-6">
        <div className="space-y-2 max-w-xl">
          <p className="text-xs uppercase tracking-wide text-violet-100/80">
            Shades · RFP workspace
          </p>
          <h1 className="text-2xl sm:text-3xl font-semibold">
            Stay on top of your RFPs.
          </h1>
          <p className="text-sm sm:text-base text-violet-100/90">
            Upload RFP documents, collaborate with your team, and use AI to summarise, ask questions, and check compliance all in one place.
          </p>
          <p className="text-xs text-violet-100/80">
            Signed in as <span className="font-medium">{user.name}</span>
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            <Button asChild size="sm" className="bg-violet-50 text-violet-800 hover:bg-white">
              <Link to="/rfps">Go to RFPs</Link>
            </Button>
          </div>
        </div>
        <div className="flex flex-col gap-2 text-xs bg-violet-950/20 border border-violet-200/20 rounded-lg px-4 py-3 min-w-[200px]">
          <div className="flex items-center justify-between">
            <span className="text-violet-100/80">Total RFPs</span>
            <span className="font-semibold text-violet-50">{total}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-violet-100/80">Open</span>
            <span className="font-semibold text-violet-50">{open}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-violet-100/80">Assigned to you</span>
            <span className="font-semibold text-violet-50">{mine}</span>
          </div>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="p-4 bg-card border-border lg:col-span-2">
          <div className="flex items-center justify-between gap-2 mb-3">
            <div>
              <h2 className="text-sm font-medium">Recent RFPs</h2>
              <p className="text-xs text-muted-foreground">A quick view of what your team is working on.</p>
            </div>
            <Button asChild size="xs" variant="outline" className="text-xs p-1">
              <Link to="/rfps">View all</Link>
            </Button>
          </div>
          {loading ? (
            <div className="space-y-2">
              <Skeleton className="h-4 w-40" />
              <Skeleton className="h-3 w-full" />
              <Skeleton className="h-3 w-5/6" />
            </div>
          ) : error ? (
            <p className="text-sm text-destructive">{error}</p>
          ) : topRfps.length === 0 ? (
            <p className="text-sm text-muted-foreground">No RFPs yet. Head over to the RFPs tab to create your first one.</p>
          ) : (
            <div className="space-y-2 text-sm">
              {topRfps.map((r) => (
                <Link
                  key={r._id}
                  to={`/rfps/${r._id}`}
                  className="flex items-center justify-between gap-2 rounded-md border border-border/70 bg-background/60 px-3 py-2 hover:bg-background/90 transition-colors"
                >
                  <div className="min-w-0">
                    <p className="font-medium truncate">{r.title || 'Untitled RFP'}</p>
                    <p className="text-xs text-muted-foreground truncate">
                      {r.buyer || 'Unknown buyer'}
                    </p>
                  </div>
                  <div className="flex flex-col items-end gap-1">
                    <span className="text-[11px] px-2 py-0.5 rounded-full bg-violet-950/60 text-violet-100 border border-violet-500/40 capitalize">
                      {r.status || 'draft'}
                    </span>
                    <span className="text-[11px] text-muted-foreground">
                      {r.dueAt ? new Date(r.dueAt).toLocaleDateString() : 'No due date'}
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </Card>

        <Card className="p-4 bg-card border-border space-y-3">
          <h2 className="text-sm font-medium">Getting started</h2>
          <ol className="list-decimal list-inside space-y-1 text-xs text-muted-foreground">
            <li>
              Go to <span className="font-medium text-foreground">RFPs</span> and create or open an RFP.
            </li>
            <li>
              Upload the RFP document under <span className="font-medium text-foreground">Files</span> and parse it.
            </li>
            <li>
              Use the <span className="font-medium text-foreground">AI</span> tab for a summary, questions, and compliance checklist.
            </li>
            <li>
              Coordinate with your team using <span className="font-medium text-foreground">Notes</span> and <span className="font-medium text-foreground">People</span>.
            </li>
          </ol>
        </Card>
      </div>
    </div>
  )
}