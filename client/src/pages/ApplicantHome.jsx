import { Link } from 'react-router-dom'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'

export default function ApplicantHome() {
  return (
    <div className="w-full px-4 sm:px-6 lg:px-8 py-10 flex justify-center">
      <div className="w-full max-w-4xl space-y-8">
        <section className="space-y-4">
          <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight">Welcome to Shades Opportunities</h1>
          <p className="text-sm sm:text-base text-muted-foreground max-w-2xl">
            Shades helps organisations publish structured RFPs and gives vendors a simple, transparent way to discover
            opportunities, submit proposals, and track their status in one place.
          </p>
          <Button asChild size="lg" className="mt-2">
            <Link to="/apply/dashboard">View opportunities</Link>
          </Button>
        </section>

        <section className="grid gap-4 sm:grid-cols-3">
          <Card className="p-4 bg-card border-border space-y-2">
            <h2 className="text-sm font-medium">Discover</h2>
            <p className="text-xs text-muted-foreground">
              See a curated list of active RFPs from Shades that match what your organisation can deliver.
            </p>
          </Card>
          <Card className="p-4 bg-card border-border space-y-2">
            <h2 className="text-sm font-medium">Apply</h2>
            <p className="text-xs text-muted-foreground">
              Submit proposals with your company details and keep everything tracked in one workspace.
            </p>
          </Card>
          <Card className="p-4 bg-card border-border space-y-2">
            <h2 className="text-sm font-medium">Track</h2>
            <p className="text-xs text-muted-foreground">
              Stay up to date on the status of each submission: in review, approved, or closed.
            </p>
          </Card>
        </section>
      </div>
    </div>
  )
}
