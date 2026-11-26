import mongoose from 'mongoose';

const projectSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true, maxlength: 120 },
  description: { type: String, default: '', trim: true, maxlength: 2000 },
  repoUrl: { type: String, default: '' },
  liveUrl: { type: String, default: '' },
  tags: { type: [String], default: [] },
  submission: { type: mongoose.Schema.Types.ObjectId, ref: 'Submission', default: null },
  credential: { type: mongoose.Schema.Types.ObjectId, ref: 'Credential', default: null },
}, { timestamps: true });

const portfolioSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true, index: true },
  username: { type: String, required: true, unique: true, lowercase: true, trim: true, match: /^[a-z0-9]+(?:-[a-z0-9]+)*$/ },
  headline: { type: String, default: '', trim: true, maxlength: 160 },
  bio: { type: String, default: '', trim: true, maxlength: 3000 },
  location: { type: String, default: '', trim: true, maxlength: 120 },
  links: { github: { type: String, default: '' }, linkedin: { type: String, default: '' }, website: { type: String, default: '' } },
  projects: { type: [projectSchema], default: [] },
  featuredCredentials: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Credential' }],
  privacy: {
    isPublic: { type: Boolean, default: true }, showEmail: { type: Boolean, default: false },
    showEvidence: { type: Boolean, default: false }, showScores: { type: Boolean, default: true },
    hiddenCredentialIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Credential' }],
  },
  openToWork: { type: Boolean, default: false },
}, { timestamps: true });

export const Portfolio = mongoose.model('Portfolio', portfolioSchema);
export default Portfolio;
