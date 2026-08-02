import { db } from "../config/db.js";

const linkTables = async () => {
  try {
    console.log("Starting database schema linking...");

    // Helper helper to check and add column with optional foreign key
    const addColumnAndFK = async (tableName, colName, colDef, refTable, refCol) => {
      // 1. Check if column exists
      const [columns] = await db.query(`SHOW COLUMNS FROM ${tableName} LIKE '${colName}'`);
      if (columns.length === 0) {
        console.log(`Adding column '${colName}' to '${tableName}'...`);
        await db.query(`ALTER TABLE ${tableName} ADD COLUMN ${colName} ${colDef}`);
        console.log(`Column '${colName}' added to '${tableName}'.`);

        // 2. Add Foreign Key constraint
        console.log(`Adding Foreign Key constraint on '${colName}' referencing '${refTable}(${refCol})'...`);
        await db.query(`
          ALTER TABLE ${tableName} 
          ADD CONSTRAINT fk_${tableName}_${colName} 
          FOREIGN KEY (${colName}) REFERENCES ${refTable}(${refCol}) 
          ON DELETE SET NULL
        `);
        console.log(`Constraint fk_${tableName}_${colName} added successfully.`);
      } else {
        console.log(`Column '${colName}' already exists in '${tableName}'.`);
      }
    };

    // --- 1. Link tickets table ---
    console.log("\nLinking 'tickets' table...");
    await addColumnAndFK("tickets", "customer_id", "INT NULL", "customers", "id");
    await addColumnAndFK("tickets", "contact_id", "INT NULL", "customer_contacts", "id");
    await addColumnAndFK("tickets", "customer_asset_id", "INT NULL", "customer_assets", "id");

    // --- 2. Link sales_opportunities table ---
    console.log("\nLinking 'sales_opportunities' table...");
    await addColumnAndFK("sales_opportunities", "customer_id", "INT NULL", "customers", "id");
    await addColumnAndFK("sales_opportunities", "contact_id", "INT NULL", "customer_contacts", "id");

    // --- 3. Link pm_projects table ---
    console.log("\nLinking 'pm_projects' table...");
    await addColumnAndFK("pm_projects", "customer_id", "INT NULL", "customers", "id");
    await addColumnAndFK("pm_projects", "contact_id", "INT NULL", "customer_contacts", "id");
    await addColumnAndFK("pm_projects", "opportunity_id", "INT NULL", "sales_opportunities", "id");

    console.log("\n✅ Database tables linked successfully with relationships!");
    process.exit(0);
  } catch (error) {
    console.error("\n❌ Database linking failed:", error);
    process.exit(1);
  }
};

linkTables();
