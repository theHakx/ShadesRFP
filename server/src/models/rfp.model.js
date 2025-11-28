import mongoose from "mongoose"

const FileSchema = new mongoose.Schema({
  key: String,
  name: String,
  type: String,
  size: Number,

  // track where this file came from (internal vs external applicant)
  source: { type: String, enum: ['internal', 'external'], default: 'internal' },
  uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },

  extractedPath: String,
  textChecksum: String,
  parsed: {
    status: { type: String, enum: ['pending', 'succeeded', 'failed'], default: undefined },
    pages: Number,
    wordCount: Number,
    error: String,
    updatedAt: { type: Date }
  },
  aiSummary: {
    summary: String,
    highlights: [String],
    createdAt: { type: Date },
  },
  aiQuestions: {
    questions: [String],
    createdAt: { type: Date },
  },
  aiCompliance: {
    score: Number,
    gaps: [String],
    items: [mongoose.Schema.Types.Mixed],
    createdAt: { type: Date },
  },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
})

const NoteSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  text: { type: String, required: true, trim: true },
  createdAt: { type: Date, default: Date.now }
})

const ExternalApplicationSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  companyName: { type: String, trim: true },
  contactName: { type: String, trim: true },
  contactEmail: { type: String, trim: true },
  message: { type: String, trim: true },
  createdAt: { type: Date, default: Date.now },
})

const RfpSchema = new mongoose.Schema({
  orgId: { type: mongoose.Schema.Types.ObjectId, ref: 'Org', required: true, index: true },
  title: { type: String, required: true, trim: true },
  buyer: { type: String, trim: true, default: '' },
  dueAt: { type: Date },
  status: { type: String, default: 'draft' },
  complianceScore: { type: Number, default: 0 },

  // Additional descriptive metadata
  summary: { type: String, trim: true, default: '' },
  category: { type: String, trim: true, default: '' },
  department: { type: String, trim: true, default: '' },
  estimatedBudget: { type: Number },
  location: { type: String, trim: true, default: '' },

  // IMPORTANT: array of subdocuments, not strings
  files: [FileSchema],

  notes: [NoteSchema],
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  assignees: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],

  externalApplications: [ExternalApplicationSchema],

  public: {
    isPublished: { type: Boolean, default: false },
  },
}, { timestamps: true })

export default mongoose.model('Rfp', RfpSchema)