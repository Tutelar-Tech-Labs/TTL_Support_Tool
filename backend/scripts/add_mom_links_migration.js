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

    console.log("[Migration] Checking columns on customer_moms table...");

    const [columns] = await connection.query("SHOW COLUMNS FROM customer_moms");
    const existingColNames = columns.map(c => c.Field);

    if (!existingColNames.includes('opportunity_name')) {
      console.log("[Migration] Adding opportunity_name column to customer_moms...");
      await connection.query("ALTER TABLE customer_moms ADD COLUMN opportunity_name VARCHAR(255) NULL AFTER discussion");
    }

    if (!existingColNames.includes('ticket_number')) {
      console.log("[Migration] Adding ticket_number column to customer_moms...");
      await connection.query("ALTER TABLE customer_moms ADD COLUMN ticket_number VARCHAR(100) NULL AFTER opportunity_name");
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
