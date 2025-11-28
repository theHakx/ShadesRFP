import { useEffect, useMemo, useState } from 'react'

import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { ConfirmDialog } from '@/components/ui/confirm-dialog'

import { fetchOrgUsers, updateUserRoles, updateUserStatus, createUser, deleteUser } from '@/features/admin/api'

const ALL_ROLES = ['admin', 'manager', 'contributor']

export default function AdminUsers() {
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [savingId, setSavingId] = useState('')
  const [search, setSearch] = useState('')
  const [roleFilter, setRoleFilter] = useState('all') // all | admin | manager | contributor

  const [creating, setCreating] = useState(false)
  const [createError, setCreateError] = useState('')
  const [createSuccess, setCreateSuccess] = useState('')
  const [deleteSuccess, setDeleteSuccess] = useState('')

  const [newUser, setNewUser] = useState({
    name: '',
    email: '',
    password: '',
    roles: ['contributor'],
  })
  const [showCreate, setShowCreate] = useState(false)
  const [deleteUserId, setDeleteUserId] = useState('')

  useEffect(() => {
    let mounted = true
    setLoading(true)
    setError('')
    fetchOrgUsers()
      .then((list) => {
        if (!mounted) return
        setUsers(list)
      })
      .catch((e) => {
        if (!mounted) return
        setError(e?.response?.data?.message || 'Failed to load users')
      })
      .finally(() => {
        if (!mounted) return
        setLoading(false)
      })
    return () => {
      mounted = false
    }
  }, [])

  const filteredUsers = useMemo(() => {
    const term = search.trim().toLowerCase()
    let list = users

    if (term) {
      list = list.filter((u) => {
        const name = (u.name || '').toLowerCase()
        const email = (u.email || '').toLowerCase()
        return name.includes(term) || email.includes(term)
      })
    }

    if (roleFilter !== 'all') {
      list = list.filter((u) => (u.roles || []).includes(roleFilter))
    }

    return list
  }, [users, search, roleFilter])

  const toggleRole = async (user, role) => {
    const hasRole = (user.roles || []).includes(role)
    const nextRoles = hasRole
      ? user.roles.filter((r) => r !== role)
      : [...(user.roles || []), role]

    try {
      setSavingId(user.id || user._id)
      setUsers((prev) =>
        prev.map((u) =>
          (u.id || u._id) === (user.id || user._id) ? { ...u, roles: nextRoles } : u
        )
      )
      const updated = await updateUserRoles(user.id || user._id, nextRoles)
      setUsers((prev) =>
        prev.map((u) => (u.id || u._id) === updated.id ? { ...u, ...updated } : u)
      )
    } catch (e) {
      console.error(e)
      alert(e?.response?.data?.message || 'Failed to update roles')
      try {
        const list = await fetchOrgUsers()
        setUsers(list)
      } catch (e2) {
        console.error(e2)
      }
    } finally {
      setSavingId('')
    }
  }

  const toggleStatus = async (user) => {
    const nextStatus = (user.status || 'active') === 'active' ? 'disabled' : 'active'
    try {
      setSavingId(user.id || user._id)
      setUsers((prev) =>
        prev.map((u) =>
          (u.id || u._id) === (user.id || user._id) ? { ...u, status: nextStatus } : u
        )
      )
      const updated = await updateUserStatus(user.id || user._id, nextStatus)
      setUsers((prev) =>
        prev.map((u) => (u.id || u._id) === updated.id ? { ...u, ...updated } : u)
      )
    } catch (e) {
      console.error(e)
      alert(e?.response?.data?.message || 'Failed to update status')
      try {
        const list = await fetchOrgUsers()
        setUsers(list)
      } catch (e2) {
        console.error(e2)
      }
    } finally {
      setSavingId('')
    }
  }

  const handleCreateUser = async (e) => {
    e.preventDefault()
    setCreateError('')
    setCreateSuccess('')
    setDeleteSuccess('')

    if (!newUser.name || !newUser.email || !newUser.password) {
      setCreateError('Name, email, and password are required')
      return
    }
    try {
      setCreating(true)
      const created = await createUser(newUser)
      setUsers((prev) => [created, ...prev])
      setNewUser({ name: '', email: '', password: '', roles: ['contributor'] })
      setCreateSuccess('User created successfully!')
    } catch (e) {
      console.error(e)
      setCreateError(e?.response?.data?.message || 'Failed to create user')
    } finally {
      setCreating(false)
    }
  }

  const handleDeleteUser = async (user) => {
    const id = user.id || user._id
    if (!id) return
    setDeleteSuccess('')
    setDeleteUserId(id)
  }

  if (loading) {
    return (
      <div className="w-full px-4 sm:px-6 lg:px-8 py-8 space-y-4">
        <h1 className="text-2xl font-semibold">Admin · Users</h1>
        <Card className="p-4 bg-card border border-violet-700/40 space-y-3">
          <Skeleton className="h-4 w-40" />
          <Skeleton className="h-3 w-full" />
          <Skeleton className="h-3 w-5/6" />
        </Card>
      </div>
    )
  }

  if (error) {
    return (
      <div className="w-full px-4 sm:px-6 lg:px-8 py-8">
        <h1 className="text-2xl font-semibold mb-2">Admin · Users</h1>
        <p className="text-destructive text-sm">{error}</p>
      </div>
    )
  }

  return (
    <div className="w-full px-4 sm:px-6 lg:px-8 py-8 space-y-4">
      <div className="flex flex-col gap-3">
        <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between">
          <div>
            <h1 className="text-2xl font-semibold">Admin · Users</h1>
            <p className="text-muted-foreground text-sm mt-1">
              Manage users and roles for your organization.
            </p>
          </div>
          <p className="text-xs text-muted-foreground">
            Roles: <span className="font-medium text-violet-300">admin</span>,{' '}
            <span className="font-medium text-violet-300">manager</span>,{' '}
            <span className="font-medium text-violet-300">contributor</span>
          </p>
        </div>

        <div className="flex items-center justify-between gap-2">
          <span className="text-xs text-muted-foreground">
            Create new users manually while we keep the flow simple.
          </span>
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="cursor-pointer bg-violet-600/60 hover:bg-violet-500 text-white border-violet-500 text-xs px-3"
            onClick={() => setShowCreate((v) => !v)}
          >
            {showCreate ? 'Close' : 'Create user'}
          </Button>
        </div>

        {deleteSuccess && (
          <p className="text-xs text-emerald-400 max-w-xs">{deleteSuccess}</p>
        )}

        {showCreate && (
          <Card className="p-4 bg-violet-700/5 border border-violet-700/40">
            <form
              onSubmit={handleCreateUser}
              className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between"
            >
              <div className="flex-1 grid gap-2 sm:grid-cols-3">
                <div className="flex flex-col gap-1">
                  <label className="text-xs text-muted-foreground">Name</label>
                  <input
                    type="text"
                    className="bg-background border border-violet-700/40 rounded-md px-2 py-1 text-xs sm:text-sm"
                    value={newUser.name}
                    onChange={(e) => setNewUser((u) => ({ ...u, name: e.target.value }))}
                    placeholder="Jane Doe"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-xs text-muted-foreground">Email</label>
                  <input
                    type="email"
                    className="bg-background border border-violet-700/40 rounded-md px-2 py-1 text-xs sm:text-sm"
                    value={newUser.email}
                    onChange={(e) => setNewUser((u) => ({ ...u, email: e.target.value }))}
                    placeholder="user@example.com"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-xs text-muted-foreground">Password</label>
                  <input
                    type="password"
                    className="bg-background border border-violet-700/40 rounded-md px-2 py-1 text-xs sm:text-sm"
                    value={newUser.password}
                    onChange={(e) => setNewUser((u) => ({ ...u, password: e.target.value }))}
                    placeholder="Temporary password"
                  />
                </div>
              </div>
              <div className="flex flex-col gap-2 sm:items-end">
                <div className="flex flex-wrap gap-2 text-xs">
                  {ALL_ROLES.map((role) => {
                    const active = newUser.roles.includes(role)
                    return (
                      <button
                        key={role}
                        type="button"
                        className={
                          'cursor-pointer rounded-md px-2 py-1 border border-violet-700/40 ' +
                          (active
                            ? 'bg-violet-600/70 text-white'
                            : 'bg-background text-violet-200 hover:bg-violet-900/40')
                        }
                        onClick={() => {
                          setNewUser((u) => {
                            const has = u.roles.includes(role)
                            const roles = has
                              ? u.roles.filter((r) => r !== role)
                              : [...u.roles, role]
                            return { ...u, roles: roles.length ? roles : ['contributor'] }
                          })
                        }}
                      >
                        {role}
                      </button>
                    )
                  })}
                </div>
                <div className="flex flex-col items-end gap-1">
                  <Button
                    type="submit"
                    size="sm"
                    variant="outline"
                    className="cursor-pointer bg-violet-600/60 hover:bg-violet-500 text-white border-violet-500 text-xs px-3"
                    disabled={creating}
                  >
                    {creating ? 'Creating…' : 'Create user'}
                  </Button>
                  {createError && (
                    <p className="text-xs text-destructive max-w-xs text-right">{createError}</p>
                  )}
                  {!createError && createSuccess && (
                    <p className="text-xs text-emerald-400 max-w-xs text-right">{createSuccess}</p>
                  )}
                </div>
              </div>
            </form>
          </Card>
        )}

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap gap-2 text-xs sm:text-sm">
            <input
              type="text"
              placeholder="Search by name or email"
              className="bg-background border border-violet-700/40 rounded-md px-2 py-1 text-xs sm:text-sm min-w-[200px]"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div className="flex flex-wrap gap-2 text-xs sm:text-sm">
            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className="bg-background border border-violet-700/40 rounded-md px-2 py-1 text-xs sm:text-sm text-foreground cursor-pointer"
            >
              <option value="all">All roles</option>
              <option value="admin">Admins</option>
              <option value="manager">Managers</option>
              <option value="contributor">Contributors</option>
            </select>
          </div>
        </div>
      </div>

      {filteredUsers.length === 0 ? (
        <Card className="p-4 bg-card border border-violet-700/40">
          <p className="text-sm text-muted-foreground">No users found matching this view.</p>
        </Card>
      ) : (
        <div className="space-y-3">
          {filteredUsers.map((user) => (
            <Card
              key={user.id || user._id}
              className="p-4 bg-violet-700/10 border border-violet-700/40 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <p className="text-sm font-medium text-foreground">
                    {user.name || 'Unnamed user'}
                  </p>
                  {(user.roles || []).includes('admin') && (
                    <Badge className="bg-violet-600/70 text-xs text-white">Admin</Badge>
                  )}
                </div>
                <p className="text-xs text-muted-foreground">{user.email}</p>
                <p className="text-xs text-muted-foreground">
                  Roles:{' '}
                  {(user.roles || []).length === 0
                    ? 'none'
                    : user.roles.join(', ')}
                </p>
                <p className="text-xs text-muted-foreground">
                  Status:{' '}
                  <span className={
                    (user.status || 'active') === 'active'
                      ? 'text-emerald-400'
                      : 'text-amber-400'
                  }>
                    {user.status || 'active'}
                  </span>
                </p>
              </div>

              <div className="flex flex-wrap gap-2 items-center">
                {ALL_ROLES.map((role) => {
                  const active = (user.roles || []).includes(role)
                  return (
                    <Button
                      key={role}
                      size="sm"
                      variant="outline"
                      className={
                        'cursor-pointer text-xs px-2 py-1 border border-violet-700/40 ' +
                        (active
                          ? 'bg-violet-600/60 text-white'
                          : 'bg-background text-violet-200 hover:bg-violet-900/40')
                      }
                      disabled={savingId === (user.id || user._id)}
                      onClick={() => toggleRole(user, role)}
                    >
                      {role}
                    </Button>
                  )
                })}
                <Button
                  size="sm"
                  variant="outline"
                  className="cursor-pointer text-xs px-2 py-1 border border-violet-700/40 bg-background text-red-300 hover:bg-red-900/30"
                  disabled={savingId === (user.id || user._id)}
                  onClick={() => toggleStatus(user)}
                >
                  {(user.status || 'active') === 'active' ? 'Disable' : 'Enable'}
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  className="cursor-pointer text-xs px-2 py-1 border border-red-500/60 bg-background text-red-300 hover:bg-red-900/40"
                  disabled={savingId === (user.id || user._id)}
                  onClick={() => handleDeleteUser(user)}
                >
                  Delete
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}
      <ConfirmDialog
        open={!!deleteUserId}
        onOpenChange={(open) => {
          if (!open) setDeleteUserId('')
        }}
        title="Delete user"
        description="Are you sure you want to delete this user? This action cannot be undone."
        confirmLabel="Delete user"
        confirmVariant="destructive"
        loading={!!savingId && savingId === deleteUserId}
        onConfirm={async () => {
          if (!deleteUserId) return
          const id = deleteUserId
          try {
            setSavingId(id)
            await deleteUser(id)
            setUsers((prev) => prev.filter((u) => (u.id || u._id) !== id))
            setDeleteUserId('')
            setDeleteSuccess('User deleted successfully.')
          } catch (e) {
            console.error(e)
            alert(e?.response?.data?.message || 'Failed to delete user')
          } finally {
            setSavingId('')
          }
        }}
      />
    </div>
  )
}