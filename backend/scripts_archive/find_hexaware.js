import { db } from "../config/db.js";

async function run() {
  const [result] = await db.query(
    "INSERT INTO customer_contacts (customer_id, contact_name, phone, email, designation, department, is_primary) VALUES (?, ?, ?, ?, ?, ?, ?)",
    [5, "Akshay Mate", "9653618664", "AkshayM@hexaware.com", null, null, 0]
  );
  console.log("✅ Inserted Akshay Mate with id:", result.insertId);
  process.exit(0);
}
run().catch(e => { console.error(e); process.exit(1); });
