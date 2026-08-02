import { db } from "../../config/db.js";

// ─── Helpers ───────────────────────────────────────────────────────────────

// Check if user is a member of the project's workspace
async function assertWorkspaceMember(wsId, userId) {
  const [rows] = await db.query(
    "SELECT role FROM pm_workspace_members WHERE workspace_id = ? AND user_id = ?",
    [wsId, userId]
  );
  return rows.length > 0 ? rows[0] : null;
}

// Write one row to pm_activity_log against a work item (cycles have no activity target of their own)
async function logActivity(workItemId, actorId, verb, field, oldVal, newVal, oldIdent, newIdent) {
  await db.query(
    `INSERT INTO pm_activity_log
       (work_item_id, actor_id, verb, field, old_value, new_value, old_identifier, new_identifier, epoch)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      workItemId, actorId, verb,
      field || null,
      oldVal !== undefined ? String(oldVal ?? "") : null,
      newVal !== undefined ? String(newVal ?? "") : null,
      oldIdent || null,
      newIdent || null,
      Date.now()
    ]
  );
}

// ─── GET /api/pm/workspaces/:wsId/projects/:pid/cycles ─────────────────────
export const listCycles = async (req, res) => {
  try {
    const { wsId, pid } = req.params;
    const userId = req.user.id;

    const member = await assertWorkspaceMember(wsId, userId);
    if (!member) return res.status(403).json({ message: "Not a member of this workspace" });

    const [cycles] = await db.query(
      `SELECT c.*, COUNT(cwi.work_item_id) AS work_item_count
       FROM pm_cycles c
       LEFT JOIN pm_cycle_work_items cwi ON cwi.cycle_id = c.id
       WHERE c.project_id = ?
       GROUP BY c.id
       ORDER BY c.start_date DESC, c.created_at DESC`,
      [pid]
    );

    res.json(cycles);
  } catch (err) {
    console.error("[PM] listCycles error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

// ─── POST /api/pm/workspaces/:wsId/projects/:pid/cycles ────────────────────
export const createCycle = async (req, res) => {
  try {
    const { wsId, pid } = req.params;
    const userId = req.user.id;
    const { name, description, start_date, end_date } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({ message: "Cycle name is required" });
    }

    const member = await assertWorkspaceMember(wsId, userId);
    if (!member) return res.status(403).json({ message: "Not a member of this workspace" });

    const [result] = await db.query(
      `INSERT INTO pm_cycles (project_id, name, description, start_date, end_date, created_by)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [pid, name.trim(), description || null, start_date || null, end_date || null, userId]
    );

    const [[cycle]] = await db.query(
      "SELECT *, 0 AS work_item_count FROM pm_cycles WHERE id = ?",
      [result.insertId]
    );

    res.status(201).json({ cycle, message: `Cycle "${name.trim()}" created` });
  } catch (err) {
    console.error("[PM] createCycle error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

// ─── GET /api/pm/workspaces/:wsId/projects/:pid/cycles/:cid ────────────────
export const getCycle = async (req, res) => {
  try {
    const { wsId, pid, cid } = req.params;
    const userId = req.user.id;

    const member = await assertWorkspaceMember(wsId, userId);
    if (!member) return res.status(403).json({ message: "Not a member of this workspace" });

    const [[cycle]] = await db.query(
      "SELECT * FROM pm_cycles WHERE id = ? AND project_id = ?",
      [cid, pid]
    );
    if (!cycle) return res.status(404).json({ message: "Cycle not found" });

    const [workItems] = await db.query(
      `SELECT wi.id, wi.sequence_id, wi.title, wi.priority, wi.state_id,
              s.name AS state_name, s.color AS state_color,
              p.identifier AS project_identifier
       FROM pm_cycle_work_items cwi
       JOIN pm_work_items wi   ON wi.id = cwi.work_item_id
       LEFT JOIN pm_states s   ON s.id = wi.state_id
       LEFT JOIN pm_projects p ON p.id = wi.project_id
       WHERE cwi.cycle_id = ?`,
      [cid]
    );

    res.json({
      ...cycle,
      work_items: workItems.map(w => ({ ...w, display_id: `${w.project_identifier}-${w.sequence_id}` }))
    });
  } catch (err) {
    console.error("[PM] getCycle error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

// ─── PATCH /api/pm/workspaces/:wsId/projects/:pid/cycles/:cid ──────────────
export const updateCycle = async (req, res) => {
  try {
    const { wsId, pid, cid } = req.params;
    const userId = req.user.id;

    const member = await assertWorkspaceMember(wsId, userId);
    if (!member) return res.status(403).json({ message: "Not a member of this workspace" });

    const allowed = ["name", "description", "start_date", "end_date", "status"];
    const updates = [];
    const values = [];

    for (const field of allowed) {
      if (req.body[field] !== undefined) {
        updates.push(`${field} = ?`);
        values.push(field === "name" && req.body[field] ? req.body[field].trim() : req.body[field]);
      }
    }

    if (updates.length === 0) {
      return res.status(400).json({ message: "Nothing to update" });
    }

    values.push(cid, pid);
    const [result] = await db.query(
      `UPDATE pm_cycles SET ${updates.join(", ")} WHERE id = ? AND project_id = ?`,
      values
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: "Cycle not found" });
    }

    res.json({ message: "Cycle updated" });
  } catch (err) {
    console.error("[PM] updateCycle error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

// ─── DELETE /api/pm/workspaces/:wsId/projects/:pid/cycles/:cid ─────────────
export const deleteCycle = async (req, res) => {
  try {
    const { wsId, pid, cid } = req.params;
    const userId = req.user.id;

    const member = await assertWorkspaceMember(wsId, userId);
    if (!member) return res.status(403).json({ message: "Not a member of this workspace" });

    const [result] = await db.query(
      "DELETE FROM pm_cycles WHERE id = ? AND project_id = ?",
      [cid, pid]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: "Cycle not found" });
    }

    res.json({ message: "Cycle deleted" });
  } catch (err) {
    console.error("[PM] deleteCycle error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

// ─── POST /api/pm/workspaces/:wsId/projects/:pid/cycles/:cid/work-items/:iid
export const addWorkItemToCycle = async (req, res) => {
  try {
    const { wsId, pid, cid, iid } = req.params;
    const userId = req.user.id;

    const member = await assertWorkspaceMember(wsId, userId);
    if (!member) return res.status(403).json({ message: "Not a member of this workspace" });

    const [[cycle]] = await db.query(
      "SELECT id, name FROM pm_cycles WHERE id = ? AND project_id = ?",
      [cid, pid]
    );
    if (!cycle) return res.status(404).json({ message: "Cycle not found" });

    const [[workItem]] = await db.query(
      "SELECT id FROM pm_work_items WHERE id = ? AND project_id = ?",
      [iid, pid]
    );
    if (!workItem) return res.status(404).json({ message: "Work item not found" });

    await db.query(
      "INSERT IGNORE INTO pm_cycle_work_items (cycle_id, work_item_id, created_by) VALUES (?, ?, ?)",
      [cid, iid, userId]
    );

    await logActivity(iid, userId, "cycle_added", "cycle", null, cid, null, cycle.name);

    res.status(201).json({ message: `Added to cycle "${cycle.name}"` });
  } catch (err) {
    console.error("[PM] addWorkItemToCycle error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

// ─── DELETE /api/pm/workspaces/:wsId/projects/:pid/cycles/:cid/work-items/:iid
export const removeWorkItemFromCycle = async (req, res) => {
  try {
    const { wsId, pid, cid, iid } = req.params;
    const userId = req.user.id;

    const member = await assertWorkspaceMember(wsId, userId);
    if (!member) return res.status(403).json({ message: "Not a member of this workspace" });

    const [[cycle]] = await db.query(
      "SELECT id, name FROM pm_cycles WHERE id = ? AND project_id = ?",
      [cid, pid]
    );
    if (!cycle) return res.status(404).json({ message: "Cycle not found" });

    await db.query(
      "DELETE FROM pm_cycle_work_items WHERE cycle_id = ? AND work_item_id = ?",
      [cid, iid]
    );

    await logActivity(iid, userId, "cycle_removed", "cycle", cid, null, cycle.name, null);

    res.json({ message: `Removed from cycle "${cycle.name}"` });
  } catch (err) {
    console.error("[PM] removeWorkItemFromCycle error:", err);
    res.status(500).json({ message: "Server error" });
  }
};
