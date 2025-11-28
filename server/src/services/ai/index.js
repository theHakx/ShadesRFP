const providerName = process.env.AI_PROVIDER || 'mock'

export function getProvider() {
  if (providerName === 'ollama') {
    return import('./ollama.js').then(m => m.default)
  }
  return import('./mock.js').then(m => m.default)
}
