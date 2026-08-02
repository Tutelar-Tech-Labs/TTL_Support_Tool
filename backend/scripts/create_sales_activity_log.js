import { db } from "../config/db.js";

const run = async () => {
  try {
    await db.query(`
      CREATE TABLE IF NOT EXISTS sales_activity_log (
        id INT AUTO_INCREMENT PRIMARY KEY,
        opportunity_id INT NOT NULL,
        activity_date DATE NOT NULL,
        sales_engineer_id INT NULL,
        technical_engineer_id INT NULL,
        customer_person VARCHAR(255) NULL,
        notes TEXT NULL,
        stage INT NULL,
        activity VARCHAR(500) NULL,
        created_by INT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (opportunity_id) REFERENCES sales_opportunities(id) ON DELETE CASCADE,
        FOREIGN KEY (sales_engineer_id) REFERENCES users(id) ON DELETE SET NULL,
        FOREIGN KEY (technical_engineer_id) REFERENCES users(id) ON DELETE SET NULL
      )
    `);
    console.log("sales_activity_log table created successfully");
    process.exit(0);
  } catch (err) {
    console.error("Error:", err.message);
    process.exit(1);
  }
};

run();
