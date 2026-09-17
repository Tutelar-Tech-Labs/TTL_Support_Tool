import { db } from "../config/db.js";
import Worklog from "../models/mongo/Worklog.js";
import ExcelJS from "exceljs";
import { uploadExcel } from "../middlewares/uploadMiddleware.js";

const parseDateOnly = (val) => {
  if (!val) return null;
  try {
    const d = new Date(val);
    if (isNaN(d.getTime())) return null;
    return d.toISOString().split('T')[0];
  } catch {
    return null;
  }
};

// @desc    Get dashboard metrics for Customer Management Portal
// @route   GET /api/customers/dashboard
// @access  Private/Admin
export const getCustomerDashboardInfo = async (req, res) => {
  try {
    const [customers] = await db.query("SELECT * FROM customers ORDER BY name ASC");
    const [assets] = await db.query("SELECT a.id, a.asset_type, a.model_no, a.serial_no, a.license_no, a.expiry_date, a.customer_id, c.name as customer_name FROM customer_assets a JOIN customers c ON a.customer_id = c.id");
    
    // Fetch recent tickets/activities for feed
    const [recentTickets] = await db.query(`
      SELECT t.id, t.open_date as date, COALESCE(NULLIF(t.customer_name, ''), 'Internal') as customer, t.issue_subject as activity, t.assigned_engineer as owner, t.status 
      FROM tickets t 
      ORDER BY t.open_date DESC LIMIT 10
    `);

    // Fetch support contracts
    const [contracts] = await db.query("SELECT * FROM customer_support_contracts");

    // Fetch pending action items
    const [actionItems] = await db.query("SELECT * FROM customer_action_items WHERE status IN ('Pending', 'In Progress', 'open')");

    // Fetch recent timelines for last engagement (past 30 days)
    const [timelineEvents] = await db.query("SELECT * FROM customer_timelines WHERE date >= DATE_SUB(NOW(), INTERVAL 30 DAY)");

    const now = new Date();
    
    // Process Upcoming Renewals (<= 90 days)
    const upcomingRenewals = [];
    assets.forEach(asset => {
      if (asset.expiry_date) {
        const expiry = new Date(asset.expiry_date);
        const diffTime = expiry - now;
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
        
        if (diffDays >= -365 && diffDays <= 90) {
          upcomingRenewals.push({
            id: asset.id,
            customer: asset.customer_name,
            product: asset.model_no || asset.asset_type || 'Unknown Asset',
            expiryDate: asset.expiry_date,
            daysRemaining: diffDays
          });
        }
      }
    });
    
    upcomingRenewals.sort((a, b) => a.daysRemaining - b.daysRemaining);

    // Fetch contacts
    const [contacts] = await db.query("SELECT * FROM customer_contacts");

    // Fetch serials/assets
    const [customerAssets] = await db.query("SELECT id, customer_id, asset_type, model_no FROM customer_assets");

    let healthyCount = 0;
    let attentionReqCount = 0;
    let renewalDueCount = 0;
    
    const customerList = customers.map(c => {
      const custAssets = upcomingRenewals.filter(r => r.customer === c.name);
      const custContracts = contracts.filter(con => con.customer_id === c.id);
      const custActions = actionItems.filter(item => item.customer_id === c.id);
      const custEngagements = timelineEvents.filter(event => event.customer_id === c.id);

      let health = 'Green';
      const reasons = [];

      // 1. Check expired support or expired assets -> Red
      const hasExpiredAsset = custAssets.some(r => r.daysRemaining < 0);
      const hasExpiredContract = custContracts.some(con => con.status === 'Expired' || new Date(con.end_date) < now);

      if (hasExpiredAsset) {
        reasons.push("Expired Asset");
      }
      if (hasExpiredContract) {
        reasons.push("Expired Support Contract");
      }

      if (hasExpiredAsset || hasExpiredContract) {
        health = 'Red';
      }

      // 2. Check expiring within 30 days, open actions, or lack of recent engagement -> Amber
      const hasExpiringAsset = custAssets.some(r => r.daysRemaining >= 0 && r.daysRemaining <= 30);
      const hasExpiringContract = custContracts.some(con => {
        const diff = new Date(con.end_date) - now;
        const days = Math.ceil(diff / (1000 * 60 * 60 * 24));
        return days >= 0 && days <= 30;
      });
      const hasOpenActions = custActions.length > 0;
      const hasNoRecentEngagement = custEngagements.length === 0;
      const hasNoSupportContract = custContracts.length === 0;

      if (hasExpiringAsset) {
        reasons.push("Asset Expiring Soon");
      }
      if (hasExpiringContract) {
        reasons.push("Contract Expiring Soon");
      }
      if (hasOpenActions) {
        reasons.push("Open Action Items");
      }
      if (hasNoRecentEngagement) {
        reasons.push("No Recent Engagement");
      }
      if (hasNoSupportContract) {
        reasons.push("No Support Purchased");
      }

      if (health !== 'Red' && (hasExpiringAsset || hasExpiringContract || hasOpenActions || hasNoRecentEngagement || hasNoSupportContract)) {
        health = 'Amber';
      }
      
      if (health === 'Green') healthyCount++;
      if (health === 'Amber') renewalDueCount++;
      if (health === 'Red') attentionReqCount++;

      const pNames = customerAssets.filter(a => a.customer_id === c.id).map(a => a.model_no || a.asset_type);
      const cNames = contacts.filter(con => con.customer_id === c.id).map(con => con.contact_name);
      
      return {
        id: c.id,
        name: c.name,
        industry: c.industry,
        health,
        reasons,
        products: assets.filter(a => a.customer_id === c.id).length,
        renewals: custAssets.length,
        support: hasExpiredContract ? 'Expired' : (custContracts.length > 0 ? 'Active' : 'No Contract'),
        lastActivity: recentTickets.find(t => t.customer === c.name)?.date || null,
        status: c.status,
        contactNames: cNames,
        productNames: pNames
      };
    });

    const stats = {
      totalCustomers: customers.length,
      activeCustomers: customers.filter(c => c.status === 'Active' || c.status === 'active').length,
      healthyCustomers: healthyCount,
      attentionRequired: attentionReqCount,
      renewalsDue: renewalDueCount
    };

    res.json({
      stats,
      upcomingRenewals,
      recentActivities: recentTickets,
      customerList
    });

  } catch (error) {
    console.error("Get customer dashboard info error:", error);
    res.status(500).json({ message: "Server error fetching customer dashboard info" });
  }
};


// @desc    Get all customers with their serials and contacts
// @route   GET /api/customers
// @access  Private/Admin
export const getCustomers = async (req, res) => {
  try {
    const [customers] = await db.query("SELECT * FROM customers ORDER BY name ASC");
    const [serials] = await db.query("SELECT * FROM customer_serials");
    const [contacts] = await db.query("SELECT * FROM customer_contacts");
    const [assets] = await db.query("SELECT id, asset_type, model_no, serial_no, license_no, expiry_date, customer_id FROM customer_assets");

    const fullData = customers.map(customer => ({
      ...customer,
      serials: serials.filter(s => s.customer_id === customer.id),
      contacts: contacts.filter(c => c.customer_id === customer.id),
      assets: assets.filter(a => a.customer_id === customer.id)
    }));

    res.json(fullData);
  } catch (error) {
    console.error("Get customers error:", error);
    res.status(500).json({ message: "Server error fetching customers" });
  }
};

// @desc    Create new customer with multiple serials and contacts
// @route   POST /api/customers
// @access  Private/Admin
export const createCustomer = async (req, res) => {
  const connection = await db.getConnection();
  try {
    const { name, serials, contacts, industry, customer_tier, sales_owner, status, onboarding_date, assets } = req.body;

    if (!name) {
      return res.status(400).json({ message: "Customer name is required" });
    }

    await connection.beginTransaction();

    // 1. Insert customer
    const [customerResult] = await connection.query(
      `INSERT INTO customers (
        name, industry, customer_tier, sales_owner, status, onboarding_date,
        customer_type, hq_location, website, num_users, num_sites, business_notes
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        name, 
        industry || null, 
        customer_tier || null, 
        sales_owner || null, 
        status || 'Active', 
        parseDateOnly(onboarding_date),
        req.body.customer_type || null,
        req.body.hq_location || null,
        req.body.website || null,
        req.body.num_users || 0,
        req.body.num_sites || 0,
        req.body.business_notes || null
      ]
    );
    const customerId = customerResult.insertId;

    // 2. Insert serials
    if (serials && Array.isArray(serials) && serials.length > 0) {
      const serialValues = serials
        .filter(s => s.serial_no)
        .map(s => [customerId, s.serial_no, s.unique_id]);
      
      if (serialValues.length > 0) {
        await connection.query(
          "INSERT INTO customer_serials (customer_id, serial_no, unique_id) VALUES ?",
          [serialValues]
        );
      }
    }

    // 3. Insert contacts
    if (contacts && Array.isArray(contacts) && contacts.length > 0) {
      const contactValues = contacts
        .filter(c => c.contact_name)
        .map(c => {
          const phone = c.phone ? String(c.phone).replace(/\D/g, '') : null;
          return [customerId, c.contact_name, phone, c.email];
        });
      
      if (contactValues.length > 0) {
        await connection.query(
          "INSERT INTO customer_contacts (customer_id, contact_name, phone, email) VALUES ?",
          [contactValues]
        );
      }
    }

    // Assets link logic removed

    await connection.commit();
    res.status(201).json({
      status: "success",
      message: "Customer created successfully",
      customerId
    });
  } catch (error) {
    await connection.rollback();
    console.error("Create customer error:", error);
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(400).json({ message: "A customer with this name already exists." });
    }
    res.status(500).json({ message: "Server error creating customer" });
  } finally {
    connection.release();
  }
};

// @desc    Update customer
// @route   PUT /api/customers/:id
// @access  Private/Admin
export const updateCustomer = async (req, res) => {
  const { id } = req.params;
  const connection = await db.getConnection();
  try {
    const { name, serials, contacts, industry, customer_tier, sales_owner, status, onboarding_date, assets } = req.body;

    await connection.beginTransaction();

    // 1. Update customer basic info
    await connection.query(
      `UPDATE customers 
       SET name = ?, industry = ?, customer_tier = ?, sales_owner = ?, status = ?, onboarding_date = ?,
           customer_type = ?, hq_location = ?, website = ?, num_users = ?, num_sites = ?, business_notes = ?
       WHERE id = ?`,
      [
        name, 
        industry || null, 
        customer_tier || null, 
        sales_owner || null, 
        status || 'Active', 
        parseDateOnly(onboarding_date),
        req.body.customer_type || null,
        req.body.hq_location || null,
        req.body.website || null,
        req.body.num_users || 0,
        req.body.num_sites || 0,
        req.body.business_notes || null,
        id
      ]
    );

    // 2. Sync Serials (Delete and Re-insert is simplest for dynamic lists)
    await connection.query("DELETE FROM customer_serials WHERE customer_id = ?", [id]);
    if (serials && Array.isArray(serials) && serials.length > 0) {
      const serialValues = serials
        .filter(s => s.serial_no)
        .map(s => [id, s.serial_no, s.unique_id]);
      
      if (serialValues.length > 0) {
        await connection.query(
          "INSERT INTO customer_serials (customer_id, serial_no, unique_id) VALUES ?",
          [serialValues]
        );
      }
    }

    // 3. Sync Contacts
    await connection.query("DELETE FROM customer_contacts WHERE customer_id = ?", [id]);
    if (contacts && Array.isArray(contacts) && contacts.length > 0) {
      const contactValues = contacts
        .filter(c => c.contact_name)
        .map(c => {
          const phone = c.phone ? String(c.phone).replace(/\D/g, '') : null;
          return [id, c.contact_name, phone, c.email];
        });
      
      if (contactValues.length > 0) {
        await connection.query(
          "INSERT INTO customer_contacts (customer_id, contact_name, phone, email) VALUES ?",
          [contactValues]
        );
      }
    }

    // Assets link logic removed

    await connection.commit();
    res.json({ status: "success", message: "Customer updated successfully" });
  } catch (error) {
    await connection.rollback();
    console.error("Update customer error:", error);
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(400).json({ message: "A customer with this name already exists." });
    }
    res.status(500).json({ message: "Server error updating customer" });
  } finally {
    connection.release();
  }
};

// @desc    Delete customer
// @route   DELETE /api/customers/:id
// @access  Private/Admin
export const deleteCustomer = async (req, res) => {
  try {
    const { id } = req.params;
    // Foreign keys with ON DELETE CASCADE will handle serials and contacts
    const [result] = await db.query("DELETE FROM customers WHERE id = ?", [id]);

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: "Customer not found" });
    }

    res.json({ status: "success", message: "Customer deleted successfully" });
  } catch (error) {
    console.error("Delete customer error:", error);
    res.status(500).json({ message: "Server error deleting customer" });
  }
};

// @desc    Get complete customer details (all sub-tables combined)
// @route   GET /api/customers/:id/details
// @access  Private/Admin
export const getCustomerDetails = async (req, res) => {
  try {
    const { id } = req.params;
    const [customers] = await db.query("SELECT * FROM customers WHERE id = ?", [id]);
    if (customers.length === 0) {
      return res.status(404).json({ message: "Customer not found" });
    }
    const customer = customers[0];

    const [serials] = await db.query("SELECT * FROM customer_serials WHERE customer_id = ?", [id]);
    const [contacts] = await db.query("SELECT * FROM customer_contacts WHERE customer_id = ? ORDER BY is_primary DESC, id ASC", [id]);
    const [locations] = await db.query("SELECT * FROM customer_locations WHERE customer_id = ?", [id]);
    const [technologies] = await db.query("SELECT * FROM customer_technologies WHERE customer_id = ?", [id]);
    const [support] = await db.query("SELECT * FROM customer_support_contracts WHERE customer_id = ?", [id]);
    const [moms] = await db.query("SELECT * FROM customer_moms WHERE customer_id = ? ORDER BY meeting_date DESC", [id]);
    const [actionItems] = await db.query("SELECT * FROM customer_action_items WHERE customer_id = ?", [id]);
    const [timeline] = await db.query("SELECT * FROM customer_timelines WHERE customer_id = ? ORDER BY date DESC", [id]);
    const [assets] = await db.query("SELECT * FROM customer_assets WHERE customer_id = ?", [id]);
    const [oemContacts] = await db.query("SELECT * FROM customer_oem_contacts WHERE customer_id = ? ORDER BY id ASC", [id]);

    // Fetch sales opportunities
    const [opportunities] = await db.query(
      "SELECT id, opportunity_name, current_stage, stage_status, updated_at FROM sales_opportunities WHERE customer_name = ? ORDER BY updated_at DESC",
      [customer.name]
    );

    for (const opp of opportunities) {
      const [actions] = await db.query(
        "SELECT id, next_item, dependency, due_date, remarks, completed FROM opportunity_next_actions WHERE opportunity_id = ? ORDER BY id ASC",
        [opp.id]
      );
      opp.next_actions = actions;
    }

    // Fetch customer tickets
    const cleanCustomerName = customer.name ? customer.name.trim() : '';
    const [customerTickets] = await db.query(
      "SELECT id, ticket_number, issue_subject, status FROM tickets WHERE customer_id = ? OR TRIM(customer_name) = ? OR customer_name LIKE ? ORDER BY id DESC",
      [id, cleanCustomerName, `%${cleanCustomerName}%`]
    );

    // Fetch employee utilization from ticket tool activity (timeline events + assignments)
    let employeeUtilization = [];
    try {
      const [utilityTickets] = await db.query(
        "SELECT assigned_engineer, timeline FROM tickets WHERE customer_id = ? OR TRIM(customer_name) = ? OR customer_name LIKE ?",
        [id, cleanCustomerName, `%${cleanCustomerName}%`]
      );

      const userMap = {};

      utilityTickets.forEach(ticket => {
        // Count tickets assigned per engineer
        if (ticket.assigned_engineer) {
          const eng = ticket.assigned_engineer;
          if (!userMap[eng]) {
            userMap[eng] = { engineer: eng, ticketsAssigned: 0, activityCount: 0, lastActivity: null };
          }
          userMap[eng].ticketsAssigned++;
        }

        // Parse timeline and aggregate activity per user
        let timelineEvents = [];
        try {
          if (ticket.timeline) {
            timelineEvents = typeof ticket.timeline === 'string'
              ? JSON.parse(ticket.timeline)
              : ticket.timeline;
          }
        } catch (e) { /* skip unparseable timelines */ }

        timelineEvents.forEach(entry => {
          const user = entry.user;
          if (!user || user === 'System') return; // skip automated/system entries
          if (!userMap[user]) {
            userMap[user] = { engineer: user, ticketsAssigned: 0, activityCount: 0, lastActivity: null };
          }
          userMap[user].activityCount++;
          if (!userMap[user].lastActivity || entry.date > userMap[user].lastActivity) {
            userMap[user].lastActivity = entry.date;
          }
        });
      });

      // Sort by most active (activity count desc, then tickets assigned desc)
      employeeUtilization = Object.values(userMap).sort(
        (a, b) => b.activityCount - a.activityCount || b.ticketsAssigned - a.ticketsAssigned
      );
    } catch (utilErr) {
      console.error("Error computing employee utilization from ticket activity:", utilErr);
    }

    // Fetch custom categories
    const [categoriesQuery] = await db.query("SELECT DISTINCT technology FROM customer_technologies");
    const customTechCategories = categoriesQuery.map(t => t.technology).filter(Boolean);

    res.json({
      customer: {
        ...customer,
        serials,
        contacts,
        locations,
        technologies,
        support,
        moms,
        actionItems,
        timeline,
        assets,
        oemContacts,
        opportunities,
        tickets: customerTickets,
        employeeUtilization
      },
      customTechCategories
    });
  } catch (error) {
    console.error("Get customer details error:", error);
    res.status(500).json({ message: "Server error fetching customer details" });
  }
};

// @desc    Update basic organizational fields for a customer
// @route   PUT /api/customers/:id/basic
// @access  Private/Admin
export const updateCustomerBasicInfo = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, industry, customer_type, hq_location, website, num_users, num_sites, business_notes } = req.body;

    await db.query(
      `UPDATE customers 
       SET name = ?, industry = ?, customer_type = ?, hq_location = ?, website = ?, num_users = ?, num_sites = ?, business_notes = ?
       WHERE id = ?`,
      [name, industry || null, customer_type || null, hq_location || null, website || null, num_users || 0, num_sites || 0, business_notes || null, id]
    );

    res.json({ status: "success", message: "Basic info updated successfully" });
  } catch (error) {
    console.error("Update customer basic info error:", error);
    res.status(500).json({ message: "Server error updating basic info" });
  }
};

// --- Locations CRUD ---
export const createCustomerLocation = async (req, res) => {
  try {
    const { id } = req.params;
    const { location_name, address, city, country, contact_person } = req.body;
    const [result] = await db.query(
      "INSERT INTO customer_locations (customer_id, location_name, address, city, country, contact_person) VALUES (?, ?, ?, ?, ?, ?)",
      [id, location_name, address || null, city || null, country || null, contact_person || null]
    );
    res.status(201).json({ status: "success", id: result.insertId });
  } catch (error) {
    console.error("Create location error:", error);
    res.status(500).json({ message: "Server error creating location" });
  }
};

export const updateCustomerLocation = async (req, res) => {
  try {
    const { id, locId } = req.params;
    const { location_name, address, city, country, contact_person } = req.body;
    await db.query(
      "UPDATE customer_locations SET location_name = ?, address = ?, city = ?, country = ?, contact_person = ? WHERE id = ? AND customer_id = ?",
      [location_name, address || null, city || null, country || null, contact_person || null, locId, id]
    );
    res.json({ status: "success", message: "Location updated" });
  } catch (error) {
    console.error("Update location error:", error);
    res.status(500).json({ message: "Server error updating location" });
  }
};

export const deleteCustomerLocation = async (req, res) => {
  try {
    const { id, locId } = req.params;
    await db.query("DELETE FROM customer_locations WHERE id = ? AND customer_id = ?", [locId, id]);
    res.json({ status: "success", message: "Location deleted" });
  } catch (error) {
    console.error("Delete location error:", error);
    res.status(500).json({ message: "Server error deleting location" });
  }
};

// --- Contacts Sync ---
export const syncCustomerContacts = async (req, res) => {
  try {
    const { id } = req.params;
    const { contacts } = req.body;

    await db.query("DELETE FROM customer_contacts WHERE customer_id = ?", [id]);

    if (contacts && Array.isArray(contacts) && contacts.length > 0) {
      const contactValues = contacts
        .filter(c => c.contact_name)
        .map(c => {
          const phone = c.phone ? String(c.phone).replace(/\D/g, '') : null;
          return [id, c.contact_name, phone, c.email, c.designation || null, c.department || null, c.is_primary ? 1 : 0, c.is_inactive ? 1 : 0];
        });

      if (contactValues.length > 0) {
        await db.query(
          "INSERT INTO customer_contacts (customer_id, contact_name, phone, email, designation, department, is_primary, is_inactive) VALUES ?",
          [contactValues]
        );
      }
    }

    res.json({ status: "success", message: "Contacts synchronized" });
  } catch (error) {
    console.error("Sync contacts error:", error);
    res.status(500).json({ message: "Server error syncing contacts" });
  }
};

// --- Technologies CRUD ---
export const createCustomerTechnology = async (req, res) => {
  try {
    const { id } = req.params;
    const { technology, product, licenses, oem, end_date } = req.body;
    const [result] = await db.query(
      "INSERT INTO customer_technologies (customer_id, technology, product, licenses, oem, end_date) VALUES (?, ?, ?, ?, ?, ?)",
      [id, technology, product, licenses || null, oem || null, parseDateOnly(end_date)]
    );
    res.status(201).json({ status: "success", id: result.insertId });
  } catch (error) {
    console.error("Create tech error:", error);
    res.status(500).json({ message: "Server error creating technology" });
  }
};

export const updateCustomerTechnology = async (req, res) => {
  try {
    const { id, techId } = req.params;
    const { technology, product, licenses, oem, end_date } = req.body;
    await db.query(
      "UPDATE customer_technologies SET technology = ?, product = ?, licenses = ?, oem = ?, end_date = ? WHERE id = ? AND customer_id = ?",
      [technology, product, licenses || null, oem || null, parseDateOnly(end_date), techId, id]
    );
    res.json({ status: "success", message: "Technology updated" });
  } catch (error) {
    console.error("Update tech error:", error);
    res.status(500).json({ message: "Server error updating technology" });
  }
};

export const deleteCustomerTechnology = async (req, res) => {
  try {
    const { id, techId } = req.params;
    await db.query("DELETE FROM customer_technologies WHERE id = ? AND customer_id = ?", [techId, id]);
    res.json({ status: "success", message: "Technology deleted" });
  } catch (error) {
    console.error("Delete tech error:", error);
    res.status(500).json({ message: "Server error deleting technology" });
  }
};

// --- Support Contracts CRUD ---
export const createCustomerSupportContract = async (req, res) => {
  try {
    const { id } = req.params;
    const { support_type, coverage, start_date, end_date, status } = req.body;
    const [result] = await db.query(
      "INSERT INTO customer_support_contracts (customer_id, support_type, coverage, start_date, end_date, status) VALUES (?, ?, ?, ?, ?, ?)",
      [id, support_type, coverage, parseDateOnly(start_date), parseDateOnly(end_date), status || 'Active']
    );
    res.status(201).json({ status: "success", id: result.insertId });
  } catch (error) {
    console.error("Create support contract error:", error);
    res.status(500).json({ message: "Server error creating support contract" });
  }
};

export const updateCustomerSupportContract = async (req, res) => {
  try {
    const { id, contractId } = req.params;
    const { support_type, coverage, start_date, end_date, status } = req.body;
    await db.query(
      "UPDATE customer_support_contracts SET support_type = ?, coverage = ?, start_date = ?, end_date = ?, status = ? WHERE id = ? AND customer_id = ?",
      [support_type, coverage, parseDateOnly(start_date), parseDateOnly(end_date), status || 'Active', contractId, id]
    );
    res.json({ status: "success", message: "Support contract updated" });
  } catch (error) {
    console.error("Update support contract error:", error);
    res.status(500).json({ message: "Server error updating support contract" });
  }
};

export const deleteCustomerSupportContract = async (req, res) => {
  try {
    const { id, contractId } = req.params;
    await db.query("DELETE FROM customer_support_contracts WHERE id = ? AND customer_id = ?", [contractId, id]);
    res.json({ status: "success", message: "Support contract deleted" });
  } catch (error) {
    console.error("Delete support contract error:", error);
    res.status(500).json({ message: "Server error deleting support contract" });
  }
};

// --- MOM & Action Items CRUD ---
export const createCustomerMom = async (req, res) => {
  const connection = await db.getConnection();
  try {
    const { id } = req.params;
    const { meeting_title, meeting_date, participants, discussion, ai_summary, internal_notes, opportunity_name, next_action_id, ticket_number, actionItems } = req.body;

    await connection.beginTransaction();

    const [momResult] = await connection.query(
      "INSERT INTO customer_moms (customer_id, meeting_title, meeting_date, participants, discussion, ai_summary, internal_notes, opportunity_name, next_action_id, ticket_number) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
      [id, meeting_title, parseDateOnly(meeting_date), participants || null, discussion || null, ai_summary || null, internal_notes || null, opportunity_name || null, next_action_id || null, ticket_number || null]
    );
    const momId = momResult.insertId;

    if (actionItems && Array.isArray(actionItems) && actionItems.length > 0) {
      const itemValues = actionItems
        .filter(item => item.owner && item.task)
        .map(item => [id, momId, item.owner, item.task, parseDateOnly(item.due_date), item.status || 'Pending']);

      if (itemValues.length > 0) {
        await connection.query(
          "INSERT INTO customer_action_items (customer_id, mom_id, owner, task, due_date, status) VALUES ?",
          [itemValues]
        );
      }
    }

    // Add timeline entry
    await connection.query(
      "INSERT INTO customer_timelines (customer_id, date, type, activity, description, owner) VALUES (?, NOW(), 'Meeting', ?, ?, ?)",
      [id, `Meeting: ${meeting_title}`, discussion || "Minutes of Meeting logged.", req.body.userName || "System"]
    );

    await connection.commit();
    res.status(201).json({ status: "success", momId });
  } catch (error) {
    await connection.rollback();
    console.error("Create MOM error:", error);
    res.status(500).json({ message: "Server error creating MOM" });
  } finally {
    connection.release();
  }
};

export const deleteCustomerMom = async (req, res) => {
  try {
    const { id, momId } = req.params;
    await db.query("DELETE FROM customer_moms WHERE id = ? AND customer_id = ?", [momId, id]);
    res.json({ status: "success", message: "MOM deleted" });
  } catch (error) {
    console.error("Delete MOM error:", error);
    res.status(500).json({ message: "Server error deleting MOM" });
  }
};

// --- Update MOM ---
export const updateCustomerMom = async (req, res) => {
  try {
    const { id, momId } = req.params;
    const { meeting_title, meeting_date, participants, discussion, ai_summary, internal_notes, opportunity_name, next_action_id, ticket_number } = req.body;
    await db.query(
      `UPDATE customer_moms
       SET meeting_title = ?, meeting_date = ?, participants = ?, discussion = ?, ai_summary = ?, internal_notes = ?, opportunity_name = ?, next_action_id = ?, ticket_number = ?
       WHERE id = ? AND customer_id = ?`,
      [
        meeting_title,
        parseDateOnly(meeting_date),
        participants || null,
        discussion || null,
        ai_summary || null,
        internal_notes || null,
        opportunity_name || null,
        next_action_id || null,
        ticket_number || null,
        momId,
        id
      ]
    );
    res.json({ status: "success", message: "MOM updated successfully" });
  } catch (error) {
    console.error("Update MOM error:", error);
    res.status(500).json({ message: "Server error updating MOM" });
  }
};

// --- Action Items Direct CRUD ---
export const createCustomerActionItem = async (req, res) => {
  try {
    const { id } = req.params;
    const { owner, task, due_date, status, mom_id } = req.body;
    const [result] = await db.query(
      "INSERT INTO customer_action_items (customer_id, mom_id, owner, task, due_date, status) VALUES (?, ?, ?, ?, ?, ?)",
      [id, mom_id || null, owner, task, parseDateOnly(due_date), status || 'Pending']
    );
    res.status(201).json({ status: "success", id: result.insertId });
  } catch (error) {
    console.error("Create action item error:", error);
    res.status(500).json({ message: "Server error creating action item" });
  }
};

export const updateCustomerActionItem = async (req, res) => {
  try {
    const { id, itemId } = req.params;
    const { owner, task, due_date, status } = req.body;
    await db.query(
      "UPDATE customer_action_items SET owner = ?, task = ?, due_date = ?, status = ? WHERE id = ? AND customer_id = ?",
      [owner, task, parseDateOnly(due_date), status || 'Pending', itemId, id]
    );
    res.json({ status: "success", message: "Action item updated" });
  } catch (error) {
    console.error("Update action item error:", error);
    res.status(500).json({ message: "Server error updating action item" });
  }
};

export const deleteCustomerActionItem = async (req, res) => {
  try {
    const { id, itemId } = req.params;
    await db.query("DELETE FROM customer_action_items WHERE id = ? AND customer_id = ?", [itemId, id]);
    res.json({ status: "success", message: "Action item deleted" });
  } catch (error) {
    console.error("Delete action item error:", error);
    res.status(500).json({ message: "Server error deleting action item" });
  }
};

// --- Timeline CRUD ---
export const createCustomerTimeline = async (req, res) => {
  try {
    const { id } = req.params;
    const { date, type, activity, description, owner } = req.body;
    const [result] = await db.query(
      "INSERT INTO customer_timelines (customer_id, date, type, activity, description, owner) VALUES (?, ?, ?, ?, ?, ?)",
      [id, date ? new Date(date) : new Date(), type, activity, description || null, owner || null]
    );
    res.status(201).json({ status: "success", timelineId: result.insertId });
  } catch (error) {
    console.error("Create timeline entry error:", error);
    res.status(500).json({ message: "Server error creating timeline entry" });
  }
};

export const deleteCustomerTimeline = async (req, res) => {
  try {
    const { id, timeId } = req.params;
    await db.query("DELETE FROM customer_timelines WHERE id = ? AND customer_id = ?", [timeId, id]);
    res.json({ status: "success", message: "Timeline entry deleted" });
  } catch (error) {
    console.error("Delete timeline entry error:", error);
    res.status(500).json({ message: "Server error deleting timeline entry" });
  }
};

// --- Customer Assets CRUD ---
export const createCustomerAsset = async (req, res) => {
  try {
    const { id } = req.params;
    const { 
      oem, asset_name, type, model_no, serial_no, license_no, 
      expiry_date, location, status, manual, oem_account_number, 
      oem_account_number_2, specs, given_date, asset_type 
    } = req.body;

    const [result] = await db.query(
      `INSERT INTO customer_assets (
        customer_id, oem, asset_name, type, model_no, serial_no, license_no, 
        expiry_date, location, status, manual, oem_account_number, 
        oem_account_number_2, specs, given_date, asset_type
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        oem || null,
        asset_name || null,
        type || null,
        model_no || null,
        serial_no || null,
        license_no || null,
        parseDateOnly(expiry_date),
        location || null,
        status || 'Active',
        manual || null,
        oem_account_number || null,
        oem_account_number_2 || null,
        specs || null,
        parseDateOnly(given_date),
        asset_type || null
      ]
    );

    res.status(201).json({ status: "success", assetId: result.insertId });
  } catch (error) {
    console.error("Create customer asset error:", error);
    res.status(500).json({ message: "Server error creating client asset" });
  }
};

export const updateCustomerAsset = async (req, res) => {
  try {
    const { id, assetId } = req.params;
    const { 
      oem, asset_name, type, model_no, serial_no, license_no, 
      expiry_date, location, status, manual, oem_account_number, 
      oem_account_number_2, specs, given_date, asset_type 
    } = req.body;

    await db.query(
      `UPDATE customer_assets 
       SET oem = ?, asset_name = ?, type = ?, model_no = ?, serial_no = ?, license_no = ?, 
           expiry_date = ?, location = ?, status = ?, manual = ?, oem_account_number = ?, 
           oem_account_number_2 = ?, specs = ?, given_date = ?, asset_type = ?
       WHERE id = ? AND customer_id = ?`,
      [
        oem || null,
        asset_name || null,
        type || null,
        model_no || null,
        serial_no || null,
        license_no || null,
        parseDateOnly(expiry_date),
        location || null,
        status || 'Active',
        manual || null,
        oem_account_number || null,
        oem_account_number_2 || null,
        specs || null,
        parseDateOnly(given_date),
        asset_type || null,
        assetId,
        id
      ]
    );

    res.json({ status: "success", message: "Client asset updated successfully" });
  } catch (error) {
    console.error("Update customer asset error:", error);
    res.status(500).json({ message: "Server error updating client asset" });
  }
};

export const deleteCustomerAsset = async (req, res) => {
  try {
    const { id, assetId } = req.params;
    await db.query("DELETE FROM customer_assets WHERE id = ? AND customer_id = ?", [assetId, id]);
    res.json({ status: "success", message: "Client asset deleted successfully" });
  } catch (error) {
    console.error("Delete customer asset error:", error);
    res.status(500).json({ message: "Server error deleting client asset" });
  }
};

export const deleteMultipleCustomerAssets = async (req, res) => {
  try {
    const { id } = req.params;
    const { assetIds, deleteAll } = req.body;

    if (deleteAll) {
      const [result] = await db.query("DELETE FROM customer_assets WHERE customer_id = ?", [id]);
      return res.json({ status: "success", message: `All ${result.affectedRows} asset(s) deleted successfully` });
    }

    if (!assetIds || !Array.isArray(assetIds) || assetIds.length === 0) {
      return res.status(400).json({ message: "No asset IDs provided for deletion" });
    }

    const [result] = await db.query("DELETE FROM customer_assets WHERE id IN (?) AND customer_id = ?", [assetIds, id]);
    res.json({ status: "success", message: `${result.affectedRows} asset(s) deleted successfully` });
  } catch (error) {
    console.error("Delete multiple customer assets error:", error);
    res.status(500).json({ message: "Server error deleting client assets" });
  }
};


// --- Customer OEM Contacts CRUD ---
export const createCustomerOemContact = async (req, res) => {
  try {
    const { id } = req.params;
    const { oem, name, phone, email, relation, remarks } = req.body;
    if (!oem) return res.status(400).json({ message: "OEM name is required" });
    const [result] = await db.query(
      "INSERT INTO customer_oem_contacts (customer_id, oem, name, phone, email, relation, remarks) VALUES (?, ?, ?, ?, ?, ?, ?)",
      [id, oem, name || null, phone || null, email || null, relation || null, remarks || null]
    );
    res.status(201).json({ status: "success", id: result.insertId });
  } catch (error) {
    console.error("Create OEM contact error:", error);
    res.status(500).json({ message: "Server error creating OEM contact" });
  }
};

export const updateCustomerOemContact = async (req, res) => {
  try {
    const { id, contactId } = req.params;
    const { oem, name, phone, email, relation, remarks } = req.body;
    if (!oem) return res.status(400).json({ message: "OEM name is required" });
    await db.query(
      "UPDATE customer_oem_contacts SET oem = ?, name = ?, phone = ?, email = ?, relation = ?, remarks = ? WHERE id = ? AND customer_id = ?",
      [oem, name || null, phone || null, email || null, relation || null, remarks || null, contactId, id]
    );
    res.json({ status: "success", message: "OEM contact updated" });
  } catch (error) {
    console.error("Update OEM contact error:", error);
    res.status(500).json({ message: "Server error updating OEM contact" });
  }
};

export const deleteCustomerOemContact = async (req, res) => {
  try {
    const { id, contactId } = req.params;
    await db.query("DELETE FROM customer_oem_contacts WHERE id = ? AND customer_id = ?", [contactId, id]);
    res.json({ status: "success", message: "OEM contact deleted" });
  } catch (error) {
    console.error("Delete OEM contact error:", error);
    res.status(500).json({ message: "Server error deleting OEM contact" });
  }
};


// --- Excel Date Parser (handles Excel serials, DD/MM/YYYY, ISO, etc.) ---
const parseExcelDate = (val) => {
  if (!val && val !== 0) return { value: null, warning: null };

  // Excel date serial number (number type from ExcelJS)
  if (typeof val === 'number') {
    try {
      // Excel epoch starts 1899-12-30
      const excelEpoch = new Date(1899, 11, 30);
      const msPerDay = 86400000;
      const d = new Date(excelEpoch.getTime() + val * msPerDay);
      if (!isNaN(d.getTime())) return { value: d.toISOString().split('T')[0], warning: null };
    } catch { /* fall through */ }
    return { value: null, warning: `Could not parse numeric date value: ${val}` };
  }

  if (val instanceof Date) {
    if (!isNaN(val.getTime())) return { value: val.toISOString().split('T')[0], warning: null };
    return { value: null, warning: 'Invalid Date object' };
  }

  const str = String(val).trim();
  if (!str) return { value: null, warning: null };

  // DD/MM/YYYY or DD-MM-YYYY
  const dmyMatch = str.match(/^(\d{1,2})[\/-](\d{1,2})[\/-](\d{4})$/);
  if (dmyMatch) {
    const [, d, m, y] = dmyMatch;
    const date = new Date(`${y}-${m.padStart(2,'0')}-${d.padStart(2,'0')}`);
    if (!isNaN(date.getTime())) return { value: date.toISOString().split('T')[0], warning: null };
  }

  // ISO or other standard formats
  try {
    const d = new Date(str);
    if (!isNaN(d.getTime())) return { value: d.toISOString().split('T')[0], warning: null };
  } catch { /* fall through */ }

  return { value: null, warning: `Unrecognised date format: "${str}"` };
};

// --- Status Normaliser ---
const normaliseStatus = (val, expiryDate, licenseNo) => {
  if (!val) {
    // Smart auto-detection if no Status column is in Excel:
    if (expiryDate && new Date(expiryDate) < new Date()) {
      return { value: 'EOL', warning: 'Auto-assigned EOL because expiry date is in the past' };
    }
    if (!licenseNo || String(licenseNo).trim() === '') {
      return { value: 'pending license', warning: null };
    }
    return { value: 'Active', warning: null };
  }
  const s = String(val).trim().toLowerCase();
  if (['active', 'yes', 'ok', 'live', 'in use', 'running'].includes(s)) return { value: 'Active', warning: null };
  if (['eol', 'end of life', 'end-of-life', 'expired', 'discontinued', 'obsolete'].includes(s)) return { value: 'EOL', warning: null };
  if (['pending license', 'pending', 'unlicensed', 'no license'].includes(s)) return { value: 'pending license', warning: null };
  // Exact match
  if (['Active', 'EOL', 'pending license'].includes(val)) return { value: val, warning: null };

  if (expiryDate && new Date(expiryDate) < new Date()) {
    return { value: 'EOL', warning: `Unknown status "${val}" — auto-assigned EOL due to past expiry date` };
  }
  return { value: 'Active', warning: `Unknown status "${val}" — defaulted to Active` };
};

// --- Type Normaliser ---
const normaliseType = (val, defaultType) => {
  if (!val) return { value: defaultType, warning: null };
  const s = String(val).trim().toLowerCase();
  if (['hardware', 'hw', 'device', 'physical'].includes(s)) return { value: 'Hardware', warning: null };
  if (['software', 'sw', 'license', 'licence', 'app', 'application'].includes(s)) return { value: 'Software', warning: null };
  return { value: defaultType, warning: `Unknown type "${val}" — defaulted to ${defaultType}` };
};

// --- Column Alias Map ---
const COLUMN_ALIASES = {
  oem:                 ['oem', 'vendor', 'brand', 'manufacturer'],
  asset_name:          ['asset name', 'asset_name', 'name', 'product name', 'product'],
  type:                ['type', 'asset type', 'category'],
  model_no:            ['model', 'model no', 'model_no', 'model number', 'model name'],
  serial_no:           ['serial', 'serial no', 'serial_no', 'serial number', 's/n', 'sn'],
  license_no:          ['license', 'license no', 'license_no', 'licenses', 'licence', 'licence no', 'license key', 'license keys'],
  expiry_date:         ['expiry date', 'expiry_date', 'expiry', 'expiration', 'expiration date', 'end date', 'expire date'],
  location:            ['location', 'site', 'office', 'place'],
  status:              ['status', 'state'],
  manual:              ['manual', 'manual url', 'manual link', 'document'],
  oem_account_number:  ['oem account 1', 'oem account number', 'oem_account_number', 'oem account', 'account number 1', 'account 1'],
  oem_account_number_2:['oem account 2', 'oem_account_number_2', 'account number 2', 'account 2', 'secondary account'],
  specs:               ['specs', 'specifications', 'specs & notes', 'notes', 'description'],
  given_date:          ['given date', 'given_date', 'assigned date', 'purchase date', 'date purchased', 'date'],
  asset_type:          ['asset type detail', 'asset_type', 'sub type', 'subtype', 'hw type']
};

const resolveHeader = (header) => {
  const h = String(header || '').trim().toLowerCase();
  for (const [field, aliases] of Object.entries(COLUMN_ALIASES)) {
    if (aliases.includes(h)) return field;
  }
  return null;
};

// @desc    Parse Excel file and return preview (does NOT write to DB)
// @route   POST /api/customers/:id/assets/import-excel
// @access  Private/Admin
export const importCustomerAssetsFromExcel = async (req, res) => {
  // Run multer as a Promise inside the controller (multer v2 + express.json() compatibility)
  await new Promise((resolve, reject) => {
    uploadExcel.single('file')(req, res, (err) => {
      if (err) reject(err);
      else resolve();
    });
  }).catch((err) => {
    return res.status(400).json({ message: err.message || 'File upload error' });
  });

  // If multer already sent a response (error), stop here
  if (res.headersSent) return;

  try {
    const { id } = req.params;
    const defaultType = req.body?.assetType || 'Hardware'; // 'Hardware' or 'Software'

    if (!req.file) {
      return res.status(400).json({ message: 'No file uploaded' });
    }



    // Parse workbook from buffer
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(req.file.buffer);
    const worksheet = workbook.worksheets[0];

    if (!worksheet) {
      return res.status(400).json({ message: 'Excel file has no worksheets' });
    }

    // Build header → field map from row 1
    const headerRow = worksheet.getRow(1);
    const colMap = {}; // colIndex -> fieldName
    headerRow.eachCell((cell, colNumber) => {
      const field = resolveHeader(cell.value);
      if (field) colMap[colNumber] = field;
    });

    const resolvedFields = Object.values(colMap);
    const hasOem = resolvedFields.includes('oem');
    const hasName = resolvedFields.includes('asset_name');
    const hasSerialOrLicense = resolvedFields.includes('serial_no') || resolvedFields.includes('license_no');

    if (!hasOem || !hasName || !hasSerialOrLicense) {
      return res.status(400).json({ 
        message: 'Invalid Excel format. The file must contain standard columns: "OEM", "Asset Name", and "Serial Number" or "Licenses".' 
      });
    }

    const validRows = [];
    const errorRows = [];

    worksheet.eachRow((row, rowNumber) => {
      if (rowNumber === 1) return; // skip header

      // Check if entire row is empty
      const allEmpty = row.values.slice(1).every(v => v === null || v === undefined || String(v).trim() === '');
      if (allEmpty) return;

      const mapped = {};
      row.eachCell({ includeEmpty: true }, (cell, colNumber) => {
        const field = colMap[colNumber];
        if (field) {
          mapped[field] = cell.value;
        }
      });

      const warnings = [];
      const rowErrors = [];

      // Normalise type
      const typeResult = normaliseType(mapped.type, defaultType);
      if (typeResult.warning) warnings.push(typeResult.warning);
      mapped.type = typeResult.value;

      // Normalise expiry_date
      const expiryResult = parseExcelDate(mapped.expiry_date);
      if (expiryResult.warning) warnings.push(expiryResult.warning);
      mapped.expiry_date = expiryResult.value;

      // Normalise status (smart auto-detect based on Excel status column, expiry_date, or license_no)
      const statusResult = normaliseStatus(mapped.status, mapped.expiry_date, mapped.license_no);
      if (statusResult.warning) warnings.push(statusResult.warning);
      mapped.status = statusResult.value;

      // Normalise given_date
      const givenResult = parseExcelDate(mapped.given_date);
      if (givenResult.warning) warnings.push(givenResult.warning);
      mapped.given_date = givenResult.value || new Date().toISOString().split('T')[0];



      // Stringify cell values (ExcelJS may return objects for rich text, etc.)
      for (const key of Object.keys(mapped)) {
        if (mapped[key] !== null && typeof mapped[key] === 'object' && !(mapped[key] instanceof Date)) {
          mapped[key] = mapped[key].text || mapped[key].result || String(mapped[key]);
        }
        if (mapped[key] !== null && mapped[key] !== undefined) {
          mapped[key] = String(mapped[key]).trim() || null;
        }
      }

      // Split comma-separated license_no into multiple rows (one DB row per license)
      const rawLicense = mapped.license_no || null;
      const licenses = rawLicense
        ? rawLicense.split(',').map(l => l.trim()).filter(Boolean)
        : [null]; // no license — still create one row

      for (const singleLicense of licenses) {
        const rowData = { ...mapped, license_no: singleLicense };

        if (rowErrors.length > 0) {
          errorRows.push({ row: rowNumber, data: rowData, errors: rowErrors, warnings });
        } else {
          validRows.push({ row: rowNumber, data: rowData, warnings });
        }
      }
    }); // end worksheet.eachRow

    res.json({
      status: 'preview',
      headers: Object.values(colMap),
      valid: validRows,
      errors: errorRows,
      totalParsed: validRows.length + errorRows.length
    });

  } catch (error) {
    console.error('Import Excel parse error:', error);
    res.status(500).json({ message: 'Server error parsing Excel file' });
  }
};

// @desc    Confirm and bulk-insert parsed rows into customer_assets
// @route   POST /api/customers/:id/assets/import-excel/confirm
// @access  Private/Admin
export const confirmCustomerAssetImport = async (req, res) => {
  try {
    const { id } = req.params;
    const { rows } = req.body; // Array of row.data objects from the preview step

    if (!rows || rows.length === 0) {
      return res.status(400).json({ message: 'No rows to import' });
    }

    const toInsert = [];

    for (const row of rows) {
      toInsert.push([
        id,
        row.oem || null,
        row.asset_name || null,
        row.type || 'Hardware',
        row.model_no || null,
        row.serial_no || null,
        row.license_no || null,
        row.expiry_date || null,
        row.location || null,
        row.status || 'Active',
        row.manual || null,
        row.oem_account_number || null,
        row.oem_account_number_2 || null,
        row.specs || null,
        row.given_date || new Date().toISOString().split('T')[0],
        row.asset_type || null
      ]);
    }

    if (toInsert.length === 0) {
      return res.json({ status: 'success', inserted: 0, skipped: 0 });
    }

    await db.query(
      `INSERT INTO customer_assets 
        (customer_id, oem, asset_name, type, model_no, serial_no, license_no, 
         expiry_date, location, status, manual, oem_account_number, 
         oem_account_number_2, specs, given_date, asset_type) 
       VALUES ?`,
      [toInsert]
    );

    res.json({ status: 'success', inserted: toInsert.length, skipped: 0 });
  } catch (error) {
    console.error('Confirm asset import error:', error);
    res.status(500).json({ message: 'Server error inserting assets' });
  }
};

// @desc    Download Excel template for importing client assets
// @route   GET /api/customers/assets/template
// @access  Private/Admin
export const downloadExcelTemplate = async (req, res) => {
  try {
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('Asset Template');

    // Define column headers matching COLUMN_ALIASES mapping
    worksheet.columns = [
      { header: 'OEM', key: 'oem', width: 20 },
      { header: 'Asset Name', key: 'asset_name', width: 25 },
      { header: 'Type', key: 'type', width: 15 },
      { header: 'Model', key: 'model_no', width: 20 },
      { header: 'Serial Number', key: 'serial_no', width: 25 },
      { header: 'Licenses', key: 'license_no', width: 30 },
      { header: 'Expiry Date', key: 'expiry_date', width: 18 },
      { header: 'Location', key: 'location', width: 20 },
      { header: 'Status', key: 'status', width: 15 },
      { header: 'Manual', key: 'manual', width: 30 },
      { header: 'OEM Account 1', key: 'oem_account_number', width: 20 },
      { header: 'OEM Account 2', key: 'oem_account_number_2', width: 20 },
      { header: 'Specs & Notes', key: 'specs', width: 35 }
    ];

    // Style the header row (bold, indigo background, white text)
    const headerRow = worksheet.getRow(1);
    headerRow.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    headerRow.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF4F46E5' } // Indigo color
    };
    headerRow.alignment = { vertical: 'middle', horizontal: 'center' };
    headerRow.height = 25;

    // Add sample rows (one Hardware, one Software)
    worksheet.addRow({
      oem: 'Palo Alto Networks',
      asset_name: 'HQ-Firewall-A',
      type: 'Hardware',
      model_no: 'PA-440',
      serial_no: '021201115520',
      license_no: 'Advanced Threat Prevention, DNS Security',
      expiry_date: '2028-10-27',
      location: 'Chennai HQ',
      status: 'Active',
      manual: 'https://docs.paloaltonetworks.com',
      oem_account_number: '123456789',
      oem_account_number_2: '987654321',
      specs: 'Primary internet gateway firewall.'
    });

    worksheet.addRow({
      oem: 'Microsoft',
      asset_name: 'M365 Business Premium',
      type: 'Software',
      model_no: 'M365-BP',
      serial_no: 'MS-LIC-98765',
      license_no: '50 User Licenses',
      expiry_date: '2027-12-31',
      location: 'Global',
      status: 'Active',
      manual: 'https://admin.microsoft.com',
      oem_account_number: 'MS-ACC-001',
      oem_account_number_2: '',
      specs: 'User subscription licenses.'
    });

    // Format date column as date format in Excel
    worksheet.getColumn('expiry_date').numFmt = 'yyyy-mm-dd';

    // Set headers for download
    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    );
    res.setHeader(
      'Content-Disposition',
      'attachment; filename=client_assets_template.xlsx'
    );

    await workbook.xlsx.write(res);
    res.end();
  } catch (error) {
    console.error('Error generating template:', error);
    res.status(500).json({ message: 'Failed to generate template' });
  }
};

// @desc    Export customer assets to Excel file with standard headers
// @route   GET /api/customers/:id/assets/export
// @access  Private/Admin
export const exportCustomerAssets = async (req, res) => {
  try {
    const { id } = req.params;

    // 1. Fetch customer details
    const [customerRows] = await db.query("SELECT name FROM customers WHERE id = ?", [id]);
    if (customerRows.length === 0) {
      return res.status(404).json({ message: "Customer not found" });
    }
    const customerName = customerRows[0].name.replace(/[^a-z0-9]/gi, '_').toLowerCase();

    // 2. Fetch all customer assets
    const [assets] = await db.query(
      "SELECT * FROM customer_assets WHERE customer_id = ? ORDER BY type ASC, oem ASC", 
      [id]
    );

    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('Assets');

    // Define column headers matching standard import columns
    worksheet.columns = [
      { header: 'OEM', key: 'oem', width: 20 },
      { header: 'Asset Name', key: 'asset_name', width: 25 },
      { header: 'Type', key: 'type', width: 15 },
      { header: 'Model', key: 'model_no', width: 20 },
      { header: 'Serial Number', key: 'serial_no', width: 25 },
      { header: 'Licenses', key: 'license_no', width: 30 },
      { header: 'Expiry Date', key: 'expiry_date', width: 18 },
      { header: 'Location', key: 'location', width: 20 },
      { header: 'Status', key: 'status', width: 15 },
      { header: 'Manual', key: 'manual', width: 30 },
      { header: 'OEM Account 1', key: 'oem_account_number', width: 20 },
      { header: 'OEM Account 2', key: 'oem_account_number_2', width: 20 },
      { header: 'Specs & Notes', key: 'specs', width: 35 }
    ];

    // Style the header row (bold, indigo background, white text)
    const headerRow = worksheet.getRow(1);
    headerRow.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    headerRow.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF4F46E5' } // Indigo color
    };
    headerRow.alignment = { vertical: 'middle', horizontal: 'center' };
    headerRow.height = 25;

    // Fill data rows
    for (const asset of assets) {
      let expiryStr = '';
      if (asset.expiry_date) {
        const d = new Date(asset.expiry_date);
        if (!isNaN(d.getTime())) {
          expiryStr = d.toISOString().split('T')[0];
        }
      }
      worksheet.addRow({
        oem: asset.oem || '',
        asset_name: asset.asset_name || '',
        type: asset.type || 'Hardware',
        model_no: asset.model_no || '',
        serial_no: asset.serial_no || '',
        license_no: asset.license_no || '',
        expiry_date: expiryStr,
        location: asset.location || '',
        status: asset.status || 'Active',
        manual: asset.manual || '',
        oem_account_number: asset.oem_account_number || '',
        oem_account_number_2: asset.oem_account_number_2 || '',
        specs: asset.specs || ''
      });
    }

    // Format date column in Excel
    worksheet.getColumn('expiry_date').numFmt = 'yyyy-mm-dd';

    // Set headers for download
    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    );
    res.setHeader(
      'Content-Disposition',
      `attachment; filename=${customerName}_assets.xlsx`
    );

    await workbook.xlsx.write(res);
    res.end();
  } catch (error) {
    console.error('Error exporting customer assets:', error);
    res.status(500).json({ message: 'Failed to export customer assets' });
  }
};
