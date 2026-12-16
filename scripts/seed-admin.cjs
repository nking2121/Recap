require("dotenv").config();
const { randomBytes, scryptSync } = require("crypto");
const { Pool } = require("pg");

// Same format as hashPassword in server/auth.ts
function hashPassword(password) {
  const salt = randomBytes(16).toString("hex");
  return `scrypt$${salt}$${scryptSync(password, salt, 64).toString("hex")}`;
}

const pool = new Pool({ connectionString: process.env.DATABASE_URL, ssl: false });

async function main() {
  const [username, password] = process.argv.slice(2);
  if (!username || !password || password.length < 8) {
    console.log("Usage: node scripts/seed-admin.cjs <username> <password of at least 8 characters>");
    process.exitCode = 1;
    await pool.end();
    return;
  }

  const existing = await pool.query("SELECT id FROM users WHERE username = $1", [username]);
  if (existing.rows.length > 0) {
    console.log(`User '${username}' already exists.`);
    await pool.end();
    return;
  }

  await pool.query(
    `INSERT INTO users (username, password, email, role, name, first_name, last_name)
     VALUES ($1, $2, $3, 'admin', $4, $5, $6)`,
    [username, hashPassword(password), "admin@recapems.local", "Admin User", "Admin", "User"]
  );

  console.log(`Created admin user: username='${username}'`);
  await pool.end();
}

main().catch((err) => {
  console.error("Failed to seed admin:", err);
  process.exit(1);
});
