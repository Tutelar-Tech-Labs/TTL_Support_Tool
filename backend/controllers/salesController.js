
import { db } from "../config/db.js";
import fs from "fs";
import path from "path";
import { uploadFileToDrive } from "../services/googleDriveService.js";

// Helper to ensure directory exists
const ensureDir = (dir) => {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
};

export const createOpportunity = async (req, res) => {
  try {
    const {
      opportunity_name, customer_name, customer_address, customer_contact_person, customer_email,
      ttl_sales_name, ttl_contact_number, ttl_email, technical_owner,
      product, oem, oem_contact, oem_details, distributor_name, distributor_contact, distributor_contact_person, distributor_email,
      created_by,
      // Initial stage data might be passed (e.g. stage1 info)
      stage_data,
      next_item, dependency, due_date,
      next_actions,
      notes, activity,
      hold_due_date, hold_remarks, lost_remarks, won_remarks
    } = req.body;

    const connection = await db.getConnection();
    await connection.beginTransaction();

    try {
      // 1. Insert Header Info
      const firstAction = (next_actions && next_actions.length > 0) ? next_actions[0] : { next_item, dependency, due_date };

      const [result] = await connection.query(
        `INSERT INTO sales_opportunities (
          opportunity_name, customer_name, customer_address, customer_contact_person, customer_email,
          ttl_sales_name, ttl_contact_number, ttl_email, technical_owner,
          product, oem, oem_contact, oem_details, distributor_name, distributor_contact, distributor_contact_person, distributor_email,
          current_stage, stage_status, created_by, next_item, dependency, due_date,
          notes, activity, hold_due_date, hold_remarks, lost_remarks, won_remarks
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 'In Progress', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          opportunity_name, customer_name, customer_address, customer_contact_person, customer_email,
          ttl_sales_name, ttl_contact_number, ttl_email, technical_owner,
          product, oem, oem_contact, oem_details, distributor_name, distributor_contact, distributor_contact_person, distributor_email,
          created_by,
          firstAction.next_item || null,
          firstAction.dependency || null,
          firstAction.due_date === "" ? null : (firstAction.due_date || null),
          notes || null,
          activity || 'Technical',
          hold_due_date === "" ? null : (hold_due_date || null),
          hold_remarks || null,
          lost_remarks || null,
          won_remarks || null
        ]
      );

      const opportunityId = result.insertId;

      // Insert multiple next actions
      const actionsList = next_actions && next_actions.length > 0 ? next_actions : (firstAction.next_item || firstAction.dependency || firstAction.due_date ? [firstAction] : []);
      for (const act of actionsList) {
        if (act.next_item || act.dependency || act.due_date || act.remarks) {
          await connection.query(
            "INSERT INTO opportunity_next_actions (opportunity_id, next_item, dependency, due_date, remarks, completed) VALUES (?, ?, ?, ?, ?, ?)",
            [opportunityId, act.next_item || null, act.dependency || null, act.due_date === "" ? null : (act.due_date || null), act.remarks || null, act.completed ? 1 : 0]
          );
        }
      }

      // 2. Initialize Stage 1 (and potentially others, but mainly Stage 1)
      const stage1Data = stage_data?.stage1 || {};
      
      // Note: Updated columns for Stage 1
      await connection.query(
        `INSERT INTO sales_stage_1 (
          opportunity_id, decision_maker_name, influencer_name, purchase_procurement,
          mapped_product, problem_statement, meeting_date_dm, dm_name_meeting, rant_date,
          bant_budget, bant_authority, bant_need, bant_timeline,
          qual_doc_upload, tech_qual_doc_ready, deal_map_org_chart, go_no_go
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          opportunityId,
          stage1Data.decision_maker_name || '',
          stage1Data.influencer_name || '',
          stage1Data.purchase_procurement || '',
          stage1Data.mapped_product || '',
          stage1Data.problem_statement || '',
          stage1Data.meeting_date_dm || null,
          stage1Data.dm_name_meeting || '',
          stage1Data.rant_date || null,
          stage1Data.bant_budget || '',
          stage1Data.bant_authority || '',
          stage1Data.bant_need || '',
          stage1Data.bant_timeline || '',
          stage1Data.qual_doc_upload || '',
          stage1Data.tech_qual_doc_ready || 'No',
          stage1Data.deal_map_org_chart || '',
          stage1Data.go_no_go || ''
        ]
      );

      // Initialize other stages as empty rows linked to this ID
      await connection.query("INSERT INTO sales_stage_2 (opportunity_id) VALUES (?)", [opportunityId]);
      await connection.query("INSERT INTO sales_stage_3 (opportunity_id) VALUES (?)", [opportunityId]);
      await connection.query("INSERT INTO sales_stage_4 (opportunity_id) VALUES (?)", [opportunityId]);
      await connection.query("INSERT INTO sales_stage_5 (opportunity_id) VALUES (?)", [opportunityId]);
      await connection.query("INSERT INTO sales_stage_6 (opportunity_id) VALUES (?)", [opportunityId]);
      await connection.query("INSERT INTO sales_stage_7 (opportunity_id) VALUES (?)", [opportunityId]);

      await connection.commit();

      res.status(201).json({
        status: "success",
        message: "Opportunity created successfully",
        opportunityId: opportunityId
      });
    } catch (err) {
      await connection.rollback();
      throw err;
    } finally {
      connection.release();
    }

  } catch (error) {
    console.error("Create opportunity error:", error);
    res.status(500).json({ message: "Server error creating opportunity" });
  }
};

export const getOpportunities = async (req, res) => {
  try {
    // Auto-reactivate hold opportunities past due date
    try {
      await db.query(
        `UPDATE sales_opportunities 
         SET stage_status = 'In Progress' 
         WHERE stage_status = 'Hold' 
           AND hold_due_date IS NOT NULL 
           AND hold_due_date < CURDATE()`
      );
    } catch (autoErr) {
      console.error("Auto-reactivation warning:", autoErr.message);
    }

    const [opportunities] = await db.query(`
      SELECT 
        s.*,
        s1.decision_maker_name AS s1_decision_maker_name, s1.influencer_name AS s1_influencer_name, s1.purchase_procurement AS s1_purchase_procurement, s1.mapped_product AS s1_mapped_product, s1.problem_statement AS s1_problem_statement, s1.meeting_date_dm AS s1_meeting_date_dm, s1.dm_name_meeting AS s1_dm_name_meeting, s1.rant_date AS s1_rant_date, s1.bant_budget AS s1_bant_budget, s1.bant_authority AS s1_bant_authority, s1.bant_need AS s1_bant_need, s1.bant_timeline AS s1_bant_timeline, s1.qual_doc_upload AS s1_qual_doc_upload, s1.tech_qual_doc_ready AS s1_tech_qual_doc_ready, s1.deal_map_org_chart AS s1_deal_map_org_chart, s1.go_no_go AS s1_go_no_go,
        s2.tech_solution_mapping AS s2_tech_solution_mapping, s2.collect_use_cases AS s2_collect_use_cases, s2.align_oem AS s2_align_oem, s2.oem_account_manager AS s2_oem_account_manager, s2.oem_contact_email AS s2_oem_contact_email, s2.tqd_presentation_yn AS s2_tqd_presentation_yn, s2.tqd_presentation_upload AS s2_tqd_presentation_upload, s2.handoff_presales AS s2_handoff_presales, s2.cust_req_discovery AS s2_cust_req_discovery, s2.flp_yn AS s2_flp_yn, s2.flp_upload AS s2_flp_upload, s2.oem_presentation_yn AS s2_oem_presentation_yn, s2.oem_presentation_upload AS s2_oem_presentation_upload, s2.tech_success_doc AS s2_tech_success_doc, s2.poc_use_case_doc AS s2_poc_use_case_doc, s2.use_case_signoff AS s2_use_case_signoff, s2.oem_approval AS s2_oem_approval,
        s3.poc_detailed_doc_yn AS s3_poc_detailed_doc_yn, s3.poc_detailed_doc_upload AS s3_poc_detailed_doc_upload, s3.tech_solution_final_yn AS s3_tech_solution_final_yn, s3.tech_solution_final_upload AS s3_tech_solution_final_upload, s3.boq_approval_yn AS s3_boq_approval_yn, s3.boq_approval_upload AS s3_boq_approval_upload, s3.handoff_tech AS s3_handoff_tech, s3.detailed_poc_cases_upload AS s3_detailed_poc_cases_upload, s3.integration_solution_yn AS s3_integration_solution_yn, s3.integrations_upload AS s3_integrations_upload, s3.poc_kickoff_date AS s3_poc_kickoff_date, s3.poc_completion_date AS s3_poc_completion_date, s3.poc_use_case_doc_final AS s3_poc_use_case_doc_final, s3.solution_doc_upload AS s3_solution_doc_upload, s3.boq_version_yn AS s3_boq_version_yn, s3.boq_version_number AS s3_boq_version_number, s3.boq_version_upload AS s3_boq_version_upload,
        s4.commercial_closure AS s4_commercial_closure, s4.technical_sow_closure AS s4_technical_sow_closure, s4.final_po_upload AS s4_final_po_upload, s4.cust_req_doc_review_upload AS s4_cust_req_doc_review_upload, s4.budgetary_quote_upload AS s4_budgetary_quote_upload, s4.negotiated_quote_upload AS s4_negotiated_quote_upload, s4.distributor_discount_yn AS s4_distributor_discount_yn, s4.distributor_margin_percent AS s4_distributor_margin_percent, s4.final_po_payment_terms_yn AS s4_final_po_payment_terms_yn, s4.distributor_approved_quote_upload AS s4_distributor_approved_quote_upload, s4.customer_po_upload AS s4_customer_po_upload, s4.internal_finance_approval AS s4_internal_finance_approval, s4.budgetary_quote_yn AS s4_budgetary_quote_yn, s4.negotiated_quote_yn AS s4_negotiated_quote_yn, s4.customer_po_yn AS s4_customer_po_yn,
        s5.b2b_ordering AS s5_b2b_ordering, s5.product_delivery_type AS s5_product_delivery_type, s5.license_delivery_type AS s5_license_delivery_type, s5.verify_margins_yn AS s5_verify_margins_yn, s5.cross_verify_boq_yn AS s5_cross_verify_boq_yn, s5.payment_terms_negotiation AS s5_payment_terms_negotiation, s5.order_placement_date AS s5_order_placement_date, s5.weekly_delivery_updates AS s5_weekly_delivery_updates, s5.product_license_delivery_yn AS s5_product_license_delivery_yn, s5.delivery_confirmation_yn AS s5_delivery_confirmation_yn,
        s6.project_plan_tracker_upload AS s6_project_plan_tracker_upload, s6.project_completion_cert_upload AS s6_project_completion_cert_upload, s6.uat_signoff AS s6_uat_signoff, s6.project_plan_tech_align AS s6_project_plan_tech_align, s6.milestones_tracking_yn AS s6_milestones_tracking_yn, s6.milestones_timeline AS s6_milestones_timeline, s6.tech_implementation_uat_upload AS s6_tech_implementation_uat_upload, s6.admin_training AS s6_admin_training, s6.handover_signoff_doc AS s6_handover_signoff_doc, s6.uat_completion_doc_yn AS s6_uat_completion_doc_yn, s6.project_signoff AS s6_project_signoff, s6.closure_mail_yn AS s6_closure_mail_yn, s6.project_plan_tracker_yn AS s6_project_plan_tracker_yn, s6.project_completion_cert_yn AS s6_project_completion_cert_yn, s6.project_plan_tech_align_yn AS s6_project_plan_tech_align_yn, s6.tech_align_engineer_name AS s6_tech_align_engineer_name, s6.milestones_tracking_meet AS s6_milestones_tracking_meet, s6.tech_implementation_uat_yn AS s6_tech_implementation_uat_yn, s6.handover_signoff_yn AS s6_handover_signoff_yn,
        s7.invoice_submission_yn AS s7_invoice_submission_yn, s7.invoice_submission_upload AS s7_invoice_submission_upload, s7.payment_success AS s7_payment_success, s7.finance_confirmation AS s7_finance_confirmation, s7.submit_project_doc_finance AS s7_submit_project_doc_finance, s7.project_signoff_approval AS s7_project_signoff_approval, s7.invoice_submission_followup AS s7_invoice_submission_followup, s7.payment_confirmation_finance AS s7_payment_confirmation_finance, s7.thanks_mail_closure AS s7_thanks_mail_closure, s7.recognition_internal_mail AS s7_recognition_internal_mail
      FROM sales_opportunities s
      LEFT JOIN sales_stage_1 s1 ON s.id = s1.opportunity_id
      LEFT JOIN sales_stage_2 s2 ON s.id = s2.opportunity_id
      LEFT JOIN sales_stage_3 s3 ON s.id = s3.opportunity_id
      LEFT JOIN sales_stage_4 s4 ON s.id = s4.opportunity_id
      LEFT JOIN sales_stage_5 s5 ON s.id = s5.opportunity_id
      LEFT JOIN sales_stage_6 s6 ON s.id = s6.opportunity_id
      LEFT JOIN sales_stage_7 s7 ON s.id = s7.opportunity_id
      ORDER BY s.created_at DESC
    `);
    res.json(opportunities);
  } catch (error) {
    console.error("Get opportunities error:", error);
    res.status(500).json({ message: "Server error fetching opportunities" });
  }
};

export const getOpportunityById = async (req, res) => {
  try {
    const { id } = req.params;

    // Auto-reactivate if hold due date passed
    try {
      await db.query(
        `UPDATE sales_opportunities 
         SET stage_status = 'In Progress' 
         WHERE id = ? 
           AND stage_status = 'Hold' 
           AND hold_due_date IS NOT NULL 
           AND hold_due_date < CURDATE()`,
        [id]
      );
    } catch (autoErr) {
      console.error("Auto-reactivation warning for single opportunity:", autoErr.message);
    }
    
    // 1. Fetch Header
    const [opportunities] = await db.query("SELECT * FROM sales_opportunities WHERE id = ?", [id]);
    if (opportunities.length === 0) {
      return res.status(404).json({ message: "Opportunity not found" });
    }
    const opportunity = opportunities[0];

    // Fetch multiple next actions
    const [nextActions] = await db.query(
      "SELECT id, next_item, dependency, due_date, remarks, completed FROM opportunity_next_actions WHERE opportunity_id = ? ORDER BY id ASC",
      [id]
    );
    opportunity.next_actions = nextActions;

    // 2. Fetch Stage Data
    const [stage1] = await db.query("SELECT * FROM sales_stage_1 WHERE opportunity_id = ?", [id]);
    const [stage2] = await db.query("SELECT * FROM sales_stage_2 WHERE opportunity_id = ?", [id]);
    const [stage3] = await db.query("SELECT * FROM sales_stage_3 WHERE opportunity_id = ?", [id]);
    const [stage4] = await db.query("SELECT * FROM sales_stage_4 WHERE opportunity_id = ?", [id]);
    const [stage5] = await db.query("SELECT * FROM sales_stage_5 WHERE opportunity_id = ?", [id]);
    const [stage6] = await db.query("SELECT * FROM sales_stage_6 WHERE opportunity_id = ?", [id]);
    const [stage7] = await db.query("SELECT * FROM sales_stage_7 WHERE opportunity_id = ?", [id]);

    // 3. Reconstruct 'stage_data' object for frontend compatibility
    opportunity.stage_data = {
      stage1: stage1[0] || {},
      stage2: stage2[0] || {},
      stage3: stage3[0] || {},
      stage4: stage4[0] || {},
      stage5: stage5[0] || {},
      stage6: stage6[0] || {},
      stage7: stage7[0] || {}
    };

    res.json(opportunity);
  } catch (error) {
    console.error("Get opportunity error:", error);
    res.status(500).json({ message: "Server error fetching opportunity" });
  }
};

export const updateOpportunity = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      current_stage, stage_status, stage_data,
      // Header fields
      opportunity_name, customer_name, customer_address, customer_contact_person, customer_email,
      ttl_sales_name, ttl_contact_number, ttl_email, technical_owner,
      product, oem, oem_contact, oem_details, distributor_name, distributor_contact, distributor_contact_person, distributor_email,
      next_item, dependency, due_date,
      next_actions,
      notes, activity,
      hold_due_date, hold_remarks, lost_remarks, won_remarks
    } = req.body;

    const connection = await db.getConnection();
    await connection.beginTransaction();

    try {
      // 1. Update Header Info
      let updates = [];
      let params = [];

      const headerFields = {
        opportunity_name, customer_name, customer_address, customer_contact_person, customer_email,
        ttl_sales_name, ttl_contact_number, ttl_email, technical_owner,
        product, oem, oem_contact, oem_details, distributor_name, distributor_contact, distributor_contact_person, distributor_email,
        current_stage, stage_status,
        notes, activity,
        hold_due_date: hold_due_date !== undefined ? (hold_due_date === "" ? null : hold_due_date) : undefined,
        hold_remarks: hold_remarks !== undefined ? (hold_remarks === "" ? null : hold_remarks) : undefined,
        lost_remarks: lost_remarks !== undefined ? (lost_remarks === "" ? null : lost_remarks) : undefined,
        won_remarks: won_remarks !== undefined ? (won_remarks === "" ? null : won_remarks) : undefined
      };

      for (const [key, value] of Object.entries(headerFields)) {
        if (value !== undefined) {
          updates.push(`${key} = ?`);
          params.push(value);
        }
      }

      if (updates.length > 0) {
        params.push(id);
        await connection.query(`UPDATE sales_opportunities SET ${updates.join(", ")} WHERE id = ?`, params);
      }

      // Sync multiple next actions (update in place so existing row IDs survive —
      // MOM records in customer management link to these IDs directly)
      if (next_actions) {
        const [existingRows] = await connection.query(
          "SELECT id FROM opportunity_next_actions WHERE opportunity_id = ?",
          [id]
        );
        const existingIds = new Set(existingRows.map(r => r.id));
        const keptIds = new Set();

        for (const act of next_actions) {
          if (!(act.next_item || act.dependency || act.due_date || act.remarks)) continue;
          const dueDate = act.due_date === "" ? null : (act.due_date || null);
          const completed = act.completed ? 1 : 0;
          if (act.id && existingIds.has(act.id)) {
            await connection.query(
              "UPDATE opportunity_next_actions SET next_item = ?, dependency = ?, due_date = ?, remarks = ?, completed = ? WHERE id = ?",
              [act.next_item || null, act.dependency || null, dueDate, act.remarks || null, completed, act.id]
            );
            keptIds.add(act.id);
          } else {
            const [inserted] = await connection.query(
              "INSERT INTO opportunity_next_actions (opportunity_id, next_item, dependency, due_date, remarks, completed) VALUES (?, ?, ?, ?, ?, ?)",
              [id, act.next_item || null, act.dependency || null, dueDate, act.remarks || null, completed]
            );
            keptIds.add(inserted.insertId);
          }
        }

        const removedIds = [...existingIds].filter(rowId => !keptIds.has(rowId));
        if (removedIds.length > 0) {
          await connection.query(
            "DELETE FROM opportunity_next_actions WHERE id IN (?)",
            [removedIds]
          );
          // Meetings that pointed at a deleted next step lose that link
          await connection.query(
            "UPDATE customer_moms SET next_action_id = NULL WHERE next_action_id IN (?)",
            [removedIds]
          );
        }

        // Mirror the first still-pending (non-completed) action onto the header
        // columns so dashboard listings that only read sales_opportunities
        // automatically drop actions once they're marked complete.
        const [[pendingAction]] = await connection.query(
          "SELECT next_item, dependency, due_date FROM opportunity_next_actions WHERE opportunity_id = ? AND completed = 0 ORDER BY id ASC LIMIT 1",
          [id]
        );
        await connection.query(
          "UPDATE sales_opportunities SET next_item = ?, dependency = ?, due_date = ? WHERE id = ?",
          [pendingAction?.next_item || null, pendingAction?.dependency || null, pendingAction?.due_date || null, id]
        );
      } else if (next_item !== undefined || dependency !== undefined || due_date !== undefined) {
        // Fallback for callers that only pass the single header-level fields
        await connection.query(
          "UPDATE sales_opportunities SET next_item = ?, dependency = ?, due_date = ? WHERE id = ?",
          [next_item === "" ? null : (next_item || null), dependency === "" ? null : (dependency || null), due_date === "" ? null : (due_date || null), id]
        );
      }

      // 2. Update Stage Tables (if stage_data is provided)
      if (stage_data) {
        
        const updateStageTable = async (table, stageNum, allowedFields) => {
          if (stage_data[`stage${stageNum}`]) {
            const sData = stage_data[`stage${stageNum}`];
            const sUpdates = [];
            const sParams = [];
            
            // Known date columns that must be NULL if empty string
            const dateColumns = [
                'meeting_date_dm', 'rant_date', 'poc_kickoff_date', 'poc_completion_date', 
                'order_placement_date', 'milestones_timeline', 'invoice_submission_followup',
                'milestones_tracking_meet'
            ];
            
            // Known ENUM columns that might fail with empty string (Stage 2+)
            const enumColumns = [
                // Stage 2
                'tqd_presentation_yn', 'oem_presentation_yn', 'flp_yn', 'handoff_presales', 
                'tech_solution_mapping', 'collect_use_cases', 'tech_success_doc', 'use_case_signoff', 
                'oem_approval',
                // Stage 3
                'poc_detailed_doc_yn', 'tech_solution_final_yn', 'boq_approval_yn', 'handoff_tech', 
                'integration_solution_yn', 'boq_version_yn',
                // Stage 4
                'commercial_closure', 'technical_sow_closure', 'distributor_discount_yn',
                'final_po_payment_terms_yn', 'internal_finance_approval',
                // Stage 5
                'b2b_ordering', 'product_delivery_type', 'verify_margins_yn', 'cross_verify_boq_yn', 
                'payment_terms_negotiation', 'product_license_delivery_yn', 'delivery_confirmation_yn',
                // Stage 6
                'uat_signoff', 'project_plan_tech_align', 'milestones_tracking_yn',
                'admin_training', 'uat_completion_doc_yn', 'project_signoff', 'closure_mail_yn',
                // Stage 7
                'invoice_submission_yn', 'payment_success', 'finance_confirmation', 'submit_project_doc_finance',
                'project_signoff_approval', 'payment_confirmation_finance', 'thanks_mail_closure', 'recognition_internal_mail'
            ];

            for (const key of allowedFields) {
              if (sData[key] !== undefined) {
                let value = sData[key];
                
                // Fix: Convert empty string to NULL for date columns and ENUM columns
                if ((dateColumns.includes(key) || enumColumns.includes(key)) && value === "") {
                    value = null;
                }

                // Fix: Convert ISO date string to MySQL format for date columns
                if (dateColumns.includes(key) && value && typeof value === 'string' && value.includes('T')) {
                    value = value.slice(0, 19).replace('T', ' ');
                }

                sUpdates.push(`${key} = ?`);
                sParams.push(value);
              }
            }
            
            if (sUpdates.length > 0) {
              sParams.push(id);
              await connection.query(`UPDATE ${table} SET ${sUpdates.join(", ")} WHERE opportunity_id = ?`, sParams);
            }
          }
        };

        // Allowed fields per stage based on updated schema
        const stage1Fields = [
          'decision_maker_name', 'influencer_name', 'purchase_procurement', 'mapped_product',
          'problem_statement', 'meeting_date_dm', 'dm_name_meeting', 'rant_date',
          'bant_budget', 'bant_authority', 'bant_need', 'bant_timeline',
          'qual_doc_upload', 'tech_qual_doc_ready', 'deal_map_org_chart', 'go_no_go'
        ];
        await updateStageTable('sales_stage_1', 1, stage1Fields);

        const stage2Fields = [
          'tech_solution_mapping', 'collect_use_cases', 'align_oem', 'oem_account_manager', 
          'oem_contact_email', 'tqd_presentation_yn', 'tqd_presentation_upload', 'handoff_presales', 
          'cust_req_discovery', 'flp_yn', 'flp_upload', 'oem_presentation_yn', 'oem_presentation_upload', 
          'tech_success_doc', 'poc_use_case_doc', 'use_case_signoff', 'oem_approval'
        ];
        await updateStageTable('sales_stage_2', 2, stage2Fields);

        const stage3Fields = [
          'poc_detailed_doc_yn', 'poc_detailed_doc_upload', 'tech_solution_final_yn', 'tech_solution_final_upload', 
          'boq_approval_yn', 'boq_approval_upload', 'handoff_tech', 'detailed_poc_cases_upload', 
          'integration_solution_yn', 'integrations_upload', 'poc_kickoff_date', 'poc_completion_date', 
          'poc_use_case_doc_final', 'solution_doc_upload', 'boq_version_yn', 'boq_version_number', 'boq_version_upload'
        ];
        await updateStageTable('sales_stage_3', 3, stage3Fields);

        const stage4Fields = [
          'commercial_closure', 'technical_sow_closure', 'final_po_upload', 'cust_req_doc_review_upload',
          'budgetary_quote_upload', 'negotiated_quote_upload', 'distributor_discount_yn', 'distributor_margin_percent',
          'final_po_payment_terms_yn', 'distributor_approved_quote_upload', 'customer_po_upload', 'internal_finance_approval',
          'budgetary_quote_yn', 'negotiated_quote_yn', 'customer_po_yn'
        ];
        await updateStageTable('sales_stage_4', 4, stage4Fields);

        const stage5Fields = [
          'b2b_ordering', 'product_delivery_type', 'license_delivery_type', 'verify_margins_yn',
          'cross_verify_boq_yn', 'payment_terms_negotiation', 'order_placement_date', 'weekly_delivery_updates',
          'product_license_delivery_yn', 'delivery_confirmation_yn'
        ];
        await updateStageTable('sales_stage_5', 5, stage5Fields);

        const stage6Fields = [
          'project_plan_tracker_upload', 'project_completion_cert_upload', 'uat_signoff', 'project_plan_tech_align',
          'milestones_tracking_yn', 'milestones_timeline', 'tech_implementation_uat_upload', 'admin_training',
          'handover_signoff_doc', 'uat_completion_doc_yn', 'project_signoff', 'closure_mail_yn',
          'project_plan_tracker_yn', 'project_completion_cert_yn', 'project_plan_tech_align_yn',
          'tech_align_engineer_name', 'milestones_tracking_meet', 'tech_implementation_uat_yn', 'handover_signoff_yn'
        ];
        await updateStageTable('sales_stage_6', 6, stage6Fields);

        const stage7Fields = [
          'invoice_submission_yn', 'invoice_submission_upload', 'payment_success', 'finance_confirmation', 
          'submit_project_doc_finance', 'project_signoff_approval', 'invoice_submission_followup', 
          'payment_confirmation_finance', 'thanks_mail_closure', 'recognition_internal_mail'
        ];
        await updateStageTable('sales_stage_7', 7, stage7Fields);
      }

      await connection.commit();
      res.json({ message: "Opportunity updated successfully" });

    } catch (err) {
      await connection.rollback();
      throw err;
    } finally {
      connection.release();
    }

  } catch (error) {
    console.error("Update opportunity error:", error);
    // Log detailed error for debugging
    if (error.sqlMessage) {
        console.error("SQL Message:", error.sqlMessage);
        console.error("SQL:", error.sql);
    }
    res.status(500).json({ message: "Server error updating opportunity", error: error.message });
  }
};

export const uploadSalesDocument = async (req, res) => {
  try {
    const { id } = req.params;
    const { docType, customName } = req.body; 

    if (!req.file) {
      return res.status(400).json({ message: "No file uploaded" });
    }

    let finalFileName = req.file.originalname;
    if (customName) {
      const ext = path.extname(req.file.originalname);
      // Ensure customName doesn't already have the extension
      finalFileName = customName.endsWith(ext) ? customName : `${customName}${ext}`;
    }

    console.log(`Uploading file for Opportunity ${id}: ${finalFileName}`);

    // Use specific Sales folder from env or fallback to provided ID
    const salesFolderId = process.env.GOOGLE_DRIVE_FOLDER_ID_SALES || '1TK_F4T9GhbqU3HoT_r4BI1gXFFsbpeVo';
    console.log(`Sales Upload: Using folder ID: ${salesFolderId}`);
    
    if (!salesFolderId) {
       console.warn("GOOGLE_DRIVE_FOLDER_ID_SALES not set in .env. Files might end up in root or default folder.");
    }

    const result = await uploadFileToDrive(
      req.file.path,
      finalFileName,
      req.file.mimetype,
      salesFolderId
    );

    // Clean up local temp file
    if (fs.existsSync(req.file.path)) {
      fs.unlinkSync(req.file.path);
    }

    if (result.success) {
      res.json({
        message: "File uploaded successfully to Google Drive",
        filePath: result.webViewLink, // Store the link in the DB
        fileName: finalFileName, // Return actual filename
        fileId: result.fileId
      });
    } else {
      console.error("Drive upload failed:", result.error);
      res.status(500).json({ message: `Drive upload failed: ${result.error}` });
    }
  } catch (error) {
    console.error("Upload error:", error);
    res.status(500).json({ message: "Server error uploading file" });
  }
};

export const deleteOpportunity = async (req, res) => {
  try {
    const { id } = req.params;
    const [result] = await db.query("DELETE FROM sales_opportunities WHERE id = ?", [id]);
    
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: "Opportunity not found" });
    }
    
    res.json({ message: "Opportunity deleted successfully" });
  } catch (error) {
    console.error("Delete opportunity error:", error);
    res.status(500).json({ message: "Server error deleting opportunity" });
  }
};

// ─── Sales Activity Log ───────────────────────────────────────────────────────

// @desc    Get all activity log entries for a given opportunity (+ customer contacts for dropdown)
// @route   GET /api/sales/:id/activity-log
export const getActivityLog = async (req, res) => {
  try {
    const { id } = req.params;

    // Fetch log entries joined with user names
    const [logs] = await db.query(
      `SELECT l.*,
              se.name AS sales_engineer_name,
              te.name AS technical_engineer_name
       FROM sales_activity_log l
       LEFT JOIN users se ON se.id = l.sales_engineer_id
       LEFT JOIN users te ON te.id = l.technical_engineer_id
       WHERE l.opportunity_id = ?
       ORDER BY l.activity_date DESC, l.id DESC`,
      [id]
    );

    // Fetch customer contacts for the dropdown (via opportunity's customer_name → customers → customer_contacts)
    const [oppRows] = await db.query(
      "SELECT customer_name FROM sales_opportunities WHERE id = ?",
      [id]
    );
    let contacts = [];
    if (oppRows.length > 0) {
      const custName = oppRows[0].customer_name;
      const [custRows] = await db.query(
        "SELECT id FROM customers WHERE name = ? LIMIT 1",
        [custName]
      );
      if (custRows.length > 0) {
        const [cc] = await db.query(
          "SELECT id, contact_name, designation, phone, email FROM customer_contacts WHERE customer_id = ? ORDER BY is_primary DESC, contact_name ASC",
          [custRows[0].id]
        );
        contacts = cc;
      }
    }

    res.json({ logs, contacts });
  } catch (error) {
    console.error("Get activity log error:", error);
    res.status(500).json({ message: "Server error fetching activity log" });
  }
};

// @desc    Add a new activity log entry
// @route   POST /api/sales/:id/activity-log
export const addActivityLog = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      activity_date, sales_engineer_id, technical_engineer_id,
      customer_person, notes, stage, activity
    } = req.body;

    if (!activity_date) {
      return res.status(400).json({ message: "activity_date is required" });
    }

    const [result] = await db.query(
      `INSERT INTO sales_activity_log
        (opportunity_id, activity_date, sales_engineer_id, technical_engineer_id,
         customer_person, notes, stage, activity, created_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        activity_date,
        sales_engineer_id || null,
        technical_engineer_id || null,
        customer_person || null,
        notes || null,
        stage || null,
        activity || null,
        req.user?.id || null
      ]
    );

    const [rows] = await db.query(
      `SELECT l.*, se.name AS sales_engineer_name, te.name AS technical_engineer_name
       FROM sales_activity_log l
       LEFT JOIN users se ON se.id = l.sales_engineer_id
       LEFT JOIN users te ON te.id = l.technical_engineer_id
       WHERE l.id = ?`,
      [result.insertId]
    );

    res.status(201).json({ message: "Activity log entry added", log: rows[0] });
  } catch (error) {
    console.error("Add activity log error:", error);
    res.status(500).json({ message: "Server error adding activity log entry" });
  }
};

// @desc    Update an activity log entry
// @route   PUT /api/sales/:id/activity-log/:logId
export const updateActivityLog = async (req, res) => {
  try {
    const { id, logId } = req.params;
    const {
      activity_date, sales_engineer_id, technical_engineer_id,
      customer_person, notes, stage, activity
    } = req.body;

    const [result] = await db.query(
      `UPDATE sales_activity_log
       SET activity_date = ?, sales_engineer_id = ?, technical_engineer_id = ?,
           customer_person = ?, notes = ?, stage = ?, activity = ?
       WHERE id = ? AND opportunity_id = ?`,
      [
        activity_date,
        sales_engineer_id || null,
        technical_engineer_id || null,
        customer_person || null,
        notes || null,
        stage || null,
        activity || null,
        logId,
        id
      ]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: "Log entry not found" });
    }

    const [rows] = await db.query(
      `SELECT l.*, se.name AS sales_engineer_name, te.name AS technical_engineer_name
       FROM sales_activity_log l
       LEFT JOIN users se ON se.id = l.sales_engineer_id
       LEFT JOIN users te ON te.id = l.technical_engineer_id
       WHERE l.id = ?`,
      [logId]
    );

    res.json({ message: "Activity log entry updated", log: rows[0] });
  } catch (error) {
    console.error("Update activity log error:", error);
    res.status(500).json({ message: "Server error updating activity log entry" });
  }
};

// @desc    Delete an activity log entry
// @route   DELETE /api/sales/:id/activity-log/:logId
export const deleteActivityLog = async (req, res) => {
  try {
    const { id, logId } = req.params;
    const [result] = await db.query(
      "DELETE FROM sales_activity_log WHERE id = ? AND opportunity_id = ?",
      [logId, id]
    );
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: "Log entry not found" });
    }
    res.json({ message: "Activity log entry deleted" });
  } catch (error) {
    console.error("Delete activity log error:", error);
    res.status(500).json({ message: "Server error deleting activity log entry" });
  }
};

