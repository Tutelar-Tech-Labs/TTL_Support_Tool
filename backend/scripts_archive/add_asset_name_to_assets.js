import { db } from "../config/db.js";

async function run() {
  try {
    console.log("Starting migration to add asset_name to assets table...");
    
    // Check if column exists first
    const [columns] = await db.query("SHOW COLUMNS FROM assets LIKE 'asset_name'");
    if (columns.length === 0) {
      await db.query("ALTER TABLE assets ADD COLUMN asset_name VARCHAR(255) DEFAULT NULL");
      console.log("✅ Added asset_name column to assets table");
    } else {
      console.log("ℹ️ asset_name column already exists, skipping...");
    }
    
    process.exit(0);
  } catch (error) {
    console.error("Migration failed:", error);
    process.exit(1);
  }
}

run();
