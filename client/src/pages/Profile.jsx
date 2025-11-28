import { useState } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { api } from '@/lib/api'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

export default function Profile() {
  const { user, updateUser } = useAuth()

  const [name, setName] = useState(user?.name || '')
  const [savingProfile, setSavingProfile] = useState(false)
  const [profileError, setProfileError] = useState('')
  const [profileSuccess, setProfileSuccess] = useState('')

  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [savingPassword, setSavingPassword] = useState(false)
  const [passwordError, setPasswordError] = useState('')
  const [passwordSuccess, setPasswordSuccess] = useState('')
  const [showPasswordSection, setShowPasswordSection] = useState(false)

  if (!user) return null

  const handleProfileSubmit = async (e) => {
    e.preventDefault()
    setProfileError('')
    setProfileSuccess('')
    try {
      setSavingProfile(true)
      const { data } = await api.put('/auth/me', { name })
      if (data?.user) {
        updateUser(data.user)
      }
      setProfileSuccess('Profile updated')
    } catch (err) {
      setProfileError(err?.response?.data?.message || 'Failed to update profile')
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
        <h1 className="text-2xl font-semibold">Profile</h1>

        <Card className="p-4 bg-card border-border space-y-4">
          <h2 className="font-medium text-lg">Account</h2>
        <form onSubmit={handleProfileSubmit} className="space-y-4">
          <div className="grid gap-2">
            <Label htmlFor="name">Name</Label>
            <Input
              id="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Your name"
              required
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="email">Email</Label>
            <Input id="email" value={user.email} disabled className="bg-muted/40" />
          </div>
          <div className="grid gap-2">
            <Label>Role</Label>
            <p className="text-sm text-muted-foreground">
              {(user.roles || []).join(', ') || 'contributor'}
            </p>
          </div>
          {profileError && <p className="text-sm text-destructive">{profileError}</p>}
          {profileSuccess && <p className="text-sm text-emerald-500">{profileSuccess}</p>}
          <Button type="submit" size="sm" className="mt-1" disabled={savingProfile}>
            {savingProfile ? 'Saving…' : 'Save changes'}
          </Button>
        </form>
        </Card>

        <div className="space-y-3">
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => setShowPasswordSection((v) => !v)}
          >
            {showPasswordSection ? 'Hide change password' : 'Change password'}
          </Button>

          {showPasswordSection && (
            <Card className="p-4 bg-card border-border space-y-4">
              <h2 className="font-medium text-lg">Change password</h2>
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
          )}
        </div>
      </div>
    </div>
  )
}
