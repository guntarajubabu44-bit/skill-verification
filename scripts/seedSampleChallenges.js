import { connectDB, disconnectDB } from '../config/db.js';
import { Challenge } from '../models/challenge.model.js';
import { Skill } from '../models/skill.model.js';
import { User } from '../models/user.model.js';

if (process.env.NODE_ENV === 'production') throw new Error('Sample challenges are disabled in production.');
try {
  await connectDB();
  const admin = await User.findOne({ role: 'admin' });
  if (!admin) throw new Error('Seed an admin before sample challenges.');
  for (const item of [
    { title: 'Build a REST API', slug: 'sample-build-rest-api', skillSlug: 'node-js', difficulty: 'intermediate' },
    { title: 'Interactive React Dashboard', slug: 'sample-react-dashboard', skillSlug: 'react', difficulty: 'beginner' },
  ]) {
    const skill = await Skill.findOne({ slug: item.skillSlug });
    if (!skill) throw new Error('Seed skills before sample challenges.');
    await Challenge.findOneAndUpdate({ slug: item.slug }, { $set: {
      title: item.title, slug: item.slug, description: 'Sample development challenge. Replace this content before production use.', skill: skill._id,
      difficulty: item.difficulty, rubric: [{ criterion: 'Correctness', weight: 60, maxScore: 100 }, { criterion: 'Code quality', weight: 40, maxScore: 100 }],
      deliverables: ['Source repository', 'Short implementation notes'], estimatedHours: 4, reviewFee: 0, passingScore: 70,
      status: 'published', createdBy: admin._id,
    } }, { upsert: true, new: true });
  }
  console.log('Seeded sample challenges.');
} catch (error) { console.error(`Sample challenge seeding failed: ${error.message}`); process.exitCode = 1; }
finally { await disconnectDB(); }
