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

  const existing = await pool.query(
    `SELECT id FROM dues WHERE member_id = $1 AND month = 'March' AND year = 2025`,
    [adminId]
  );
  if (existing.rows.length > 0) {
    console.log('March 2025 due already exists for admin. Skipping.');
    await pool.end();
    return;
  }

  // Last day of March 2025
  const dueDate = new Date(2025, 3, 0); // April 0 = March 31

  const result = await pool.query(`
    INSERT INTO dues (member_id, title, amount, due_date, month, year, created_by)
    VALUES ($1, 'Monthly Due — March 2025', 500, $2, 'March', 2025, $3)
    RETURNING id, title, amount, due_date, status
  `, [adminId, dueDate, adminId]);

  console.log('Due created:', result.rows[0]);
  await pool.end();
}

seed().catch(err => {
  console.error('Seed failed:', err.message);
  process.exit(1);
});
