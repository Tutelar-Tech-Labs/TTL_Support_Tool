import { db } from "../config/db.js";

async function run() {
  try {
    await db.query(`
      CREATE TABLE IF NOT EXISTS customer_oem_contacts (
        id INT AUTO_INCREMENT PRIMARY KEY,
        customer_id INT NOT NULL,
        oem VARCHAR(255) NOT NULL,
        name VARCHAR(255) NULL,
        phone VARCHAR(100) NULL,
        email VARCHAR(255) NULL,
        relation VARCHAR(255) NULL,
        remarks TEXT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE
      )
    `);
    console.log("✅ Created 'customer_oem_contacts' table.");
    process.exit(0);
  } catch (err) {
    if (err.code === "ER_TABLE_EXISTS_ERROR") {
      console.log("ℹ️ Table already exists, skipping.");
      process.exit(0);
    }
    console.error("❌ Migration failed:", err);
    process.exit(1);
  }
}

run();
