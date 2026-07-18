import { db } from '../config/db.js';

const checkRecent = async () => {
    try {
        console.log("--- 🕵️ Checking Recent Expense Claims Updates ---");
        const [claims] = await db.query(
            "SELECT id, claim_number, report_name, status, updated_at FROM expense_claims ORDER BY updated_at DESC LIMIT 5"
        );
        console.table(claims);

        console.log("\n--- 🕵️ Checking Recent Tickets Updates ---");
        const [tickets] = await db.query(
            "SELECT id, ticket_number, issue_subject, status, open_date, close_date FROM tickets ORDER BY id DESC LIMIT 5"
        );
        console.table(tickets);

        process.exit(0);
    } catch (error) {
        console.error("Database query failed:", error);
        process.exit(1);
    }
};

checkRecent();
