import { connectDB, disconnectDB } from '../config/db.js';
import { Skill } from '../models/skill.model.js';

const skills = [
  ['JavaScript', 'programming'], ['Python', 'programming'], ['Node.js', 'backend'],
  ['React', 'frontend'], ['SQL', 'data'], ['Cloud Fundamentals', 'cloud'],
];
try {
  await connectDB();
  for (const [name, category] of skills) {
    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    await Skill.findOneAndUpdate({ slug }, { $set: { name, slug, category, isActive: true } }, { upsert: true, new: true });
  }
  console.log(`Seeded ${skills.length} skill definitions.`);
} catch (error) {
  console.error(`Skill seeding failed: ${error.message}`); process.exitCode = 1;
} finally { await disconnectDB(); }
