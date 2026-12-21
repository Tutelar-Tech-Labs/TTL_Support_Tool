import { db } from "../config/db.js";
import fs from "fs";
import path from "path";
import { uploadFileToDrive } from "../services/googleDriveService.js";
import { sendTicketAcknowledgement } from "../services/whatsappService.js";
import { sendEmail } from "../utils/mailer.js";

// Mapping of customer names (lowercase) to their specific Google Drive Folder IDs
// This ensures attachments for these customers go to their dedicated folders
const getCustomerFolders = () => ({
  'collabera': process.env.GOOGLE_DRIVE_FOLDER_ID_COLLABERA,
  'flipkart': process.env.GOOGLE_DRIVE_FOLDER_ID_FLIPKART,
  'freshworks': process.env.GOOGLE_DRIVE_FOLDER_ID_FRESHWORKS,
  'groww': process.env.GOOGLE_DRIVE_FOLDER_ID_GROWW,
  'hexaware': process.env.GOOGLE_DRIVE_FOLDER_ID_HEXAWARE,
  'hexaware projects': process.env.GOOGLE_DRIVE_FOLDER_ID_HEXAWARE_PROJECTS,
  'movate': process.env.GOOGLE_DRIVE_FOLDER_ID_MOVATE,
  'mpl': process.env.GOOGLE_DRIVE_FOLDER_ID_MPL,
  'others': process.env.GOOGLE_DRIVE_FOLDER_ID_OTHERS,
  'quest': process.env.GOOGLE_DRIVE_FOLDER_ID_QUEST,
  'swiggy': process.env.GOOGLE_DRIVE_FOLDER_ID_SWIGGY,
  'vishwa samudra': process.env.GOOGLE_DRIVE_FOLDER_ID_VISHWA_SAMUDRA
});

// Helper function to get the correct folder ID based on customer name
// 1. Normalizes input (lowercase, trim)
// 2. Checks if specific folder exists for customer
// 3. Falls back to 'others' folder if customer not found in map
// 4. Final fallback to default TICKET folder from .env
const getCustomerFolderId = (customerName) => {
  if (!customerName) return process.env.GOOGLE_DRIVE_FOLDER_ID_TICKETS;
  const normalized = customerName.toLowerCase().trim();
  const folders = getCustomerFolders();
  return folders[normalized] || folders['others'] || process.env.GOOGLE_DRIVE_FOLDER_ID_TICKETS;
};

export const createTicket = async (req, res) => {
  try {
    const {
      severity, ticket_type, technology_domain, customer_name, customer_serial_no,
      tsg_id, csp_id, contact_name, contact_phone, contact_email,
      assigned_engineer, engineer_phone, engineer_email,
      issue_subject, issue_description, oem_tac_involved, tac_case_number,
      engineer_remarks, problem_resolution, reference_url,
      open_date, close_date, created_by
    } = req.body;

    // Validate contact phone: 
    // Mandatory 10-digits for normal tickets.
    // Optional for Internal, but if provided must be 10 digits.
    const phoneDigits = String(contact_phone || '').replace(/\D/g, '');
    const isInternal = ticket_type === "Internal";

    if (!isInternal) {
      if (phoneDigits.length !== 10) {
        return res.status(400).json({ message: "Invalid contact phone. Enter a 10-digit mobile number." });
      }
    } else if (phoneDigits.length > 0 && phoneDigits.length !== 10) {
      return res.status(400).json({ message: "If provided, contact phone must be a 10-digit mobile number." });
    }

    const [creator] = await db.query(
      "SELECT name FROM users WHERE id = ?",
      [created_by]
    );
    const createdByName = creator.length ? creator[0].name : "System";

    // Use server's current time as the authoritative creation timestamp.
    // This avoids all client-side timezone/date-only conversion issues.
    const serverNow = new Date();

    // Only honor client's open_date if it's explicitly a PAST date (different day).
    // For today or missing/invalid, use current server time.
    let formattedOpenDate = serverNow;
    if (open_date) {
      const clientDateStr = String(open_date).trim();
      // Extract just the date part from whatever format was sent
      let clientDateOnly;
      if (clientDateStr.includes('T')) {
        clientDateOnly = clientDateStr.split('T')[0]; // ISO format
      } else if (/^\d{4}-\d{2}-\d{2}$/.test(clientDateStr)) {
        clientDateOnly = clientDateStr; // Date-only format
      } else {
        clientDateOnly = null; // Unknown format, use server time
      }

      if (clientDateOnly) {
        const serverDateOnly = `${serverNow.getFullYear()}-${String(serverNow.getMonth() + 1).padStart(2, '0')}-${String(serverNow.getDate()).padStart(2, '0')}`;
        // Convert server date to UTC date string for comparison too
        const serverUTCDateOnly = serverNow.toISOString().split('T')[0];
        
        if (clientDateOnly !== serverDateOnly && clientDateOnly !== serverUTCDateOnly) {
          // Client explicitly picked a different (past) date — honor it but use current time-of-day
          const [y, m, d] = clientDateOnly.split('-').map(Number);
          formattedOpenDate = new Date(Date.UTC(y, m - 1, d, serverNow.getUTCHours(), serverNow.getUTCMinutes(), serverNow.getUTCSeconds()));
        }
        // else: same day as server → use serverNow (already set)
      }
    }

    // Format Date object to IST string for console logs
    const toISTString = (date) => {
        const istOffset = 5.5 * 60 * 60 * 1000;
        return new Date(date.getTime() + istOffset).toISOString().slice(0, 19).replace('T', ' ');
    };

    const initialTimeline = [
      {
        date: formattedOpenDate.toISOString(),
        event: "Ticket created",
        user: createdByName,
        type: "create"
      }
    ];

    // Generate custom ticket ID
    // Format: TTLDDMMYY0001
    const today = new Date();
    const dd = String(today.getDate()).padStart(2, '0');
    const mm = String(today.getMonth() + 1).padStart(2, '0');
    const yy = String(today.getFullYear()).slice(-2);
    const dateStr = `${dd}${mm}${yy}`;

    const prefix = `TTL${dateStr}`;

    // Find the latest ticket number with this prefix
    const [latestTickets] = await db.query(
      "SELECT ticket_number FROM tickets WHERE ticket_number LIKE ? ORDER BY id DESC LIMIT 1",
      [`${prefix}%`]
    );

    let nextSeq = 1;
    if (latestTickets.length > 0 && latestTickets[0].ticket_number) {
      const lastId = latestTickets[0].ticket_number;
      // Expected format: TTLDDMMYYxxxx (prefix + 4 digits)
      const lastSeqStr = lastId.replace(prefix, '');
      const lastSeq = parseInt(lastSeqStr);
      if (!isNaN(lastSeq)) {
        nextSeq = lastSeq + 1;
      }
    }

    const ticketNumber = `${prefix}${String(nextSeq).padStart(4, '0')}`;
    
    // Ensure created_by is valid (handle potential empty string)
    const creatorId = created_by && created_by !== "undefined" && created_by !== "null" ? created_by : null;

    let finalEmail = engineer_email || "";
    let finalPhone = engineer_phone || "";
    if (assigned_engineer) {
      const [u] = await db.query("SELECT email, phone FROM users WHERE name = ? LIMIT 1", [assigned_engineer]);
      if (u.length > 0) {
        finalEmail = u[0].email || "";
        finalPhone = u[0].phone || "";
      }
    }

    console.log(`[Ticket Create] open_date received: "${open_date}", using: "${toISTString(formattedOpenDate)}" (IST)`);

    const [result] = await db.query(
      `INSERT INTO tickets (
        ticket_number,
        severity, ticket_type, technology_domain, customer_name, customer_serial_no,
        tsg_id, csp_id, contact_name, contact_phone, contact_email,
        assigned_engineer, engineer_phone, engineer_email,
        issue_subject, issue_description, oem_tac_involved, tac_case_number,
        engineer_remarks, problem_resolution, reference_url,
        open_date, close_date, created_by, status, timeline
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Open', ?)`,
      [
        ticketNumber,
        severity, ticket_type, technology_domain, customer_name, customer_serial_no,
        tsg_id, csp_id, contact_name, contact_phone, contact_email,
        assigned_engineer, finalPhone, finalEmail,
        issue_subject, issue_description, oem_tac_involved, tac_case_number,
        engineer_remarks, problem_resolution, reference_url,
        formattedOpenDate, close_date ? new Date(close_date) : null, creatorId, JSON.stringify(initialTimeline)
      ]
    );

    const ticketId = result.insertId;

    // Handle attachment
    if (req.file) {
      console.log(`Processing attachment for ticket ${ticketNumber}: ${req.file.originalname}`);

      // Construct new filename: ticketno_issue_description(first 20 char)
      const cleanDesc = (issue_description || 'issue').replace(/[^a-zA-Z0-9]/g, '_').substring(0, 20);
      const fileExt = path.extname(req.file.originalname);
      const newFileName = `${ticketNumber}_${cleanDesc}${fileExt}`;

      let filePath = req.file.path; // Default to temp path

      // Try uploading to Google Drive
      const folderId = getCustomerFolderId(customer_name);
      console.log(`Uploading to folder: ${folderId} for customer: ${customer_name}`);
      
      let driveResult = { success: false };
      try {
          driveResult = await uploadFileToDrive(
            req.file.path,
            newFileName,
            req.file.mimetype,
            folderId
          );
      } catch (driveError) {
          console.error("Drive upload exception:", driveError);
      }

      if (driveResult.success) {
        console.log("Attachment uploaded to Google Drive successfully");
        filePath = driveResult.webViewLink;

        // Delete local temp file
        try {
          if (fs.existsSync(req.file.path)) {
             fs.unlinkSync(req.file.path);
          }
        } catch (e) {
          console.warn("Failed to delete temp file after Drive upload:", e);
        }
      } else {
        console.warn("Google Drive upload failed, falling back to local storage. Error:", driveResult.error || "Unknown error");

        // Fallback: Move to permanent local storage
        const targetDir = path.join('uploads', 'tickets', String(ticketId)); // Use path.join for cross-platform
        if (!fs.existsSync(targetDir)) {
          fs.mkdirSync(targetDir, { recursive: true });
        }

        const targetPath = path.join(targetDir, newFileName);
        
        // Copy and delete (safer than rename across partitions/mounts)
        try {
            if (fs.existsSync(req.file.path)) {
                fs.copyFileSync(req.file.path, targetPath);
                fs.unlinkSync(req.file.path);
                filePath = targetPath;
            } else {
                console.error("Temp file not found for fallback move:", req.file.path);
            }
        } catch (moveError) {
            console.error("Failed to move file locally:", moveError);
            // Don't fail the request, just log it. Ticket is created.
        }
      }

      await db.query(
        `INSERT INTO ticket_attachments (
          ticket_id, file_name, file_path, file_type, file_size
        ) VALUES (?, ?, ?, ?, ?)`,
        [ticketId, newFileName, filePath, req.file.mimetype, req.file.size]
      );
    }

    // Send WhatsApp Acknowledgement
    if (contact_phone) {
      await sendTicketAcknowledgement(contact_name,        // {{1}} Hello {{1}}
        ticketNumber,         // {{2}} Ticket ID
        issue_description,    // {{3}} Issue
        assigned_engineer,    // {{4}} Assigned Engineer
        engineer_phone,       // {{5}} Engineer Contact
        contact_phone         // Recipient number
      );
    }


    res.status(201).json({
      status: "success",
      message: "Ticket created successfully",
      ticketId,
      ticketNumber // Return the formatted ticket number
    });
  } catch (error) {
    console.error("Create ticket error:", error);
    res.status(500).json({ message: "Server error creating ticket" });
  }
};

export const getTickets = async (req, res) => {
  try {
    const [tickets] = await db.query(`
      SELECT
        t.id, t.ticket_number, t.severity, t.status, t.ticket_type, t.customer_name as customer,
        t.customer_serial_no, t.technology_domain as product, t.open_date, t.close_date, t.updated_at, t.assigned_engineer,
        t.escalated_engineer,
        t.issue_subject, t.issue_description, t.oem_tac_involved, t.tac_case_number,
        t.engineer_remarks, t.problem_resolution, t.reference_url, t.timeline,
        u.name as created_by_name
      FROM tickets t
      LEFT JOIN users u ON t.created_by = u.id
      ORDER BY t.open_date DESC
    `);

    const formattedTickets = tickets.map(ticket => {
      let timeline = [];
      if (ticket.timeline) {
        try {
          timeline = typeof ticket.timeline === 'string' 
            ? JSON.parse(ticket.timeline) 
            : ticket.timeline;
        } catch {
          timeline = [];
        }
      }
      
      let openDate = ticket.open_date;
      if (openDate) {
        const d = new Date(openDate);
        if (!isNaN(d.getTime())) {
          const istOffset = 5.5 * 60 * 60 * 1000;
          openDate = new Date(d.getTime() + istOffset).toISOString().split('T')[0];
        } else {
          openDate = null;
        }
      }
      
      let updatedAt = ticket.updated_at;
      if (updatedAt) {
        const d = new Date(updatedAt);
        if (!isNaN(d.getTime())) {
          const istOffset = 5.5 * 60 * 60 * 1000;
          updatedAt = new Date(d.getTime() + istOffset).toISOString().split('T')[0];
        } else {
          updatedAt = null;
        }
      }

      return {
        ...ticket,
        openDate: openDate,
        updatedDate: updatedAt,
        timeline: timeline
      };
    });

    res.json(formattedTickets);
  } catch (error) {
    console.error("Get tickets error:", error);
    res.status(500).json({ message: "Server error fetching tickets" });
  }
};

export const getTicketById = async (req, res) => {
  try {
    const { id } = req.params;
    const [tickets] = await db.query(`
      SELECT t.*, u.name as created_by_name,
        eng.phone as assigned_engineer_phone,
        eng.email as assigned_engineer_email,
        esc.phone as escalated_engineer_phone_live,
        esc.email as escalated_engineer_email_live
      FROM tickets t
      LEFT JOIN users u ON t.created_by = u.id
      LEFT JOIN users eng ON eng.name = t.assigned_engineer
      LEFT JOIN users esc ON esc.name = t.escalated_engineer
      WHERE t.id = ?
    `, [id]);
    
    // Debug logs removed to prevent console spam

    if (tickets.length === 0) {
      return res.status(404).json({ message: "Ticket not found" });
    }

    const [attachments] = await db.query(
      "SELECT * FROM ticket_attachments WHERE ticket_id = ?",
      [id]
    );

    const [subtasks] = await db.query(
      "SELECT * FROM ticket_subtasks WHERE ticket_id = ? ORDER BY sequence ASC, id ASC",
      [id]
    );

    const ticket = tickets[0];

    // Force override stale values using JOIN data
    if (ticket.assigned_engineer_phone) {
      ticket.engineer_phone = ticket.assigned_engineer_phone;
    }

    if (ticket.assigned_engineer_email) {
      ticket.engineer_email = ticket.assigned_engineer_email;
    }

    // Keep the escalated engineer's contact info live too
    if (ticket.escalated_engineer_phone_live) {
      ticket.escalated_engineer_phone = ticket.escalated_engineer_phone_live;
    }
    if (ticket.escalated_engineer_email_live) {
      ticket.escalated_engineer_email = ticket.escalated_engineer_email_live;
    }

    // Debug log removed

    // Ensure dates are ISO strings for frontend consistency.
    // MySQL DATETIME strings like "2026-05-22 10:39:50" are stored as UTC,
    // so we must parse them as UTC (append 'Z') to avoid local-time misinterpretation.
    const toISOSafe = (val) => {
      if (!val) return null;
      try {
        let d;
        if (val instanceof Date) {
          d = val;
        } else {
          const s = String(val).trim();
          if (s.includes('T')) {
            d = new Date(s);
          } else {
            d = new Date(s.replace(' ', 'T') + '+05:30');
          }
        }
        if (isNaN(d.getTime())) return null;
        return d.toISOString();
      } catch {
        return null;
      }
    };
    ticket.open_date = toISOSafe(ticket.open_date);
    ticket.close_date = toISOSafe(ticket.close_date);

    res.json({
      ticket,
      attachments,
      subtasks
    });
  } catch (error) {
    console.error("Get ticket error:", error);
    res.status(500).json({ message: "Server error fetching ticket" });
  }
};

export const updateTicket = async (req, res) => {
  try {
    const { id } = req.params;

    // Safely map identifier to primary key integer to resolve TTL string vs ID mismatch
    const [matching] = await db.query("SELECT * FROM tickets WHERE id = ? OR ticket_number = ?", [id, id]);
    if (matching.length === 0) {
      return res.status(404).json({ message: "Update rejected: Ticket identifier not found in DB." });
    }
    const currentTicket = matching[0];
    const safeDbId = currentTicket.id;

    const {
      status, severity, issue_subject, issue_description,
      engineer_remarks, problem_resolution, timeline, rough_notes,
      oem_tac_involved, tac_case_number, reference_url,
      close_date, ticket_type, technology_domain
    } = req.body;

    // Use value if present in request body, otherwise preserve database value
    const finalStatus = status !== undefined ? status : currentTicket.status;
    const finalSeverity = severity !== undefined ? severity : currentTicket.severity;
    const finalSubject = issue_subject !== undefined ? issue_subject : currentTicket.issue_subject;
    const finalDescription = issue_description !== undefined ? issue_description : currentTicket.issue_description;
    const finalRefUrl = reference_url !== undefined ? reference_url : currentTicket.reference_url;
    const finalTicketType = ticket_type !== undefined ? ticket_type : currentTicket.ticket_type;
    const finalTechDomain = technology_domain !== undefined ? technology_domain : currentTicket.technology_domain;

    let parsedOemTac = oem_tac_involved !== undefined 
      ? (oem_tac_involved === 'null' ? null : oem_tac_involved) 
      : currentTicket.oem_tac_involved;
    let parsedTacCase = tac_case_number !== undefined 
      ? (tac_case_number === 'null' ? null : tac_case_number) 
      : currentTicket.tac_case_number;
    let parsedEngRemarks = engineer_remarks !== undefined 
      ? (engineer_remarks === 'null' ? null : engineer_remarks) 
      : currentTicket.engineer_remarks;
    let parsedProbRes = problem_resolution !== undefined 
      ? (problem_resolution === 'null' ? null : problem_resolution) 
      : currentTicket.problem_resolution;
    let parsedRoughNotes = rough_notes !== undefined 
      ? (rough_notes === 'null' ? null : rough_notes) 
      : currentTicket.rough_notes;

    let query = `UPDATE tickets SET 
        status = ?, severity = ?, issue_subject = ?, issue_description = ?,
        engineer_remarks = ?, problem_resolution = ?, rough_notes = ?,
        oem_tac_involved = ?, tac_case_number = ?, reference_url = ?,
        ticket_type = ?, technology_domain = ?, updated_at = NOW()`;

    const params = [
      finalStatus, finalSeverity, finalSubject, finalDescription, 
      parsedEngRemarks, parsedProbRes, parsedRoughNotes, 
      parsedOemTac, parsedTacCase, finalRefUrl, 
      finalTicketType, finalTechDomain
    ];

    if (timeline) {
      query += `, timeline = ?`;
      params.push(typeof timeline === 'string' ? timeline : JSON.stringify(timeline));
    }

    if (finalStatus === 'Closed') {
        if (close_date) {
            const d = new Date(close_date);
            const validDate = isNaN(d.getTime()) ? new Date() : d;
            query += `, close_date = ?`;
            params.push(validDate);
        } else {
            query += `, close_date = IFNULL(close_date, NOW())`;
        }
    } else {
        query += `, close_date = NULL`;
    }
    
    query += ` WHERE id = ?`;
    params.push(safeDbId);

    try {
      const [updateResult] = await db.query(query, params);
      if (updateResult.affectedRows === 0) {
        console.warn("Update processed but 0 matching rows changed for identifier:", safeDbId);
      }
    } catch (err) {
      const msg = String(err.message || '');
      if (msg.includes('incorrect enum value') || msg.includes('Invalid ENUM value')) {
        await db.query(`
          ALTER TABLE tickets 
          MODIFY COLUMN status ENUM('Open', 'In Progress', 'Pending Customer', 'Pending TAC', 'Pending from Customer', 'Pending with Palo Alto TAC', 'Closed') 
          DEFAULT 'Open'
        `);
        const [retryResult] = await db.query(query, params);
        if (retryResult.affectedRows === 0) {
          console.warn("Enum update processed but 0 matching rows changed for identifier:", safeDbId);
        }
      } else {
        throw err;
      }
    }

    // Handle new attachment if provided
    if (req.file) {
      console.log(`Processing new attachment for ticket ${id}: ${req.file.originalname}`);

      // Need ticket info for naming convention and folder selection
      const [ticketInfo] = await db.query("SELECT ticket_number, customer_name FROM tickets WHERE id = ?", [id]);
      
      if (ticketInfo.length > 0) {
        const { ticket_number, customer_name } = ticketInfo[0];
        
        // Construct new filename
        const cleanDesc = (issue_description || 'update').replace(/[^a-zA-Z0-9]/g, '_').substring(0, 20);
        const fileExt = path.extname(req.file.originalname);
        const newFileName = `${ticket_number}_${cleanDesc}_updated${fileExt}`;

        let filePath = req.file.path;

        // Try uploading to Google Drive
        const folderId = getCustomerFolderId(customer_name);
        console.log(`Uploading to folder: ${folderId} for customer: ${customer_name}`);
        
        const driveResult = await uploadFileToDrive(
          req.file.path,
          newFileName,
          req.file.mimetype,
          folderId
        );

        if (driveResult.success) {
          console.log("Attachment uploaded to Google Drive successfully");
          filePath = driveResult.webViewLink;

          try {
            fs.unlinkSync(req.file.path);
          } catch (e) {
            console.warn("Failed to delete temp file:", e);
          }
        } else {
          console.warn("Drive upload failed, using local storage");
          const targetDir = `uploads/tickets/${id}`;
          if (!fs.existsSync(targetDir)) {
            fs.mkdirSync(targetDir, { recursive: true });
          }
          const targetPath = path.join(targetDir, newFileName);
          if (fs.existsSync(req.file.path)) {
            fs.renameSync(req.file.path, targetPath);
            filePath = targetPath;
          }
        }

        await db.query(
          `INSERT INTO ticket_attachments (
            ticket_id, file_name, file_path, file_type, file_size
          ) VALUES (?, ?, ?, ?, ?)`,
          [id, newFileName, filePath, req.file.mimetype, req.file.size]
        );
      }
    }

    res.json({ message: "Ticket updated successfully" });
  } catch (error) {
    console.error("Update ticket error:", error);
    res.status(500).json({ message: "Server error updating ticket" });
  }
};

export const sendFeedbackEmail = async (req, res) => {
  try {
    const { id } = req.params;
    const { to, subject, message } = req.body;
    const [tickets] = await db.query("SELECT ticket_number, contact_email, customer_name FROM tickets WHERE id = ?", [id]);
    if (tickets.length === 0) {
      return res.status(404).json({ message: "Ticket not found" });
    }
    const ticket = tickets[0];
    const recipient = to && to.trim() ? to.trim() : ticket.contact_email;
    const emailSubject = subject && subject.trim() ? subject.trim() : `Feedback for Ticket ${ticket.ticket_number || id}`;
    const html = `<div><p>${message || "Please find the feedback attachment for your reference."}</p><p>Ticket: ${ticket.ticket_number || id}</p></div>`;

    let attachmentPath = null;
    let attachmentName = null;
    if (req.file) {
      const ext = path.extname(req.file.originalname);
      const cleanName = `Feedback_${ticket.ticket_number || id}${ext}`;
      const targetDir = path.join('uploads', 'tickets', String(id), 'feedback');
      if (!fs.existsSync(targetDir)) {
        fs.mkdirSync(targetDir, { recursive: true });
      }
      const dest = path.join(targetDir, cleanName);
      fs.copyFileSync(req.file.path, dest);
      try { fs.unlinkSync(req.file.path); } catch (_) {}
      attachmentPath = dest;
      attachmentName = cleanName;

      await db.query(
        `INSERT INTO ticket_attachments (ticket_id, file_name, file_path, file_type, file_size) VALUES (?, ?, ?, ?, ?)`,
        [id, cleanName, dest, req.file.mimetype, req.file.size]
      );
    }

    const attachments = attachmentPath ? [{ filename: attachmentName, path: attachmentPath, contentType: req.file.mimetype }] : [];
    await sendEmail({ to: recipient, subject: emailSubject, html, attachments });

    res.json({ message: "Feedback email sent" });
  } catch (error) {
    console.error("Feedback email error:", error);
    res.status(500).json({ message: "Server error sending feedback email" });
  }
};

// Delete an attachment record and remove local file if present
export const deleteAttachment = async (req, res) => {
  try {
    const { ticketId, attachmentId } = req.params;
    // Fetch attachment info
    const [rows] = await db.query(
      "SELECT file_path FROM ticket_attachments WHERE id = ? AND ticket_id = ?",
      [attachmentId, ticketId]
    );
    if (rows.length === 0) {
      return res.status(404).json({ message: "Attachment not found" });
    }
    const filePath = rows[0].file_path || '';

    // Delete DB record
    await db.query("DELETE FROM ticket_attachments WHERE id = ? AND ticket_id = ?", [attachmentId, ticketId]);

    // If local file, try to delete (ignore errors)
    try {
      if (filePath && !/^https?:\/\//i.test(filePath) && fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
      }
    } catch (e) {
      console.warn("Failed to delete local attachment file:", e);
    }

    res.json({ message: "Attachment deleted" });
  } catch (error) {
    console.error("Delete attachment error:", error);
    res.status(500).json({ message: "Server error deleting attachment" });
  }
};

export const deleteTicket = async (req, res) => {
  try {
    const { id } = req.params;
    
    // First, delete all attachments
    const [attachments] = await db.query("SELECT file_path FROM ticket_attachments WHERE ticket_id = ?", [id]);
    for (const att of attachments) {
      try {
        if (att.file_path && !/^https?:\/\//i.test(att.file_path) && fs.existsSync(att.file_path)) {
          fs.unlinkSync(att.file_path);
        }
      } catch (e) {
        console.warn("Failed to delete local file:", att.file_path, e);
      }
    }
    
    // Delete ticket attachments from DB
    await db.query("DELETE FROM ticket_attachments WHERE ticket_id = ?", [id]);
    
    // Delete ticket from DB
    const [result] = await db.query("DELETE FROM tickets WHERE id = ? OR ticket_number = ?", [id, id]);
    
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: "Ticket not found" });
    }

    res.json({ message: "Ticket deleted successfully" });
  } catch (error) {
    console.error("Delete ticket error:", error);
    res.status(500).json({ message: "Server error deleting ticket" });
  }
};

export const transferTicket = async (req, res) => {
  try {
    const { id } = req.params;
    const { assigned_engineer, userName } = req.body;

    console.log("Assign request:", assigned_engineer);

    // Get correct engineer details from users table
    const [users] = await db.query(
      "SELECT email, phone FROM users WHERE name = ? LIMIT 1",
      [assigned_engineer]
    );

    if (!users.length) {
      return res.status(400).json({ message: "Engineer not found" });
    }

    const newEmail = users[0].email || "";
    const newPhone = users[0].phone || "";

    // Get existing timeline
    const [tickets] = await db.query(
      "SELECT id, timeline FROM tickets WHERE id = ? OR ticket_number = ?",
      [id, id]
    );

    if (!tickets.length) {
      return res.status(404).json({ message: "Ticket not found" });
    }

    const actualId = tickets[0].id;
    let timeline = [];
    if (tickets[0].timeline) {
      timeline = typeof tickets[0].timeline === 'string'
        ? JSON.parse(tickets[0].timeline)
        : tickets[0].timeline;
    }

    // Add assignment event
    console.log("Timeline before push:", timeline);
    timeline.push({
      date: new Date().toISOString(),
      event: `Assigned to ${assigned_engineer}`,
      user: userName || "Admin",
      type: "assign"
    });
    console.log("Timeline after push:", timeline);

    const timelineStr = JSON.stringify(timeline);
    console.log("Saving timeline string:", timelineStr);

    // 🔥 CRITICAL: update DB correctly
    const [updateResult] = await db.query(
      `UPDATE tickets 
       SET assigned_engineer = ?, 
           engineer_email = ?, 
           engineer_phone = ?, 
           timeline = ? 
       WHERE id = ?`,
      [assigned_engineer, newEmail, newPhone, timelineStr, actualId]
    );

    if (updateResult.affectedRows === 0) {
       return res.status(400).json({ message: "Assignment update rejected: DB returned 0 rows affected." });
    }

    console.log("DB updated successfully");

    res.json({ message: "Ticket transferred successfully" });

  } catch (error) {
    console.error("Transfer error:", error);
    res.status(500).json({ message: "Server error" });
  }
};

// @desc    Escalate a ticket to a second engineer (or clear the escalation).
//          Unlike the "Share" access-grant flow, the escalated engineer gets
//          the ticket counted as their own in dashboards/lists, not just view access.
// @route   PUT /api/tickets/:id/escalate
// @access  Private
export const escalateTicket = async (req, res) => {
  try {
    const { id } = req.params;
    const { escalated_engineer, userName } = req.body;

    const [matching] = await db.query(
      "SELECT id, timeline, assigned_engineer FROM tickets WHERE id = ? OR ticket_number = ?",
      [id, id]
    );
    if (!matching.length) {
      return res.status(404).json({ message: "Ticket not found" });
    }
    const current = matching[0];
    const actualId = current.id;

    let timeline = [];
    if (current.timeline) {
      timeline = typeof current.timeline === 'string' ? JSON.parse(current.timeline) : current.timeline;
    }

    // Empty/falsy value clears the escalation
    if (!escalated_engineer) {
      timeline.push({
        date: new Date().toISOString(),
        event: "Escalation removed",
        user: userName || "Admin",
        type: "assign"
      });

      await db.query(
        `UPDATE tickets
         SET escalated_engineer = NULL, escalated_engineer_phone = NULL, escalated_engineer_email = NULL, timeline = ?
         WHERE id = ?`,
        [JSON.stringify(timeline), actualId]
      );

      return res.json({ status: "success", message: "Escalation removed" });
    }

    if (escalated_engineer === current.assigned_engineer) {
      return res.status(400).json({ message: "This engineer is already assigned to the ticket" });
    }

    const [users] = await db.query(
      "SELECT email, phone FROM users WHERE name = ? LIMIT 1",
      [escalated_engineer]
    );
    if (!users.length) {
      return res.status(400).json({ message: "Engineer not found" });
    }

    timeline.push({
      date: new Date().toISOString(),
      event: `Escalated to ${escalated_engineer}`,
      user: userName || "Admin",
      type: "assign"
    });

    const [updateResult] = await db.query(
      `UPDATE tickets
       SET escalated_engineer = ?, escalated_engineer_phone = ?, escalated_engineer_email = ?, timeline = ?
       WHERE id = ?`,
      [escalated_engineer, users[0].phone || "", users[0].email || "", JSON.stringify(timeline), actualId]
    );

    if (updateResult.affectedRows === 0) {
      return res.status(400).json({ message: "Escalation update rejected: DB returned 0 rows affected." });
    }

    res.json({ status: "success", message: "Ticket escalated successfully" });
  } catch (error) {
    console.error("Escalate ticket error:", error);
    res.status(500).json({ message: "Server error escalating ticket" });
  }
};

// ─── Sub-tasks (local to a single ticket) ──────────────────────────────────

export const createTicketSubtask = async (req, res) => {
  try {
    const { ticketId } = req.params;
    const { title, dependency, due_date } = req.body;
    if (!title || !title.trim()) {
      return res.status(400).json({ message: "Sub-task title is required" });
    }

    const [[{ nextSeq }]] = await db.query(
      "SELECT COALESCE(MAX(sequence), 0) + 1 AS nextSeq FROM ticket_subtasks WHERE ticket_id = ?",
      [ticketId]
    );

    const [result] = await db.query(
      "INSERT INTO ticket_subtasks (ticket_id, title, dependency, due_date, sequence) VALUES (?, ?, ?, ?, ?)",
      [ticketId, title.trim(), dependency || null, due_date || null, nextSeq]
    );

    const [[subtask]] = await db.query("SELECT * FROM ticket_subtasks WHERE id = ?", [result.insertId]);
    res.status(201).json(subtask);
  } catch (error) {
    console.error("Create ticket subtask error:", error);
    res.status(500).json({ message: "Server error creating sub-task" });
  }
};

export const updateTicketSubtask = async (req, res) => {
  try {
    const { id } = req.params;
    const fields = ["title", "is_done", "dependency", "due_date"];
    const updates = [];
    const params = [];
    for (const f of fields) {
      if (f in req.body) {
        updates.push(`${f} = ?`);
        params.push(f === "is_done" ? (req.body[f] ? 1 : 0) : (req.body[f] === "" ? null : req.body[f]));
      }
    }
    if (updates.length === 0) return res.json({ message: "Nothing to update" });
    params.push(id);
    await db.query(`UPDATE ticket_subtasks SET ${updates.join(", ")} WHERE id = ?`, params);

    const [[subtask]] = await db.query("SELECT * FROM ticket_subtasks WHERE id = ?", [id]);
    if (!subtask) return res.status(404).json({ message: "Sub-task not found" });
    res.json(subtask);
  } catch (error) {
    console.error("Update ticket subtask error:", error);
    res.status(500).json({ message: "Server error updating sub-task" });
  }
};

export const deleteTicketSubtask = async (req, res) => {
  try {
    const { id } = req.params;
    await db.query("DELETE FROM ticket_subtasks WHERE id = ?", [id]);
    res.json({ message: "Sub-task deleted" });
  } catch (error) {
    console.error("Delete ticket subtask error:", error);
    res.status(500).json({ message: "Server error deleting sub-task" });
  }
};
