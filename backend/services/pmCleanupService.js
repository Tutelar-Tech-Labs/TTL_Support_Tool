import cron from "node-cron";
import fs from "fs";
import path from "path";
import { db } from "../config/db.js";

const cleanUnreferencedImages = async () => {
  try {
    const uploadDir = "uploads/pm";
    if (!fs.existsSync(uploadDir)) return;

    const files = fs.readdirSync(uploadDir);
    if (files.length === 0) return;

    console.log(`[PM Cleanup] Scanning ${files.length} uploaded files...`);
    const oneDayAgo = Date.now() - 24 * 60 * 60 * 1000;
    let deletedCount = 0;

    for (const file of files) {
      const filePath = path.join(uploadDir, file);
      
      // Skip directories if any
      if (fs.statSync(filePath).isDirectory()) continue;

      const stat = fs.statSync(filePath);

      // Check if file is older than 24 hours
      if (stat.mtimeMs < oneDayAgo) {
        // Query if this filename exists in DB columns
        const [rows] = await db.query(
          `SELECT id FROM pm_work_items WHERE description_html LIKE ?
           UNION
           SELECT id FROM pm_work_item_comments WHERE comment_html LIKE ?
           UNION
           SELECT id FROM pm_projects WHERE description_html LIKE ?
           UNION
           SELECT id FROM pm_modules WHERE description_html LIKE ?`,
          [`%${file}%`, `%${file}%`, `%${file}%`, `%${file}%`]
        );

        if (rows.length === 0) {
          // Unreferenced: delete file
          fs.unlinkSync(filePath);
          deletedCount++;
        }
      }
    }

    if (deletedCount > 0) {
      console.log(`[PM Cleanup] Successfully deleted ${deletedCount} unreferenced file(s).`);
    } else {
      console.log(`[PM Cleanup] No unreferenced files found to delete.`);
    }
  } catch (err) {
    console.error("[PM Cleanup] Error running cleanup job:", err);
  }
};

export const startPmCleanupCron = () => {
  // Run daily at 12:00 AM IST
  cron.schedule("0 0 * * *", async () => {
    console.log(`[PM Cleanup] Running PM uploads cleanup at ${new Date().toISOString()}`);
    await cleanUnreferencedImages();
  }, {
    timezone: "Asia/Kolkata"
  });

  console.log("[PM Cleanup] Cron job scheduled — will run at 12:00 AM IST daily.");

  // Also run immediately on server start to clean up any old leftover uploads
  cleanUnreferencedImages();
};

export default startPmCleanupCron;
