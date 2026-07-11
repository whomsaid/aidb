const bcrypt = require('bcrypt');
const { pool } = require('../../config/db');
const env = require('../../config/env');

async function seed() {
  const passwordHash = await bcrypt.hash('Password123!', env.bcryptSaltRounds);

  const [adminResult] = await pool.query(
    `INSERT INTO users (name, email, password_hash, role, is_verified)
     VALUES (:name, :email, :password_hash, 'admin', TRUE)
     ON DUPLICATE KEY UPDATE name = VALUES(name)`,
    { name: 'Admin User', email: 'admin@notemind.ai', password_hash: passwordHash },
  );

  const [userResult] = await pool.query(
    `INSERT INTO users (name, email, password_hash, role, is_verified)
     VALUES (:name, :email, :password_hash, 'user', TRUE)
     ON DUPLICATE KEY UPDATE name = VALUES(name)`,
    { name: 'Demo User', email: 'demo@notemind.ai', password_hash: passwordHash },
  );

  const userId = userResult.insertId || (await getUserId('demo@notemind.ai'));

  const [noteResult] = await pool.query(
    `INSERT INTO notes (user_id, title, content) VALUES (:user_id, :title, :content)`,
    {
      user_id: userId,
      title: 'Kickoff meeting notes',
      content:
        'Discussed Q3 roadmap. Need to follow up with design team about onboarding flow. '
        + 'Marketing wants launch assets by end of month. Engineering to finalize API contract by Friday.',
    },
  );

  await pool.query(
    `INSERT INTO tasks (user_id, note_id, title, priority, status, due_date)
     VALUES (:user_id, :note_id, :title, 'high', 'pending', DATE_ADD(CURDATE(), INTERVAL 3 DAY))`,
    { user_id: userId, note_id: noteResult.insertId, title: 'Finalize API contract' },
  );

  // eslint-disable-next-line no-console
  console.log('Seed data inserted. Login with demo@notemind.ai / Password123! or admin@notemind.ai / Password123!');
  process.exit(0);
}

async function getUserId(email) {
  const [rows] = await pool.query('SELECT id FROM users WHERE email = :email', { email });
  return rows[0].id;
}

seed().catch((err) => {
  // eslint-disable-next-line no-console
  console.error('Seeding failed:', err);
  process.exit(1);
});
