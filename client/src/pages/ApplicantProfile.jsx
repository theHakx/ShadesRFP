import { useEffect, useState } from 'react'
import { api } from '@/lib/api'
import { useAuth } from '@/contexts/AuthContext'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

export default function ApplicantProfile() {
  const { user, updateUser } = useAuth()

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [name, setName] = useState('')
  const [companyName, setCompanyName] = useState('')
  const [about, setAbout] = useState('')
  const [website, setWebsite] = useState('')

  const [savingProfile, setSavingProfile] = useState(false)
  const [profileSuccess, setProfileSuccess] = useState('')

  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [savingPassword, setSavingPassword] = useState(false)
  const [passwordError, setPasswordError] = useState('')
  const [passwordSuccess, setPasswordSuccess] = useState('')

  useEffect(() => {
    if (!user) return
    async function load() {
      setError('')
      try {
        const { data } = await api.get('/auth/applicant/profile')
        const { user: u, company } = data || {}
        setName(u?.name || '')
        setCompanyName(company?.name || '')
        setAbout(company?.about || '')
        setWebsite(company?.website || '')
      } catch (err) {
        setError(err?.response?.data?.message || 'Failed to load profile')
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [user])

  if (!user) return null

  const handleProfileSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setProfileSuccess('')
    try {
      setSavingProfile(true)
      const { data } = await api.put('/auth/applicant/profile', {
        name,
        companyName,
        about,
        website,
      })
      if (data?.user) {
        updateUser(data.user)
      }
      setProfileSuccess('Profile updated')
    } catch (err) {
      setError(err?.response?.data?.message || 'Failed to update profile')
    } finally {
      setSavingProfile(false)
    }
  }

  const handlePasswordSubmit = async (e) => {
    e.preventDefault()
    setPasswordError('')
    setPasswordSuccess('')

    if (!newPassword || newPassword.length < 6) {
      setPasswordError('New password must be at least 6 characters')
      return
    }
    if (newPassword !== confirmPassword) {
      setPasswordError('New passwords do not match')
      return
    }

    try {
      setSavingPassword(true)
      await api.post('/auth/change-password', {
        currentPassword,
        newPassword,
      })
      setPasswordSuccess('Password updated')
      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')
    } catch (err) {
      setPasswordError(err?.response?.data?.message || 'Failed to change password')
    } finally {
      setSavingPassword(false)
    }
  }

  return (
    <div className="w-full px-4 sm:px-6 lg:px-8 py-8 flex justify-center">
      <div className="w-full max-w-xl space-y-6">
        <h1 className="text-2xl font-semibold">My profile</h1>

        <Card className="p-4 bg-card border-border space-y-4">
          <h2 className="font-medium text-lg">Company & contact</h2>
          {loading ? (
            <p className="text-sm text-muted-foreground">Loading…</p>
          ) : (
            <form onSubmit={handleProfileSubmit} className="space-y-4">
              <div className="grid gap-2">
                <Label htmlFor="name">Your name</Label>
                <Input
                  id="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Your name"
                  required
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="companyName">Company name</Label>
                <Input
                  id="companyName"
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  placeholder="Your company"
                  required
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="about">About us</Label>
                <Input
                  id="about"
                  value={about}
                  onChange={(e) => setAbout(e.target.value)}
                  placeholder="Short description" 
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="website">Website</Label>
                <Input
                  id="website"
                  value={website}
                  onChange={(e) => setWebsite(e.target.value)}
                  placeholder="https://example.com"
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="email">Email</Label>
                <Input id="email" value={user.email} disabled className="bg-muted/40" />
              </div>
              {error && <p className="text-sm text-destructive">{error}</p>}
              {profileSuccess && <p className="text-sm text-emerald-500">{profileSuccess}</p>}
              <Button type="submit" size="sm" className="mt-1" disabled={savingProfile || loading}>
                {savingProfile ? 'Saving…' : 'Save changes'}
              </Button>
            </form>
          )}
        </Card>

        <Card className="p-4 bg-card border-border space-y-4">
          <h2 className="font-medium text-lg">Password</h2>
          <form onSubmit={handlePasswordSubmit} className="space-y-4">
            <div className="grid gap-2">
              <Label htmlFor="currentPassword">Current password</Label>
              <Input
                id="currentPassword"
                type="password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="••••••••"
                required
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="newPassword">New password</Label>
              <Input
                id="newPassword"
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="••••••••"
                required
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="confirmPassword">Confirm new password</Label>
              <Input
                id="confirmPassword"
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="••••••••"
                required
              />
            </div>
            {passwordError && <p className="text-sm text-destructive">{passwordError}</p>}
            {passwordSuccess && <p className="text-sm text-emerald-500">{passwordSuccess}</p>}
            <Button type="submit" size="sm" disabled={savingPassword}>
              {savingPassword ? 'Updating…' : 'Update password'}
            </Button>
          </form>
        </Card>
      </div>
    </div>
  )
}
