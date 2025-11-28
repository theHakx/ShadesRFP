import { useEffect, useMemo, useState } from 'react'

import { Card } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { Badge } from '@/components/ui/badge'
import { fetchRfps } from '@/features/rfp/api'
import { useAuth } from '@/contexts/AuthContext'

export default function Analytics() {
  const { user } = useAuth()

  const [rfps, setRfps] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let mounted = true
    setLoading(true)
    setError('')
    fetchRfps()
      .then((data) => {
        if (!mounted) return
        setRfps(data || [])
      })
      .catch((e) => {
        if (!mounted) return
        setError(e?.response?.data?.message || 'Failed to load analytics')
      })
      .finally(() => {
        if (!mounted) return
        setLoading(false)
      })
    return () => {
      mounted = false
    }
  }, [])

  const {
    openCount,
    dueSoonCount,
    avgCompliance,
    myActiveCount,
    statusBuckets,
    topWorkload,
  } = useMemo(() => {
    if (!Array.isArray(rfps) || rfps.length === 0) {
      return {
        openCount: 0,
        dueSoonCount: 0,
        avgCompliance: null,
        myActiveCount: 0,
        statusBuckets: [],
        topWorkload: [],
      }
    }

    const now = Date.now()
    const soonCutoff = now + 7 * 24 * 60 * 60 * 1000

    const isOpenStatus = (status) => {
      const s = (status || 'draft').toLowerCase()
      return !['closed', 'awarded', 'archived', 'trashed'].includes(s)
    }

    let openCountLocal = 0
    let dueSoonCountLocal = 0
    let complianceSum = 0
    let complianceCount = 0
    let myActiveCountLocal = 0

    const statusMap = new Map()
    const workloadMap = new Map() // userId -> { name, email, count }

    for (const rfp of rfps) {
      const status = rfp.status || 'draft'
      if (isOpenStatus(status)) {
        openCountLocal += 1
      }

      if (rfp.dueAt) {
        const dueTime = new Date(rfp.dueAt).getTime()
        if (dueTime >= now && dueTime <= soonCutoff) {
          dueSoonCountLocal += 1
        }
      }

      if (typeof rfp.complianceScore === 'number') {
        complianceSum += rfp.complianceScore
        complianceCount += 1
      }

      // my active RFPs (created by or assigned to me)
      if (user) {
        const createdById =
          rfp.createdBy && typeof rfp.createdBy === 'object'
            ? String(rfp.createdBy._id)
            : rfp.createdBy
        const isCreator = createdById && String(createdById) === String(user._id)
        const isAssignee =
          Array.isArray(rfp.assignees) &&
          rfp.assignees.some((a) => {
            const id =
              a && typeof a === 'object' ? String(a._id || a.id) : String(a || '')
            return id && id === String(user._id)
          })
        if (isCreator || isAssignee) {
          myActiveCountLocal += 1
        }
      }

      // status buckets
      const key = (status || 'draft').toLowerCase()
      statusMap.set(key, (statusMap.get(key) || 0) + 1)

      // workload: only count open RFPs
      if (isOpenStatus(status) && Array.isArray(rfp.assignees)) {
        for (const a of rfp.assignees) {
          const id =
            a && typeof a === 'object' ? String(a._id || a.id) : String(a || '')
          if (!id) continue

          const existing = workloadMap.get(id) || {
            id,
            name:
              a && typeof a === 'object'
                ? a.name || a.email || 'Team member'
                : 'Team member',
            email:
              a && typeof a === 'object'
                ? a.email || ''
                : '',
            count: 0,
          }
          existing.count += 1
          workloadMap.set(id, existing)
        }
      }
    }

    const statusBucketsLocal = Array.from(statusMap.entries())
      .map(([status, count]) => ({ status, count }))
      .sort((a, b) => b.count - a.count)

    const total = rfps.length || 1
    const topWorkloadLocal = Array.from(workloadMap.values())
      .sort((a, b) => b.count - a.count)
      .slice(0, 5)

    return {
      openCount: openCountLocal,
      dueSoonCount: dueSoonCountLocal,
      avgCompliance: complianceCount ? Math.round(complianceSum / complianceCount) : null,
      myActiveCount: myActiveCountLocal,
      statusBuckets: statusBucketsLocal.map((b) => ({
        ...b,
        percent: Math.round((b.count / total) * 100),
      })),
      topWorkload: topWorkloadLocal,
    }
  }, [rfps, user])

  return (
    <div className="w-full px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <h1 className="text-2xl font-semibold mb-2">Analytics</h1>
      <p className="text-sm text-muted-foreground mb-4 max-w-2xl">
        High-level view of your RFP pipeline, upcoming deadlines, and team workload. This
        dashboard is based on the RFPs you have access to.
      </p>

      {error && (
        <Card className="p-4 bg-card border-border">
          <p className="text-sm text-destructive">{error}</p>
        </Card>
      )}

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <Card key={i} className="p-4 bg-card border-border space-y-2">
              <Skeleton className="h-3 w-24" />
              <Skeleton className="h-6 w-12" />
            </Card>
          ))}
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card className="p-4 bg-card border-border space-y-1">
            <p className="text-xs text-muted-foreground uppercase tracking-wide">Open RFPs</p>
            <p className="text-2xl font-semibold">{openCount}</p>
          </Card>
          <Card className="p-4 bg-card border-border space-y-1">
            <p className="text-xs text-muted-foreground uppercase tracking-wide">Due in next 7 days</p>
            <p className="text-2xl font-semibold">{dueSoonCount}</p>
          </Card>
          <Card className="p-4 bg-card border-border space-y-1">
            <p className="text-xs text-muted-foreground uppercase tracking-wide">Average compliance</p>
            <p className="text-2xl font-semibold">
              {avgCompliance !== null ? `${avgCompliance}%` : '—'}
            </p>
          </Card>
          <Card className="p-4 bg-card border-border space-y-1">
            <p className="text-xs text-muted-foreground uppercase tracking-wide">Your active RFPs</p>
            <p className="text-2xl font-semibold">{myActiveCount}</p>
          </Card>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="p-4 bg-card border-border space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-medium text-sm">Status breakdown</h2>
              <p className="text-xs text-muted-foreground">
                How your RFPs are distributed across the pipeline.
              </p>
            </div>
          </div>
          {loading ? (
            <div className="space-y-2">
              <Skeleton className="h-3 w-full" />
              <Skeleton className="h-3 w-5/6" />
              <Skeleton className="h-3 w-2/3" />
            </div>
          ) : statusBuckets.length === 0 ? (
            <p className="text-sm text-muted-foreground">No RFPs yet.</p>
          ) : (
            <div className="space-y-2">
              {statusBuckets.map((b) => (
                <div key={b.status} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="capitalize text-muted-foreground">{b.status}</span>
                    <span className="text-muted-foreground">
                      {b.count} · {b.percent}%
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-muted overflow-hidden">
                    <div
                      className="h-full rounded-full bg-violet-600"
                      style={{ width: `${Math.max(b.percent, 4)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card className="p-4 bg-card border-border space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-medium text-sm">Team workload</h2>
              <p className="text-xs text-muted-foreground">
                Who is currently assigned to the most open RFPs.
              </p>
            </div>
          </div>
          {loading ? (
            <div className="space-y-2">
              <Skeleton className="h-3 w-full" />
              <Skeleton className="h-3 w-5/6" />
              <Skeleton className="h-3 w-2/3" />
            </div>
          ) : topWorkload.length === 0 ? (
            <p className="text-sm text-muted-foreground">No assignees yet.</p>
          ) : (
            <div className="space-y-2">
              {topWorkload.map((person) => (
                <div
                  key={person.id}
                  className="flex items-center justify-between gap-2 rounded-md border border-border/60 px-3 py-2 text-xs bg-background/60"
                >
                  <div className="flex flex-col">
                    <span className="text-sm text-foreground">
                      {person.name || 'Team member'}
                    </span>
                    {person.email && (
                      <span className="text-[11px] text-muted-foreground">{person.email}</span>
                    )}
                  </div>
                  <Badge variant="secondary" className="text-[11px]">
                    {person.count} open RFP{person.count === 1 ? '' : 's'}
                  </Badge>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  )
}

