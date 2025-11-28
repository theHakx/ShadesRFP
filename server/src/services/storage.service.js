// Local filesystem-backed storage service for DEV
// Keeps the same interface as the S3/R2 version so the rest of the app remains unchanged.
// Files are stored under: <project_root>/uploads/<key>

import { promises as fs } from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

// Base uploads directory at the project root (same as running cwd)
const uploadsBaseDir = path.join(process.cwd(), 'uploads')

// Resolve a safe absolute path for a given key and ensure no path traversal
function resolveSafePathForKey(key) {
  const segments = key.split('/').filter(Boolean)
  const abs = path.join(uploadsBaseDir, ...segments)
  if (!abs.startsWith(uploadsBaseDir)) {
    const err = new Error('Invalid key path')
    err.status = 400
    throw err
  }
  return abs
}

async function ensureDir(dir) {
  await fs.mkdir(dir, { recursive: true })
}

// Write a buffer to disk at uploads/<key>
export async function putObject({ key, body /* Buffer or Uint8Array */, contentType }) {
  const targetPath = resolveSafePathForKey(key)
  const targetDir = path.dirname(targetPath)
  await ensureDir(targetDir)
  await fs.writeFile(targetPath, body)
  return { key }
}

// Delete uploads/<key> if it exists
export async function deleteObject(key) {
  const targetPath = resolveSafePathForKey(key)
  try {
    await fs.unlink(targetPath)
  } catch (err) {
    if (err.code !== 'ENOENT') throw err
  }
}

// Return a local API URL (relative) that will stream the file via a protected route.
export async function getSignedUrl(key, expiresIn = 60) {
  const encoded = encodeURIComponent(key)
  return `/api/files/raw/${encoded}`
}
