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
  sendFeedbackEmail,
  createTicketSubtask,
  updateTicketSubtask,
  deleteTicketSubtask
} from "../controllers/ticketController.js";
import {
  searchMeetingNotes,
  searchOpportunities,
  searchPtProjects,
  listTicketAssociations,
  createTicketAssociation,
  deleteTicketAssociation
} from "../controllers/ticketAssociationController.js";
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
router.post("/:ticketId/subtasks", verifyToken, createTicketSubtask);
router.patch("/subtasks/:id", verifyToken, updateTicketSubtask);
router.delete("/subtasks/:id", verifyToken, deleteTicketSubtask);

router.get("/associations/search/meeting-notes", verifyToken, searchMeetingNotes);
router.get("/associations/search/opportunities", verifyToken, searchOpportunities);
router.get("/associations/search/projects", verifyToken, searchPtProjects);
router.get("/:ticketId/associations", verifyToken, listTicketAssociations);
router.post("/:ticketId/associations", verifyToken, createTicketAssociation);
router.delete("/associations/:id", verifyToken, deleteTicketAssociation);

export default router;
