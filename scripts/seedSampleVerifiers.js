import { connectDB, disconnectDB } from '../config/db.js';
import { User } from '../models/user.model.js';
import { VerifierProfile } from '../models/verifierProfile.model.js';
import { Skill } from '../models/skill.model.js';
import { hashPassword } from '../services/auth.service.js';

if (process.env.NODE_ENV === 'production') throw new Error('Sample verifiers are disabled in production.');
const email = process.env.SAMPLE_VERIFIER_EMAIL || 'sample-verifier@skillverification.local';
const password = process.env.SAMPLE_VERIFIER_PASSWORD;
if (!password || password.length < 12) throw new Error('Set SAMPLE_VERIFIER_PASSWORD to a value of at least 12 characters.');
try {
  await connectDB();
  const skill = await Skill.findOne({ slug: 'node-js' });
  if (!skill) throw new Error('Seed skills before sample verifiers.');
  let user = await User.findOne({ email });
  if (!user) user = await User.create({ name: 'Sample Verifier', email, passwordHash: await hashPassword(password), role: 'verifier', emailVerified: true, isActive: true });
  await VerifierProfile.findOneAndUpdate({ user: user._id }, { $set: { company: 'Sample Organization', jobTitle: 'Senior Engineer', expertise: [skill._id], status: 'approved', isAvailable: true, maxActiveReviews: 5 } }, { upsert: true, new: true });
  console.log(`Seeded sample verifier ${email}.`);
} catch (error) { console.error(`Sample verifier seeding failed: ${error.message}`); process.exitCode = 1; }
finally { await disconnectDB(); }
