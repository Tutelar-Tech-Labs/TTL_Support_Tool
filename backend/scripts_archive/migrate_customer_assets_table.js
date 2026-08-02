import { db } from "../config/db.js";

async function run() {
  const connection = await db.getConnection();
  try {
    console.log("Starting migration: Separating Company Assets & Client Assets...");
    await connection.beginTransaction();

    // 1. Create customer_assets table
    console.log("Creating 'customer_assets' table...");
    await connection.query(`
      CREATE TABLE IF NOT EXISTS customer_assets (
        id INT AUTO_INCREMENT PRIMARY KEY,
        customer_id INT NOT NULL,
        asset_type VARCHAR(100) NOT NULL,
        asset_name VARCHAR(255) NULL,
        model_no VARCHAR(255) NULL,
        serial_no VARCHAR(255) NULL,
        license_no VARCHAR(255) NULL,
        specs TEXT NULL,
        given_date DATE NULL,
        expiry_date DATE NULL,
        oem_account_number VARCHAR(255) NULL,
        status VARCHAR(50) DEFAULT 'Active',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE
      )
    `);
    console.log("✅ 'customer_assets' table ready");

    // 2. Select any existing customer assets from assets table
    console.log("Checking for existing client-deployed assets in 'assets' table...");
    // Check if customer_id column exists first, in case migration was run already or DB is clean
    const [columns] = await connection.query(`
      SHOW COLUMNS FROM assets LIKE 'customer_id'
    `);

    if (columns.length > 0) {
      const [existingAssets] = await connection.query(`
        SELECT * FROM assets WHERE customer_id IS NOT NULL
      `);
      console.log(`Found ${existingAssets.length} assets to migrate.`);

      // 3. Insert them into customer_assets table
      for (const asset of existingAssets) {
        console.log(`Migrating asset ID ${asset.id} (${asset.asset_type}) for customer ID ${asset.customer_id}...`);
        await connection.query(`
          INSERT INTO customer_assets (
            customer_id, asset_type, asset_name, model_no, serial_no, license_no, 
            specs, given_date, expiry_date, oem_account_number, status, created_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `, [
          asset.customer_id,
          asset.asset_type,
          asset.asset_name,
          asset.model_no,
          asset.serial_no,
          asset.license_no,
          asset.specs,
          asset.given_date,
          asset.expiry_date,
          asset.oem_account_number,
          asset.status === 'assigned_customer' ? 'Active' : asset.status,
          asset.created_at
        ]);
      }

      // 4. Drop the foreign key and column from assets table
      console.log("Removing customer_id foreign key constraint and column from assets table...");
      try {
        // Find foreign key constraint name on customer_id
        const [fkRows] = await connection.query(`
          SELECT CONSTRAINT_NAME 
          FROM INFORMATION_SCHEMA.KEY_COLUMN_USAGE 
          WHERE TABLE_SCHEMA = DATABASE() 
            AND TABLE_NAME = 'assets' 
            AND COLUMN_NAME = 'customer_id'
        `);
        for (const fkRow of fkRows) {
          console.log(`Dropping foreign key constraint ${fkRow.CONSTRAINT_NAME}...`);
          await connection.query(`ALTER TABLE assets DROP FOREIGN KEY ${fkRow.CONSTRAINT_NAME}`);
        }
        
        console.log("Dropping customer_id column from 'assets'...");
        await connection.query(`ALTER TABLE assets DROP COLUMN customer_id`);
        console.log("✅ Dropped customer_id column from assets");
      } catch (e) {
        console.warn("Could not drop customer_id column or constraint:", e.message);
      }
    } else {
      console.log("ℹ️ No 'customer_id' column found in 'assets' table, skipping data migration.");
    }

    await connection.commit();
    console.log("✅ Migration completed successfully!");
    process.exit(0);
  } catch (err) {
    await connection.rollback();
    console.error("❌ Migration failed:", err);
    process.exit(1);
  } finally {
    connection.release();
  }
}

run();
