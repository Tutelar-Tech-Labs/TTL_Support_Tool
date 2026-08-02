import { db } from "../config/db.js";

const addCustomer = async () => {
  try {
    console.log("Checking if customer 'Qube Cinema' already exists...");
    const [existing] = await db.query("SELECT * FROM customers WHERE name = ?", ["Qube Cinema"]);

    let customerId;
    if (existing.length > 0) {
      customerId = existing[0].id;
      console.log(`Customer 'Qube Cinema' already exists with ID: ${customerId}`);
    } else {
      console.log("Customer does not exist. Creating new customer 'Qube Cinema'...");
      const [insertCust] = await db.query(
        "INSERT INTO customers (name, contact_name, phone, email) VALUES (?, ?, ?, ?)",
        ["Qube Cinema", "Saravanan", "9043001354", "saravananav@qubecinema.com"]
      );
      customerId = insertCust.insertId;
      console.log(`✅ Created customer 'Qube Cinema' with ID: ${customerId}`);
    }

    console.log("Checking if contact 'Saravanan' already exists for this customer...");
    const [existingContact] = await db.query(
      "SELECT * FROM customer_contacts WHERE customer_id = ? AND contact_name = ?",
      [customerId, "Saravanan"]
    );

    if (existingContact.length > 0) {
      console.log(`Contact 'Saravanan' already exists with ID: ${existingContact[0].id}`);
    } else {
      console.log("Inserting contact 'Saravanan' into customer_contacts...");
      const [insertContact] = await db.query(
        "INSERT INTO customer_contacts (customer_id, contact_name, phone, email, is_primary) VALUES (?, ?, ?, ?, ?)",
        [customerId, "Saravanan", "9043001354", "saravananav@qubecinema.com", 1]
      );
      console.log(`✅ Inserted contact 'Saravanan' with ID: ${insertContact.insertId}`);
    }

    console.log("✅ Done adding Qube Cinema customer info.");
    process.exit(0);
  } catch (error) {
    console.error("❌ Failed to add customer info:", error);
    process.exit(1);
  }
};

addCustomer();
