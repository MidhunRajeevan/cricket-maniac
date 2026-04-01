require('dotenv').config({ path: require('path').join(__dirname, '../../.env') });
const { Pool } = require('pg');
const pool = new Pool({ connectionString: process.env.DATABASE_URL });

async function seed() {
  const adminResult = await pool.query(`SELECT id FROM members WHERE phone = '9999999999'`);
  if (!adminResult.rows.length) { console.log('Admin not found.'); await pool.end(); return; }
  const adminId = adminResult.rows[0].id;

  const existing = await pool.query(`SELECT id FROM charity_causes WHERE title = 'Support for Flood Relief'`);
  if (existing.rows.length) { console.log('Charity cause already exists. Skipping.'); await pool.end(); return; }

  const result = await pool.query(`
    INSERT INTO charity_causes (title, description, target_amount, beneficiary_name, beneficiary_details, created_by)
    VALUES ($1, $2, 50000, 'Red Cross Kerala', 'Donations go directly to flood relief operations in Kerala', $3)
    RETURNING id, title, target_amount, status
  `, ['Support for Flood Relief', 'Contributing to Kerala flood victims through Red Cross', adminId]);

  console.log('Charity cause created:', result.rows[0]);
  await pool.end();
}

seed().catch(err => { console.error('Seed failed:', err.message); process.exit(1); });
