import { db } from "../config/db.js";

async function run() {
  try {
    console.log("Starting migration to add oem_account_number to assets table...");
    
    // Check if column exists first
    const [columns] = await db.query("SHOW COLUMNS FROM assets LIKE 'oem_account_number'");
    if (columns.length === 0) {
      await db.query("ALTER TABLE assets ADD COLUMN oem_account_number VARCHAR(255) DEFAULT NULL");
      console.log("✅ Added oem_account_number column to assets table");
    } else {
      console.log("ℹ️ oem_account_number column already exists, skipping...");
    }
    
    process.exit(0);
  } catch (error) {
    console.error("Migration failed:", error);
    process.exit(1);
  }
}

run();
