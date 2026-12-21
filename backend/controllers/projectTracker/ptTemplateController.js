import { db } from "../../config/db.js";

// ─── Templates ──────────────────────────────────────────────────────────────

export const listTemplates = async (req, res) => {
  try {
    const { type } = req.query;
    let sql = "SELECT t.*, u.name AS created_by_name FROM pt_templates t LEFT JOIN users u ON u.id = t.created_by";
    const params = [];
    if (type) {
      sql += " WHERE t.type = ?";
      params.push(type);
    }
    sql += " ORDER BY t.name ASC";
    const [rows] = await db.query(sql, params);
    res.json(rows);
  } catch (error) {
    console.error("listTemplates error:", error);
    res.status(500).json({ message: "Server error fetching templates" });
  }
};

export const createTemplate = async (req, res) => {
  try {
    const { name, type = "project", technology, description } = req.body;
    if (!name) return res.status(400).json({ message: "Template name is required" });
    const [result] = await db.query(
      "INSERT INTO pt_templates (name, type, technology, description, created_by) VALUES (?, ?, ?, ?, ?)",
      [name, type, technology || null, description || null, req.user.id]
    );
    res.status(201).json({ id: result.insertId });
  } catch (error) {
    console.error("createTemplate error:", error);
    res.status(500).json({ message: "Server error creating template" });
  }
};

export const updateTemplate = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, technology, description } = req.body;
    await db.query(
      "UPDATE pt_templates SET name = COALESCE(?, name), technology = ?, description = ? WHERE id = ?",
      [name || null, technology || null, description || null, id]
    );
    res.json({ message: "Template updated" });
  } catch (error) {
    console.error("updateTemplate error:", error);
    res.status(500).json({ message: "Server error updating template" });
  }
};

export const deleteTemplate = async (req, res) => {
  try {
    await db.query("DELETE FROM pt_templates WHERE id = ?", [req.params.id]);
    res.json({ message: "Template deleted" });
  } catch (error) {
    console.error("deleteTemplate error:", error);
    res.status(500).json({ message: "Server error deleting template" });
  }
};

// Full nested template: milestones -> tasks -> prerequisites, discovery questions, go-live items
export const getTemplate = async (req, res) => {
  try {
    const { id } = req.params;
    const [[template]] = await db.query("SELECT * FROM pt_templates WHERE id = ?", [id]);
    if (!template) return res.status(404).json({ message: "Template not found" });

    const [milestones] = await db.query(
      "SELECT * FROM pt_template_milestones WHERE template_id = ? ORDER BY sequence ASC, id ASC",
      [id]
    );
    const [tasks] = await db.query(
      `SELECT t.* FROM pt_template_tasks t
       JOIN pt_template_milestones m ON m.id = t.template_milestone_id
       WHERE m.template_id = ? ORDER BY t.sequence ASC, t.id ASC`,
      [id]
    );
    const [prerequisites] = await db.query(
      `SELECT p.* FROM pt_template_prerequisites p
       JOIN pt_template_tasks t ON t.id = p.template_task_id
       JOIN pt_template_milestones m ON m.id = t.template_milestone_id
       WHERE m.template_id = ? ORDER BY p.sequence ASC, p.id ASC`,
      [id]
    );
    const [discoveryQuestions] = await db.query(
      "SELECT * FROM pt_template_discovery_questions WHERE template_id = ? ORDER BY sequence ASC, id ASC",
      [id]
    );
    const [goliveItems] = await db.query(
      "SELECT * FROM pt_template_golive_items WHERE template_id = ? ORDER BY sequence ASC, id ASC",
      [id]
    );

    template.milestones = milestones.map((m) => ({
      ...m,
      tasks: tasks
        .filter((t) => t.template_milestone_id === m.id)
        .map((t) => ({
          ...t,
          prerequisites: prerequisites.filter((p) => p.template_task_id === t.id),
        })),
    }));
    template.discoveryQuestions = discoveryQuestions;
    template.goliveItems = goliveItems;

    res.json(template);
  } catch (error) {
    console.error("getTemplate error:", error);
    res.status(500).json({ message: "Server error fetching template" });
  }
};

// ─── Template milestones ───────────────────────────────────────────────────

export const createTemplateMilestone = async (req, res) => {
  try {
    const { id } = req.params; // template id
    const { title, description, sequence = 0 } = req.body;
    if (!title) return res.status(400).json({ message: "Milestone title is required" });
    const [result] = await db.query(
      "INSERT INTO pt_template_milestones (template_id, title, description, sequence) VALUES (?, ?, ?, ?)",
      [id, title, description || null, sequence]
    );
    res.status(201).json({ id: result.insertId });
  } catch (error) {
    console.error("createTemplateMilestone error:", error);
    res.status(500).json({ message: "Server error creating milestone" });
  }
};

export const updateTemplateMilestone = async (req, res) => {
  try {
    const { title, description, sequence } = req.body;
    await db.query(
      "UPDATE pt_template_milestones SET title = COALESCE(?, title), description = ?, sequence = COALESCE(?, sequence) WHERE id = ?",
      [title || null, description || null, sequence ?? null, req.params.milestoneId]
    );
    res.json({ message: "Milestone updated" });
  } catch (error) {
    console.error("updateTemplateMilestone error:", error);
    res.status(500).json({ message: "Server error updating milestone" });
  }
};

export const deleteTemplateMilestone = async (req, res) => {
  try {
    await db.query("DELETE FROM pt_template_milestones WHERE id = ?", [req.params.milestoneId]);
    res.json({ message: "Milestone deleted" });
  } catch (error) {
    console.error("deleteTemplateMilestone error:", error);
    res.status(500).json({ message: "Server error deleting milestone" });
  }
};

// ─── Template tasks ─────────────────────────────────────────────────────────

export const createTemplateTask = async (req, res) => {
  try {
    const { milestoneId } = req.params;
    const { title, description, default_estimated_days, sequence = 0 } = req.body;
    if (!title) return res.status(400).json({ message: "Task title is required" });
    const [result] = await db.query(
      "INSERT INTO pt_template_tasks (template_milestone_id, title, description, default_estimated_days, sequence) VALUES (?, ?, ?, ?, ?)",
      [milestoneId, title, description || null, default_estimated_days || null, sequence]
    );
    res.status(201).json({ id: result.insertId });
  } catch (error) {
    console.error("createTemplateTask error:", error);
    res.status(500).json({ message: "Server error creating task" });
  }
};

export const updateTemplateTask = async (req, res) => {
  try {
    const { title, description, default_estimated_days, sequence } = req.body;
    await db.query(
      `UPDATE pt_template_tasks SET title = COALESCE(?, title), description = ?,
       default_estimated_days = ?, sequence = COALESCE(?, sequence) WHERE id = ?`,
      [title || null, description || null, default_estimated_days ?? null, sequence ?? null, req.params.taskId]
    );
    res.json({ message: "Task updated" });
  } catch (error) {
    console.error("updateTemplateTask error:", error);
    res.status(500).json({ message: "Server error updating task" });
  }
};

export const deleteTemplateTask = async (req, res) => {
  try {
    await db.query("DELETE FROM pt_template_tasks WHERE id = ?", [req.params.taskId]);
    res.json({ message: "Task deleted" });
  } catch (error) {
    console.error("deleteTemplateTask error:", error);
    res.status(500).json({ message: "Server error deleting task" });
  }
};

// ─── Template prerequisites ─────────────────────────────────────────────────

export const createTemplatePrerequisite = async (req, res) => {
  try {
    const { taskId } = req.params;
    const { title, required_data, sequence = 0 } = req.body;
    if (!title) return res.status(400).json({ message: "Prerequisite title is required" });
    const [result] = await db.query(
      "INSERT INTO pt_template_prerequisites (template_task_id, title, required_data, sequence) VALUES (?, ?, ?, ?)",
      [taskId, title, required_data || null, sequence]
    );
    res.status(201).json({ id: result.insertId });
  } catch (error) {
    console.error("createTemplatePrerequisite error:", error);
    res.status(500).json({ message: "Server error creating prerequisite" });
  }
};

export const updateTemplatePrerequisite = async (req, res) => {
  try {
    const { title, required_data, sequence } = req.body;
    await db.query(
      "UPDATE pt_template_prerequisites SET title = COALESCE(?, title), required_data = ?, sequence = COALESCE(?, sequence) WHERE id = ?",
      [title || null, required_data || null, sequence ?? null, req.params.prereqId]
    );
    res.json({ message: "Prerequisite updated" });
  } catch (error) {
    console.error("updateTemplatePrerequisite error:", error);
    res.status(500).json({ message: "Server error updating prerequisite" });
  }
};

export const deleteTemplatePrerequisite = async (req, res) => {
  try {
    await db.query("DELETE FROM pt_template_prerequisites WHERE id = ?", [req.params.prereqId]);
    res.json({ message: "Prerequisite deleted" });
  } catch (error) {
    console.error("deleteTemplatePrerequisite error:", error);
    res.status(500).json({ message: "Server error deleting prerequisite" });
  }
};

// ─── Template discovery questions ──────────────────────────────────────────

export const createTemplateDiscoveryQuestion = async (req, res) => {
  try {
    const { id } = req.params; // template id
    const { category, question, required = false, sequence = 0 } = req.body;
    if (!question) return res.status(400).json({ message: "Question text is required" });
    const [result] = await db.query(
      "INSERT INTO pt_template_discovery_questions (template_id, category, question, required, sequence) VALUES (?, ?, ?, ?, ?)",
      [id, category || null, question, required ? 1 : 0, sequence]
    );
    res.status(201).json({ id: result.insertId });
  } catch (error) {
    console.error("createTemplateDiscoveryQuestion error:", error);
    res.status(500).json({ message: "Server error creating discovery question" });
  }
};

export const updateTemplateDiscoveryQuestion = async (req, res) => {
  try {
    const { category, question, required, sequence } = req.body;
    await db.query(
      `UPDATE pt_template_discovery_questions SET category = ?, question = COALESCE(?, question),
       required = COALESCE(?, required), sequence = COALESCE(?, sequence) WHERE id = ?`,
      [category || null, question || null, required === undefined ? null : (required ? 1 : 0), sequence ?? null, req.params.questionId]
    );
    res.json({ message: "Discovery question updated" });
  } catch (error) {
    console.error("updateTemplateDiscoveryQuestion error:", error);
    res.status(500).json({ message: "Server error updating discovery question" });
  }
};

export const deleteTemplateDiscoveryQuestion = async (req, res) => {
  try {
    await db.query("DELETE FROM pt_template_discovery_questions WHERE id = ?", [req.params.questionId]);
    res.json({ message: "Discovery question deleted" });
  } catch (error) {
    console.error("deleteTemplateDiscoveryQuestion error:", error);
    res.status(500).json({ message: "Server error deleting discovery question" });
  }
};

// ─── Template go-live items ─────────────────────────────────────────────────

export const createTemplateGoliveItem = async (req, res) => {
  try {
    const { id } = req.params; // template id
    const { activity, description, sequence = 0 } = req.body;
    if (!activity) return res.status(400).json({ message: "Activity is required" });
    const [result] = await db.query(
      "INSERT INTO pt_template_golive_items (template_id, activity, description, sequence) VALUES (?, ?, ?, ?)",
      [id, activity, description || null, sequence]
    );
    res.status(201).json({ id: result.insertId });
  } catch (error) {
    console.error("createTemplateGoliveItem error:", error);
    res.status(500).json({ message: "Server error creating go-live item" });
  }
};

export const updateTemplateGoliveItem = async (req, res) => {
  try {
    const { activity, description, sequence } = req.body;
    await db.query(
      "UPDATE pt_template_golive_items SET activity = COALESCE(?, activity), description = ?, sequence = COALESCE(?, sequence) WHERE id = ?",
      [activity || null, description || null, sequence ?? null, req.params.itemId]
    );
    res.json({ message: "Go-live item updated" });
  } catch (error) {
    console.error("updateTemplateGoliveItem error:", error);
    res.status(500).json({ message: "Server error updating go-live item" });
  }
};

export const deleteTemplateGoliveItem = async (req, res) => {
  try {
    await db.query("DELETE FROM pt_template_golive_items WHERE id = ?", [req.params.itemId]);
    res.json({ message: "Go-live item deleted" });
  } catch (error) {
    console.error("deleteTemplateGoliveItem error:", error);
    res.status(500).json({ message: "Server error deleting go-live item" });
  }
};
