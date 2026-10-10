import express from "express";
import multer from "multer";
import path from "path";
import fs from "fs";
import {
  createTicket,
  getTickets,
  getTicketById,
  updateTicket,
  transferTicket,
  escalateTicket,
  deleteAttachment,
  deleteTicket,
  sendFeedbackEmail
} from "../controllers/ticketController.js";
import { verifyToken } from "../middlewares/authMiddleware.js";

const router = express.Router();

// Configure multer storage
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = 'uploads/temp';
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    cb(null, `${Date.now()}-${file.originalname}`);
  }
});

const upload = multer({ storage });

router.post("/create", verifyToken, upload.single("attachment"), createTicket);
router.get("/dashboard", verifyToken, getTickets);
router.get("/:id", verifyToken, getTicketById);
router.put("/:id", verifyToken, upload.single("attachment"), updateTicket);
router.put("/:id/transfer", verifyToken, transferTicket);
router.put("/:id/escalate", verifyToken, escalateTicket);
router.delete("/:id", verifyToken, deleteTicket);
router.delete("/:ticketId/attachments/:attachmentId", verifyToken, deleteAttachment);
router.post("/:id/feedback-email", verifyToken, upload.single("feedback"), sendFeedbackEmail);

export default router;
