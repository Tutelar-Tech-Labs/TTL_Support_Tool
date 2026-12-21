import express from "express";
import multer from "multer";
import fs from "fs";
import {
  getFeedbackRequirements,
  getEligibleTickets,
  listFeedback,
  createFeedback,
} from "../controllers/feedbackController.js";
import { verifyToken } from "../middlewares/authMiddleware.js";

const router = express.Router();

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = "uploads/temp";
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    cb(null, `${Date.now()}-${file.originalname}`);
  },
});
const upload = multer({ storage });

router.use(verifyToken);

router.get("/requirements", getFeedbackRequirements);
router.get("/tickets", getEligibleTickets);
router.get("/", listFeedback);
router.post("/", upload.single("proof"), createFeedback);

export default router;
