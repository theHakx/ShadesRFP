import { api } from '@/lib/api'

export async function fetchRfps() {
  const { data } = await api.get('/rfps')
  return data
}

export async function createRfp(payload) {
  const { data } = await api.post('/rfps', payload)
  return data
}

export async function fetchRfp(id) {
  const { data } = await api.get(`/rfps/${id}`)
  return data
}

export async function fetchPublicRfp(id) {
  const { data } = await api.get(`/rfps/public/${id}`)
  return data
}

export async function applyToPublicRfp(id, payload) {
  const { data } = await api.post(`/rfps/public/${id}/apply`, payload)
  return data
}

export async function fetchPublicRfps() {
  const { data } = await api.get('/rfps/public')
  return data
}

export async function fetchMyApplications() {
  const { data } = await api.get('/rfps/my/applications')
  return data
}

export async function updateRfpStatus(id, status) {
  const { data } = await api.put(`/rfps/${id}`, { status })
  return data
}

export async function deleteRfp(id) {
  await api.delete(`/rfps/${id}`)
}

export async function updateRfp(id, patch) {
  const { data } = await api.put(`/rfps/${id}`, patch)
  return data
}

export async function uploadRfpFile(id, file) {
  const form = new FormData()
  form.append('file', file)
  const { data } = await api.post(`/rfps/${id}/files`, form, {
    headers: { 'Content-Type': 'multipart/form-data' },
  })
  return data
}

export async function uploadExternalRfpFile(id, file) {
  const form = new FormData()
  form.append('file', file)
  const { data } = await api.post(`/rfps/${id}/files/external`, form, {
    headers: { 'Content-Type': 'multipart/form-data' },
  })
  return data
}

export async function parseRfpFile(id, key) {
  const { data } = await api.post(`/rfps/${id}/files/${encodeURIComponent(key)}/parse`)
  return data
}

export async function deleteRfpFile(id, key) {
  const { data } = await api.delete(`/rfps/${id}/files/${encodeURIComponent(key)}`)
  return data
}

export async function summarizeRfp(id, fileKey) {
  const { data } = await api.post(`/rfps/${id}/ai/summarize`, null, {
    params: fileKey ? { fileKey } : {},
  })
  return data
}

export async function questionsRfp(id, fileKey) {
  const { data } = await api.post(`/rfps/${id}/ai/questions`, null, {
    params: fileKey ? { fileKey } : {},
  })
  return data
}

export async function complianceRfp(id, fileKey) {
  const { data } = await api.post(`/rfps/${id}/ai/compliance`, null, {
    params: fileKey ? { fileKey } : {},
  })
  return data
}

export async function fetchRfpNotes(id) {
  const { data } = await api.get(`/rfps/${id}/notes`)
  return data
}

export async function addRfpNote(id, text) {
  const { data } = await api.post(`/rfps/${id}/notes`, { text })
  return data
}

export async function updateRfpNote(id, noteId, text) {
  const { data } = await api.patch(`/rfps/${id}/notes/${noteId}`, { text })
  return data
}

export async function deleteRfpNote(id, noteId) {
  const { data } = await api.delete(`/rfps/${id}/notes/${noteId}`)
  return data
}
