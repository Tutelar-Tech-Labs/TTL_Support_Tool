import express from "express";
import { verifyToken } from "../middlewares/authMiddleware.js";
import {
  listWorkspaces,
  createWorkspace,
  getWorkspace,
  updateWorkspace,
  archiveWorkspace,
  listWorkspaceMembers,
  listAvailableUsers,
  addWorkspaceMember,
  updateWorkspaceMemberRole,
  removeWorkspaceMember
} from "../controllers/pm/pmWorkspaceController.js";
import {
  listProjects,
  createProject,
  getProject,
  updateProject,
  archiveProject,
  listProjectMembers,
  listAvailableProjectMembers,
  addProjectMember,
  updateProjectMemberRole,
  removeProjectMember,
  listStates,
  listLabels,
  createLabel,
  updateLabel,
  deleteLabel
} from "../controllers/pm/pmProjectController.js";
import {
  listIssues,
  createIssue,
  getIssue,
  updateIssue,
  deleteIssue,
  addAssignee,
  removeAssignee,
  addLabel,
  removeLabel,
  getActivity,
  getComments,
  createComment,
  updateComment,
  deleteComment,
  getTicketLinks,
  addTicketLink,
  removeTicketLink,
  searchTickets,
  getNotifications,
  markNotificationRead,
  markAllNotificationsRead,
  getMyWork
} from "../controllers/pm/pmIssueController.js";
import {
  listCycles,
  createCycle,
  getCycle,
  updateCycle,
  deleteCycle,
  addWorkItemToCycle,
  removeWorkItemFromCycle
} from "../controllers/pm/pmCycleController.js";


const router = express.Router();

// All PM routes require a valid JWT
router.use(verifyToken);

// ── Workspaces ──────────────────────────────────────────────────────────────
router.get("/workspaces",                                         listWorkspaces);
router.post("/workspaces",                                        createWorkspace);
router.get("/workspaces/:wsId",                                   getWorkspace);
router.patch("/workspaces/:wsId",                                 updateWorkspace);
router.delete("/workspaces/:wsId",                                archiveWorkspace);

// Workspace Members
router.get("/workspaces/:wsId/members",                           listWorkspaceMembers);
router.get("/workspaces/:wsId/available-users",                   listAvailableUsers);
router.post("/workspaces/:wsId/members",                          addWorkspaceMember);
router.patch("/workspaces/:wsId/members/:uid",                    updateWorkspaceMemberRole);
router.delete("/workspaces/:wsId/members/:uid",                   removeWorkspaceMember);

// ── Projects ────────────────────────────────────────────────────────────────
router.get("/workspaces/:wsId/projects",                          listProjects);
router.post("/workspaces/:wsId/projects",                         createProject);
router.get("/workspaces/:wsId/projects/:pid",                     getProject);
router.patch("/workspaces/:wsId/projects/:pid",                   updateProject);
router.delete("/workspaces/:wsId/projects/:pid",                  archiveProject);

// Project Members
router.get("/workspaces/:wsId/projects/:pid/members",             listProjectMembers);
router.get("/workspaces/:wsId/projects/:pid/available-members",   listAvailableProjectMembers);
router.post("/workspaces/:wsId/projects/:pid/members",            addProjectMember);
router.patch("/workspaces/:wsId/projects/:pid/members/:uid",      updateProjectMemberRole);
router.delete("/workspaces/:wsId/projects/:pid/members/:uid",     removeProjectMember);

// States & Labels
router.get("/workspaces/:wsId/projects/:pid/states",              listStates);
router.get("/workspaces/:wsId/projects/:pid/labels",              listLabels);
router.post("/workspaces/:wsId/projects/:pid/labels",             createLabel);
router.patch("/workspaces/:wsId/projects/:pid/labels/:lid",       updateLabel);
router.delete("/workspaces/:wsId/projects/:pid/labels/:lid",      deleteLabel);

// ── Work Items (Issues) ─────────────────────────────────────────────────────
const ISSUE_BASE = "/workspaces/:wsId/projects/:pid/issues";
router.get(ISSUE_BASE,                                            listIssues);
router.post(ISSUE_BASE,                                           createIssue);
router.get(`${ISSUE_BASE}/:iid`,                                  getIssue);
router.patch(`${ISSUE_BASE}/:iid`,                                updateIssue);
router.delete(`${ISSUE_BASE}/:iid`,                               deleteIssue);

// Assignees
router.post(`${ISSUE_BASE}/:iid/assignees/:uid`,                  addAssignee);
router.delete(`${ISSUE_BASE}/:iid/assignees/:uid`,                removeAssignee);

// Labels on work items
router.post(`${ISSUE_BASE}/:iid/labels/:lid`,                     addLabel);
router.delete(`${ISSUE_BASE}/:iid/labels/:lid`,                   removeLabel);

// Activity & Comments
router.get(`${ISSUE_BASE}/:iid/activity`,                         getActivity);
router.get(`${ISSUE_BASE}/:iid/comments`,                         getComments);
router.post(`${ISSUE_BASE}/:iid/comments`,                        createComment);
router.patch(`${ISSUE_BASE}/:iid/comments/:cid`,                  updateComment);
router.delete(`${ISSUE_BASE}/:iid/comments/:cid`,                 deleteComment);

// Ticket Links
router.get("/tickets/search",                                     searchTickets);
router.get(`${ISSUE_BASE}/:iid/ticket-links`,                     getTicketLinks);
router.post(`${ISSUE_BASE}/:iid/ticket-links`,                    addTicketLink);
router.delete(`${ISSUE_BASE}/:iid/ticket-links/:ticketId`,        removeTicketLink);

// ── Cycles ───────────────────────────────────────────────────────────────────
const CYCLE_BASE = "/workspaces/:wsId/projects/:pid/cycles";
router.get(CYCLE_BASE,                                            listCycles);
router.post(CYCLE_BASE,                                           createCycle);
router.get(`${CYCLE_BASE}/:cid`,                                  getCycle);
router.patch(`${CYCLE_BASE}/:cid`,                                updateCycle);
router.delete(`${CYCLE_BASE}/:cid`,                               deleteCycle);
router.post(`${CYCLE_BASE}/:cid/work-items/:iid`,                 addWorkItemToCycle);
router.delete(`${CYCLE_BASE}/:cid/work-items/:iid`,               removeWorkItemFromCycle);

// ── Notifications ────────────────────────────────────────────────────────────
router.get("/notifications",                                      getNotifications);
router.patch("/notifications/:id/read",                           markNotificationRead);
router.patch("/notifications/read-all",                           markAllNotificationsRead);

// ── My Work ──────────────────────────────────────────────────────────────────
router.get("/my-work",                                            getMyWork);

// ── Image Uploads ────────────────────────────────────────────────────────────
import multer from "multer";
import fs from "fs";
import path from "path";

const pmStorage = multer.diskStorage({
  destination: function (req, file, cb) {
    const uploadPath = "uploads/pm/";
    if (!fs.existsSync(uploadPath)) {
      fs.mkdirSync(uploadPath, { recursive: true });
    }
    cb(null, uploadPath);
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
    cb(null, "pm-" + uniqueSuffix + path.extname(file.originalname));
  }
});
const pmUpload = multer({ storage: pmStorage });

router.post("/upload-image", pmUpload.single("image"), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ message: "No file uploaded" });
  }
  const url = `/uploads/pm/${req.file.filename}`;
  res.json({ url });
});

export default router;
