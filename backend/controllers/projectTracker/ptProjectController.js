import { db } from "../../config/db.js";
import { withExpectedCompletion } from "../../utils/ptHelpers.js";

// ─── List / Create / Read / Update / Delete projects (or POCs, via ?type=) ──

export const listProjects = async (req, res) => {
  try {
    const { type, mine } = req.query;
    let sql = `
      SELECT p.*, c.name AS customer_name, o.name AS owner_name,
        (SELECT COUNT(*) FROM pt_milestones m WHERE m.project_id = p.id) AS milestone_count,
        (SELECT COUNT(*) FROM pt_milestones m WHERE m.project_id = p.id AND m.status = 'Completed') AS milestone_completed_count
      FROM pt_projects p
      LEFT JOIN customers c ON c.id = p.customer_id
      LEFT JOIN users o ON o.id = p.project_owner_id
    `;
    const conditions = [];
    const params = [];
    if (type) {
      conditions.push("p.type = ?");
      params.push(type);
    }
    if (mine === "true") {
      conditions.push("p.project_owner_id = ?");
      params.push(req.user.id);
    }
    if (conditions.length) {
      sql += " WHERE " + conditions.join(" AND ");
    }
    sql += " ORDER BY p.created_at DESC";
    const [rows] = await db.query(sql, params);
    res.json(rows);
  } catch (error) {
    console.error("listProjects error:", error);
    res.status(500).json({ message: "Server error fetching projects" });
  }
};

// Create a project/POC from a template, cloning its milestones/tasks/prerequisites,
// discovery questions and go-live items into the instance tables. The template itself
// is never modified, and cloning is optional (template_id may be null for a blank project).
export const createProject = async (req, res) => {
  const connection = await db.getConnection();
  try {
    const {
      type = "project",
      name,
      customer_id,
      template_id,
      technology,
      project_owner_id,
      internal_sales_owner_id,
      start_date,
    } = req.body;

    if (!name) return res.status(400).json({ message: "Project name is required" });

    await connection.beginTransaction();

    const [projResult] = await connection.query(
      `INSERT INTO pt_projects (type, name, customer_id, template_id, technology, project_owner_id, internal_sales_owner_id, start_date, created_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [type, name, customer_id || null, template_id || null, technology || null, project_owner_id || null, internal_sales_owner_id || null, start_date || null, req.user.id]
    );
    const projectId = projResult.insertId;

    if (template_id) {
      const [milestones] = await connection.query(
        "SELECT * FROM pt_template_milestones WHERE template_id = ? ORDER BY sequence ASC, id ASC",
        [template_id]
      );
      for (const m of milestones) {
        const [mResult] = await connection.query(
          "INSERT INTO pt_milestones (project_id, title, description, sequence) VALUES (?, ?, ?, ?)",
          [projectId, m.title, m.description, m.sequence]
        );
        const milestoneId = mResult.insertId;

        const [tasks] = await connection.query(
          "SELECT * FROM pt_template_tasks WHERE template_milestone_id = ? ORDER BY sequence ASC, id ASC",
          [m.id]
        );
        for (const t of tasks) {
          const [tResult] = await connection.query(
            "INSERT INTO pt_tasks (milestone_id, title, description, sequence, estimated_days) VALUES (?, ?, ?, ?, ?)",
            [milestoneId, t.title, t.description, t.sequence, t.default_estimated_days]
          );
          const taskId = tResult.insertId;

          const [prereqs] = await connection.query(
            "SELECT * FROM pt_template_prerequisites WHERE template_task_id = ? ORDER BY sequence ASC, id ASC",
            [t.id]
          );
          for (const pr of prereqs) {
            await connection.query(
              "INSERT INTO pt_prerequisites (task_id, title, required_data, sequence) VALUES (?, ?, ?, ?)",
              [taskId, pr.title, pr.required_data, pr.sequence]
            );
          }
        }
      }

      const [discoveryQuestions] = await connection.query(
        "SELECT * FROM pt_template_discovery_questions WHERE template_id = ? ORDER BY sequence ASC, id ASC",
        [template_id]
      );
      for (const q of discoveryQuestions) {
        await connection.query(
          "INSERT INTO pt_discovery_questions (project_id, category, question, required, sequence) VALUES (?, ?, ?, ?, ?)",
          [projectId, q.category, q.question, q.required, q.sequence]
        );
      }

      const [goliveItems] = await connection.query(
        "SELECT * FROM pt_template_golive_items WHERE template_id = ? ORDER BY sequence ASC, id ASC",
        [template_id]
      );
      for (const g of goliveItems) {
        await connection.query(
          "INSERT INTO pt_golive_items (project_id, activity, remarks, sequence) VALUES (?, ?, ?, ?)",
          [projectId, g.activity, g.description, g.sequence]
        );
      }
    }

    await connection.commit();
    res.status(201).json({ id: projectId });
  } catch (error) {
    await connection.rollback();
    console.error("createProject error:", error);
    res.status(500).json({ message: "Server error creating project" });
  } finally {
    connection.release();
  }
};

export const getProject = async (req, res) => {
  try {
    const { id } = req.params;
    const [[project]] = await db.query(
      `SELECT p.*, c.name AS customer_name, o.name AS owner_name, s.name AS sales_owner_name
       FROM pt_projects p
       LEFT JOIN customers c ON c.id = p.customer_id
       LEFT JOIN users o ON o.id = p.project_owner_id
       LEFT JOIN users s ON s.id = p.internal_sales_owner_id
       WHERE p.id = ?`,
      [id]
    );
    if (!project) return res.status(404).json({ message: "Project not found" });

    const [milestones] = await db.query(
      "SELECT * FROM pt_milestones WHERE project_id = ? ORDER BY sequence ASC, id ASC",
      [id]
    );
    const [tasks] = await db.query(
      `SELECT t.*, u.name AS assigned_to_name FROM pt_tasks t
       JOIN pt_milestones m ON m.id = t.milestone_id
       LEFT JOIN users u ON u.id = t.assigned_to
       WHERE m.project_id = ? ORDER BY t.sequence ASC, t.id ASC`,
      [id]
    );
    const [prerequisites] = await db.query(
      `SELECT pr.* FROM pt_prerequisites pr
       JOIN pt_tasks t ON t.id = pr.task_id
       JOIN pt_milestones m ON m.id = t.milestone_id
       WHERE m.project_id = ? ORDER BY pr.sequence ASC, pr.id ASC`,
      [id]
    );
    const [discoveryQuestions] = await db.query(
      "SELECT * FROM pt_discovery_questions WHERE project_id = ? ORDER BY sequence ASC, id ASC",
      [id]
    );
    const [questions] = await db.query(
      `SELECT q.*, u.name AS assigned_to_name FROM pt_questions q
       LEFT JOIN users u ON u.id = q.assigned_to
       WHERE q.project_id = ? ORDER BY q.id DESC`,
      [id]
    );
    const [tacCases] = await db.query(
      `SELECT tc.*, u.name AS assigned_to_name FROM pt_tac_cases tc
       LEFT JOIN users u ON u.id = tc.assigned_to
       WHERE tc.project_id = ? ORDER BY tc.id DESC`,
      [id]
    );
    const [goliveItems] = await db.query(
      `SELECT g.*, u.name AS owner_name FROM pt_golive_items g
       LEFT JOIN users u ON u.id = g.owner_id
       WHERE g.project_id = ? ORDER BY g.sequence ASC, g.id ASC`,
      [id]
    );

    project.milestones = milestones.map((m) => ({
      ...withExpectedCompletion(m),
      tasks: tasks
        .filter((t) => t.milestone_id === m.id)
        .map((t) => ({
          ...withExpectedCompletion(t),
          prerequisites: prerequisites.filter((pr) => pr.task_id === t.id),
        })),
    }));
    project.discoveryQuestions = discoveryQuestions;
    project.questions = questions;
    project.tacCases = tacCases;
    project.goliveItems = goliveItems;

    res.json(project);
  } catch (error) {
    console.error("getProject error:", error);
    res.status(500).json({ message: "Server error fetching project" });
  }
};

export const updateProject = async (req, res) => {
  try {
    const { id } = req.params;
    const fields = [
      "name", "technology", "project_owner_id", "internal_sales_owner_id", "start_date",
      "current_phase", "overall_status", "overall_progress",
      "customer_contact_id", "customer_contact_name", "customer_contact_email", "customer_contact_phone",
      "technical_contact_id", "technical_contact_name", "technical_contact_email", "technical_contact_phone",
      "security_contact_id", "security_contact_name", "security_contact_email", "security_contact_phone",
      "management_contact_id", "management_contact_name", "management_contact_email", "management_contact_phone",
      "oem_vendor_contact",
    ];
    const updates = [];
    const params = [];
    for (const f of fields) {
      if (f in req.body) {
        updates.push(`${f} = ?`);
        params.push(req.body[f] === "" ? null : req.body[f]);
      }
    }
    if (updates.length === 0) return res.json({ message: "Nothing to update" });
    params.push(id);
    await db.query(`UPDATE pt_projects SET ${updates.join(", ")} WHERE id = ?`, params);
    res.json({ message: "Project updated" });
  } catch (error) {
    console.error("updateProject error:", error);
    res.status(500).json({ message: "Server error updating project" });
  }
};

export const deleteProject = async (req, res) => {
  try {
    await db.query("DELETE FROM pt_projects WHERE id = ?", [req.params.id]);
    res.json({ message: "Project deleted" });
  } catch (error) {
    console.error("deleteProject error:", error);
    res.status(500).json({ message: "Server error deleting project" });
  }
};

// ─── Milestones ─────────────────────────────────────────────────────────────

export const createMilestone = async (req, res) => {
  try {
    const { id } = req.params; // project id
    const { title, description, sequence = 0, start_date, estimated_days } = req.body;
    if (!title) return res.status(400).json({ message: "Milestone title is required" });
    const [result] = await db.query(
      "INSERT INTO pt_milestones (project_id, title, description, sequence, start_date, estimated_days) VALUES (?, ?, ?, ?, ?, ?)",
      [id, title, description || null, sequence, start_date || null, estimated_days || null]
    );
    res.status(201).json({ id: result.insertId });
  } catch (error) {
    console.error("createMilestone error:", error);
    res.status(500).json({ message: "Server error creating milestone" });
  }
};

export const updateMilestone = async (req, res) => {
  try {
    const fields = ["title", "description", "sequence", "status", "start_date", "estimated_days", "actual_completion", "progress", "remarks"];
    const updates = [];
    const params = [];
    for (const f of fields) {
      if (f in req.body) {
        updates.push(`${f} = ?`);
        params.push(req.body[f] === "" ? null : req.body[f]);
      }
    }
    if (updates.length === 0) return res.json({ message: "Nothing to update" });
    params.push(req.params.milestoneId);
    await db.query(`UPDATE pt_milestones SET ${updates.join(", ")} WHERE id = ?`, params);
    res.json({ message: "Milestone updated" });
  } catch (error) {
    console.error("updateMilestone error:", error);
    res.status(500).json({ message: "Server error updating milestone" });
  }
};

export const deleteMilestone = async (req, res) => {
  try {
    await db.query("DELETE FROM pt_milestones WHERE id = ?", [req.params.milestoneId]);
    res.json({ message: "Milestone deleted" });
  } catch (error) {
    console.error("deleteMilestone error:", error);
    res.status(500).json({ message: "Server error deleting milestone" });
  }
};

// ─── Tasks ──────────────────────────────────────────────────────────────────

export const createTask = async (req, res) => {
  try {
    const { milestoneId } = req.params;
    const { title, description, sequence = 0, assigned_to, start_date, estimated_days, reference_url } = req.body;
    if (!title) return res.status(400).json({ message: "Task title is required" });
    const [result] = await db.query(
      `INSERT INTO pt_tasks (milestone_id, title, description, sequence, assigned_to, start_date, estimated_days, reference_url)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [milestoneId, title, description || null, sequence, assigned_to || null, start_date || null, estimated_days || null, reference_url || null]
    );
    res.status(201).json({ id: result.insertId });
  } catch (error) {
    console.error("createTask error:", error);
    res.status(500).json({ message: "Server error creating task" });
  }
};

export const updateTask = async (req, res) => {
  try {
    const fields = ["title", "description", "sequence", "assigned_to", "status", "start_date", "estimated_days", "actual_completion", "remarks", "reference_url"];
    const updates = [];
    const params = [];
    for (const f of fields) {
      if (f in req.body) {
        updates.push(`${f} = ?`);
        params.push(req.body[f] === "" ? null : req.body[f]);
      }
    }
    if (updates.length === 0) return res.json({ message: "Nothing to update" });
    params.push(req.params.taskId);
    await db.query(`UPDATE pt_tasks SET ${updates.join(", ")} WHERE id = ?`, params);
    res.json({ message: "Task updated" });
  } catch (error) {
    console.error("updateTask error:", error);
    res.status(500).json({ message: "Server error updating task" });
  }
};

export const deleteTask = async (req, res) => {
  try {
    await db.query("DELETE FROM pt_tasks WHERE id = ?", [req.params.taskId]);
    res.json({ message: "Task deleted" });
  } catch (error) {
    console.error("deleteTask error:", error);
    res.status(500).json({ message: "Server error deleting task" });
  }
};

// ─── Prerequisites ──────────────────────────────────────────────────────────

export const createPrerequisite = async (req, res) => {
  try {
    const { taskId } = req.params;
    const { title, required_data, reference_url, sequence = 0 } = req.body;
    if (!title) return res.status(400).json({ message: "Prerequisite title is required" });
    const [result] = await db.query(
      "INSERT INTO pt_prerequisites (task_id, title, required_data, reference_url, sequence) VALUES (?, ?, ?, ?, ?)",
      [taskId, title, required_data || null, reference_url || null, sequence]
    );
    res.status(201).json({ id: result.insertId });
  } catch (error) {
    console.error("createPrerequisite error:", error);
    res.status(500).json({ message: "Server error creating prerequisite" });
  }
};

export const updatePrerequisite = async (req, res) => {
  try {
    const fields = ["title", "required_data", "reference_url", "status", "remarks", "sequence"];
    const updates = [];
    const params = [];
    for (const f of fields) {
      if (f in req.body) {
        updates.push(`${f} = ?`);
        params.push(req.body[f] === "" ? null : req.body[f]);
      }
    }
    if (updates.length === 0) return res.json({ message: "Nothing to update" });
    params.push(req.params.prereqId);
    await db.query(`UPDATE pt_prerequisites SET ${updates.join(", ")} WHERE id = ?`, params);
    res.json({ message: "Prerequisite updated" });
  } catch (error) {
    console.error("updatePrerequisite error:", error);
    res.status(500).json({ message: "Server error updating prerequisite" });
  }
};

export const deletePrerequisite = async (req, res) => {
  try {
    await db.query("DELETE FROM pt_prerequisites WHERE id = ?", [req.params.prereqId]);
    res.json({ message: "Prerequisite deleted" });
  } catch (error) {
    console.error("deletePrerequisite error:", error);
    res.status(500).json({ message: "Server error deleting prerequisite" });
  }
};

// ─── Discovery questions ────────────────────────────────────────────────────

export const createDiscoveryQuestion = async (req, res) => {
  try {
    const { id } = req.params; // project id
    const { category, question, required = false, sequence = 0 } = req.body;
    if (!question) return res.status(400).json({ message: "Question text is required" });
    const [result] = await db.query(
      "INSERT INTO pt_discovery_questions (project_id, category, question, required, sequence) VALUES (?, ?, ?, ?, ?)",
      [id, category || null, question, required ? 1 : 0, sequence]
    );
    res.status(201).json({ id: result.insertId });
  } catch (error) {
    console.error("createDiscoveryQuestion error:", error);
    res.status(500).json({ message: "Server error creating discovery question" });
  }
};

export const updateDiscoveryQuestion = async (req, res) => {
  try {
    const fields = ["category", "question", "required", "response", "status", "remarks", "evidence_url", "sequence"];
    const updates = [];
    const params = [];
    for (const f of fields) {
      if (f in req.body) {
        updates.push(`${f} = ?`);
        params.push(f === "required" ? (req.body[f] ? 1 : 0) : (req.body[f] === "" ? null : req.body[f]));
      }
    }
    if (updates.length === 0) return res.json({ message: "Nothing to update" });
    params.push(req.params.questionId);
    await db.query(`UPDATE pt_discovery_questions SET ${updates.join(", ")} WHERE id = ?`, params);
    res.json({ message: "Discovery question updated" });
  } catch (error) {
    console.error("updateDiscoveryQuestion error:", error);
    res.status(500).json({ message: "Server error updating discovery question" });
  }
};

export const deleteDiscoveryQuestion = async (req, res) => {
  try {
    await db.query("DELETE FROM pt_discovery_questions WHERE id = ?", [req.params.questionId]);
    res.json({ message: "Discovery question deleted" });
  } catch (error) {
    console.error("deleteDiscoveryQuestion error:", error);
    res.status(500).json({ message: "Server error deleting discovery question" });
  }
};

// ─── Questions (customer Q&A, separate from TAC cases) ─────────────────────

export const createQuestion = async (req, res) => {
  try {
    const { id } = req.params; // project id
    const { question_date, question, raised_by, assigned_to } = req.body;
    if (!question) return res.status(400).json({ message: "Question text is required" });
    const [result] = await db.query(
      "INSERT INTO pt_questions (project_id, question_date, question, raised_by, assigned_to) VALUES (?, ?, ?, ?, ?)",
      [id, question_date || null, question, raised_by || null, assigned_to || null]
    );
    res.status(201).json({ id: result.insertId });
  } catch (error) {
    console.error("createQuestion error:", error);
    res.status(500).json({ message: "Server error creating question" });
  }
};

export const updateQuestion = async (req, res) => {
  try {
    const fields = ["question_date", "question", "raised_by", "assigned_to", "status", "response", "remarks"];
    const updates = [];
    const params = [];
    for (const f of fields) {
      if (f in req.body) {
        updates.push(`${f} = ?`);
        params.push(req.body[f] === "" ? null : req.body[f]);
      }
    }
    if (updates.length === 0) return res.json({ message: "Nothing to update" });
    params.push(req.params.questionId);
    await db.query(`UPDATE pt_questions SET ${updates.join(", ")} WHERE id = ?`, params);
    res.json({ message: "Question updated" });
  } catch (error) {
    console.error("updateQuestion error:", error);
    res.status(500).json({ message: "Server error updating question" });
  }
};

export const deleteQuestion = async (req, res) => {
  try {
    await db.query("DELETE FROM pt_questions WHERE id = ?", [req.params.questionId]);
    res.json({ message: "Question deleted" });
  } catch (error) {
    console.error("deleteQuestion error:", error);
    res.status(500).json({ message: "Server error deleting question" });
  }
};

// ─── TAC cases ──────────────────────────────────────────────────────────────

export const createTacCase = async (req, res) => {
  try {
    const { id } = req.params; // project id
    const { tac_case_number, date_opened, issue, severity, assigned_to } = req.body;
    const [result] = await db.query(
      "INSERT INTO pt_tac_cases (project_id, tac_case_number, date_opened, issue, severity, assigned_to) VALUES (?, ?, ?, ?, ?, ?)",
      [id, tac_case_number || null, date_opened || null, issue || null, severity || null, assigned_to || null]
    );
    res.status(201).json({ id: result.insertId });
  } catch (error) {
    console.error("createTacCase error:", error);
    res.status(500).json({ message: "Server error creating TAC case" });
  }
};

export const updateTacCase = async (req, res) => {
  try {
    const fields = ["tac_case_number", "date_opened", "issue", "severity", "assigned_to", "status", "tac_recommendation", "next_action", "remarks"];
    const updates = [];
    const params = [];
    for (const f of fields) {
      if (f in req.body) {
        updates.push(`${f} = ?`);
        params.push(req.body[f] === "" ? null : req.body[f]);
      }
    }
    if (updates.length === 0) return res.json({ message: "Nothing to update" });
    params.push(req.params.caseId);
    await db.query(`UPDATE pt_tac_cases SET ${updates.join(", ")} WHERE id = ?`, params);
    res.json({ message: "TAC case updated" });
  } catch (error) {
    console.error("updateTacCase error:", error);
    res.status(500).json({ message: "Server error updating TAC case" });
  }
};

export const deleteTacCase = async (req, res) => {
  try {
    await db.query("DELETE FROM pt_tac_cases WHERE id = ?", [req.params.caseId]);
    res.json({ message: "TAC case deleted" });
  } catch (error) {
    console.error("deleteTacCase error:", error);
    res.status(500).json({ message: "Server error deleting TAC case" });
  }
};

// ─── Go-live items ──────────────────────────────────────────────────────────

export const createGoliveItem = async (req, res) => {
  try {
    const { id } = req.params; // project id
    const { activity, owner_id, planned_date, sequence = 0 } = req.body;
    if (!activity) return res.status(400).json({ message: "Activity is required" });
    const [result] = await db.query(
      "INSERT INTO pt_golive_items (project_id, activity, owner_id, planned_date, sequence) VALUES (?, ?, ?, ?, ?)",
      [id, activity, owner_id || null, planned_date || null, sequence]
    );
    res.status(201).json({ id: result.insertId });
  } catch (error) {
    console.error("createGoliveItem error:", error);
    res.status(500).json({ message: "Server error creating go-live item" });
  }
};

export const updateGoliveItem = async (req, res) => {
  try {
    const fields = ["activity", "owner_id", "planned_date", "status", "actual_date", "remarks", "evidence_url", "sequence"];
    const updates = [];
    const params = [];
    for (const f of fields) {
      if (f in req.body) {
        updates.push(`${f} = ?`);
        params.push(req.body[f] === "" ? null : req.body[f]);
      }
    }
    if (updates.length === 0) return res.json({ message: "Nothing to update" });
    params.push(req.params.itemId);
    await db.query(`UPDATE pt_golive_items SET ${updates.join(", ")} WHERE id = ?`, params);
    res.json({ message: "Go-live item updated" });
  } catch (error) {
    console.error("updateGoliveItem error:", error);
    res.status(500).json({ message: "Server error updating go-live item" });
  }
};

export const deleteGoliveItem = async (req, res) => {
  try {
    await db.query("DELETE FROM pt_golive_items WHERE id = ?", [req.params.itemId]);
    res.json({ message: "Go-live item deleted" });
  } catch (error) {
    console.error("deleteGoliveItem error:", error);
    res.status(500).json({ message: "Server error deleting go-live item" });
  }
};
