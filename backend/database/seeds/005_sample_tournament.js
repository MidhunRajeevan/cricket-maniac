require('dotenv').config({ path: require('path').join(__dirname, '../../.env') });
const { Pool } = require('pg');

const pool = new Pool({ connectionString: process.env.DATABASE_URL });

async function seed() {
  const adminResult = await pool.query(`SELECT id FROM members WHERE phone = '9999999999'`);
  if (!adminResult.rows.length) { console.log('Admin not found.'); await pool.end(); return; }
  const adminId = adminResult.rows[0].id;

  const existing = await pool.query(`SELECT id FROM tournaments WHERE name = 'Cricket Maniac Premier League 2025'`);
  if (existing.rows.length) { console.log('Tournament already exists. Skipping.'); await pool.end(); return; }

  const now = new Date();
  const startDate = new Date(now.getFullYear(), now.getMonth() + 3, 1);
  const endDate = new Date(now.getFullYear(), now.getMonth() + 3, 30);
  const regDeadline = new Date(now.getFullYear(), now.getMonth() + 2, 20);

  const result = await pool.query(`
    INSERT INTO tournaments (name, description, status, format, venue, start_date, end_date,
      registration_deadline, max_teams, entry_fee, prize_pool, created_by)
    VALUES ($1, $2, 'registration_open', 'knockout', 'Bangalore Cricket Stadium',
      $3, $4, $5, 8, 1000, 'Winner: Trophy + Rs.10,000 | Runner-up: Rs.5,000', $6)
    RETURNING id, name, status, start_date
  `, ['Cricket Maniac Premier League 2025',
      'Annual club cricket tournament open to all teams.',
      startDate, endDate, regDeadline, adminId]);

  console.log('Tournament created:', result.rows[0]);
  await pool.end();
}

seed().catch(err => { console.error('Seed failed:', err.message); process.exit(1); });
