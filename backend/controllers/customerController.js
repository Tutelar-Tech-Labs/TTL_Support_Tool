import { db } from "../config/db.js";
import Worklog from "../models/mongo/Worklog.js";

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
        "SELECT id, next_item, dependency, due_date FROM opportunity_next_actions WHERE opportunity_id = ? ORDER BY id ASC",
        [opp.id]
      );
      opp.next_actions = actions;
    }

    // Fetch employee utilization from MongoDB Worklogs
    let employeeUtilization = [];
    try {
      const today = new Date();
      const startOfMonthStr = new Date(today.getFullYear(), today.getMonth(), 1).toISOString().split('T')[0];
      const endOfMonthStr = new Date(today.getFullYear(), today.getMonth() + 1, 0).toISOString().split('T')[0];
      
      const logs = await Worklog.find({
        customerName: customer.name
      }).populate('userId', 'fullName');

      const userMap = {};
      logs.forEach(log => {
        const userId = log.userId?._id?.toString() || 'unknown';
        const userName = log.userId?.fullName || 'Unknown Engineer';
        if (!userMap[userId]) {
          userMap[userId] = {
            engineer: userName,
            hoursThisMonth: 0,
            lastActivity: null
          };
        }
        
        if (log.date >= startOfMonthStr && log.date <= endOfMonthStr) {
          userMap[userId].hoursThisMonth += (log.durationMinutes || 0) / 60;
        }
        
        if (!userMap[userId].lastActivity || log.date > userMap[userId].lastActivity) {
          userMap[userId].lastActivity = log.date;
        }
      });
      
      employeeUtilization = Object.values(userMap);
    } catch (mongoErr) {
      console.error("Error fetching employee utilization from MongoDB:", mongoErr);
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
    const { meeting_title, meeting_date, participants, discussion, ai_summary, internal_notes, actionItems } = req.body;

    await connection.beginTransaction();

    const [momResult] = await connection.query(
      "INSERT INTO customer_moms (customer_id, meeting_title, meeting_date, participants, discussion, ai_summary, internal_notes) VALUES (?, ?, ?, ?, ?, ?, ?)",
      [id, meeting_title, parseDateOnly(meeting_date), participants || null, discussion || null, ai_summary || null, internal_notes || null]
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
    const { meeting_title, meeting_date, participants, discussion, ai_summary, internal_notes } = req.body;
    await db.query(
      `UPDATE customer_moms 
       SET meeting_title = ?, meeting_date = ?, participants = ?, discussion = ?, ai_summary = ?, internal_notes = ? 
       WHERE id = ? AND customer_id = ?`,
      [
        meeting_title,
        parseDateOnly(meeting_date),
        participants || null,
        discussion || null,
        ai_summary || null,
        internal_notes || null,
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
