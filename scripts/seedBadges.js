import { connectDB, disconnectDB } from '../config/db.js';
import { BadgeDefinition } from '../models/badgeDefinition.model.js';

const badges = [
  { key: 'first-credential', name: 'First Credential', description: 'Earn your first active credential.', criteria: { type: 'credentials', threshold: 1 }, tier: 'bronze' },
  { key: 'five-credentials', name: 'Credential Collector', description: 'Earn five active credentials.', criteria: { type: 'credentials', threshold: 5 }, tier: 'silver' },
  { key: 'skill-master', name: 'Skill Master', description: 'Earn three advanced credentials in one skill.', criteria: { type: 'advanced_in_skill', threshold: 3 }, tier: 'gold' },
  { key: 'fast-learner', name: 'Fast Learner', description: 'Earn your first credential within 30 days of joining.', criteria: { type: 'first_credential_days', threshold: 30 }, tier: 'silver' },
];

try {
  await connectDB();
  for (const badge of badges) await BadgeDefinition.findOneAndUpdate({ key: badge.key }, { $set: badge }, { upsert: true, new: true });
  console.log(`Seeded ${badges.length} badge definitions.`);
} catch (error) {
  console.error(`Badge seeding failed: ${error.message}`);
  process.exitCode = 1;
} finally {
  await disconnectDB();
  process.exit();
}
