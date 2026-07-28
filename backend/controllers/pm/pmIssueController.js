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

// Write one row to pm_activity_log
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

// Create a PM notification for a user
async function notify(recipientId, actorId, workItemId, projectId, workspaceId, verb, message) {
  if (recipientId === actorId) return; // don't notify yourself
  await db.query(
    `INSERT INTO pm_notifications
       (recipient_id, actor_id, work_item_id, project_id, workspace_id, verb, message)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [recipientId, actorId, workItemId, projectId, workspaceId, verb, message]
  );
}

// ─── GET /api/pm/workspaces/:wsId/projects/:pid/issues ─────────────────────
// List work items, optionally grouped
export const listIssues = async (req, res) => {
  try {
    const { wsId, pid } = req.params;
    const userId = req.user.id;
    const {
      group_by = "state",
      order_by = "-created_at",
      priority,
      state,
      assignee,
      label,
      search,
      is_draft = "false"
    } = req.query;

    // Must be workspace member
    const member = await assertWorkspaceMember(wsId, userId);
    if (!member) return res.status(403).json({ message: "Not a member of this workspace" });

    // Build base query
    let sql = `
      SELECT
        wi.id, wi.sequence_id, wi.title, wi.priority, wi.sort_order,
        wi.start_date, wi.target_date, wi.estimate_points, wi.completed_at,
        wi.created_by, wi.created_at, wi.updated_at, wi.is_draft,
        wi.parent_id, wi.description,
        s.id AS state_id, s.name AS state_name, s.color AS state_color, s.group_type,
        p.identifier AS project_identifier,
        u_creator.name AS created_by_name,
        parent_wi.title AS parent_title,
        (SELECT COUNT(*) FROM pm_work_items sub WHERE sub.parent_id = wi.id) AS sub_item_count,
        (SELECT COUNT(*) FROM pm_work_item_comments WHERE work_item_id = wi.id) AS comment_count,
        (SELECT COUNT(*) FROM pm_work_item_attachments WHERE work_item_id = wi.id) AS attachment_count
      FROM pm_work_items wi
      LEFT JOIN pm_states s           ON s.id = wi.state_id
      LEFT JOIN pm_projects p         ON p.id = wi.project_id
      LEFT JOIN users u_creator       ON u_creator.id = wi.created_by
      LEFT JOIN pm_work_items parent_wi ON parent_wi.id = wi.parent_id
      WHERE wi.project_id = ? AND wi.is_archived = 0
    `;
    const params = [pid];

    // Draft filter
    if (is_draft === "true") {
      sql += " AND wi.is_draft = 1";
    } else {
      sql += " AND wi.is_draft = 0";
    }

    // Filters
    if (priority) {
      const priorities = priority.split(",");
      sql += ` AND wi.priority IN (${priorities.map(() => "?").join(",")})`;
      params.push(...priorities);
    }
    if (state) {
      sql += " AND wi.state_id = ?";
      params.push(state);
    }
    if (assignee) {
      sql += " AND EXISTS (SELECT 1 FROM pm_work_item_assignees WHERE work_item_id = wi.id AND user_id = ?)";
      params.push(assignee);
    }
    if (label) {
      sql += " AND EXISTS (SELECT 1 FROM pm_work_item_labels WHERE work_item_id = wi.id AND label_id = ?)";
      params.push(label);
    }
    if (search) {
      sql += " AND (wi.title LIKE ? OR wi.description LIKE ?)";
      const term = `%${search}%`;
      params.push(term, term);
    }

    // Order
    const orderMap = {
      "-created_at": "wi.created_at DESC",
      "created_at": "wi.created_at ASC",
      "-updated_at": "wi.updated_at DESC",
      "updated_at": "wi.updated_at ASC",
      "priority": "FIELD(wi.priority, 'urgent','high','medium','low','none')",
      "sort_order": "wi.sort_order ASC",
      "-sort_order": "wi.sort_order DESC"
    };
    sql += ` ORDER BY ${orderMap[order_by] || "wi.created_at DESC"}`;

    const [items] = await db.query(sql, params);

    // For each item, attach assignees and labels
    const itemIds = items.map(i => i.id);
    let assigneesMap = {};
    let labelsMap = {};

    if (itemIds.length > 0) {
      const [assignees] = await db.query(
        `SELECT wia.work_item_id, u.id, u.name, u.email
         FROM pm_work_item_assignees wia
         JOIN users u ON u.id = wia.user_id
         WHERE wia.work_item_id IN (${itemIds.map(() => "?").join(",")})`,
        itemIds
      );
      assignees.forEach(a => {
        if (!assigneesMap[a.work_item_id]) assigneesMap[a.work_item_id] = [];
        assigneesMap[a.work_item_id].push({ id: a.id, name: a.name, email: a.email });
      });

      const [labelRows] = await db.query(
        `SELECT wil.work_item_id, l.id, l.name, l.color
         FROM pm_work_item_labels wil
         JOIN pm_labels l ON l.id = wil.label_id
         WHERE wil.work_item_id IN (${itemIds.map(() => "?").join(",")})`,
        itemIds
      );
      labelRows.forEach(l => {
        if (!labelsMap[l.work_item_id]) labelsMap[l.work_item_id] = [];
        labelsMap[l.work_item_id].push({ id: l.id, name: l.name, color: l.color });
      });
    }

    const enriched = items.map(item => ({
      ...item,
      display_id: `${item.project_identifier}-${item.sequence_id}`,
      assignees: assigneesMap[item.id] || [],
      labels: labelsMap[item.id] || []
    }));

    // Group the results
    if (group_by === "state") {
      const [states] = await db.query(
        "SELECT * FROM pm_states WHERE project_id = ? ORDER BY sequence ASC",
        [pid]
      );
      const grouped = states.map(s => ({
        ...s,
        issues: enriched.filter(i => i.state_id === s.id)
      }));
      // Add ungrouped (no state)
      const noState = enriched.filter(i => !i.state_id);
      if (noState.length > 0) {
        grouped.push({ id: null, name: "No State", color: "#6b7280", issues: noState });
      }
      return res.json({ grouped: true, group_by: "state", groups: grouped });
    }

    if (group_by === "priority") {
      const priorities = ["urgent", "high", "medium", "low", "none"];
      const groups = priorities.map(p => ({
        key: p,
        label: p.charAt(0).toUpperCase() + p.slice(1),
        issues: enriched.filter(i => i.priority === p)
      }));
      return res.json({ grouped: true, group_by: "priority", groups });
    }

    // Default: flat list
    return res.json({ grouped: false, issues: enriched, total: enriched.length });
  } catch (err) {
    console.error("[PM] listIssues error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

// ─── POST /api/pm/workspaces/:wsId/projects/:pid/issues ────────────────────
// Create a work item — auto sequence_id, auto activity log
export const createIssue = async (req, res) => {
  try {
    const { wsId, pid } = req.params;
    const userId = req.user.id;
    const {
      title, description, description_html, priority = "none",
      state_id, start_date, target_date, estimate_points,
      parent_id, assignees = [], labels = [], is_draft = false
    } = req.body;

    if (!title || !title.trim()) {
      return res.status(400).json({ message: "Title is required" });
    }

    const member = await assertWorkspaceMember(wsId, userId);
    if (!member) return res.status(403).json({ message: "Not a member of this workspace" });

    // Auto sequence_id: MAX + 1 for this project
    const [[{ maxSeq }]] = await db.query(
      "SELECT COALESCE(MAX(sequence_id), 0) AS maxSeq FROM pm_work_items WHERE project_id = ?",
      [pid]
    );
    const sequence_id = maxSeq + 1;

    // Get default state if none provided
    let resolvedStateId = state_id || null;
    if (!resolvedStateId) {
      const [[defaultState]] = await db.query(
        "SELECT id FROM pm_states WHERE project_id = ? AND is_default = 1 LIMIT 1",
        [pid]
      ).catch(() => [[null]]);
      resolvedStateId = defaultState?.id || null;
    }

    const [result] = await db.query(
      `INSERT INTO pm_work_items
         (project_id, workspace_id, sequence_id, title, description, description_html,
          priority, state_id, start_date, target_date, estimate_points,
          parent_id, created_by, updated_by, is_draft)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        pid, wsId, sequence_id,
        title.trim(),
        description || null,
        description_html || null,
        priority, resolvedStateId,
        start_date || null, target_date || null,
        estimate_points || null,
        parent_id || null,
        userId, userId,
        is_draft ? 1 : 0
      ]
    );

    const workItemId = result.insertId;

    // Add assignees
    for (const uid of assignees) {
      await db.query(
        "INSERT IGNORE INTO pm_work_item_assignees (work_item_id, user_id) VALUES (?, ?)",
        [workItemId, uid]
      );
    }

    // Add labels
    for (const lid of labels) {
      await db.query(
        "INSERT IGNORE INTO pm_work_item_labels (work_item_id, label_id) VALUES (?, ?)",
        [workItemId, lid]
      );
    }

    // Activity log: created
    await logActivity(workItemId, userId, "created", null, null, null, null, null);

    // Get project identifier for display
    const [[project]] = await db.query("SELECT identifier FROM pm_projects WHERE id = ?", [pid]);

    res.status(201).json({
      id: workItemId,
      sequence_id,
      display_id: `${project.identifier}-${sequence_id}`,
      title: title.trim(),
      message: `Work item ${project.identifier}-${sequence_id} created`
    });
  } catch (err) {
    console.error("[PM] createIssue error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

// ─── GET /api/pm/workspaces/:wsId/projects/:pid/issues/:iid ────────────────
// Get full detail of a single work item
export const getIssue = async (req, res) => {
  try {
    const { wsId, pid, iid } = req.params;
    const userId = req.user.id;

    const member = await assertWorkspaceMember(wsId, userId);
    if (!member) return res.status(403).json({ message: "Not a member of this workspace" });

    const [items] = await db.query(
      `SELECT
         wi.*,
         s.name AS state_name, s.color AS state_color, s.group_type,
         p.identifier AS project_identifier,
         u_creator.name AS created_by_name, u_creator.email AS created_by_email,
         u_updater.name AS updated_by_name,
         parent_wi.id AS parent_id, parent_wi.title AS parent_title,
         parent_wi.sequence_id AS parent_sequence_id
       FROM pm_work_items wi
       LEFT JOIN pm_states s           ON s.id = wi.state_id
       LEFT JOIN pm_projects p         ON p.id = wi.project_id
       LEFT JOIN users u_creator       ON u_creator.id = wi.created_by
       LEFT JOIN users u_updater       ON u_updater.id = wi.updated_by
       LEFT JOIN pm_work_items parent_wi ON parent_wi.id = wi.parent_id
       WHERE wi.id = ? AND wi.project_id = ?`,
      [iid, pid]
    );

    if (items.length === 0) return res.status(404).json({ message: "Work item not found" });

    const item = items[0];
    item.display_id = `${item.project_identifier}-${item.sequence_id}`;

    // Assignees
    const [assignees] = await db.query(
      `SELECT u.id, u.name, u.email FROM pm_work_item_assignees wia
       JOIN users u ON u.id = wia.user_id WHERE wia.work_item_id = ?`,
      [iid]
    );

    // Labels
    const [labelRows] = await db.query(
      `SELECT l.id, l.name, l.color FROM pm_work_item_labels wil
       JOIN pm_labels l ON l.id = wil.label_id WHERE wil.work_item_id = ?`,
      [iid]
    );

    // Sub-items
    const [subItems] = await db.query(
      `SELECT wi2.id, wi2.sequence_id, wi2.title, wi2.priority,
              s2.name AS state_name, s2.color AS state_color,
              p2.identifier AS project_identifier
       FROM pm_work_items wi2
       LEFT JOIN pm_states s2 ON s2.id = wi2.state_id
       LEFT JOIN pm_projects p2 ON p2.id = wi2.project_id
       WHERE wi2.parent_id = ? AND wi2.is_archived = 0`,
      [iid]
    );

    // Cycles this item belongs to
    const [cycles] = await db.query(
      `SELECT c.id, c.name, c.status FROM pm_cycle_work_items cwi
       JOIN pm_cycles c ON c.id = cwi.cycle_id WHERE cwi.work_item_id = ?`,
      [iid]
    );

    // Modules this item belongs to
    const [modules] = await db.query(
      `SELECT m.id, m.name, m.status FROM pm_module_work_items mwi
       JOIN pm_modules m ON m.id = mwi.module_id WHERE mwi.work_item_id = ?`,
      [iid]
    );

    // Linked tickets
    const [ticketLinks] = await db.query(
      `SELECT tl.id AS link_id, t.id AS ticket_id, t.ticket_number,
              t.issue_subject, t.status, t.severity, t.customer_name
       FROM pm_ticket_links tl
       JOIN tickets t ON t.id = tl.ticket_id WHERE tl.work_item_id = ?`,
      [iid]
    );

    // Attachments
    const [attachments] = await db.query(
      `SELECT id, file_name, drive_file_id, drive_view_link,
              drive_download_link, file_type, file_size, uploaded_by, created_at
       FROM pm_work_item_attachments WHERE work_item_id = ?`,
      [iid]
    );

    res.json({
      ...item,
      assignees,
      labels: labelRows,
      sub_items: subItems.map(s => ({ ...s, display_id: `${s.project_identifier}-${s.sequence_id}` })),
      cycles,
      modules,
      ticket_links: ticketLinks,
      attachments
    });
  } catch (err) {
    console.error("[PM] getIssue error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

// ─── PATCH /api/pm/workspaces/:wsId/projects/:pid/issues/:iid ──────────────
// Update work item — auto-writes activity log for each changed field
export const updateIssue = async (req, res) => {
  try {
    const { wsId, pid, iid } = req.params;
    const userId = req.user.id;

    const member = await assertWorkspaceMember(wsId, userId);
    if (!member) return res.status(403).json({ message: "Not a member of this workspace" });

    // Fetch current state for diffing
    const [[current]] = await db.query(
      "SELECT * FROM pm_work_items WHERE id = ? AND project_id = ?",
      [iid, pid]
    );
    if (!current) return res.status(404).json({ message: "Work item not found" });

    const allowed = [
      "title", "description", "description_html", "priority",
      "state_id", "start_date", "target_date", "estimate_points",
      "parent_id", "sort_order", "is_draft", "is_archived"
    ];

    const updates = [];
    const values = [];

    for (const field of allowed) {
      if (req.body[field] !== undefined) {
        updates.push(`${field} = ?`);
        values.push(req.body[field]);
      }
    }

    if (updates.length === 0) {
      return res.status(400).json({ message: "Nothing to update" });
    }

    updates.push("updated_by = ?");
    values.push(userId);
    values.push(iid);

    await db.query(
      `UPDATE pm_work_items SET ${updates.join(", ")} WHERE id = ?`,
      values
    );

    // ── Activity log: diff each changed field ──────────────────────────────
    const activityPromises = [];

    if (req.body.title !== undefined && req.body.title !== current.title) {
      activityPromises.push(logActivity(iid, userId, "title_updated", "title", current.title, req.body.title, null, null));
    }

    if (req.body.description !== undefined && req.body.description !== current.description) {
      activityPromises.push(logActivity(iid, userId, "description_updated", "description", null, null, null, null));
    }

    if (req.body.priority !== undefined && req.body.priority !== current.priority) {
      activityPromises.push(logActivity(iid, userId, "priority_changed", "priority",
        current.priority, req.body.priority, current.priority, req.body.priority));
    }

    if (req.body.state_id !== undefined && req.body.state_id !== current.state_id) {
      // Resolve state names for display
      const [stateRows] = await db.query(
        "SELECT id, name FROM pm_states WHERE id IN (?, ?)",
        [current.state_id || 0, req.body.state_id]
      );
      const stateMap = {};
      stateRows.forEach(s => { stateMap[s.id] = s.name; });
      const oldStateName = stateMap[current.state_id] || "None";
      const newStateName = stateMap[req.body.state_id] || "None";
      activityPromises.push(logActivity(iid, userId, "state_changed", "state",
        current.state_id, req.body.state_id, oldStateName, newStateName));

      // If moving to a "completed" state, set completed_at
      const [completedState] = await db.query(
        "SELECT group_type FROM pm_states WHERE id = ?",
        [req.body.state_id]
      );
      if (completedState[0]?.group_type === "completed") {
        await db.query("UPDATE pm_work_items SET completed_at = NOW() WHERE id = ?", [iid]);
      } else if (current.completed_at) {
        await db.query("UPDATE pm_work_items SET completed_at = NULL WHERE id = ?", [iid]);
      }
    }

    if (req.body.start_date !== undefined && req.body.start_date !== current.start_date) {
      activityPromises.push(logActivity(iid, userId, "start_date_updated", "start_date",
        current.start_date, req.body.start_date, null, null));
    }

    if (req.body.target_date !== undefined && req.body.target_date !== current.target_date) {
      activityPromises.push(logActivity(iid, userId, "due_date_updated", "target_date",
        current.target_date, req.body.target_date, null, null));
    }

    await Promise.all(activityPromises);

    res.json({ message: "Work item updated" });
  } catch (err) {
    console.error("[PM] updateIssue error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

// ─── DELETE /api/pm/workspaces/:wsId/projects/:pid/issues/:iid ─────────────
export const deleteIssue = async (req, res) => {
  try {
    const { pid, iid } = req.params;
    const userId = req.user.id;

    const member = await assertWorkspaceMember(req.params.wsId, userId);
    if (!member) return res.status(403).json({ message: "Not a member of this workspace" });

    const [result] = await db.query(
      "DELETE FROM pm_work_items WHERE id = ? AND project_id = ?",
      [iid, pid]
    );
    if (result.affectedRows === 0) return res.status(404).json({ message: "Work item not found" });

    res.json({ message: "Work item deleted" });
  } catch (err) {
    console.error("[PM] deleteIssue error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

// ─── POST /api/pm/.../issues/:iid/assignees/:uid ───────────────────────────
export const addAssignee = async (req, res) => {
  try {
    const { wsId, pid, iid, uid } = req.params;
    const userId = req.user.id;

    const member = await assertWorkspaceMember(wsId, userId);
    if (!member) return res.status(403).json({ message: "Not a member of this workspace" });

    await db.query(
      "INSERT IGNORE INTO pm_work_item_assignees (work_item_id, user_id) VALUES (?, ?)",
      [iid, uid]
    );

    const [[assignee]] = await db.query("SELECT id, name, email FROM users WHERE id = ?", [uid]);

    await logActivity(iid, userId, "assigned", "assignees", null, uid, null, assignee?.name || uid);

    // Notify the assigned user
    const [[item]] = await db.query(
      "SELECT title, workspace_id, project_id FROM pm_work_items WHERE id = ?",
      [iid]
    );
    const [[actor]] = await db.query("SELECT name FROM users WHERE id = ?", [userId]);
    if (item && Number(uid) !== userId) {
      await notify(
        Number(uid), userId, Number(iid),
        item.project_id, item.workspace_id,
        "assigned_to_work_item",
        `${actor.name} assigned you to "${item.title}"`
      );
    }

    res.status(201).json({ message: `${assignee?.name || uid} assigned`, user: assignee });
  } catch (err) {
    console.error("[PM] addAssignee error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

// ─── DELETE /api/pm/.../issues/:iid/assignees/:uid ─────────────────────────
export const removeAssignee = async (req, res) => {
  try {
    const { wsId, iid, uid } = req.params;
    const userId = req.user.id;

    const member = await assertWorkspaceMember(wsId, userId);
    if (!member) return res.status(403).json({ message: "Not a member of this workspace" });

    await db.query(
      "DELETE FROM pm_work_item_assignees WHERE work_item_id = ? AND user_id = ?",
      [iid, uid]
    );

    const [[user]] = await db.query("SELECT name FROM users WHERE id = ?", [uid]);
    await logActivity(iid, userId, "unassigned", "assignees", uid, null, user?.name || uid, null);

    res.json({ message: "Assignee removed" });
  } catch (err) {
    console.error("[PM] removeAssignee error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

// ─── POST /api/pm/.../issues/:iid/labels/:lid ──────────────────────────────
export const addLabel = async (req, res) => {
  try {
    const { wsId, iid, lid } = req.params;
    const userId = req.user.id;

    const member = await assertWorkspaceMember(wsId, userId);
    if (!member) return res.status(403).json({ message: "Not a member of this workspace" });

    await db.query(
      "INSERT IGNORE INTO pm_work_item_labels (work_item_id, label_id) VALUES (?, ?)",
      [iid, lid]
    );

    const [[label]] = await db.query("SELECT id, name, color FROM pm_labels WHERE id = ?", [lid]);
    await logActivity(iid, userId, "label_added", "labels", null, lid, null, label?.name || lid);

    res.status(201).json({ message: "Label added", label });
  } catch (err) {
    console.error("[PM] addLabel error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

// ─── DELETE /api/pm/.../issues/:iid/labels/:lid ────────────────────────────
export const removeLabel = async (req, res) => {
  try {
    const { wsId, iid, lid } = req.params;
    const userId = req.user.id;

    const member = await assertWorkspaceMember(wsId, userId);
    if (!member) return res.status(403).json({ message: "Not a member of this workspace" });

    await db.query(
      "DELETE FROM pm_work_item_labels WHERE work_item_id = ? AND label_id = ?",
      [iid, lid]
    );

    const [[label]] = await db.query("SELECT name FROM pm_labels WHERE id = ?", [lid]);
    await logActivity(iid, userId, "label_removed", "labels", lid, null, label?.name || lid, null);

    res.json({ message: "Label removed" });
  } catch (err) {
    console.error("[PM] removeLabel error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

// ─── GET /api/pm/.../issues/:iid/activity ──────────────────────────────────
export const getActivity = async (req, res) => {
  try {
    const { iid } = req.params;

    const [rows] = await db.query(
      `SELECT
         al.id, al.verb, al.field, al.old_identifier, al.new_identifier,
         al.old_value, al.new_value, al.created_at, al.epoch,
         u.id AS actor_id, u.name AS actor_name, u.email AS actor_email
       FROM pm_activity_log al
       JOIN users u ON u.id = al.actor_id
       WHERE al.work_item_id = ?
       ORDER BY al.created_at DESC`,
      [iid]
    );

    res.json(rows);
  } catch (err) {
    console.error("[PM] getActivity error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

// ─── GET /api/pm/.../issues/:iid/comments ──────────────────────────────────
export const getComments = async (req, res) => {
  try {
    const { iid } = req.params;

    const [rows] = await db.query(
      `SELECT
         c.id, c.comment_html, c.comment_stripped, c.created_at, c.updated_at,
         u.id AS actor_id, u.name AS actor_name, u.email AS actor_email
       FROM pm_work_item_comments c
       JOIN users u ON u.id = c.actor_id
       WHERE c.work_item_id = ?
       ORDER BY c.created_at ASC`,
      [iid]
    );

    res.json(rows);
  } catch (err) {
    console.error("[PM] getComments error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

// ─── POST /api/pm/.../issues/:iid/comments ─────────────────────────────────
export const createComment = async (req, res) => {
  try {
    const { wsId, pid, iid } = req.params;
    const userId = req.user.id;
    const { comment_html, comment_stripped } = req.body;

    if (!comment_html) return res.status(400).json({ message: "Comment content is required" });

    const member = await assertWorkspaceMember(wsId, userId);
    if (!member) return res.status(403).json({ message: "Not a member of this workspace" });

    const [result] = await db.query(
      `INSERT INTO pm_work_item_comments (work_item_id, comment_html, comment_stripped, actor_id)
       VALUES (?, ?, ?, ?)`,
      [iid, comment_html, comment_stripped || null, userId]
    );

    await logActivity(iid, userId, "comment_created", "comment", null, result.insertId, null, null);

    // Notify creator and assignees (except commenter)
    const [[item]] = await db.query(
      "SELECT title, created_by, workspace_id, project_id FROM pm_work_items WHERE id = ?",
      [iid]
    );
    const [assignees] = await db.query(
      "SELECT user_id FROM pm_work_item_assignees WHERE work_item_id = ?",
      [iid]
    );
    const [[actor]] = await db.query("SELECT name FROM users WHERE id = ?", [userId]);

    const toNotify = new Set([item.created_by, ...assignees.map(a => a.user_id)]);
    for (const recipientId of toNotify) {
      await notify(
        recipientId, userId, Number(iid),
        item.project_id, item.workspace_id,
        "comment_added",
        `${actor.name} commented on "${item.title}"`
      );
    }

    const [[comment]] = await db.query(
      `SELECT c.*, u.name AS actor_name, u.email AS actor_email
       FROM pm_work_item_comments c JOIN users u ON u.id = c.actor_id
       WHERE c.id = ?`,
      [result.insertId]
    );

    res.status(201).json(comment);
  } catch (err) {
    console.error("[PM] createComment error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

// ─── PATCH /api/pm/.../issues/:iid/comments/:cid ───────────────────────────
export const updateComment = async (req, res) => {
  try {
    const { iid, cid } = req.params;
    const userId = req.user.id;
    const { comment_html, comment_stripped } = req.body;

    const [[comment]] = await db.query(
      "SELECT actor_id FROM pm_work_item_comments WHERE id = ? AND work_item_id = ?",
      [cid, iid]
    );
    if (!comment) return res.status(404).json({ message: "Comment not found" });
    if (comment.actor_id !== userId) return res.status(403).json({ message: "Can only edit your own comments" });

    await db.query(
      "UPDATE pm_work_item_comments SET comment_html = ?, comment_stripped = ? WHERE id = ?",
      [comment_html, comment_stripped || null, cid]
    );

    await logActivity(iid, userId, "comment_updated", "comment", cid, cid, null, null);
    res.json({ message: "Comment updated" });
  } catch (err) {
    console.error("[PM] updateComment error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

// ─── DELETE /api/pm/.../issues/:iid/comments/:cid ──────────────────────────
export const deleteComment = async (req, res) => {
  try {
    const { iid, cid } = req.params;
    const userId = req.user.id;

    const [[comment]] = await db.query(
      "SELECT actor_id FROM pm_work_item_comments WHERE id = ? AND work_item_id = ?",
      [cid, iid]
    );
    if (!comment) return res.status(404).json({ message: "Comment not found" });
    if (comment.actor_id !== userId) return res.status(403).json({ message: "Can only delete your own comments" });

    await db.query("DELETE FROM pm_work_item_comments WHERE id = ?", [cid]);
    res.json({ message: "Comment deleted" });
  } catch (err) {
    console.error("[PM] deleteComment error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

// ─── GET/POST/DELETE .../issues/:iid/ticket-links ──────────────────────────
export const getTicketLinks = async (req, res) => {
  try {
    const { iid } = req.params;
    const [rows] = await db.query(
      `SELECT tl.id AS link_id, t.id AS ticket_id, t.ticket_number,
              t.issue_subject, t.status, t.severity, t.customer_name,
              tl.created_at
       FROM pm_ticket_links tl
       JOIN tickets t ON t.id = tl.ticket_id
       WHERE tl.work_item_id = ?
       ORDER BY tl.created_at DESC`,
      [iid]
    );
    res.json(rows);
  } catch (err) {
    console.error("[PM] getTicketLinks error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

export const addTicketLink = async (req, res) => {
  try {
    const { wsId, iid } = req.params;
    const { ticket_id } = req.body;
    const userId = req.user.id;

    if (!ticket_id) return res.status(400).json({ message: "ticket_id is required" });

    const member = await assertWorkspaceMember(wsId, userId);
    if (!member) return res.status(403).json({ message: "Not a member of this workspace" });

    // Verify ticket exists
    const [[ticket]] = await db.query("SELECT id, ticket_number, issue_subject FROM tickets WHERE id = ?", [ticket_id]);
    if (!ticket) return res.status(404).json({ message: "Ticket not found" });

    await db.query(
      "INSERT IGNORE INTO pm_ticket_links (work_item_id, ticket_id, created_by) VALUES (?, ?, ?)",
      [iid, ticket_id, userId]
    );

    await logActivity(iid, userId, "linked_ticket", "ticket_links", null, ticket_id, null, ticket.ticket_number);

    res.status(201).json({ message: `Linked to ${ticket.ticket_number}`, ticket });
  } catch (err) {
    console.error("[PM] addTicketLink error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

export const removeTicketLink = async (req, res) => {
  try {
    const { wsId, iid, ticketId } = req.params;
    const userId = req.user.id;

    const member = await assertWorkspaceMember(wsId, userId);
    if (!member) return res.status(403).json({ message: "Not a member of this workspace" });

    await db.query(
      "DELETE FROM pm_ticket_links WHERE work_item_id = ? AND ticket_id = ?",
      [iid, ticketId]
    );

    await logActivity(iid, userId, "unlinked_ticket", "ticket_links", ticketId, null, null, null);
    res.json({ message: "Ticket link removed" });
  } catch (err) {
    console.error("[PM] removeTicketLink error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

// ─── GET /api/pm/tickets/search?q=... ────────────────────────────────────────
export const searchTickets = async (req, res) => {
  try {
    const q = (req.query.q || "").trim();
    if (q.length < 1) return res.json([]);
    const like = `%${q}%`;
    const [rows] = await db.query(
      `SELECT id, ticket_number, issue_subject, status, severity, customer_name
       FROM tickets
       WHERE ticket_number LIKE ? OR issue_subject LIKE ? OR customer_name LIKE ?
       ORDER BY id DESC
       LIMIT 10`,
      [like, like, like]
    );
    res.json(rows);
  } catch (err) {
    console.error("[PM] searchTickets error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

export const getNotifications = async (req, res) => {
  try {
    const userId = req.user.id;
    const { unread_only = "false" } = req.query;

    let sql = `
      SELECT
        n.id, n.verb, n.message, n.is_read, n.created_at,
        n.work_item_id, n.project_id, n.workspace_id,
        u.name AS actor_name,
        wi.title AS work_item_title,
        wi.sequence_id,
        p.identifier AS project_identifier
      FROM pm_notifications n
      LEFT JOIN users u ON u.id = n.actor_id
      LEFT JOIN pm_work_items wi ON wi.id = n.work_item_id
      LEFT JOIN pm_projects p ON p.id = n.project_id
      WHERE n.recipient_id = ?
    `;
    const params = [userId];

    if (unread_only === "true") {
      sql += " AND n.is_read = 0";
    }

    sql += " ORDER BY n.created_at DESC LIMIT 50";

    const [rows] = await db.query(sql, params);
    const [[{ unread_count }]] = await db.query(
      "SELECT COUNT(*) AS unread_count FROM pm_notifications WHERE recipient_id = ? AND is_read = 0",
      [userId]
    );

    res.json({ unread_count, notifications: rows });
  } catch (err) {
    console.error("[PM] getNotifications error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

export const markNotificationRead = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;
    await db.query(
      "UPDATE pm_notifications SET is_read = 1 WHERE id = ? AND recipient_id = ?",
      [id, userId]
    );
    res.json({ message: "Marked as read" });
  } catch (err) {
    console.error("[PM] markNotificationRead error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

export const markAllNotificationsRead = async (req, res) => {
  try {
    const userId = req.user.id;
    await db.query(
      "UPDATE pm_notifications SET is_read = 1 WHERE recipient_id = ?",
      [userId]
    );
    res.json({ message: "All notifications marked as read" });
  } catch (err) {
    console.error("[PM] markAllNotificationsRead error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

// ─── GET /api/pm/my-work ───────────────────────────────────────────────────
// All work items assigned to me across all workspaces
export const getMyWork = async (req, res) => {
  try {
    const userId = req.user.id;

    const [items] = await db.query(
      `SELECT
         wi.id, wi.sequence_id, wi.title, wi.priority,
         wi.start_date, wi.target_date, wi.created_at, wi.updated_at,
         wi.completed_at,
         s.name AS state_name, s.color AS state_color, s.group_type,
         p.id AS project_id, p.name AS project_name, p.identifier AS project_identifier,
         w.id AS workspace_id, w.name AS workspace_name
       FROM pm_work_item_assignees wia
       JOIN pm_work_items wi    ON wi.id    = wia.work_item_id
       LEFT JOIN pm_states s    ON s.id     = wi.state_id
       JOIN pm_projects p       ON p.id     = wi.project_id
       JOIN pm_workspaces w     ON w.id     = wi.workspace_id
       WHERE wia.user_id = ? AND wi.is_archived = 0
       ORDER BY
         CASE wi.priority WHEN 'urgent' THEN 1 WHEN 'high' THEN 2
                          WHEN 'medium' THEN 3 WHEN 'low' THEN 4 ELSE 5 END,
         wi.target_date ASC, wi.created_at DESC`,
      [userId]
    );

    const enriched = items.map(i => ({
      ...i,
      display_id: `${i.project_identifier}-${i.sequence_id}`
    }));

    res.json(enriched);
  } catch (err) {
    console.error("[PM] getMyWork error:", err);
    res.status(500).json({ message: "Server error" });
  }
};
