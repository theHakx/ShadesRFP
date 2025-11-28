import { api } from '@/lib/api'

export async function fetchOrgUsers() {
  const res = await api.get('/admin/users')
  return res.data.users || []
}

export async function updateUserRoles(userId, roles) {
  const res = await api.patch(`/admin/users/${userId}/roles`, { roles })
  return res.data.user
}

export async function updateUserStatus(userId, status) {
  const res = await api.patch(`/admin/users/${userId}/status`, { status })
  return res.data.user
}

export async function createUser(payload) {
  const res = await api.post('/admin/users', payload)
  return res.data.user
}

export async function deleteUser(userId) {
  await api.delete(`/admin/users/${userId}`)
}
