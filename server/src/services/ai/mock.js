export default {
  name: 'mock',
  model: 'mock-model',
  async summarize({ text }) {
    const snippet = (text || '').slice(0, 400).replace(/\s+/g, ' ').trim()
    return {
      summary: `Mock summary: ${snippet || 'No content'}`,
      highlights: [
        'Mock: key requirement 1',
        'Mock: key requirement 2'
      ]
    }
  },
  async questions({ text }) {
    const topic = (text || '').slice(0, 80).replace(/\s+/g, ' ').trim() || 'the RFP'
    return {
      questions: [
        `What are the exact deliverables and acceptance criteria for ${topic}?`,
        `Are there any mandatory certifications or standards required?`,
        `What is the expected timeline and key milestones?`,
        `How will success be measured (KPIs)?`,
        `Are there budget constraints or payment terms we should note?`
      ]
    }
  }
}
