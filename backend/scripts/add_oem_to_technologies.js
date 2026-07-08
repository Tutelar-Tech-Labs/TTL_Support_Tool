import { db } from "../config/db.js";

async function addOemToTechnologies() {
  try {
    await db.query(
      "ALTER TABLE customer_technologies ADD COLUMN oem VARCHAR(255) NULL AFTER licenses"
    );
    console.log("✅ Added 'oem' column to customer_technologies table.");
    process.exit(0);
  } catch (err) {
    if (err.code === "ER_DUP_COLUMN_NAME") {
      console.log("ℹ️ Column 'oem' already exists, skipping.");
      process.exit(0);
    }
    console.error("❌ Migration failed:", err);
    process.exit(1);
  }
}

addOemToTechnologies();
