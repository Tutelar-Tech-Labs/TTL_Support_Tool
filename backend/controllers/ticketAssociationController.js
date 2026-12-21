import { db } from "../config/db.js";

// ─── Search endpoints (populate the "link to" picker on the ticket page) ───

export const searchMeetingNotes = async (req, res) => {
  try {
    const { customer_id, q } = req.query;
    let sql = `
      SELECT m.id, m.meeting_title, m.meeting_date, m.customer_id, c.name AS customer_name
      FROM customer_moms m
      LEFT JOIN customers c ON c.id = m.customer_id
    `;
    const conditions = [];
    const params = [];
    if (customer_id) {
      conditions.push("m.customer_id = ?");
      params.push(customer_id);
    }
    if (q) {
      conditions.push("m.meeting_title LIKE ?");
      params.push(`%${q}%`);
    }
    if (conditions.length) sql += " WHERE " + conditions.join(" AND ");
    sql += " ORDER BY m.meeting_date DESC LIMIT 50";
    const [rows] = await db.query(sql, params);
    res.json(rows);
  } catch (error) {
    console.error("Search meeting notes error:", error);
    res.status(500).json({ message: "Server error searching meeting notes" });
  }
};

export const searchOpportunities = async (req, res) => {
  try {
    const { customer_id, q } = req.query;
    let sql = `SELECT id, opportunity_name, customer_name, stage_status, customer_id FROM sales_opportunities`;
    const conditions = [];
    const params = [];
    if (customer_id) {
      conditions.push("customer_id = ?");
      params.push(customer_id);
    }
    if (q) {
      conditions.push("opportunity_name LIKE ?");
      params.push(`%${q}%`);
    }
    if (conditions.length) sql += " WHERE " + conditions.join(" AND ");
    sql += " ORDER BY created_at DESC LIMIT 50";
    const [rows] = await db.query(sql, params);
    res.json(rows);
  } catch (error) {
    console.error("Search opportunities error:", error);
    res.status(500).json({ message: "Server error searching opportunities" });
  }
};

export const searchPtProjects = async (req, res) => {
  try {
    const { customer_id, type, q } = req.query;
    let sql = `
      SELECT p.id, p.name, p.type, p.customer_id, c.name AS customer_name
      FROM pt_projects p
      LEFT JOIN customers c ON c.id = p.customer_id
    `;
    const conditions = [];
    const params = [];
    if (customer_id) {
      conditions.push("p.customer_id = ?");
      params.push(customer_id);
    }
    if (type) {
      conditions.push("p.type = ?");
      params.push(type);
    }
    if (q) {
      conditions.push("p.name LIKE ?");
      params.push(`%${q}%`);
    }
    if (conditions.length) sql += " WHERE " + conditions.join(" AND ");
    sql += " ORDER BY p.created_at DESC LIMIT 50";
    const [rows] = await db.query(sql, params);
    res.json(rows);
  } catch (error) {
    console.error("Search projects error:", error);
    res.status(500).json({ message: "Server error searching projects" });
  }
};

// ─── Associations CRUD (local to a single ticket) ───────────────────────────

const ENTITY_TABLES = {
  meeting_note: "customer_moms",
  sales_opportunity: "sales_opportunities",
  pt_project: "pt_projects",
};

export const listTicketAssociations = async (req, res) => {
  try {
    const { ticketId } = req.params;
    const [rows] = await db.query(
      "SELECT * FROM ticket_associations WHERE ticket_id = ? ORDER BY created_at DESC",
      [ticketId]
    );
    if (rows.length === 0) return res.json([]);

    const idsByType = { meeting_note: [], sales_opportunity: [], pt_project: [] };
    for (const r of rows) idsByType[r.entity_type].push(r.entity_id);

    const [moms] = idsByType.meeting_note.length
      ? await db.query(
          `SELECT m.id, m.meeting_title, m.meeting_date, m.customer_id, c.name AS customer_name
           FROM customer_moms m LEFT JOIN customers c ON c.id = m.customer_id
           WHERE m.id IN (?)`,
          [idsByType.meeting_note]
        )
      : [[]];
    const [opps] = idsByType.sales_opportunity.length
      ? await db.query(
          "SELECT id, opportunity_name, stage_status, customer_name FROM sales_opportunities WHERE id IN (?)",
          [idsByType.sales_opportunity]
        )
      : [[]];
    const [projs] = idsByType.pt_project.length
      ? await db.query(
          `SELECT p.id, p.name, p.type, c.name AS customer_name
           FROM pt_projects p LEFT JOIN customers c ON c.id = p.customer_id
           WHERE p.id IN (?)`,
          [idsByType.pt_project]
        )
      : [[]];

    const momMap = Object.fromEntries(moms.map((m) => [m.id, m]));
    const oppMap = Object.fromEntries(opps.map((o) => [o.id, o]));
    const projMap = Object.fromEntries(projs.map((p) => [p.id, p]));

    const result = rows.map((r) => {
      if (r.entity_type === "meeting_note") {
        const m = momMap[r.entity_id];
        return {
          id: r.id,
          entity_type: r.entity_type,
          entity_id: r.entity_id,
          created_at: r.created_at,
          title: m ? m.meeting_title : "(meeting note removed)",
          subtitle: m
            ? [m.customer_name, m.meeting_date ? new Date(m.meeting_date).toLocaleDateString() : null]
                .filter(Boolean)
                .join(" · ")
            : "",
          link: m ? `/admin/customers/${m.customer_id}` : null,
        };
      }
      if (r.entity_type === "sales_opportunity") {
        const o = oppMap[r.entity_id];
        return {
          id: r.id,
          entity_type: r.entity_type,
          entity_id: r.entity_id,
          created_at: r.created_at,
          title: o ? o.opportunity_name : "(opportunity removed)",
          subtitle: o ? [o.customer_name, o.stage_status].filter(Boolean).join(" · ") : "",
          link: o ? `/sales/${o.id}` : null,
        };
      }
      const p = projMap[r.entity_id];
      return {
        id: r.id,
        entity_type: r.entity_type,
        entity_id: r.entity_id,
        created_at: r.created_at,
        title: p ? p.name : "(project removed)",
        subtitle: p ? [p.customer_name, p.type === "poc" ? "POC" : "Project"].filter(Boolean).join(" · ") : "",
        link: p ? `/engineer/${p.type}s/${p.id}` : null,
      };
    });

    res.json(result);
  } catch (error) {
    console.error("List ticket associations error:", error);
    res.status(500).json({ message: "Server error fetching associations" });
  }
};

export const createTicketAssociation = async (req, res) => {
  try {
    const { ticketId } = req.params;
    const { entity_type, entity_id } = req.body;

    if (!ENTITY_TABLES[entity_type] || !entity_id) {
      return res.status(400).json({ message: "A valid entity_type and entity_id are required" });
    }

    const [[existing]] = await db.query(
      `SELECT id FROM ${ENTITY_TABLES[entity_type]} WHERE id = ?`,
      [entity_id]
    );
    if (!existing) {
      return res.status(404).json({ message: "The selected record no longer exists" });
    }

    const [[dupe]] = await db.query(
      "SELECT id FROM ticket_associations WHERE ticket_id = ? AND entity_type = ? AND entity_id = ?",
      [ticketId, entity_type, entity_id]
    );
    if (dupe) {
      return res.status(409).json({ message: "This ticket is already linked to that record" });
    }

    await db.query(
      "INSERT INTO ticket_associations (ticket_id, entity_type, entity_id, created_by) VALUES (?, ?, ?, ?)",
      [ticketId, entity_type, entity_id, req.user.id]
    );

    res.status(201).json({ message: "Association created" });
  } catch (error) {
    console.error("Create ticket association error:", error);
    res.status(500).json({ message: "Server error creating association" });
  }
};

export const deleteTicketAssociation = async (req, res) => {
  try {
    const { id } = req.params;
    await db.query("DELETE FROM ticket_associations WHERE id = ?", [id]);
    res.json({ message: "Association removed" });
  } catch (error) {
    console.error("Delete ticket association error:", error);
    res.status(500).json({ message: "Server error removing association" });
  }
};
