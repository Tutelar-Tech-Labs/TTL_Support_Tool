import { db } from "../config/db.js";

async function run() {
  try {
    console.log("Altering columns to LONGTEXT to prevent Base64 image truncation...");
    
    await db.query("ALTER TABLE pm_work_items MODIFY COLUMN description LONGTEXT DEFAULT NULL;");
    console.log("✓ pm_work_items.description altered to LONGTEXT");

    await db.query("ALTER TABLE pm_work_items MODIFY COLUMN description_html LONGTEXT DEFAULT NULL;");
    console.log("✓ pm_work_items.description_html altered to LONGTEXT");

    await db.query("ALTER TABLE pm_work_item_comments MODIFY COLUMN comment_html LONGTEXT NOT NULL;");
    console.log("✓ pm_work_item_comments.comment_html altered to LONGTEXT");

    await db.query("ALTER TABLE pm_projects MODIFY COLUMN description LONGTEXT DEFAULT NULL;");
    console.log("✓ pm_projects.description altered to LONGTEXT");

    await db.query("ALTER TABLE pm_projects MODIFY COLUMN description_html LONGTEXT DEFAULT NULL;");
    console.log("✓ pm_projects.description_html altered to LONGTEXT");

    console.log("Database altered successfully!");
    process.exit(0);
  } catch (error) {
    console.error("Failed to alter database:", error);
    process.exit(1);
  }
}

run();
