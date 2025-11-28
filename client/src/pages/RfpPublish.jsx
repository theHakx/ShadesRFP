import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'

import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { fetchRfp, updateRfp } from '@/features/rfp/api'

export default function RfpPublish() {
  const { id } = useParams()

  const [rfp, setRfp] = useState(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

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

  const handleTogglePublish = async (nextValue) => {
    if (!rfp) return
    try {
      setSaving(true)
      setError('')
      const updated = await updateRfp(rfp._id, {
        public: { isPublished: nextValue },
      })
      setRfp(updated)
    } catch (e) {
      console.error(e)
      setError(e?.response?.data?.message || 'Failed to update publishing status')
    } finally {
      setSaving(false)
    }
  }

  const publicUrl = `${window.location.origin}/public/rfps/${rfp?._id}`

  return (
    <div className="w-full px-4 sm:px-6 lg:px-8 py-8 flex justify-center">
      <div className="w-full max-w-3xl">
        {loading ? (
          <Card className="p-4 bg-card border-border space-y-3">
            <Skeleton className="h-6 w-48" />
            <Skeleton className="h-4 w-32" />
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
            <div>
              <h1 className="text-xl font-semibold">Publishing settings</h1>
              <p className="text-sm text-muted-foreground mt-1">
                Control whether this RFP is visible externally at a public URL.
              </p>
            </div>

            <div className="space-y-2 text-sm">
              <p>
                <span className="font-medium">Title:</span> {rfp.title || 'Untitled RFP'}
              </p>
              <p className="text-muted-foreground">
                Buyer: {rfp.buyer || 'Unknown buyer'}
              </p>
            </div>

            <div className="space-y-3">
              <p className="text-sm text-muted-foreground">
                When published, anyone with the public link can view basic information about
                this RFP. Files, notes, and internal analytics remain private.
              </p>

              <div className="flex flex-wrap items-center gap-3">
                <Button
                  type="button"
                  size="sm"
                  className="cursor-pointer bg-violet-600 hover:bg-violet-500 text-white border-violet-500"
                  disabled={saving || rfp?.public?.isPublished}
                  onClick={() => handleTogglePublish(true)}
                >
                  {rfp?.public?.isPublished ? 'Published' : 'Publish externally'}
                </Button>
                {rfp?.public?.isPublished && (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="cursor-pointer"
                    disabled={saving}
                    onClick={() => handleTogglePublish(false)}
                  >
                    Unpublish
                  </Button>
                )}
              </div>

              {rfp?.public?.isPublished && (
                <div className="mt-3 text-xs text-muted-foreground space-y-1">
                  <p className="font-medium text-foreground">Public URL</p>
                  <p className="break-all select-all">{publicUrl}</p>
                  <p>
                    Share this link with vendors who should be able to view this RFP externally.
                  </p>
                </div>
              )}
            </div>

            {error && (
              <p className="text-xs text-destructive mt-2">{error}</p>
            )}
          </Card>
        )}
      </div>
    </div>
  )
}
