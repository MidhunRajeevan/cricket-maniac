require('dotenv').config({ path: require('path').join(__dirname, '../../.env') });
const { Pool } = require('pg');

const pool = new Pool({ connectionString: process.env.DATABASE_URL });

async function seed() {
  const adminResult = await pool.query(`SELECT id FROM members WHERE phone = '9999999999'`);
  if (!adminResult.rows.length) { console.log('Admin not found.'); await pool.end(); return; }
  const adminId = adminResult.rows[0].id;

  const existing = await pool.query(`SELECT id FROM events WHERE title = 'Cricket Maniac Annual Day 2025'`);
  if (existing.rows.length) { console.log('Event already exists. Skipping.'); await pool.end(); return; }

  const scheduledAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);

  const result = await pool.query(`
    INSERT INTO events (title, description, event_type, status, venue, scheduled_at,
      is_paid, ticket_price, created_by)
    VALUES ($1, $2, 'annual_day', 'upcoming', 'Bangalore Club House',
      $3, FALSE, 0, $4)
    RETURNING id, title, scheduled_at, status
  `, ['Cricket Maniac Annual Day 2025',
      'Annual celebration for all club members and their families.',
      scheduledAt, adminId]);

  console.log('Event created:', result.rows[0]);
  await pool.end();
}

seed().catch(err => { console.error('Seed failed:', err.message); process.exit(1); });
