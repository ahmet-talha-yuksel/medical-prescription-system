import pool from '../db.js';

// Finds medicines whose name contains the search text (max 20 results).
// The "?" placeholder keeps the query safe from SQL injection.
export async function searchMedicines(search = '') {
  const [rows] = await pool.execute(
    `SELECT id, name, unit, stock_quantity
     FROM medicines
     WHERE name LIKE ?
     ORDER BY name
     LIMIT 20`,
    [`%${search.trim()}%`]
  );
  return rows;
}