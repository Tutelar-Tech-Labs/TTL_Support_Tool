import { db } from "../../config/db.js";

// ─── Project Guidelines / Approach (single free-text row) ──────────────────

export const getGuidelines = async (req, res) => {
  try {
    const [[row]] = await db.query(
      `SELECT g.content, g.updated_at, u.name AS updated_by_name
       FROM pt_guidelines g LEFT JOIN users u ON u.id = g.updated_by
       WHERE g.id = 1`
    );
    res.json(row || { content: "", updated_at: null, updated_by_name: null });
  } catch (error) {
    console.error("getGuidelines error:", error);
    res.status(500).json({ message: "Server error fetching guidelines" });
  }
};

export const updateGuidelines = async (req, res) => {
  try {
    const { content = "" } = req.body;
    await db.query(
      "UPDATE pt_guidelines SET content = ?, updated_by = ? WHERE id = 1",
      [content, req.user.id]
    );
    res.json({ message: "Guidelines updated" });
  } catch (error) {
    console.error("updateGuidelines error:", error);
    res.status(500).json({ message: "Server error updating guidelines" });
  }
};
