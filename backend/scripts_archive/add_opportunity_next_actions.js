import { db } from "../config/db.js";

async function run() {
  try {
    console.log("Adding next_item column...");
    try {
      await db.query("ALTER TABLE sales_opportunities ADD COLUMN next_item VARCHAR(255) DEFAULT NULL");
      console.log("next_item added.");
    } catch (e) {
      if (e.code === 'ER_DUP_FIELDNAME') console.log("next_item already exists.");
      else throw e;
    }

    console.log("Adding dependency column...");
    try {
      await db.query("ALTER TABLE sales_opportunities ADD COLUMN dependency VARCHAR(255) DEFAULT NULL");
      console.log("dependency added.");
    } catch (e) {
      if (e.code === 'ER_DUP_FIELDNAME') console.log("dependency already exists.");
      else throw e;
    }

    console.log("Adding due_date column...");
    try {
      await db.query("ALTER TABLE sales_opportunities ADD COLUMN due_date DATE DEFAULT NULL");
      console.log("due_date added.");
    } catch (e) {
      if (e.code === 'ER_DUP_FIELDNAME') console.log("due_date already exists.");
      else throw e;
    }

    console.log("Migration complete.");
  } catch (error) {
    console.error("Migration error:", error);
  } finally {
    process.exit();
  }
}

run();
