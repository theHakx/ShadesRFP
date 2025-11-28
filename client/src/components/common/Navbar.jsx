import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { useAuth } from '@/contexts/AuthContext'

export default function Navbar() {
  const { user, logout } = useAuth()
  return (
    <header className="border-b border-border bg-background/60 backdrop-blur supports-[backdrop-filter]:bg-background/40">
      <div className="w-full h-14 px-4 sm:px-6 lg:px-8 flex items-center justify-between">
        <Link to={user?.roles?.includes('applicant') ? '/apply' : '/'} className="flex items-center gap-2">
          <span className="size-2 rounded-full bg-primary" />
          <span className="font-semibold">Shades</span>
        </Link>

        <nav className="flex items-center gap-3 text-sm text-muted-foreground">
          {user?.roles?.includes('applicant') ? (
            <>
              <Link to="/apply/dashboard" className="hover:text-foreground">Opportunities</Link>
              <Link to="/apply/profile" className="hover:text-foreground">My profile</Link>
            </>
          ) : (
            <>
              <Link to="/rfps" className="hover:text-foreground">RFPs</Link>
              {(user?.roles?.includes('admin') || user?.roles?.includes('manager')) && (
                <Link to="/analytics" className="hover:text-foreground">Analytics</Link>
              )}
              {user?.roles?.includes('admin') && (
                <Link to="/admin/users" className="hover:text-foreground">Admin</Link>
              )}
            </>
          )}
          {user ? (
            <div className="flex items-center gap-3">
              <Link
                to={user.roles?.includes('applicant') ? '/apply/profile' : '/profile'}
                className="text-foreground/80 hidden sm:inline hover:text-foreground"
              >
                {user.name}
              </Link>
              <Button size="sm" variant="outline" onClick={logout}>Logout</Button>
            </div>
          ) : (
            <Button asChild size="sm" className="ml-2">
              <Link to="/login">Sign in</Link>
            </Button>
          )}
        </nav>
      </div>
    </header>
  )
}