import { db } from '../config/db.js';

async function migrateStatusNames() {
  try {
    console.log("Updating tickets table status column ENUM...");
    await db.query(`
      ALTER TABLE tickets 
      MODIFY COLUMN status ENUM('Open', 'In Progress', 'Pending Customer', 'Pending TAC', 'Pending from Customer', 'Pending with Palo Alto TAC', 'Closed') 
      DEFAULT 'Open'
    `);
    console.log("Status ENUM updated successfully.");

    const [res1] = await db.query("UPDATE tickets SET status = 'Pending Customer' WHERE status = 'Pending from Customer'");
    const [res2] = await db.query("UPDATE tickets SET status = 'Pending TAC' WHERE status = 'Pending with Palo Alto TAC'");

    console.log(`Updated ${res1.affectedRows} tickets to 'Pending Customer'.`);
    console.log(`Updated ${res2.affectedRows} tickets to 'Pending TAC'.`);
    process.exit(0);
  } catch (err) {
    console.error("Migration error:", err);
    process.exit(1);
  }
}

migrateStatusNames();
