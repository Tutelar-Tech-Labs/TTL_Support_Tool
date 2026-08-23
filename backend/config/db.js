import mysql from "mysql2/promise";
import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Ensure .env is loaded from the correct location
dotenv.config({ path: path.join(__dirname, '../../.env') });

const dbConfig = {
  host: process.env.DB_HOST || "127.0.0.1",
  port: parseInt(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER || "admin",
  password: process.env.DB_PASSWORD !== undefined ? process.env.DB_PASSWORD : "root",
  database: process.env.DB_NAME || "ttl_support_tool",
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  connectTimeout: 20000,
  timezone: '+05:30', // Ensure DATETIME values are treated as IST consistently
  // Return DATE columns as plain 'YYYY-MM-DD' strings instead of JS Date objects.
  // Without this, mysql2 builds a Date object at local midnight for the stored
  // calendar date, and JSON.stringify() renders that as a UTC ISO string - which
  // for IST (+5:30) rolls back to 18:30 the PREVIOUS day (e.g. a stored
  // hold_due_date of 2026-08-25 was being serialized as "2026-08-24T18:30:00.000Z").
  // The frontend then read the date portion before 'T' and got the wrong day,
  // causing Hold status (and other date fields) to appear one day earlier than
  // selected. DATETIME/TIMESTAMP columns are unaffected and still return Date objects.
  dateStrings: ['DATE'],
};

console.log(`[DB] Connecting to ${dbConfig.host}:${dbConfig.port} as ${dbConfig.user} (DB: ${dbConfig.database})`);

export const db = mysql.createPool(dbConfig);
