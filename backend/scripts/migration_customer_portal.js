import { db } from "../config/db.js";

async function runMigration() {
  try {
    console.log("[Migration] Starting customer portal database migrations...");

    // Helper to safely add column if it doesn't exist
    const addColumnSafely = async (table, column, definition) => {
      try {
        await db.query(`ALTER TABLE \`${table}\` ADD COLUMN \`${column}\` ${definition}`);
        console.log(`[Migration] Added column ${column} to table ${table}.`);
      } catch (err) {
        if (err.code === 'ER_DUP_COLUMN_NAME' || err.message.includes('Multiple columns') || err.message.includes('Duplicate column')) {
          console.log(`[Migration] Column ${column} already exists in table ${table}, skipping.`);
        } else {
          console.error(`[Migration] Error adding column ${column} to table ${table}:`, err.message);
        }
      }
    };

    // 1. Alter customers table
    console.log("[Migration] Altering 'customers' table...");
    await addColumnSafely('customers', 'customer_type', 'VARCHAR(100) NULL');
    await addColumnSafely('customers', 'hq_location', 'VARCHAR(255) NULL');
    await addColumnSafely('customers', 'website', 'VARCHAR(255) NULL');
    await addColumnSafely('customers', 'num_users', 'INT DEFAULT 0');
    await addColumnSafely('customers', 'num_sites', 'INT DEFAULT 0');
    await addColumnSafely('customers', 'business_notes', 'TEXT NULL');

    // 2. Alter customer_contacts table
    console.log("[Migration] Altering 'customer_contacts' table...");
    await addColumnSafely('customer_contacts', 'designation', 'VARCHAR(255) NULL');
    await addColumnSafely('customer_contacts', 'department', 'VARCHAR(255) NULL');
    await addColumnSafely('customer_contacts', 'is_primary', 'BOOLEAN DEFAULT FALSE');

    // 3. Create customer_locations table
    console.log("[Migration] Creating 'customer_locations' table...");
    await db.query(`
      CREATE TABLE IF NOT EXISTS customer_locations (
        id INT AUTO_INCREMENT PRIMARY KEY,
        customer_id INT NOT NULL,
        location_name VARCHAR(255) NOT NULL,
        address TEXT,
        city VARCHAR(255),
        country VARCHAR(255),
        contact_person VARCHAR(255),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE
      )
    `);

    // 4. Create customer_technologies table
    console.log("[Migration] Creating 'customer_technologies' table...");
    await db.query(`
      CREATE TABLE IF NOT EXISTS customer_technologies (
        id INT AUTO_INCREMENT PRIMARY KEY,
        customer_id INT NOT NULL,
        technology VARCHAR(255) NOT NULL,
        product VARCHAR(255) NOT NULL,
        licenses TEXT,
        end_date DATE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE
      )
    `);

    // 5. Create customer_support_contracts table
    console.log("[Migration] Creating 'customer_support_contracts' table...");
    await db.query(`
      CREATE TABLE IF NOT EXISTS customer_support_contracts (
        id INT AUTO_INCREMENT PRIMARY KEY,
        customer_id INT NOT NULL,
        support_type VARCHAR(255) NOT NULL,
        coverage VARCHAR(255) NOT NULL,
        start_date DATE,
        end_date DATE,
        status VARCHAR(50) DEFAULT 'Active',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE
      )
    `);

    // 6. Create customer_moms table
    console.log("[Migration] Creating 'customer_moms' table...");
    await db.query(`
      CREATE TABLE IF NOT EXISTS customer_moms (
        id INT AUTO_INCREMENT PRIMARY KEY,
        customer_id INT NOT NULL,
        meeting_title VARCHAR(255) NOT NULL,
        meeting_date DATE NOT NULL,
        participants TEXT,
        discussion TEXT,
        ai_summary TEXT,
        internal_notes TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE
      )
    `);

    // 7. Create customer_action_items table
    console.log("[Migration] Creating 'customer_action_items' table...");
    await db.query(`
      CREATE TABLE IF NOT EXISTS customer_action_items (
        id INT AUTO_INCREMENT PRIMARY KEY,
        customer_id INT NOT NULL,
        mom_id INT NULL,
        owner VARCHAR(255) NOT NULL,
        task TEXT NOT NULL,
        due_date DATE,
        status VARCHAR(50) DEFAULT 'Pending',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE,
        FOREIGN KEY (mom_id) REFERENCES customer_moms(id) ON DELETE CASCADE
      )
    `);

    // 8. Create customer_timelines table
    console.log("[Migration] Creating 'customer_timelines' table...");
    await db.query(`
      CREATE TABLE IF NOT EXISTS customer_timelines (
        id INT AUTO_INCREMENT PRIMARY KEY,
        customer_id INT NOT NULL,
        date DATETIME NOT NULL,
        type VARCHAR(50) NOT NULL,
        activity VARCHAR(255) NOT NULL,
        description TEXT,
        owner VARCHAR(255),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE
      )
    `);

    console.log("[Migration] Database migrations completed successfully!");
    process.exit(0);
  } catch (error) {
    console.error("[Migration] Migration error:", error);
    process.exit(1);
  }
}

runMigration();
