import mysql from 'mysql2/promise';
import dotenv from 'dotenv';
dotenv.config();

async function runMigration() {
  let connection;
  try {
    connection = await mysql.createConnection({
      host: process.env.DB_HOST,
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      database: process.env.DB_NAME,
      port: process.env.DB_PORT
    });

    console.log("[Migration] Checking columns on opportunity_next_actions table...");
    const [nextActionCols] = await connection.query("SHOW COLUMNS FROM opportunity_next_actions");
    const nextActionColNames = nextActionCols.map(c => c.Field);

    if (!nextActionColNames.includes('completed')) {
      console.log("[Migration] Adding completed column to opportunity_next_actions...");
      await connection.query("ALTER TABLE opportunity_next_actions ADD COLUMN completed TINYINT(1) NOT NULL DEFAULT 0 AFTER remarks");
    }

    console.log("[Migration] Migration completed successfully!");
  } catch (error) {
    console.error("[Migration] Error running migration:", error);
  } finally {
    if (connection) await connection.end();
    process.exit(0);
  }
}

runMigration();
