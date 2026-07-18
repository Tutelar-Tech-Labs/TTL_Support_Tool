import { db } from "../config/db.js";

async function executeMigration() {
  const connection = await db.getConnection();
  try {
    console.log("Starting database migration for Customer and Asset Management V2...");
    await connection.beginTransaction();

    // 1. Add fields to assets table
    console.log("Adding license_no and expiry_date to assets table...");
    try {
      await connection.query("ALTER TABLE assets ADD COLUMN license_no VARCHAR(255) NULL");
      console.log("✅ Added license_no column to assets");
    } catch (e) {
      if (e.code === 'ER_DUP_FIELDNAME') {
        console.log("ℹ️ license_no column already exists, skipping...");
      } else {
        throw e;
      }
    }

    try {
      await connection.query("ALTER TABLE assets ADD COLUMN expiry_date DATE NULL");
      console.log("✅ Added expiry_date column to assets");
    } catch (e) {
      if (e.code === 'ER_DUP_FIELDNAME') {
        console.log("ℹ️ expiry_date column already exists, skipping...");
      } else {
        throw e;
      }
    }

    // 2. Add fields to customers table
    console.log("Adding industry, customer_tier, sales_owner, status, onboarding_date to customers table...");
    try {
      await connection.query("ALTER TABLE customers ADD COLUMN industry VARCHAR(100) NULL");
      console.log("✅ Added industry column to customers");
    } catch (e) {
      if (e.code === 'ER_DUP_FIELDNAME') {
        console.log("ℹ️ industry column already exists, skipping...");
      } else {
        throw e;
      }
    }

    try {
      await connection.query("ALTER TABLE customers ADD COLUMN customer_tier VARCHAR(50) NULL");
      console.log("✅ Added customer_tier column to customers");
    } catch (e) {
      if (e.code === 'ER_DUP_FIELDNAME') {
        console.log("ℹ️ customer_tier column already exists, skipping...");
      } else {
        throw e;
      }
    }

    try {
      await connection.query("ALTER TABLE customers ADD COLUMN sales_owner VARCHAR(255) NULL");
      console.log("✅ Added sales_owner column to customers");
    } catch (e) {
      if (e.code === 'ER_DUP_FIELDNAME') {
        console.log("ℹ️ sales_owner column already exists, skipping...");
      } else {
        throw e;
      }
    }

    try {
      await connection.query("ALTER TABLE customers ADD COLUMN status VARCHAR(50) DEFAULT 'Active'");
      console.log("✅ Added status column to customers");
    } catch (e) {
      if (e.code === 'ER_DUP_FIELDNAME') {
        console.log("ℹ️ status column already exists, skipping...");
      } else {
        throw e;
      }
    }

    try {
      await connection.query("ALTER TABLE customers ADD COLUMN onboarding_date DATE NULL");
      console.log("✅ Added onboarding_date column to customers");
    } catch (e) {
      if (e.code === 'ER_DUP_FIELDNAME') {
        console.log("ℹ️ onboarding_date column already exists, skipping...");
      } else {
        throw e;
      }
    }

    await connection.commit();
    console.log("✅ Migration completed successfully!");
    process.exit(0);
  } catch (error) {
    await connection.rollback();
    console.error("❌ Migration failed:", error);
    process.exit(1);
  } finally {
    connection.release();
  }
}

executeMigration();
