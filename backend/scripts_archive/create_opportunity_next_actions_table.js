import { db } from "../config/db.js";

async function run() {
  try {
    console.log("Starting migration to create opportunity_next_actions table...");
    
    // 1. Create table
    await db.query(`
      CREATE TABLE IF NOT EXISTS opportunity_next_actions (
        id INT AUTO_INCREMENT PRIMARY KEY,
        opportunity_id INT NOT NULL,
        next_item VARCHAR(255) DEFAULT NULL,
        dependency VARCHAR(255) DEFAULT NULL,
        due_date DATE DEFAULT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (opportunity_id) REFERENCES sales_opportunities(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);
    console.log("Table opportunity_next_actions created or already exists.");

    // 2. Port existing non-empty next actions from sales_opportunities
    const [opportunities] = await db.query(
      "SELECT id, next_item, dependency, due_date FROM sales_opportunities"
    );
    
    for (const opp of opportunities) {
      if (opp.next_item || opp.dependency || opp.due_date) {
        // Check if already ported
        const [existing] = await db.query(
          "SELECT id FROM opportunity_next_actions WHERE opportunity_id = ? AND next_item = ? AND dependency = ? AND (due_date = ? OR (due_date IS NULL AND ? IS NULL))",
          [opp.id, opp.next_item || null, opp.dependency || null, opp.due_date || null, opp.due_date || null]
        );
        if (existing.length === 0) {
          await db.query(
            "INSERT INTO opportunity_next_actions (opportunity_id, next_item, dependency, due_date) VALUES (?, ?, ?, ?)",
            [opp.id, opp.next_item || null, opp.dependency || null, opp.due_date || null]
          );
          console.log(`Ported next action for opportunity ID ${opp.id}`);
        }
      }
    }
    
    console.log("Migration completed successfully.");
    process.exit(0);
  } catch (error) {
    console.error("Migration failed:", error);
    process.exit(1);
  }
}

run();
