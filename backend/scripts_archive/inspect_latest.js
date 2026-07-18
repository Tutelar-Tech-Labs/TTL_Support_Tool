import { db } from "../config/db.js";

async function run() {
  try {
    const [columns] = await db.query("SHOW COLUMNS FROM tickets");
    console.log("Columns of tickets table:");
    columns.forEach(c => {
      if (c.Field === 'open_date' || c.Field === 'close_date') {
        console.log(c.Field, ":", c.Type, "Null:", c.Null, "Key:", c.Key, "Default:", c.Default);
      }
    });
    process.exit(0);
  } catch (err) {
    console.error(err);
    process.exit(1);
  }
}

run();
