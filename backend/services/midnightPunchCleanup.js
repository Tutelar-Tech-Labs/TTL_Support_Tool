import cron from 'node-cron';
import PunchClock from '../models/mongo/PunchClock.js';

/**
 * Midnight Punch Cleanup Service
 * 
 * Runs every day at 12:00 AM IST (00:00 IST = 18:30 UTC previous day).
 * Finds all punch records where the employee punched in but never punched out,
 * and marks them as "missed punch out" with 0 work hours.
 */

const getISTDateString = (date = new Date()) => {
  const istOffset = 5.5 * 60 * 60 * 1000;
  return new Date(date.getTime() + istOffset).toISOString().split('T')[0];
};

const closeAllOpenPunches = async () => {
  try {
    const today = getISTDateString();

    // Calculate yesterday's date string
    const istYesterday = new Date(new Date().getTime() + 5.5 * 60 * 60 * 1000);
    istYesterday.setDate(istYesterday.getDate() - 1);
    const yesterday = istYesterday.toISOString().split('T')[0];

    // Find all punch records that are still open (punched in but NOT today)
    const openPunches = await PunchClock.find({
      punchOut: null,
      missedPunchOut: { $ne: true },
      date: { $lt: today }, // Only close records from PREVIOUS days, not today
    });

    if (openPunches.length === 0) {
      console.log(`[Midnight Cleanup] No open punches to close.`);
      return;
    }

    let closedCount = 0;
    for (const punch of openPunches) {
      // If the punch is from exactly yesterday, only close if open > 16 hours
      if (punch.date === yesterday) {
        const elapsedMs = new Date() - new Date(punch.punchIn);
        const sixteenHoursMs = 16 * 60 * 60 * 1000;
        if (elapsedMs <= sixteenHoursMs) {
          continue; // Skip closing, still active/reasonable shift window
        }
      }

      punch.punchOut = null; // Keep punchOut as null to indicate "not punched out"
      punch.totalMinutes = 0; // 0 hours for the day
      punch.missedPunchOut = true; // Flag to indicate missed punch out
      await punch.save();
      closedCount++;
    }

    console.log(`[Midnight Cleanup] Checked ${openPunches.length} open punches. Auto-closed ${closedCount} stale punch-out record(s).`);
  } catch (error) {
    console.error('[Midnight Cleanup] Error closing open punches:', error);
  }
};

export const startMidnightCron = () => {
  // Run at 12:00 AM IST every day
  // With timezone set to Asia/Kolkata, '0 0 * * *' = midnight IST
  cron.schedule('0 0 * * *', async () => {
    console.log(`[Midnight Cleanup] Running midnight punch cleanup at ${new Date().toISOString()}`);
    await closeAllOpenPunches();
  }, {
    timezone: 'Asia/Kolkata'
  });

  console.log('[Midnight Cleanup] Cron job scheduled — will run at 12:00 AM IST daily.');

  // Also run immediately on server start to catch any missed ones from earlier
  closeAllOpenPunches();
};

export default startMidnightCron;
