require("dotenv").config();
const { Pool } = require("pg");

const pool = new Pool({ connectionString: process.env.DATABASE_URL, ssl: false });

async function main() {
  const username = process.argv[2] || "admin";
  const password = process.argv[3] || "admin123";

  const existing = await pool.query("SELECT id FROM users WHERE username = $1", [username]);
  if (existing.rows.length > 0) {
    console.log(`User '${username}' already exists.`);
    await pool.end();
    return;
  }

  await pool.query(
    `INSERT INTO users (username, password, email, role, name, first_name, last_name)
     VALUES ($1, $2, $3, 'admin', $4, $5, $6)`,
    [username, password, "admin@recapems.local", "Admin User", "Admin", "User"]
  );

  console.log(`Created admin user: username='${username}' password='${password}'`);
  await pool.end();
}

main().catch((err) => {
  console.error("Failed to seed admin:", err);
  process.exit(1);
});
