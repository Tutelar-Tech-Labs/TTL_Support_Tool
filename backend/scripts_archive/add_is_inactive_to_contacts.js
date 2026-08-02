import { db } from "../config/db.js";

const addInactiveColumn = async () => {
  try {
    console.log("Checking if is_inactive column exists in customer_contacts table...");
    
    // Check if column exists
    const [columns] = await db.query("SHOW COLUMNS FROM customer_contacts LIKE 'is_inactive'");
    
    if (columns.length === 0) {
      console.log("Adding is_inactive column to customer_contacts table...");
      await db.query(`
        ALTER TABLE customer_contacts 
        ADD COLUMN is_inactive BOOLEAN DEFAULT FALSE
      `);
      console.log("Successfully added is_inactive column.");
    } else {
      console.log("is_inactive column already exists.");
    }
    
    process.exit(0);
  } catch (error) {
    console.error("Failed to alter customer_contacts table:", error);
    process.exit(1);
  }
};

addInactiveColumn();
