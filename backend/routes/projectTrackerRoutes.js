import express from "express";
import { verifyToken } from "../middlewares/authMiddleware.js";
import {
  listTemplates,
  createTemplate,
  getTemplate,
  updateTemplate,
  deleteTemplate,
  createTemplateMilestone,
  updateTemplateMilestone,
  deleteTemplateMilestone,
  createTemplateTask,
  updateTemplateTask,
  deleteTemplateTask,
  createTemplatePrerequisite,
  updateTemplatePrerequisite,
  deleteTemplatePrerequisite,
  createTemplateDiscoveryQuestion,
  updateTemplateDiscoveryQuestion,
  deleteTemplateDiscoveryQuestion,
  createTemplateGoliveItem,
  updateTemplateGoliveItem,
  deleteTemplateGoliveItem,
} from "../controllers/projectTracker/ptTemplateController.js";
import {
  listProjects,
  createProject,
  getProject,
  updateProject,
  deleteProject,
  createMilestone,
  updateMilestone,
  deleteMilestone,
  createTask,
  updateTask,
  deleteTask,
  createPrerequisite,
  updatePrerequisite,
  deletePrerequisite,
  createDiscoveryQuestion,
  updateDiscoveryQuestion,
  deleteDiscoveryQuestion,
  createQuestion,
  updateQuestion,
  deleteQuestion,
  createTacCase,
  updateTacCase,
  deleteTacCase,
  createGoliveItem,
  updateGoliveItem,
  deleteGoliveItem,
} from "../controllers/projectTracker/ptProjectController.js";
import { exportProject } from "../controllers/projectTracker/ptExportController.js";
import { getGuidelines, updateGuidelines } from "../controllers/projectTracker/ptGuidelinesController.js";

const router = express.Router();

router.use(verifyToken);

// ── Guidelines / Approach ───────────────────────────────────────────────
router.get("/guidelines", getGuidelines);
router.patch("/guidelines", updateGuidelines);

// ── Templates ────────────────────────────────────────────────────────────
router.get("/templates", listTemplates);
router.post("/templates", createTemplate);
router.get("/templates/:id", getTemplate);
router.patch("/templates/:id", updateTemplate);
router.delete("/templates/:id", deleteTemplate);

router.post("/templates/:id/milestones", createTemplateMilestone);
router.patch("/templates/milestones/:milestoneId", updateTemplateMilestone);
router.delete("/templates/milestones/:milestoneId", deleteTemplateMilestone);

router.post("/templates/milestones/:milestoneId/tasks", createTemplateTask);
router.patch("/templates/tasks/:taskId", updateTemplateTask);
router.delete("/templates/tasks/:taskId", deleteTemplateTask);

router.post("/templates/tasks/:taskId/prerequisites", createTemplatePrerequisite);
router.patch("/templates/prerequisites/:prereqId", updateTemplatePrerequisite);
router.delete("/templates/prerequisites/:prereqId", deleteTemplatePrerequisite);

router.post("/templates/:id/discovery-questions", createTemplateDiscoveryQuestion);
router.patch("/templates/discovery-questions/:questionId", updateTemplateDiscoveryQuestion);
router.delete("/templates/discovery-questions/:questionId", deleteTemplateDiscoveryQuestion);

router.post("/templates/:id/golive-items", createTemplateGoliveItem);
router.patch("/templates/golive-items/:itemId", updateTemplateGoliveItem);
router.delete("/templates/golive-items/:itemId", deleteTemplateGoliveItem);

// ── Projects / POCs ──────────────────────────────────────────────────────
router.get("/projects", listProjects);
router.post("/projects", createProject);
router.get("/projects/:id", getProject);
router.patch("/projects/:id", updateProject);
router.delete("/projects/:id", deleteProject);
router.get("/projects/:id/export", exportProject);

router.post("/projects/:id/milestones", createMilestone);
router.patch("/milestones/:milestoneId", updateMilestone);
router.delete("/milestones/:milestoneId", deleteMilestone);

router.post("/milestones/:milestoneId/tasks", createTask);
router.patch("/tasks/:taskId", updateTask);
router.delete("/tasks/:taskId", deleteTask);

router.post("/tasks/:taskId/prerequisites", createPrerequisite);
router.patch("/prerequisites/:prereqId", updatePrerequisite);
router.delete("/prerequisites/:prereqId", deletePrerequisite);

router.post("/projects/:id/discovery-questions", createDiscoveryQuestion);
router.patch("/discovery-questions/:questionId", updateDiscoveryQuestion);
router.delete("/discovery-questions/:questionId", deleteDiscoveryQuestion);

router.post("/projects/:id/questions", createQuestion);
router.patch("/questions/:questionId", updateQuestion);
router.delete("/questions/:questionId", deleteQuestion);

router.post("/projects/:id/tac-cases", createTacCase);
router.patch("/tac-cases/:caseId", updateTacCase);
router.delete("/tac-cases/:caseId", deleteTacCase);

router.post("/projects/:id/golive-items", createGoliveItem);
router.patch("/golive-items/:itemId", updateGoliveItem);
router.delete("/golive-items/:itemId", deleteGoliveItem);

export default router;
