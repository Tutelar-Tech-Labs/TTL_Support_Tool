
import express from "express";
import multer from "multer";
import { 
  createOpportunity, 
  getOpportunities, 
  getOpportunityById, 
  updateOpportunity, 
  uploadSalesDocument,
  deleteOpportunity,
  getActivityLog,
  addActivityLog,
  updateActivityLog,
  deleteActivityLog
} from "../controllers/salesController.js";

const router = express.Router();
const upload = multer({ dest: "uploads/temp/" });

router.post("/", createOpportunity);
router.get("/", getOpportunities);
router.get("/:id", getOpportunityById);
router.put("/:id", updateOpportunity);
router.delete("/:id", deleteOpportunity);
router.post("/:id/upload", upload.single("file"), uploadSalesDocument);

// Activity Log
router.get("/:id/activity-log", getActivityLog);
router.post("/:id/activity-log", addActivityLog);
router.put("/:id/activity-log/:logId", updateActivityLog);
router.delete("/:id/activity-log/:logId", deleteActivityLog);

export default router;
