import { db } from "../config/db.js";

async function run() {
  try {
    console.log("Fetching all tickets to restore precise open/close dates from timeline...");
    const [tickets] = await db.query("SELECT id, ticket_number, open_date, close_date, status, timeline FROM tickets");
    
    let updatedCount = 0;

    for (const t of tickets) {
      if (!t.timeline) continue;

      let timeline = [];
      try {
        timeline = typeof t.timeline === 'string' ? JSON.parse(t.timeline) : t.timeline;
      } catch (err) {
        console.warn(`Failed to parse timeline for ticket ${t.ticket_number}:`, err);
        continue;
      }

      if (!Array.isArray(timeline)) continue;

      let targetOpenDate = null;
      let targetCloseDate = null;

      // 1. Find the creation event
      const createEvent = timeline.find(e => e.type === 'create' || (e.event && e.event.toLowerCase().includes('created')));
      if (createEvent && createEvent.date) {
        // Parse date
        const d = new Date(createEvent.date);
        if (!isNaN(d.getTime())) {
          targetOpenDate = d;
        }
      }

      // 2. Find the last close event if ticket is closed
      if (t.status === 'Closed') {
        const closeEvent = [...timeline].reverse().find(e => e.event && e.event.toLowerCase().includes('closed'));
        if (closeEvent && closeEvent.date) {
          const d = new Date(closeEvent.date);
          if (!isNaN(d.getTime())) {
            targetCloseDate = d;
          }
        }
      }

      // Let's see if we need to update open_date
      let needsUpdate = false;
      let updateFields = [];
      let params = [];

      if (targetOpenDate) {
        // Check if existing open_date time is 00:00:00 (or close to it) but target has a real time,
        // or simply align open_date with the timeline's creation date.
        const currentOpenTs = t.open_date ? new Date(t.open_date).getTime() : 0;
        const targetOpenTs = targetOpenDate.getTime();
        
        // If they differ by more than 1 second, update it
        if (Math.abs(currentOpenTs - targetOpenTs) > 1000) {
          updateFields.push("open_date = ?");
          params.push(targetOpenDate);
          console.log(`Ticket ${t.ticket_number}: Will update open_date from ${t.open_date} to ${targetOpenDate.toISOString()}`);
          needsUpdate = true;
        }
      }

      if (t.status === 'Closed' && targetCloseDate) {
        const currentCloseTs = t.close_date ? new Date(t.close_date).getTime() : 0;
        const targetCloseTs = targetCloseDate.getTime();
        
        if (Math.abs(currentCloseTs - targetCloseTs) > 1000) {
          updateFields.push("close_date = ?");
          params.push(targetCloseDate);
          console.log(`Ticket ${t.ticket_number}: Will update close_date to ${targetCloseDate.toISOString()}`);
          needsUpdate = true;
        }
      }

      if (needsUpdate) {
        params.push(t.id);
        const query = `UPDATE tickets SET ${updateFields.join(', ')} WHERE id = ?`;
        await db.query(query, params);
        updatedCount++;
      }
    }

    console.log(`Successfully updated precise date-times for ${updatedCount} tickets.`);
    process.exit(0);
  } catch (err) {
    console.error("Error restoring ticket times:", err);
    process.exit(1);
  }
}

run();
