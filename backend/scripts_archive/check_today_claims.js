import { db } from '../config/db.js';

const checkToday = async () => {
    try {
        const [rows] = await db.query(
            "SELECT id, claim_number, report_name, status, updated_at FROM expense_claims WHERE DATE(updated_at) = '2026-05-30' ORDER BY updated_at DESC"
        );
        console.log(`Found ${rows.length} claims updated today:`);
        console.table(rows);
        process.exit(0);
    } catch (e) {
        console.error(e);
        process.exit(1);
    }
};

checkToday();
