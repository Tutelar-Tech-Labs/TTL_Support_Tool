
import { db } from "../config/db.js";

const addColumnsIfNotExist = async (tableName, columnName, columnDef) => {
  try {
    const [rows] = await db.query(`
      SELECT COLUMN_NAME 
      FROM INFORMATION_SCHEMA.COLUMNS 
      WHERE TABLE_SCHEMA = DATABASE() 
        AND TABLE_NAME = ? 
        AND COLUMN_NAME = ?
    `, [tableName, columnName]);

    if (rows.length === 0) {
      await db.query(`ALTER TABLE ${tableName} ADD COLUMN ${columnName} ${columnDef}`);
      console.log(`  + Added column ${columnName} to ${tableName}`);
      return true;
    } else {
      console.log(`  ~ Column ${columnName} already exists in ${tableName}`);
      return false;
    }
  } catch (err) {
    console.error(`  x Error adding column ${columnName}:`, err.message);
    throw err;
  }
};

const run = async () => {
  try {
    console.log("\nAdding status tracking columns to sales_opportunities table...\n");

    await addColumnsIfNotExist(
      "sales_opportunities",
      "hold_due_date",
      "DATE NULL AFTER activity"
    );

    await addColumnsIfNotExist(
      "sales_opportunities",
      "hold_remarks",
      "TEXT NULL AFTER hold_due_date"
    );

    await addColumnsIfNotExist(
      "sales_opportunities",
      "lost_remarks",
      "TEXT NULL AFTER hold_remarks"
    );

    await addColumnsIfNotExist(
      "sales_opportunities",
      "won_remarks",
      "TEXT NULL AFTER lost_remarks"
    );

    console.log("\n✅ Migration completed successfully!");
    console.log("\nNew columns added:");
    console.log("  - hold_due_date    (DATE)     : Hold due date for paused opportunities");
    console.log("  - hold_remarks     (TEXT)     : Remarks when putting on hold");
    console.log("  - lost_remarks     (TEXT)     : Reason/loss remarks");
    console.log("  - won_remarks      (TEXT)     : Optional win remarks");
    console.log("\nNew stage_status values supported:");
    console.log("  - Won, Lost, Hold (in addition to existing In Progress)");
    process.exit(0);
  } catch (err) {
    console.error("\n❌ Migration failed:", err.message);
    if (err.sql) {
      console.error("SQL:", err.sql);
    }
    process.exit(1);
  }
};

run();
