require('dotenv').config({ path: require('path').join(__dirname, '../../.env') });
const { Pool } = require('pg');

const pool = new Pool({ connectionString: process.env.DATABASE_URL });

async function seed() {
  const adminResult = await pool.query(`SELECT id FROM members WHERE phone = '9999999999'`);
  if (adminResult.rows.length === 0) {
    console.log('Admin not found. Run 001_admin_seed.js first.');
    await pool.end();
    return;
  }
  const adminId = adminResult.rows[0].id;

  const alphaResult = await pool.query(`SELECT id FROM teams WHERE short_name = 'ALPHA'`);
  const betaResult = await pool.query(`SELECT id FROM teams WHERE short_name = 'BETA'`);

  if (alphaResult.rows.length === 0 || betaResult.rows.length === 0) {
    console.log('Teams not found. Run migrations first.');
    await pool.end();
    return;
  }

  const teamAlphaId = alphaResult.rows[0].id;
  const teamBetaId = betaResult.rows[0].id;

  // Schedule 7 days from now
  const scheduledAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

  const existing = await pool.query(`SELECT id FROM matches WHERE title = 'Alpha vs Beta - Weekend Match'`);
  if (existing.rows.length > 0) {
    console.log('Sample match already exists. Skipping.');
    await pool.end();
    return;
  }

  const result = await pool.query(`
    INSERT INTO matches (title, match_type, format, venue, scheduled_at, team_a_id, team_b_id, created_by)
    VALUES ($1, 'internal', 'T10', 'Bangalore Cricket Ground', $2, $3, $4, $5)
    RETURNING id, title, scheduled_at
  `, ['Alpha vs Beta - Weekend Match', scheduledAt, teamAlphaId, teamBetaId, adminId]);

  console.log('Sample match created:', result.rows[0]);
  await pool.end();
}

seed().catch(err => {
  console.error('Seed failed:', err.message);
  process.exit(1);
});
