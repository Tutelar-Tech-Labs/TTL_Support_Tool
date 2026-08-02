import { db } from "../config/db.js";

const migrateCustomerAssets = async () => {
  try {
    console.log("Checking and altering 'customer_assets' table...");

    // 1. Helper helper to check and add column
    const addColumn = async (colName, colDef) => {
      const [columns] = await db.query(`SHOW COLUMNS FROM customer_assets LIKE '${colName}'`);
      if (columns.length === 0) {
        console.log(`Adding column '${colName}'...`);
        await db.query(`ALTER TABLE customer_assets ADD COLUMN ${colName} ${colDef}`);
        console.log(`Column '${colName}' added successfully.`);
      } else {
        console.log(`Column '${colName}' already exists.`);
      }
    };

    // 2. Make asset_type nullable (since it's not required now)
    console.log("Modifying 'asset_type' to be nullable...");
    await db.query("ALTER TABLE customer_assets MODIFY COLUMN asset_type VARCHAR(255) NULL");

    // 3. Add new columns
    await addColumn("oem", "VARCHAR(255) NULL");
    await addColumn("type", "VARCHAR(50) NULL");
    await addColumn("location", "VARCHAR(255) NULL");
    await addColumn("manual", "VARCHAR(255) NULL");
    await addColumn("oem_account_number_2", "VARCHAR(255) NULL");

    // 4. Modify license_no to TEXT to support multiple licenses separated by comma
    console.log("Modifying 'license_no' to TEXT...");
    await db.query("ALTER TABLE customer_assets MODIFY COLUMN license_no TEXT NULL");

    console.log("✅ Database migration for customer_assets complete.");
    process.exit(0);
  } catch (error) {
    console.error("❌ Migration failed:", error);
    process.exit(1);
  }
};

migrateCustomerAssets();
