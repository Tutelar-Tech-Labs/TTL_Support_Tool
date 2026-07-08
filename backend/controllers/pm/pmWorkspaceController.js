import { db } from "../../config/db.js";

// ─── Helper ────────────────────────────────────────────────────────────────
// Auto-generate slug from workspace name: "TTL Internal" → "ttl-internal"
function toSlug(name) {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .substring(0, 50);
}

// ─── GET /api/pm/workspaces ────────────────────────────────────────────────
// List all workspaces the logged-in user is a member of
export const listWorkspaces = async (req, res) => {
  try {
    const userId = req.user.id;

    const [rows] = await db.query(
      `SELECT
         w.id, w.name, w.slug, w.description, w.logo,
         w.created_by, w.created_at,
         wm.role AS my_role,
         (SELECT COUNT(*) FROM pm_workspace_members WHERE workspace_id = w.id) AS member_count,
         (SELECT COUNT(*) FROM pm_projects WHERE workspace_id = w.id AND archived_at IS NULL) AS project_count
       FROM pm_workspaces w
       JOIN pm_workspace_members wm ON wm.workspace_id = w.id AND wm.user_id = ?
       WHERE w.archived_at IS NULL
       ORDER BY w.created_at DESC`,
      [userId]
    );

    res.json(rows);
  } catch (err) {
    console.error("[PM] listWorkspaces error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

// ─── POST /api/pm/workspaces ───────────────────────────────────────────────
// Create a new workspace [ADMIN ONLY]
export const createWorkspace = async (req, res) => {
  try {
    const { name, description, logo } = req.body;
    const userId = req.user.id;

    if (!name || !name.trim()) {
      return res.status(400).json({ message: "Workspace name is required" });
    }

    const slug = toSlug(name);

    // Check slug uniqueness
    const [existing] = await db.query(
      "SELECT id FROM pm_workspaces WHERE slug = ?",
      [slug]
    );
    if (existing.length > 0) {
      return res.status(409).json({
        message: `A workspace with slug "${slug}" already exists. Try a different name.`
      });
    }

    const [result] = await db.query(
      `INSERT INTO pm_workspaces (name, slug, description, logo, created_by)
       VALUES (?, ?, ?, ?, ?)`,
      [name.trim(), slug, description || null, logo || null, userId]
    );

    const workspaceId = result.insertId;

    // Auto-add creator as Admin (role=20)
    await db.query(
      `INSERT INTO pm_workspace_members (workspace_id, user_id, role)
       VALUES (?, ?, 20)`,
      [workspaceId, userId]
    );

    const [created] = await db.query(
      `SELECT w.*, wm.role AS my_role,
         1 AS member_count, 0 AS project_count
       FROM pm_workspaces w
       JOIN pm_workspace_members wm ON wm.workspace_id = w.id AND wm.user_id = ?
       WHERE w.id = ?`,
      [userId, workspaceId]
    );

    res.status(201).json(created[0]);
  } catch (err) {
    console.error("[PM] createWorkspace error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

// ─── GET /api/pm/workspaces/:wsId ─────────────────────────────────────────
// Get workspace detail (must be a member)
export const getWorkspace = async (req, res) => {
  try {
    const { wsId } = req.params;
    const userId = req.user.id;

    // Verify membership
    const [membership] = await db.query(
      "SELECT role FROM pm_workspace_members WHERE workspace_id = ? AND user_id = ?",
      [wsId, userId]
    );
    if (membership.length === 0) {
      return res.status(403).json({ message: "Not a member of this workspace" });
    }

    const [rows] = await db.query(
      `SELECT
         w.id, w.name, w.slug, w.description, w.logo, w.created_by, w.created_at, w.updated_at,
         ? AS my_role,
         (SELECT COUNT(*) FROM pm_workspace_members WHERE workspace_id = w.id) AS member_count,
         (SELECT COUNT(*) FROM pm_projects WHERE workspace_id = w.id AND archived_at IS NULL) AS project_count,
         u.name AS created_by_name
       FROM pm_workspaces w
       JOIN users u ON u.id = w.created_by
       WHERE w.id = ? AND w.archived_at IS NULL`,
      [membership[0].role, wsId]
    );

    if (rows.length === 0) {
      return res.status(404).json({ message: "Workspace not found" });
    }

    res.json(rows[0]);
  } catch (err) {
    console.error("[PM] getWorkspace error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

// ─── PATCH /api/pm/workspaces/:wsId ───────────────────────────────────────
// Update workspace name/description/logo [ADMIN ONLY]
export const updateWorkspace = async (req, res) => {
  try {
    const { wsId } = req.params;
    const userId = req.user.id;
    const { name, description, logo } = req.body;

    // Check admin role in this workspace
    const [membership] = await db.query(
      "SELECT role FROM pm_workspace_members WHERE workspace_id = ? AND user_id = ?",
      [wsId, userId]
    );
    if (membership.length === 0 || membership[0].role < 20) {
      return res.status(403).json({ message: "Admin access required" });
    }

    const updates = [];
    const values = [];

    if (name !== undefined) {
      updates.push("name = ?");
      values.push(name.trim());
    }
    if (description !== undefined) {
      updates.push("description = ?");
      values.push(description);
    }
    if (logo !== undefined) {
      updates.push("logo = ?");
      values.push(logo);
    }

    if (updates.length === 0) {
      return res.status(400).json({ message: "Nothing to update" });
    }

    values.push(wsId);
    await db.query(
      `UPDATE pm_workspaces SET ${updates.join(", ")} WHERE id = ?`,
      values
    );

    res.json({ message: "Workspace updated" });
  } catch (err) {
    console.error("[PM] updateWorkspace error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

// ─── DELETE /api/pm/workspaces/:wsId ──────────────────────────────────────
// Archive (soft-delete) workspace [ADMIN ONLY]
export const archiveWorkspace = async (req, res) => {
  try {
    const { wsId } = req.params;
    const userId = req.user.id;

    const [membership] = await db.query(
      "SELECT role FROM pm_workspace_members WHERE workspace_id = ? AND user_id = ?",
      [wsId, userId]
    );
    if (membership.length === 0 || membership[0].role < 20) {
      return res.status(403).json({ message: "Admin access required" });
    }

    await db.query(
      "UPDATE pm_workspaces SET archived_at = NOW() WHERE id = ?",
      [wsId]
    );

    res.json({ message: "Workspace archived" });
  } catch (err) {
    console.error("[PM] archiveWorkspace error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

// ─── GET /api/pm/workspaces/:wsId/members ────────────────────────────────
// List all members of a workspace (with user details from users table)
export const listWorkspaceMembers = async (req, res) => {
  try {
    const { wsId } = req.params;
    const userId = req.user.id;

    // Must be a member to view
    const [membership] = await db.query(
      "SELECT role FROM pm_workspace_members WHERE workspace_id = ? AND user_id = ?",
      [wsId, userId]
    );
    if (membership.length === 0) {
      return res.status(403).json({ message: "Not a member of this workspace" });
    }

    const [members] = await db.query(
      `SELECT
         u.id, u.name, u.email, u.role AS system_role,
         wm.role AS workspace_role, wm.joined_at,
         CASE wm.role
           WHEN 20 THEN 'Admin'
           WHEN 15 THEN 'Member'
           WHEN 5  THEN 'Guest'
           ELSE 'Member'
         END AS role_label
       FROM pm_workspace_members wm
       JOIN users u ON u.id = wm.user_id
       WHERE wm.workspace_id = ?
       ORDER BY wm.role DESC, u.name ASC`,
      [wsId]
    );

    res.json(members);
  } catch (err) {
    console.error("[PM] listWorkspaceMembers error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

// ─── GET /api/pm/workspaces/:wsId/available-users ─────────────────────────
// List all TTL employees NOT yet in this workspace (for the Add Member picker)
export const listAvailableUsers = async (req, res) => {
  try {
    const { wsId } = req.params;
    const userId = req.user.id;

    // Must be admin to add members
    const [membership] = await db.query(
      "SELECT role FROM pm_workspace_members WHERE workspace_id = ? AND user_id = ?",
      [wsId, userId]
    );
    if (membership.length === 0 || membership[0].role < 20) {
      return res.status(403).json({ message: "Admin access required" });
    }

    const [users] = await db.query(
      `SELECT u.id, u.name, u.email, u.role AS system_role
       FROM users u
       WHERE u.id NOT IN (
         SELECT user_id FROM pm_workspace_members WHERE workspace_id = ?
       )
       ORDER BY u.name ASC`,
      [wsId]
    );

    res.json(users);
  } catch (err) {
    console.error("[PM] listAvailableUsers error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

// ─── POST /api/pm/workspaces/:wsId/members ────────────────────────────────
// Add a TTL employee to a workspace [ADMIN ONLY]
export const addWorkspaceMember = async (req, res) => {
  try {
    const { wsId } = req.params;
    const { user_id, role = 15 } = req.body;
    const requesterId = req.user.id;

    if (!user_id) {
      return res.status(400).json({ message: "user_id is required" });
    }

    // Must be admin
    const [membership] = await db.query(
      "SELECT role FROM pm_workspace_members WHERE workspace_id = ? AND user_id = ?",
      [wsId, requesterId]
    );
    if (membership.length === 0 || membership[0].role < 20) {
      return res.status(403).json({ message: "Admin access required" });
    }

    // Check target user exists
    const [targetUser] = await db.query(
      "SELECT id, name, email FROM users WHERE id = ?",
      [user_id]
    );
    if (targetUser.length === 0) {
      return res.status(404).json({ message: "User not found" });
    }

    // Check not already a member
    const [already] = await db.query(
      "SELECT id FROM pm_workspace_members WHERE workspace_id = ? AND user_id = ?",
      [wsId, user_id]
    );
    if (already.length > 0) {
      return res.status(409).json({ message: "User is already a member" });
    }

    const validRole = [5, 15, 20].includes(Number(role)) ? Number(role) : 15;

    await db.query(
      "INSERT INTO pm_workspace_members (workspace_id, user_id, role) VALUES (?, ?, ?)",
      [wsId, user_id, validRole]
    );

    res.status(201).json({
      message: `${targetUser[0].name} added to workspace`,
      user: targetUser[0]
    });
  } catch (err) {
    console.error("[PM] addWorkspaceMember error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

// ─── PATCH /api/pm/workspaces/:wsId/members/:uid ──────────────────────────
// Change a member's role [ADMIN ONLY]
export const updateWorkspaceMemberRole = async (req, res) => {
  try {
    const { wsId, uid } = req.params;
    const { role } = req.body;
    const requesterId = req.user.id;

    const [membership] = await db.query(
      "SELECT role FROM pm_workspace_members WHERE workspace_id = ? AND user_id = ?",
      [wsId, requesterId]
    );
    if (membership.length === 0 || membership[0].role < 20) {
      return res.status(403).json({ message: "Admin access required" });
    }

    const validRole = [5, 15, 20].includes(Number(role)) ? Number(role) : 15;

    const [result] = await db.query(
      "UPDATE pm_workspace_members SET role = ? WHERE workspace_id = ? AND user_id = ?",
      [validRole, wsId, uid]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: "Member not found" });
    }

    res.json({ message: "Role updated" });
  } catch (err) {
    console.error("[PM] updateWorkspaceMemberRole error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

// ─── DELETE /api/pm/workspaces/:wsId/members/:uid ─────────────────────────
// Remove a member from workspace [ADMIN ONLY]
export const removeWorkspaceMember = async (req, res) => {
  try {
    const { wsId, uid } = req.params;
    const requesterId = req.user.id;

    // Can't remove yourself if you're the only admin
    if (Number(uid) === requesterId) {
      return res.status(400).json({ message: "You cannot remove yourself from the workspace" });
    }

    const [membership] = await db.query(
      "SELECT role FROM pm_workspace_members WHERE workspace_id = ? AND user_id = ?",
      [wsId, requesterId]
    );
    if (membership.length === 0 || membership[0].role < 20) {
      return res.status(403).json({ message: "Admin access required" });
    }

    const [result] = await db.query(
      "DELETE FROM pm_workspace_members WHERE workspace_id = ? AND user_id = ?",
      [wsId, uid]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: "Member not found" });
    }

    res.json({ message: "Member removed" });
  } catch (err) {
    console.error("[PM] removeWorkspaceMember error:", err);
    res.status(500).json({ message: "Server error" });
  }
};
