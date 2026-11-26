import { connectDB, disconnectDB } from '../config/db.js';
import { rebuildLeaderboards } from '../services/leaderboard.service.js';

try {
  await connectDB();
  const count = await rebuildLeaderboards();
  console.log(`Rebuilt leaderboards for ${count} learners.`);
} catch (error) {
  console.error(`Leaderboard rebuild failed: ${error.message}`);
  process.exitCode = 1;
} finally {
  await disconnectDB();
  process.exit();
}
