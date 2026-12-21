import express from "express";
import cors from "cors";
import helmet from "helmet";
import dotenv from "dotenv";
import path from "path";
import authRoutes from "./routes/authRoutes.js";
import ticketRoutes from "./routes/ticketRoutes.js";
import approvalRoutes from "./routes/approvalRoutes.js";
import salesRoutes from "./routes/salesRoutes.js";
import salesApprovalRoutes from "./routes/salesApprovalRoutes.js";
import reimbursementRoutes from "./routes/reimbursementRoutes.js";
import pmRoutes from "./routes/pmRoutes.js";
import projectTrackerRoutes from "./routes/projectTrackerRoutes.js";
import feedbackRoutes from "./routes/feedbackRoutes.js";

import connectMongoDB from "./config/mongo.js";
import mongoRoutes from "./routes/mongoRoutes.js";
import customerRoutes from "./routes/customerRoutes.js";
import assetRoutes from "./routes/assetRoutes.js";
import startMidnightCron from "./services/midnightPunchCleanup.js";
import startPmCleanupCron from "./services/pmCleanupService.js";
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load .env from backend folder first, then fallback to root
dotenv.config({ path: path.join(__dirname, '.env') });
dotenv.config({ path: path.join(__dirname, '../.env') });

connectMongoDB(); // Connect to MongoDB

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(helmet({
  contentSecurityPolicy: false, // Disable for easier local testing/external APIs if needed
  crossOriginResourcePolicy: false
}));
app.use(cors({
  origin: function(origin, callback) {
    // Allow requests with no origin (same-origin, mobile apps, curl, Postman, etc.)
    if (!origin) return callback(null, true);
    // Whitelist: localhost on any port, staging domain on any port, any IP address
    const allowed = [
      /^https?:\/\/localhost(:\d+)?$/,
      /^https?:\/\/127\.0\.0\.1(:\d+)?$/,
      /^https?:\/\/ticket\.tutelartechlabs\.com(:\d+)?$/,
      /^https?:\/\/tutelartechlabs\.com(:\d+)?$/,
      /^https?:\/\/\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}(:\d+)?$/  // Any IP address
    ];
    if (allowed.some(pattern => pattern.test(origin))) {
      return callback(null, true);
    }
    callback(null, true); // Allow all origins as fallback for flexibility
  },
  credentials: true
}));
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));




// Serve uploaded files
app.use('/uploads', express.static('uploads'));

// Serve built frontend files (Production)
app.use(express.static(path.join(__dirname, '../dist')));

// API Routes
app.use("/api/auth", authRoutes);
app.use("/api/tickets", ticketRoutes);
app.use("/api/approvals", approvalRoutes);
app.use("/api/sales", salesRoutes);
app.use("/api/sales-approvals", salesApprovalRoutes);
app.use("/api/reimbursement", reimbursementRoutes);
app.use("/api/customers", customerRoutes);
app.use("/api/assets", assetRoutes);
app.use("/api", mongoRoutes); // Mount attendance routes
app.use("/api/pm", pmRoutes); // Project Management module
app.use("/api/project-tracker", projectTrackerRoutes); // Project & POC Tracker (templates)
app.use("/api/feedback", feedbackRoutes); // Customer feedback compliance tracking


// Fallback for SPA: Redirect all non-API/non-static routes to index.html
app.get("*", (req, res) => {
  if (req.path.startsWith('/api')) {
    return res.status(404).send("API route not found");
  }
  res.sendFile(path.join(__dirname, '../dist/index.html'));
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Server running on port ${PORT}`);
  startMidnightCron(); // Start midnight punch cleanup cron job
  startPmCleanupCron(); // Start unreferenced PM image uploads cleanup cron job
});

