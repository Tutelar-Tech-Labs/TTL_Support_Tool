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

    if (!nextActionColNames.includes('remarks')) {
      console.log("[Migration] Adding remarks column to opportunity_next_actions...");
      await connection.query("ALTER TABLE opportunity_next_actions ADD COLUMN remarks TEXT NULL AFTER due_date");
    }

    console.log("[Migration] Checking columns on customer_moms table...");
    const [momCols] = await connection.query("SHOW COLUMNS FROM customer_moms");
    const momColNames = momCols.map(c => c.Field);

    if (!momColNames.includes('next_action_id')) {
      console.log("[Migration] Adding next_action_id column to customer_moms...");
      await connection.query("ALTER TABLE customer_moms ADD COLUMN next_action_id INT NULL AFTER opportunity_name");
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
