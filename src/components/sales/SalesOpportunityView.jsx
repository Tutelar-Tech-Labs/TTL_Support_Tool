
import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import toast from 'react-hot-toast';
import EngineerLayout from "../common/EngineerLayout";
import { Save, Upload, CheckCircle, AlertCircle, Lock, ChevronRight, Calendar, FileText, Clock, ArrowLeft } from "lucide-react";
import { isSuperAdmin } from "../../utils/superAdmin";

const STAGE_KEYS = {
  stage1: [
    'decision_maker_name', 'influencer_name', 'purchase_procurement',
    'mapped_product', 'problem_statement', 'meeting_date_dm',
    'dm_name_meeting', 'rant_date', 'qual_doc_upload',
    'tech_qual_doc_ready', 'deal_map_org_chart', 'go_no_go'
  ],
  stage2: [
    'tech_solution_mapping', 'collect_use_cases', 'align_oem',
    'oem_account_manager', 'oem_contact_email', 'tqd_presentation_yn',
    'tqd_presentation_upload', 'handoff_presales', 'cust_req_discovery',
    'flp_yn', 'flp_upload', 'oem_presentation_yn',
    'oem_presentation_upload', 'tech_success_doc', 'poc_use_case_doc',
    'use_case_signoff', 'oem_approval'
  ],
  stage3: [
    'poc_detailed_doc_yn', 'poc_detailed_doc_upload', 'tech_solution_final_yn',
    'tech_solution_final_upload', 'boq_approval_yn', 'boq_approval_upload',
    'handoff_tech', 'detailed_poc_cases_upload', 'integration_solution_yn',
    'integrations_upload', 'poc_kickoff_date', 'poc_completion_date',
    'poc_use_case_doc_final', 'solution_doc_upload', 'boq_version_yn',
    'boq_version_number', 'boq_version_upload'
  ],
  stage4: [
    'commercial_closure', 'technical_sow_closure', 'final_po_upload',
    'cust_req_doc_review_upload', 'budgetary_quote_yn', 'budgetary_quote_upload',
    'negotiated_quote_yn', 'negotiated_quote_upload', 'distributor_discount_yn',
    'distributor_margin_percent', 'final_po_payment_terms_yn',
    'distributor_approved_quote_upload', 'customer_po_yn', 'customer_po_upload',
    'internal_finance_approval'
  ],
  stage5: [
    'b2b_ordering', 'product_delivery_type', 'license_delivery_type',
    'verify_margins_yn', 'cross_verify_boq_yn', 'payment_terms_negotiation',
    'order_placement_date', 'weekly_delivery_updates', 'product_license_delivery_yn',
    'delivery_confirmation_yn'
  ],
  stage6: [
    'project_plan_tracker_yn', 'project_plan_tracker_upload',
    'project_completion_cert_yn', 'project_completion_cert_upload',
    'uat_signoff', 'project_plan_tech_align_yn', 'tech_align_engineer_name',
    'milestones_tracking_meet', 'milestones_timeline', 'tech_implementation_uat_yn',
    'tech_implementation_uat_upload', 'admin_training', 'handover_signoff_yn',
    'handover_signoff_doc', 'uat_completion_doc_yn', 'project_signoff',
    'closure_mail_yn'
  ],
  stage7: [
    'invoice_submission_yn', 'invoice_submission_upload', 'payment_success',
    'finance_confirmation', 'submit_project_doc_finance', 'project_signoff_approval',
    'invoice_submission_followup', 'payment_confirmation_finance',
    'thanks_mail_closure', 'recognition_internal_mail'
  ]
};

export default function SalesOpportunityView() {
  const { id } = useParams();
  const navigate = useNavigate();
  const isEditMode = !!id;
  
  // Dynamic API URL handling for local network access
  const API_URL = import.meta.env.VITE_API_URL || `http://${window.location.hostname}:5000`;

  const [loading, setLoading] = useState(false);
  const [activeStage, setActiveStage] = useState(() => {
    const stageParam = new URLSearchParams(window.location.search).get('stage');
    return stageParam ? parseInt(stageParam) : 1;
  });
  const [maxStage, setMaxStage] = useState(7); // All stages unlocked by default
  const [approvalStatus, setApprovalStatus] = useState(null); // 'Pending', 'Approved', 'Rejected', null
  const [customers, setCustomers] = useState([]);
  const [users, setUsers] = useState([]);

  const userEmail = localStorage.getItem("userEmail");
  const isSuperAdminUser = isSuperAdmin(userEmail);
  
  // Header State
  const [header, setHeader] = useState({
    opportunity_name: '', customer_name: '', customer_address: '',
    customer_contact_person: '', customer_email: '',
    ttl_sales_name: '', ttl_contact_number: '', ttl_email: '',
    technical_owner: '', product: '', oem: '', oem_contact: '', oem_details: '',
    distributor_name: '', distributor_contact: '', distributor_email: '', distributor_contact_person: '',
    next_item: '', dependency: '', due_date: '',
    next_actions: [{ next_item: '', dependency: '', due_date: '' }]
  });

  // Stage Data State (JSON structure)
  const [stageData, setStageData] = useState({
    stage1: {
      decision_maker_name: '', influencer_name: '', purchase_procurement: '',
      mapped_product: '', problem_statement: '', 
      meeting_date_dm: '', dm_name_meeting: '', rant_date: '',
      qual_doc_upload: '', tech_qual_doc_ready: 'No', deal_map_org_chart: '',
      go_no_go: 'No'
    },
    stage2: {
      tech_solution_mapping: 'No', collect_use_cases: 'No',
      align_oem: '', oem_account_manager: '', oem_contact_email: '',
      tqd_presentation_yn: 'No', tqd_presentation_upload: '',
      handoff_presales: 'No',
      cust_req_discovery: '', 
      flp_yn: 'No', flp_upload: '', 
      oem_presentation_yn: 'No', oem_presentation_upload: '',
      tech_success_doc: 'No', poc_use_case_doc: '', use_case_signoff: 'No',
      oem_approval: 'No'
    },
    stage3: {
      poc_detailed_doc_yn: 'No', poc_detailed_doc_upload: '',
      tech_solution_final_yn: 'No', tech_solution_final_upload: '',
      boq_approval_yn: 'No', boq_approval_upload: '',
      handoff_tech: 'No', detailed_poc_cases_upload: '', 
      integration_solution_yn: 'No', integrations_upload: '',
      poc_kickoff_date: '', poc_completion_date: '',
      poc_use_case_doc_final: '', solution_doc_upload: '', 
      boq_version_yn: 'No', boq_version_number: '', boq_version_upload: ''
    },
    stage4: {
      commercial_closure: 'No', technical_sow_closure: 'No',
      final_po_upload: '', cust_req_doc_review_upload: '',
      budgetary_quote_yn: 'No', budgetary_quote_upload: '',
      negotiated_quote_yn: 'No', negotiated_quote_upload: '',
      distributor_discount_yn: 'No', distributor_margin_percent: '',
      final_po_payment_terms_yn: 'No', distributor_approved_quote_upload: '',
      customer_po_yn: 'No', customer_po_upload: '', internal_finance_approval: 'No'
    },
    stage5: {
      b2b_ordering: 'No', product_delivery_type: 'No',
      license_delivery_type: '', verify_margins_yn: 'No',
      cross_verify_boq_yn: 'No', payment_terms_negotiation: 'No',
      order_placement_date: '', weekly_delivery_updates: '',
      product_license_delivery_yn: 'No', delivery_confirmation_yn: 'No'
    },
    stage6: {
      project_plan_tracker_yn: 'No', project_plan_tracker_upload: '',
      project_completion_cert_yn: 'No', project_completion_cert_upload: '',
      uat_signoff: 'No', 
      project_plan_tech_align_yn: 'No', tech_align_engineer_name: '',
      milestones_tracking_meet: '', milestones_timeline: '',
      tech_implementation_uat_yn: 'No', tech_implementation_uat_upload: '', 
      admin_training: 'No',
      handover_signoff_yn: 'No', handover_signoff_doc: '', 
      uat_completion_doc_yn: 'No',
      project_signoff: 'No', closure_mail_yn: 'No'
    },
    stage7: {
      invoice_submission_yn: 'No', invoice_submission_upload: '', 
      payment_success: 'No',
      finance_confirmation: 'No', submit_project_doc_finance: 'No',
      project_signoff_approval: 'No', invoice_submission_followup: '',
      payment_confirmation_finance: 'No', thanks_mail_closure: 'No',
      recognition_internal_mail: 'No'
    }
  });

  const [stageStatus, setStageStatus] = useState('In Progress');

  const getStagePercentage = (stageNum) => {
    const stageKey = `stage${stageNum}`;
    const keys = STAGE_KEYS[stageKey];
    if (!keys || keys.length === 0) return 0;
    
    const data = stageData[stageKey];
    if (!data) return 0;
    
    let completedCount = 0;
    keys.forEach(key => {
      const val = data[key];
      if (val !== null && val !== undefined && val !== '' && val !== 'No') {
        completedCount++;
      }
    });
    return Math.round((completedCount / keys.length) * 100);
  };

  useEffect(() => {
    if (isEditMode) {
      fetchOpportunity();
    }
  }, [id]);

  useEffect(() => {
    const fetchCustomersAndUsers = async () => {
      try {
        const token = localStorage.getItem("token");
        
        // Fetch Customers
        const resCust = await fetch(`${API_URL}/api/customers`, {
          headers: {
            "Authorization": `Bearer ${token}`
          }
        });
        const dataCust = await resCust.json();
        setCustomers(dataCust || []);

        // Fetch Users (Employees)
        const resUsers = await fetch(`${API_URL}/api/auth/users`, {
          headers: {
            "Authorization": `Bearer ${token}`
          }
        });
        const dataUsers = await resUsers.json();
        setUsers(dataUsers || []);
      } catch (err) {
        console.error("Error fetching data for sales view:", err);
      }
    };
    fetchCustomersAndUsers();
  }, []);

  // Polling for Approval Status
  useEffect(() => {
    let interval;
    if (approvalStatus === 'Pending' && id) {
      interval = setInterval(async () => {
        try {
           const res = await fetch(`${API_URL}/api/sales-approvals/status/${id}`);
           const data = await res.json();
           
           if (data.status && data.status !== 'Pending') {
              setApprovalStatus(data.status);
              if (data.status === 'Approved') {
                 toast.success("Sales Approval Granted!");
                 setStageData(prev => ({
                    ...prev,
                    stage1: { ...prev.stage1, go_no_go: 'Yes' }
                 }));
              } else if (data.status === 'Rejected') {
                 toast.error("Sales Approval Rejected");
              }
           }
        } catch (e) {
           console.error("Polling error", e);
        }
      }, 3000); // Check every 3 seconds
    }
    return () => clearInterval(interval);
  }, [approvalStatus, id]);

  const fetchOpportunity = async () => {
    try {
      setLoading(true);
      const res = await fetch(`${API_URL}/api/sales/${id}`);
      const data = await res.json();
      
      // Populate Header
      setHeader({
        ...header, // Keep defaults and overwrite
        opportunity_name: data.opportunity_name,
        customer_name: data.customer_name,
        customer_address: data.customer_address,
        customer_contact_person: data.customer_contact_person,
        customer_email: data.customer_email,
        ttl_sales_name: data.ttl_sales_name,
        ttl_contact_number: data.ttl_contact_number,
        ttl_email: data.ttl_email,
        technical_owner: data.technical_owner,
        product: data.product,
        oem: data.oem,
        oem_contact: data.oem_contact,
        oem_details: data.oem_details,
        distributor_name: data.distributor_name,
        distributor_contact: data.distributor_contact,
        distributor_email: data.distributor_email,
        distributor_contact_person: data.distributor_contact_person || '',
        next_item: data.next_item || '',
        dependency: data.dependency || '',
        due_date: data.due_date ? data.due_date.split('T')[0] : '',
        next_actions: data.next_actions && data.next_actions.length > 0
          ? data.next_actions.map(act => ({
              next_item: act.next_item || '',
              dependency: act.dependency || '',
              due_date: act.due_date ? act.due_date.split('T')[0] : ''
            }))
          : [{ next_item: '', dependency: '', due_date: '' }]
      });

      // Populate Stages safely to avoid null/undefined
      if (data.stage_data) {
        setStageData(prev => {
           const newData = { ...prev };
           Object.keys(prev).forEach(stageKey => {
              if (data.stage_data[stageKey]) {
                 newData[stageKey] = { ...prev[stageKey], ...data.stage_data[stageKey] };
                 // Ensure no nulls in fields
                 Object.keys(newData[stageKey]).forEach(field => {
                    if (newData[stageKey][field] === null || newData[stageKey][field] === undefined) {
                       newData[stageKey][field] = '';
                    }
                 });
              }
           });
           return newData;
        });
      }
      
      const stageParam = new URLSearchParams(window.location.search).get('stage');
      setActiveStage(stageParam ? parseInt(stageParam) : (data.current_stage || 1));
      setMaxStage(7); // Always keep all stages unlocked
      setStageStatus(data.stage_status);

      // Fetch Approval Status
      try {
        const appRes = await fetch(`${API_URL}/api/sales-approvals/status/${id}`);
        const appData = await appRes.json();
        setApprovalStatus(appData.status);
        
        // If approved from backend, ensure frontend is synced
        if (appData.status === 'Approved') {
           setStageData(prev => ({
              ...prev,
              stage1: { ...prev.stage1, go_no_go: 'Yes' }
           }));
        }
      } catch(err) {
        console.error("Failed to fetch approval status", err);
      }

    } catch (error) {
      console.error("Error fetching opportunity:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleHeaderChange = (e) => {
    const { name, value } = e.target;
    setHeader(prev => ({ ...prev, [name]: value }));
  };

  const handleAddNextAction = () => {
    setHeader(prev => ({
      ...prev,
      next_actions: [...(prev.next_actions || []), { next_item: '', dependency: '', due_date: '' }]
    }));
  };

  const handleRemoveNextAction = (index) => {
    setHeader(prev => {
      const actions = [...(prev.next_actions || [])];
      actions.splice(index, 1);
      return { ...prev, next_actions: actions };
    });
  };

  const handleNextActionChange = (index, field, value) => {
    setHeader(prev => {
      const actions = [...(prev.next_actions || [])];
      actions[index] = { ...actions[index], [field]: value };
      return { ...prev, next_actions: actions };
    });
  };

  const handleStageDataChange = (stage, field, value) => {
    setStageData(prev => ({
      ...prev,
      [`stage${stage}`]: {
        ...prev[`stage${stage}`],
        [field]: value
      }
    }));
  };

  const [uploadingFields, setUploadingFields] = useState({});
  const [recentUploads, setRecentUploads] = useState({});

  const handleFileUpload = async (e, stage, docType) => {
    const file = e.target.files[0];
    if (!file) return;

    // Set loading state for this specific field
    setUploadingFields(prev => ({ ...prev, [`stage${stage}_${docType}`]: true }));

    const formData = new FormData();
    formData.append('file', file);
    
    // Construct custom name rule: TTL-customername-product-date-SUFFIX
    const dateStr = new Date().toISOString().split('T')[0];
    const cleanCustomer = (header.customer_name || 'CUST').replace(/[^a-zA-Z0-9]/g, '');
    const cleanProduct = (header.product || 'PROD').replace(/[^a-zA-Z0-9]/g, '');
    const customName = `TTL-${cleanCustomer}-${cleanProduct}-${dateStr}-${docType}`;
    
    formData.append('docType', docType);
    formData.append('customName', customName);

    try {
      const url = isEditMode 
        ? `${API_URL}/api/sales/${id}/upload`
        : null; 
      
      if (!url) {
        toast.error("Please save the opportunity first before uploading files.");
        setUploadingFields(prev => {
          const newState = { ...prev };
          delete newState[`stage${stage}_${docType}`];
          return newState;
        });
        return;
      }

      const res = await fetch(url, {
        method: 'POST',
        body: formData
      });
      const data = await res.json();
      
      if (data.fileName) {
        // Store the URL in the data (for DB), but show filename in UI
        handleStageDataChange(stage, docType, data.filePath); 
        setRecentUploads(prev => ({ ...prev, [`stage${stage}_${docType}`]: data.fileName }));
        toast.success(`File uploaded: ${data.fileName}`);
      }
    } catch (error) {
      console.error("Upload failed:", error);
      toast.error("Upload failed");
    } finally {
      // Clear loading state
      setUploadingFields(prev => {
        const newState = { ...prev };
        delete newState[`stage${stage}_${docType}`];
        return newState;
      });
    }
  };

  const handleRequestApproval = async () => {
    if (!id) {
       toast.error("Please save the opportunity first.");
       return;
    }
    
    try {
       const res = await fetch(`${API_URL}/api/sales-approvals/request`, {
         method: 'POST',
         headers: { 'Content-Type': 'application/json' },
         body: JSON.stringify({ 
           opportunityId: id,
           requesterId: localStorage.getItem("userId")
         })
       });
       const data = await res.json();
       
       if (res.ok) {
         toast.success("Approval requested!");
         setApprovalStatus('Pending');
       } else {
         toast.error(data.message);
       }
    } catch(err) {
       console.error("Request approval failed:", err);
       toast.error("Failed to request approval");
    }
  };

  const canAdvance = () => {
    return true; // No longer restricted by approval or mandatory fields
  };

  const saveOpportunity = async (payload, isNextStage = false) => {
    const url = isEditMode 
      ? `${API_URL}/api/sales/${id}` 
      : `${API_URL}/api/sales`;
    const method = isEditMode ? 'PUT' : 'POST';

    try {
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      
      if (res.ok) {
        if (isNextStage) {
          toast.success("Stage Completed! Moving to next...");
          const next = activeStage + 1;
          setActiveStage(next);
          setMaxStage(Math.max(maxStage, next));
          setStageStatus('In Progress');
        } else {
          toast.success("Progress saved! (Draft)");
        }
        
        if (!isEditMode && data.opportunityId) {
          navigate(`/sales/${data.opportunityId}`);
        }
      } else {
        toast.error("Error saving: " + data.message);
      }
    } catch (error) {
      console.error("Save error:", error);
      toast.error("Network error while saving");
    }
  };

  const handleDeleteOpportunity = async () => {
    if (!window.confirm("Are you sure you want to delete this opportunity? This action cannot be undone and will delete all stages data.")) {
      return;
    }
    
    try {
      const response = await fetch(`${API_URL}/api/sales/${id}`, {
        method: 'DELETE'
      });
      if (response.ok) {
        toast.success("Opportunity deleted successfully!");
        navigate('/sales/dashboard');
      } else {
        const data = await response.json();
        toast.error(data.message || "Failed to delete opportunity");
      }
    } catch (error) {
      console.error("Error deleting opportunity:", error);
      toast.error("Error deleting opportunity");
    }
  };

  const handleSaveDraft = (e) => {
    e?.preventDefault();
    const payload = {
      ...header,
      stage_status: 'In Progress',
      stage_data: stageData,
      created_by: localStorage.getItem("userId")
    };
    
    // Only update current_stage if we are creating a new opportunity
    if (!isEditMode) {
      payload.current_stage = activeStage;
    }

    saveOpportunity(payload, false);
  };

  const handleNextStage = (e) => {
    e?.preventDefault();
    
    // Validation removed as per user request
    const newErrors = {};
    
    if (activeStage >= 7) {
      toast.success("Opportunity already at final stage!");
      return;
    }

    const payload = {
      ...header,
      current_stage: activeStage + 1, // Advance to next
      stage_status: 'In Progress', // Reset status for next stage
      stage_data: stageData,
      created_by: localStorage.getItem("userId")
    };
    saveOpportunity(payload, true);
  };

  const renderStageBar = () => {
    const stages = [
      "Qualification", "Tech Presentation", "POC / POV", 
      "Commercial", "Ordering", "Implementation", "Invoice"
    ];
    
    return (
      <div className="flex items-center justify-between mb-8 overflow-x-auto pb-4">
        {stages.map((name, idx) => {
          const step = idx + 1;
          const isActive = activeStage === step;
          const isCompleted = step < activeStage; 
          const isLocked = step > maxStage;

          return (
            <div 
              key={step} 
              className={`flex flex-col items-center min-w-[120px] relative cursor-pointer ${isLocked ? 'opacity-50' : ''}`}
              onClick={() => !isLocked && setActiveStage(step)}
            >
              <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold mb-2 transition-colors text-xs
                ${isActive ? 'bg-primary-600 text-white' : 
                  isCompleted ? 'bg-green-500 text-white' : 'bg-gray-200 dark:bg-slate-700 text-gray-500 dark:text-gray-400'}`}
              >
                {getStagePercentage(step)}%
              </div>
              <span className={`text-xs font-medium text-center ${isActive ? 'text-primary-600 dark:text-primary-400' : 'text-gray-500 dark:text-gray-400'}`}>
                {name}
              </span>
              {idx < stages.length - 1 && (
                <div className="hidden md:block absolute top-5 left-1/2 w-full h-1 bg-gray-200 dark:bg-slate-700 -z-10" />
              )}
            </div>
          );
        })}
      </div>
    );
  };

  // Helper for Upload Input
  const FileUpload = ({ label, stage, field, value }) => {
    const isUploading = uploadingFields[`stage${stage}_${field}`];
    const recentName = recentUploads[`stage${stage}_${field}`];
    
    // Helper to format display value
    const getDisplayValue = (val) => {
      if (recentName) return recentName;
      if (!val) return null;
      if (val.includes('drive.google.com') || val.startsWith('http')) {
         return "File Uploaded";
      }
      return val;
    };

    return (
      <div className="border border-gray-200 dark:border-slate-700 p-3 rounded-lg bg-gray-50 dark:bg-servicenow-dark/50">
        <label className="block text-sm font-medium mb-2 text-gray-700 dark:text-gray-300">{label}</label>
        <div className="flex items-center gap-2">
          <label className={`cursor-pointer bg-white dark:bg-servicenow-dark border border-gray-300 dark:border-slate-600 text-gray-700 dark:text-gray-200 px-3 py-1.5 rounded text-sm hover:bg-gray-50 dark:hover:bg-servicenow transition-colors flex items-center gap-2 ${isUploading ? 'opacity-50 pointer-events-none' : ''}`}>
            {isUploading ? (
              <div className="animate-spin rounded-full h-4 w-4 border-2 border-primary-500 border-t-transparent"></div>
            ) : (
              <Upload className="w-4 h-4" /> 
            )}
            {isUploading ? 'Uploading...' : 'Choose File'}
            <input type="file" className="hidden" onChange={(e) => handleFileUpload(e, stage, field)} disabled={isUploading} />
          </label>
          
          {value && !isUploading ? (
            <span className="text-xs text-green-600 flex items-center gap-1">
              <CheckCircle className="w-4 h-4" /> {getDisplayValue(value)}
            </span>
          ) : !isUploading ? (
            <span className="text-xs text-gray-400">No file chosen</span>
          ) : null}
        </div>
      </div>
    );
  };


  const [errors, setErrors] = useState({});

  // Helper for Yes/No Dropdown
  const YesNoSelect = ({ label, stage, field, value }) => (
    <div>
      <label className="block text-sm font-medium mb-1 text-gray-700 dark:text-gray-300">
        {label}
      </label>
      <select 
        className="w-full border p-2 rounded-lg focus:ring-2 focus:ring-primary-500 dark:bg-servicenow-dark dark:border-slate-600 dark:text-white border-gray-300"
        value={value || 'No'}
        onChange={(e) => {
            handleStageDataChange(stage, field, e.target.value);
        }}
      >
        <option value="Yes">Yes</option>
        <option value="No">No</option>
      </select>
    </div>
  );

  const ApprovalStatus = ({ label, value }) => (
    <div>
      <label className="block text-sm font-medium mb-1 text-gray-700 dark:text-gray-300">
        {label}
      </label>
      <div className="flex items-center gap-4">
        <select 
          className="border p-2 rounded-lg focus:ring-2 focus:ring-primary-500 dark:bg-servicenow-dark dark:border-slate-600 dark:text-white border-gray-300"
          value={value || 'No'}
          onChange={(e) => handleStageDataChange(1, 'go_no_go', e.target.value)}
        >
          <option value="Yes">Approved (Go)</option>
          <option value="No">No-Go / Pending</option>
        </select>
      </div>
    </div>
  );

  return (
    <EngineerLayout>
      <div className="p-6 max-w-7xl mx-auto">
        <div className="flex justify-between items-center mb-6">
          <div className="flex items-center gap-3">
            <button 
              onClick={() => navigate('/sales/dashboard')}
              className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-servicenow-dark text-gray-600 dark:text-gray-300 transition-colors"
              title="Back to Opportunities List"
            >
              <ArrowLeft className="w-6 h-6" />
            </button>
            <h1 className="text-2xl font-bold text-gray-800 dark:text-white">
              {isEditMode ? `Opportunity: ${header.opportunity_name}` : "New Opportunity"}
            </h1>
          </div>
          <button onClick={handleSaveDraft} className="bg-white dark:bg-servicenow-dark border border-gray-300 dark:border-slate-600 text-gray-700 dark:text-gray-200 px-4 py-2 rounded-lg flex items-center gap-2 hover:bg-gray-50 dark:hover:bg-servicenow transition-colors text-sm">
            <Save className="w-4 h-4" /> Save Draft
          </button>
        </div>

        {/* 1. HEADER SECTIONS */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          
          {/* Section 1: Customer & Sales Details */}
          <div className="bg-white dark:bg-servicenow-light p-6 rounded-xl shadow-sm border border-gray-100 dark:border-servicenow-dark">
            <h2 className="text-lg font-semibold mb-4 border-b dark:border-slate-700 pb-2 flex items-center gap-2 text-gray-800 dark:text-white">
              <span className="bg-primary-100 dark:bg-primary-900 text-primary-700 dark:text-primary-200 w-6 h-6 rounded-full flex items-center justify-center text-xs">1</span>
              Customer & Sales Details
            </h2>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Opportunity Name</label>
                <input name="opportunity_name" placeholder="Enter opportunity name" value={header.opportunity_name} onChange={handleHeaderChange} className="w-full border border-gray-300 dark:border-slate-600 dark:bg-servicenow-dark dark:text-white p-2 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 transition-all placeholder:text-gray-400 dark:placeholder:text-gray-500" />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Customer Name</label>
                  <select
                    name="customer_name"
                    value={Array.from(new Set([
                      ...customers.map(c => c.name ? c.name.trim() : ''),
                      'Collabera', 'Flipkart', 'FreshWorks', 'Groww', 'Hexaware', 'Hexaware Projects', 'Movate', 'MPL', 'Quest Global', 'Swiggy', 'Vishwa Samudra'
                    ])).filter(Boolean).includes(header.customer_name?.trim()) ? header.customer_name?.trim() : (header.customer_name ? 'Others' : '')}
                    onChange={(e) => {
                      if (e.target.value === 'Others') {
                        handleHeaderChange({ target: { name: 'customer_name', value: 'Others' } });
                      } else {
                        handleHeaderChange(e);
                      }
                    }}
                    className="w-full border border-gray-300 dark:border-slate-600 dark:bg-servicenow-dark dark:text-white p-2 rounded-lg bg-white mb-2"
                  >
                    <option value="">Select Customer</option>
                    {Array.from(new Set([
                      ...customers.map(c => c.name ? c.name.trim() : ''),
                      'Collabera', 'Flipkart', 'FreshWorks', 'Groww', 'Hexaware', 'Hexaware Projects', 'Movate', 'MPL', 'Quest Global', 'Swiggy', 'Vishwa Samudra'
                    ])).filter(Boolean).sort((a, b) => a.localeCompare(b)).map(name => (
                      <option key={name} value={name}>{name}</option>
                    ))}
                    <option value="Others">Others</option>
                  </select>
                  
                  {(!Array.from(new Set([
                    ...customers.map(c => c.name ? c.name.trim() : ''),
                    'Collabera', 'Flipkart', 'FreshWorks', 'Groww', 'Hexaware', 'Hexaware Projects', 'Movate', 'MPL', 'Quest Global', 'Swiggy', 'Vishwa Samudra'
                  ])).filter(Boolean).includes(header.customer_name?.trim()) || header.customer_name === 'Others') && (
                    <input 
                      name="customer_name" 
                      placeholder="Enter customer name" 
                      value={header.customer_name === 'Others' ? '' : header.customer_name} 
                      onChange={handleHeaderChange} 
                      className="w-full border border-gray-300 dark:border-slate-600 dark:bg-servicenow-dark dark:text-white p-2 rounded-lg placeholder:text-gray-400 dark:placeholder:text-gray-500" 
                    />
                  )}
                </div>
                <div>
                   <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Customer Contact Person</label>
                   <input name="customer_contact_person" placeholder="Contact person" value={header.customer_contact_person} onChange={handleHeaderChange} className="w-full border border-gray-300 dark:border-slate-600 dark:bg-servicenow-dark dark:text-white p-2 rounded-lg placeholder:text-gray-400 dark:placeholder:text-gray-500" />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Customer Address</label>
                <textarea name="customer_address" placeholder="Enter address" value={header.customer_address} onChange={handleHeaderChange} className="w-full border border-gray-300 dark:border-slate-600 dark:bg-servicenow-dark dark:text-white p-2 rounded-lg h-20 resize-none placeholder:text-gray-400 dark:placeholder:text-gray-500" />
              </div>

              <div>
                 <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Customer Email</label>
                 <input type="email" name="customer_email" placeholder="email@customer.com" value={header.customer_email} onChange={handleHeaderChange} className="w-full border border-gray-300 dark:border-slate-600 dark:bg-servicenow-dark dark:text-white p-2 rounded-lg placeholder:text-gray-400 dark:placeholder:text-gray-500" />
              </div>

              <div className="border-t dark:border-slate-700 pt-4 mt-4">
                <h3 className="text-sm font-semibold text-gray-500 dark:text-gray-400 uppercase mb-3">TTL Sales Info</h3>
                <div className="space-y-3">
                  <select
                    name="ttl_sales_name"
                    value={header.ttl_sales_name}
                    onChange={handleHeaderChange}
                    className="w-full border border-gray-300 dark:border-slate-600 dark:bg-servicenow-dark dark:text-white p-2 rounded-lg bg-white"
                  >
                    <option value="">Select TTL Sales Employee</option>
                    {users.map(u => (
                      <option key={u.id} value={u.name}>{u.name}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          </div>

          {/* Section 2: Technical & Distributor Details */}
          <div className="bg-white dark:bg-servicenow-light p-6 rounded-xl shadow-sm border border-gray-100 dark:border-servicenow-dark">
            <h2 className="text-lg font-semibold mb-4 border-b dark:border-slate-700 pb-2 flex items-center gap-2 text-gray-800 dark:text-white">
              <span className="bg-primary-100 dark:bg-primary-900 text-primary-700 dark:text-primary-200 w-6 h-6 rounded-full flex items-center justify-center text-xs">2</span>
              Technical & Distributor Details
            </h2>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Technical Owner / Presales</label>
                <select name="technical_owner" value={header.technical_owner} onChange={handleHeaderChange} className="w-full border border-gray-300 dark:border-slate-600 dark:bg-servicenow-dark dark:text-white p-2 rounded-lg bg-white">
                  <option value="">Select Technical Owner</option>
                  <option value="Unassigned">Unassigned</option>
                  {users.map(u => (
                    <option key={u.id} value={u.name}>{u.name}</option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Product</label>
                  <select name="product" value={header.product} onChange={handleHeaderChange} className="w-full border border-gray-300 dark:border-slate-600 dark:bg-servicenow-dark dark:text-white p-2 rounded-lg bg-white">
                    <option value="">Select Product</option>
                    <option value="NGFW">NGFW</option>
                    <option value="SASE">SASE</option>
                    <option value="Endpoint">Endpoint Security</option>
                    <option value="XDR">XDR</option>
                    <option value="SIEM">SIEM</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">OEM</label>
                  <select name="oem" value={header.oem} onChange={handleHeaderChange} className="w-full border border-gray-300 dark:border-slate-600 dark:bg-servicenow-dark dark:text-white p-2 rounded-lg bg-white">
                    <option value="">Select OEM</option>
                    <option value="Palo Alto">Palo Alto</option>
                    <option value="Fortinet">Fortinet</option>
                    <option value="AWS">AWS</option>
                    <option value="Proofpoint">Proofpoint</option>
                    <option value="CrowdStrike">CrowdStrike</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                 <input name="oem_contact" placeholder="OEM Contact Person" value={header.oem_contact} onChange={handleHeaderChange} className="w-full border border-gray-300 dark:border-slate-600 dark:bg-servicenow-dark dark:text-white p-2 rounded-lg placeholder:text-gray-400 dark:placeholder:text-gray-500" />
                 <input name="oem_details" placeholder="OEM Additional Details" value={header.oem_details} onChange={handleHeaderChange} className="w-full border border-gray-300 dark:border-slate-600 dark:bg-servicenow-dark dark:text-white p-2 rounded-lg placeholder:text-gray-400 dark:placeholder:text-gray-500" />
              </div>

              <div className="border-t dark:border-slate-700 pt-4 mt-4">
                <h3 className="text-sm font-semibold text-gray-500 dark:text-gray-400 uppercase mb-3">Distributor Info</h3>
                <div className="space-y-3">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Distributor Name</label>
                    <select 
                      name="distributor_name" 
                      value={['Ingram Micro', 'Redington', 'Westcon', 'Tech Data', 'Savex', ''].includes(header.distributor_name) ? header.distributor_name : 'Others'} 
                      onChange={(e) => {
                        if (e.target.value === 'Others') {
                          setHeader(prev => ({ ...prev, distributor_name: 'Others' }));
                        } else {
                          handleHeaderChange(e);
                        }
                      }} 
                      className="w-full border border-gray-300 dark:border-slate-600 dark:bg-servicenow-dark dark:text-white p-2 rounded-lg bg-white"
                    >
                      <option value="">Select Distributor</option>
                      <option value="Ingram Micro">Ingram</option>
                      <option value="Redington">Redington</option>
                      <option value="Westcon">Westcon</option>
                      <option value="Tech Data">Tech Data</option>
                      <option value="Savex">Savex</option>
                      <option value="Others">Others</option>
                    </select>
                    {(!['Ingram Micro', 'Redington', 'Westcon', 'Tech Data', 'Savex', ''].includes(header.distributor_name)) && (
                      <input 
                        name="distributor_name" 
                        placeholder="Enter Distributor Name" 
                        value={header.distributor_name === 'Others' ? '' : header.distributor_name} 
                        onChange={handleHeaderChange} 
                        className="w-full border border-gray-300 dark:border-slate-600 dark:bg-servicenow-dark dark:text-white p-2 rounded-lg mt-2 placeholder:text-gray-400 dark:placeholder:text-gray-500" 
                      />
                    )}
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    <input name="distributor_contact_person" placeholder="Contact Name" value={header.distributor_contact_person} onChange={handleHeaderChange} className="w-full border border-gray-300 dark:border-slate-600 dark:bg-servicenow-dark dark:text-white p-2 rounded-lg placeholder:text-gray-400 dark:placeholder:text-gray-500" />
                    <input name="distributor_contact" placeholder="Contact No." value={header.distributor_contact} onChange={handleHeaderChange} className="w-full border border-gray-300 dark:border-slate-600 dark:bg-servicenow-dark dark:text-white p-2 rounded-lg placeholder:text-gray-400 dark:placeholder:text-gray-500" />
                    <input type="email" name="distributor_email" placeholder="Email" value={header.distributor_email} onChange={handleHeaderChange} className="w-full border border-gray-300 dark:border-slate-600 dark:bg-servicenow-dark dark:text-white p-2 rounded-lg placeholder:text-gray-400 dark:placeholder:text-gray-500" />
                  </div>
                </div>
              </div>

              {/* Next Steps / Milestone Section */}
              <div className="border-t dark:border-slate-700 pt-4 mt-4">
                <div className="flex justify-between items-center mb-3">
                  <h3 className="text-sm font-semibold text-gray-500 dark:text-gray-400 uppercase">Next Steps / Milestones</h3>
                  <button
                    type="button"
                    onClick={handleAddNextAction}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-605 dark:bg-indigo-900/30 dark:hover:bg-indigo-900/50 dark:text-indigo-400 rounded-lg text-xs font-semibold transition-colors"
                  >
                    <span>+ Add Next Action</span>
                  </button>
                </div>
                
                <div className="space-y-4">
                  {(header.next_actions || []).map((act, index) => (
                    <div key={index} className="p-4 border border-gray-100 dark:border-slate-700 bg-gray-50/50 dark:bg-servicenow-dark/20 rounded-xl space-y-3 relative">
                      {header.next_actions.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleRemoveNextAction(index)}
                          className="absolute top-2 right-2 text-red-500 hover:text-red-705 dark:text-red-400 dark:hover:text-red-300 text-xs font-semibold transition-colors p-1"
                          title="Remove action"
                        >
                          Remove
                        </button>
                      )}
                      <div>
                        <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase mb-1">Next Item</label>
                        <input
                          placeholder="Enter next action item"
                          value={act.next_item || ''}
                          onChange={(e) => handleNextActionChange(index, 'next_item', e.target.value)}
                          className="w-full border border-gray-300 dark:border-slate-600 dark:bg-servicenow-dark dark:text-white p-2 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 transition-all placeholder:text-gray-400 dark:placeholder:text-gray-500 text-sm"
                        />
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase mb-1">Dependency</label>
                          <select
                            value={act.dependency || ''}
                            onChange={(e) => handleNextActionChange(index, 'dependency', e.target.value)}
                            className="w-full border border-gray-300 dark:border-slate-600 dark:bg-servicenow-dark dark:text-white p-2 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 transition-all text-sm bg-white"
                          >
                            <option value="">Select Employee Dependency</option>
                            {users.map(u => (
                              <option key={u.id} value={u.name}>{u.name}</option>
                            ))}
                            {act.dependency && !users.some(u => u.name === act.dependency) && (
                              <option value={act.dependency}>{act.dependency}</option>
                            )}
                          </select>
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase mb-1">Due Date</label>
                          <input
                            type="date"
                            value={act.due_date || ''}
                            onChange={(e) => handleNextActionChange(index, 'due_date', e.target.value)}
                            className="w-full border border-gray-300 dark:border-slate-600 dark:bg-servicenow-dark dark:text-white p-2 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 transition-all text-sm"
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                  {(!header.next_actions || header.next_actions.length === 0) && (
                    <div className="text-center py-4 text-xs text-gray-400 italic bg-gray-50 dark:bg-servicenow-dark/10 border border-dashed border-gray-200 dark:border-slate-700 rounded-lg">
                      No next action items added. Click "+ Add Next Action" to add one.
                    </div>
                  )}
                </div>
              </div>

            </div>
          </div>
        </div>

        {/* 2. STAGE PROGRESS */}
        {renderStageBar()}

        {/* 3. STAGE DETAILS PANEL */}
        <div className="bg-white dark:bg-servicenow-light p-6 rounded-xl shadow-sm border border-gray-100 dark:border-servicenow-dark min-h-[400px]">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-xl font-bold text-gray-800 dark:text-white">
              Stage {activeStage}: {
                ["Qualification & Discovery", "Tech Presentation", "POC / POV", "Commercial", "Ordering", "Implementation", "Invoice"][activeStage-1]
              }
            </h2>
            <div className="flex gap-2">
               {/* Advance Button */}
               <button 
                 onClick={handleNextStage}
                 disabled={activeStage === 7}
                 className="bg-green-600 text-white px-4 py-2 rounded flex items-center gap-2 disabled:opacity-50"
               >
                 Next Stage <ChevronRight className="w-4 h-4" />
               </button>
            </div>
          </div>

          {/* DYNAMIC FORM CONTENT BASED ON STAGE */}
          
          {/* STAGE 1 */}
          {activeStage === 1 && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="col-span-full">
                <h3 className="font-semibold text-gray-700 dark:text-gray-300 mb-3">Identify Decision Makers, Influencers</h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <input placeholder="Decision Maker Name" className="border p-2 rounded dark:bg-servicenow-dark dark:border-slate-600 dark:text-gray-200" value={stageData.stage1.decision_maker_name} onChange={(e) => handleStageDataChange(1, 'decision_maker_name', e.target.value)} />
                  <input placeholder="Influencer Name" className="border p-2 rounded dark:bg-servicenow-dark dark:border-slate-600 dark:text-gray-200" value={stageData.stage1.influencer_name} onChange={(e) => handleStageDataChange(1, 'influencer_name', e.target.value)} />
                  <input placeholder="Purchase / Procurement" className="border p-2 rounded dark:bg-servicenow-dark dark:border-slate-600 dark:text-gray-200" value={stageData.stage1.purchase_procurement} onChange={(e) => handleStageDataChange(1, 'purchase_procurement', e.target.value)} />
                </div>
              </div>
              
              <div>
                <label className="block text-sm font-medium mb-1 dark:text-gray-300">Map applicable cybersecurity solutions</label>
                <select 
                  className="w-full border p-2 rounded dark:bg-servicenow-dark dark:border-slate-600 dark:text-gray-200" 
                  value={['NGFW', 'Prisma', 'XDR', 'SIEM', ''].includes(stageData.stage1.mapped_product) ? stageData.stage1.mapped_product : 'Others'} 
                  onChange={(e) => {
                    if (e.target.value === 'Others') {
                      handleStageDataChange(1, 'mapped_product', 'Others');
                    } else {
                      handleStageDataChange(1, 'mapped_product', e.target.value);
                    }
                  }}
                >
                   <option value="">Select Product</option>
                   <option value="NGFW">NGFW</option>
                   <option value="Prisma">Prisma</option>
                   <option value="XDR">XDR</option>
                   <option value="SIEM">SIEM</option>
                   <option value="Others">Others</option>
                </select>
                {(!['NGFW', 'Prisma', 'XDR', 'SIEM', ''].includes(stageData.stage1.mapped_product)) && (
                  <input 
                    placeholder="Enter Product Name" 
                    className="w-full border p-2 rounded mt-2 dark:bg-servicenow-dark dark:border-slate-600 dark:text-gray-200" 
                    value={stageData.stage1.mapped_product === 'Others' ? '' : stageData.stage1.mapped_product} 
                    onChange={(e) => handleStageDataChange(1, 'mapped_product', e.target.value)} 
                  />
                )}
              </div>

              <div className="col-span-full">
                 <label className="block text-sm font-medium mb-1 dark:text-gray-300">Identify Problem or Requirement Statement</label>
                 <textarea className="w-full border p-2 rounded dark:bg-servicenow-dark dark:border-slate-600 dark:text-gray-200" value={stageData.stage1.problem_statement} onChange={(e) => handleStageDataChange(1, 'problem_statement', e.target.value)} />
              </div>

              <div>
                <label className="block text-sm font-medium mb-1 dark:text-gray-300">Meet Decision Maker (Date)</label>
                <input type="date" className="w-full border p-2 rounded dark:bg-servicenow-dark dark:border-slate-600 dark:text-gray-200" value={stageData.stage1.meeting_date_dm} onChange={(e) => handleStageDataChange(1, 'meeting_date_dm', e.target.value)} />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1 dark:text-gray-300">Decision Maker Name (Meeting)</label>
                <input className="w-full border p-2 rounded dark:bg-servicenow-dark dark:border-slate-600 dark:text-gray-200" value={stageData.stage1.dm_name_meeting} onChange={(e) => handleStageDataChange(1, 'dm_name_meeting', e.target.value)} />
              </div>

              <div>
                <label className="block text-sm font-medium mb-1 dark:text-gray-300">Prepare BANT (Date)</label>
                <input type="date" className="w-full border p-2 rounded dark:bg-servicenow-dark dark:border-slate-600 dark:text-gray-200" value={stageData.stage1.rant_date} onChange={(e) => handleStageDataChange(1, 'rant_date', e.target.value)} />
              </div>

              <FileUpload label="Get or Fill Qualification/Questionnaire (TTL-CUST-PROD-DATE)" stage={1} field="qual_doc_upload" value={stageData.stage1.qual_doc_upload} />

              <YesNoSelect label="Technical Qualification Document Ready?" stage={1} field="tech_qual_doc_ready" value={stageData.stage1.tech_qual_doc_ready} />
              
              <FileUpload label="Deal Map Prepared (Org Chart)" stage={1} field="deal_map_org_chart" value={stageData.stage1.deal_map_org_chart} />

              <ApprovalStatus 
                 label="Go or No Go (Admin/Manager Sign-off)" 
                 value={stageData.stage1.go_no_go}
                 onRequest={handleRequestApproval}
              />
            </div>
          )}

          {/* STAGE 2 */}
          {activeStage === 2 && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <YesNoSelect label="Tech Solution Mapping with Requirement" stage={2} field="tech_solution_mapping" value={stageData.stage2.tech_solution_mapping} />
              <YesNoSelect label="Collect detailed business and technical use cases" stage={2} field="collect_use_cases" value={stageData.stage2.collect_use_cases} />
              
              <div className="col-span-full grid grid-cols-1 md:grid-cols-3 gap-4 border border-gray-200 dark:border-slate-700 p-4 rounded bg-gray-50 dark:bg-servicenow-dark/50">
                 <h4 className="col-span-full font-medium dark:text-gray-300">Align Right OEM</h4>
                 <select className="border p-2 rounded dark:bg-servicenow-dark dark:border-slate-600 dark:text-gray-200" value={stageData.stage2.align_oem} onChange={(e) => handleStageDataChange(2, 'align_oem', e.target.value)}>
                    <option value="">Select OEM</option>
                    <option value="Palo Alto">Palo Alto</option>
                    <option value="F5">F5</option>
                    <option value="AWS">AWS</option>
                    <option value="Proofpoint">Proofpoint</option>
                 </select>
                 <input placeholder="Account Manager" className="border p-2 rounded dark:bg-servicenow-dark dark:border-slate-600 dark:text-gray-200" value={stageData.stage2.oem_account_manager} onChange={(e) => handleStageDataChange(2, 'oem_account_manager', e.target.value)} />
                 <input placeholder="Contact Email" className="border p-2 rounded dark:bg-servicenow-dark dark:border-slate-600 dark:text-gray-200" value={stageData.stage2.oem_contact_email} onChange={(e) => handleStageDataChange(2, 'oem_contact_email', e.target.value)} />
              </div>

              <div className="col-span-full grid grid-cols-1 md:grid-cols-2 gap-4">
                 <YesNoSelect label="TQD Presentation" stage={2} field="tqd_presentation_yn" value={stageData.stage2.tqd_presentation_yn} />
                 {stageData.stage2.tqd_presentation_yn === 'Yes' && (
                    <FileUpload label="Upload TQD Presentation" stage={2} field="tqd_presentation_upload" value={stageData.stage2.tqd_presentation_upload} />
                 )}
              </div>

              <YesNoSelect label="Handoff to Presales Team" stage={2} field="handoff_presales" value={stageData.stage2.handoff_presales} required={true} />
              
              <div className={`col-span-full grid grid-cols-1 md:grid-cols-2 gap-6 ${stageData.stage2.handoff_presales !== 'Yes' ? 'opacity-50 pointer-events-none' : ''}`}>
                  <div className="col-span-full">
                     <label className="block text-sm font-medium mb-1 dark:text-gray-300">Customer Requirement Discovery Call (Notes)</label>
                     <textarea className="w-full border p-2 rounded dark:bg-servicenow-dark dark:border-slate-600 dark:text-gray-200" value={stageData.stage2.cust_req_discovery} onChange={(e) => handleStageDataChange(2, 'cust_req_discovery', e.target.value)} />
                  </div>

                  <div>
                     <YesNoSelect label="First Level Presentation from TTL (FLP)" stage={2} field="flp_yn" value={stageData.stage2.flp_yn} />
                     {stageData.stage2.flp_yn === 'Yes' && (
                       <FileUpload label="Upload FLP" stage={2} field="flp_upload" value={stageData.stage2.flp_upload} />
                     )}
                  </div>

                  <div>
                     <YesNoSelect label="Second Level Presentation from OEM" stage={2} field="oem_presentation_yn" value={stageData.stage2.oem_presentation_yn} />
                     {stageData.stage2.oem_presentation_yn === 'Yes' && (
                       <FileUpload label="Upload OEM Presentation" stage={2} field="oem_presentation_upload" value={stageData.stage2.oem_presentation_upload} />
                     )}
                  </div>
                  
                  <YesNoSelect label="Documenting Tech Success with OEM and Customer" stage={2} field="tech_success_doc" value={stageData.stage2.tech_success_doc} />
                  <FileUpload label="Use Case / POC Document" stage={2} field="poc_use_case_doc" value={stageData.stage2.poc_use_case_doc} />
                  
                  <YesNoSelect label="Use Case Signoff from Customer" stage={2} field="use_case_signoff" value={stageData.stage2.use_case_signoff} />
                  <YesNoSelect label="Approval from OEM (Account Manager)" stage={2} field="oem_approval" value={stageData.stage2.oem_approval} required={true} />
              </div>
            </div>
          )}

          {/* STAGE 3 */}
          {activeStage === 3 && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="col-span-full grid grid-cols-1 md:grid-cols-2 gap-4">
                 <YesNoSelect label="POC Detailed Document Ready?" stage={3} field="poc_detailed_doc_yn" value={stageData.stage3.poc_detailed_doc_yn} />
                 {stageData.stage3.poc_detailed_doc_yn === 'Yes' && (
                    <FileUpload label="Upload POC Detailed Doc" stage={3} field="poc_detailed_doc_upload" value={stageData.stage3.poc_detailed_doc_upload} />
                 )}
              </div>

              <div>
                  <YesNoSelect label="Tech Solution Finalization" stage={3} field="tech_solution_final_yn" value={stageData.stage3.tech_solution_final_yn} />
                  {stageData.stage3.tech_solution_final_yn === 'Yes' && (
                     <FileUpload label="Upload Tech Solution Doc" stage={3} field="tech_solution_final_upload" value={stageData.stage3.tech_solution_final_upload} />
                  )}
              </div>

              <div>
                  <YesNoSelect label="BOQ Approval" stage={3} field="boq_approval_yn" value={stageData.stage3.boq_approval_yn} />
                  {stageData.stage3.boq_approval_yn === 'Yes' && (
                     <FileUpload label="Upload BOQ Approval" stage={3} field="boq_approval_upload" value={stageData.stage3.boq_approval_upload} />
                  )}
              </div>
              
              <YesNoSelect label="Handoff to Tech Team" stage={3} field="handoff_tech" value={stageData.stage3.handoff_tech} required={true} />
              
              <div>
                  <YesNoSelect label="Integration with Solution" stage={3} field="integration_solution_yn" value={stageData.stage3.integration_solution_yn} />
                  {stageData.stage3.integration_solution_yn === 'Yes' && (
                     <FileUpload label="Upload Integration Doc" stage={3} field="integrations_upload" value={stageData.stage3.integrations_upload} />
                  )}
              </div>
              
              <div>
                 <label className="block text-sm font-medium mb-1 dark:text-gray-300">POC Kickoff Date</label>
                 <input type="date" className="w-full border p-2 rounded dark:bg-servicenow-dark dark:border-slate-600 dark:text-gray-200" value={stageData.stage3.poc_kickoff_date} onChange={(e) => handleStageDataChange(3, 'poc_kickoff_date', e.target.value)} />
              </div>
              <div>
                 <label className="block text-sm font-medium mb-1 dark:text-gray-300">POC Completion Date</label>
                 <input type="date" className="w-full border p-2 rounded dark:bg-servicenow-dark dark:border-slate-600 dark:text-gray-200" value={stageData.stage3.poc_completion_date} onChange={(e) => handleStageDataChange(3, 'poc_completion_date', e.target.value)} />
              </div>

              <FileUpload label="POC / Use Case Document (POC-DOC)" stage={3} field="poc_use_case_doc_final" value={stageData.stage3.poc_use_case_doc_final} />
              <FileUpload label="Solution Document (SOL-DOC)" stage={3} field="solution_doc_upload" value={stageData.stage3.solution_doc_upload} />
              
              <div className="col-span-full border border-gray-200 dark:border-slate-700 p-4 rounded bg-gray-50 dark:bg-servicenow-dark/50">
                  <YesNoSelect label="BOQ Initial to Final Approved Versions" stage={3} field="boq_version_yn" value={stageData.stage3.boq_version_yn} />
                  {stageData.stage3.boq_version_yn === 'Yes' && (
                     <div className="mt-2 grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm font-medium mb-1 dark:text-gray-300">Version</label>
                            <select className="w-full border p-2 rounded dark:bg-servicenow-dark dark:border-slate-600 dark:text-gray-200" value={stageData.stage3.boq_version_number} onChange={(e) => handleStageDataChange(3, 'boq_version_number', e.target.value)}>
                                <option value="">Select Version</option>
                                {[...Array(10)].map((_, i) => <option key={i+1} value={i+1}>{i+1}</option>)}
                            </select>
                        </div>
                        <FileUpload label="Upload BOQ Version" stage={3} field="boq_version_upload" value={stageData.stage3.boq_version_upload} />
                     </div>
                  )}
              </div>
            </div>
          )}

          {/* STAGE 4 */}
          {activeStage === 4 && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <YesNoSelect label="Commercial Closure" stage={4} field="commercial_closure" value={stageData.stage4.commercial_closure} />
              <YesNoSelect label="Technical SOW Closure" stage={4} field="technical_sow_closure" value={stageData.stage4.technical_sow_closure} />
              
              <FileUpload label="Final PO" stage={4} field="final_po_upload" value={stageData.stage4.final_po_upload} />
              <FileUpload label="Customer Req Doc & POC Review (CRD)" stage={4} field="cust_req_doc_review_upload" value={stageData.stage4.cust_req_doc_review_upload} />
              
              <FileUpload label="Budgetary Quotes (BOQ)" stage={4} field="budgetary_quote_upload" value={stageData.stage4.budgetary_quote_upload} />
              <FileUpload label="Negotiated Quotes (NQ)" stage={4} field="negotiated_quote_upload" value={stageData.stage4.negotiated_quote_upload} />
              
              <div className="col-span-full grid grid-cols-1 md:grid-cols-2 gap-4">
                <YesNoSelect label="Distributor Discounts with Margin %" stage={4} field="distributor_discount_yn" value={stageData.stage4.distributor_discount_yn} />
                <input placeholder="Margin %" className="border p-2 rounded mt-6 dark:bg-servicenow-dark dark:border-slate-600 dark:text-gray-200" value={stageData.stage4.distributor_margin_percent} onChange={(e) => handleStageDataChange(4, 'distributor_margin_percent', e.target.value)} />
              </div>

              <YesNoSelect label="Final PO Received along with Payment Terms" stage={4} field="final_po_payment_terms_yn" value={stageData.stage4.final_po_payment_terms_yn} />
              
              <FileUpload label="Distributor Approved Quote in INR (Dist)" stage={4} field="distributor_approved_quote_upload" value={stageData.stage4.distributor_approved_quote_upload} />
              <div>
                 <YesNoSelect label="Customer PO (Cust-PO)" stage={4} field="customer_po_yn" value={stageData.stage4.customer_po_yn} />
                 {stageData.stage4.customer_po_yn === 'Yes' && (
                    <FileUpload label="Upload Customer PO" stage={4} field="customer_po_upload" value={stageData.stage4.customer_po_upload} />
                 )}
              </div>
              
              <YesNoSelect label="Internal Finance Approval" stage={4} field="internal_finance_approval" value={stageData.stage4.internal_finance_approval} />
            </div>
          )}

          {/* STAGE 5 */}
          {activeStage === 5 && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
               <YesNoSelect label="B2B Ordering" stage={5} field="b2b_ordering" value={stageData.stage5.b2b_ordering} />
               
               <div>
                 <label className="block text-sm font-medium mb-1 dark:text-gray-300">Product Delivery Type</label>
                 <select className="w-full border p-2 rounded dark:bg-servicenow-dark dark:border-slate-600 dark:text-gray-200" value={stageData.stage5.product_delivery_type} onChange={(e) => handleStageDataChange(5, 'product_delivery_type', e.target.value)}>
                    <option value="">Select Type</option>
                    <option value="Door to Door">Door to Door</option>
                    <option value="Customer">Customer</option>
                 </select>
               </div>

               <div>
                 <label className="block text-sm font-medium mb-1 dark:text-gray-300">License Delivery</label>
                 <select className="w-full border p-2 rounded dark:bg-servicenow-dark dark:border-slate-600 dark:text-gray-200" value={stageData.stage5.license_delivery_type} onChange={(e) => handleStageDataChange(5, 'license_delivery_type', e.target.value)}>
                    <option value="">Select Type</option>
                    <option value="Hardware">Hardware</option>
                    <option value="Software">Software</option>
                 </select>
               </div>

               <YesNoSelect label="Verification of Margins in PO Against Dist Quote" stage={5} field="verify_margins_yn" value={stageData.stage5.verify_margins_yn} />
               <YesNoSelect label="Cross Verification of BOQ (Items vs Order)" stage={5} field="cross_verify_boq_yn" value={stageData.stage5.cross_verify_boq_yn} />
               <YesNoSelect label="Payment Terms Negotiation" stage={5} field="payment_terms_negotiation" value={stageData.stage5.payment_terms_negotiation} />
               
               <div>
                 <label className="block text-sm font-medium mb-1 dark:text-gray-300">Order Placement and Confirmation from OEM (Date)</label>
                 <input type="date" className="w-full border p-2 rounded dark:bg-servicenow-dark dark:border-slate-600 dark:text-gray-200" value={stageData.stage5.order_placement_date} onChange={(e) => handleStageDataChange(5, 'order_placement_date', e.target.value)} />
               </div>

               <div>
                 <label className="block text-sm font-medium mb-1 dark:text-gray-300">Weekly Delivery Updates</label>
                 <select className="w-full border p-2 rounded dark:bg-servicenow-dark dark:border-slate-600 dark:text-gray-200" value={stageData.stage5.weekly_delivery_updates} onChange={(e) => handleStageDataChange(5, 'weekly_delivery_updates', e.target.value)}>
                    <option value="">Select Update</option>
                    <option value="Week 1">Week 1</option>
                    <option value="Week 2">Week 2</option>
                    <option value="Week 3">Week 3</option>
                    <option value="Week 4">Week 4</option>
                    <option value="Week 5">Week 5</option>
                 </select>
               </div>

               <YesNoSelect label="Product / License Delivery" stage={5} field="product_license_delivery_yn" value={stageData.stage5.product_license_delivery_yn} />
               <YesNoSelect label="Delivery Confirmation" stage={5} field="delivery_confirmation_yn" value={stageData.stage5.delivery_confirmation_yn} />
            </div>
          )}

          {/* STAGE 6 */}
          {activeStage === 6 && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                 <YesNoSelect label="Project Plan and Tracker" stage={6} field="project_plan_tracker_yn" value={stageData.stage6.project_plan_tracker_yn} />
                 {stageData.stage6.project_plan_tracker_yn === 'Yes' && (
                    <FileUpload label="Upload Project Plan Tracker" stage={6} field="project_plan_tracker_upload" value={stageData.stage6.project_plan_tracker_upload} />
                 )}
              </div>

              <div>
                 <YesNoSelect label="Project Completion (Cert)" stage={6} field="project_completion_cert_yn" value={stageData.stage6.project_completion_cert_yn} />
                 {stageData.stage6.project_completion_cert_yn === 'Yes' && (
                    <FileUpload label="Upload Completion Cert" stage={6} field="project_completion_cert_upload" value={stageData.stage6.project_completion_cert_upload} />
                 )}
              </div>
              
              <YesNoSelect label="UAT Sign-off" stage={6} field="uat_signoff" value={stageData.stage6.uat_signoff} />
              
              <div>
                 <YesNoSelect label="Project Plan and Technical Team Alignment" stage={6} field="project_plan_tech_align_yn" value={stageData.stage6.project_plan_tech_align_yn} />
                 {stageData.stage6.project_plan_tech_align_yn === 'Yes' && (
                    <input 
                      placeholder="Enter Engineer Name" 
                      className="w-full border p-2 rounded mt-2 dark:bg-servicenow-dark dark:border-slate-600 dark:text-gray-200" 
                      value={stageData.stage6.tech_align_engineer_name} 
                      onChange={(e) => handleStageDataChange(6, 'tech_align_engineer_name', e.target.value)} 
                    />
                 )}
              </div>
              
              <div>
                 <label className="block text-sm font-medium mb-1 dark:text-gray-300">Milestones Tracking</label>
                 <select 
                   className="w-full border p-2 rounded dark:bg-servicenow-dark dark:border-slate-600 dark:text-gray-200" 
                   value={stageData.stage6.milestones_tracking_meet} 
                   onChange={(e) => handleStageDataChange(6, 'milestones_tracking_meet', e.target.value)}
                 >
                   <option value="">Select Milestone</option>
                   {[...Array(10)].map((_, i) => <option key={i+1} value={`meet${i+1}`}>{`meet${i+1}`}</option>)}
                 </select>
              </div>
              
              <div className="col-span-full">
                 <label className="block text-sm font-medium mb-1 dark:text-gray-300">Milestones Timeline</label>
                 <textarea className="w-full border p-2 rounded dark:bg-servicenow-dark dark:border-slate-600 dark:text-gray-200" value={stageData.stage6.milestones_timeline} onChange={(e) => handleStageDataChange(6, 'milestones_timeline', e.target.value)} />
              </div>

              <div>
                 <YesNoSelect label="Tech Implementation and UAT Testing (UAT)" stage={6} field="tech_implementation_uat_yn" value={stageData.stage6.tech_implementation_uat_yn} />
                 {stageData.stage6.tech_implementation_uat_yn === 'Yes' && (
                    <FileUpload label="Upload UAT Doc" stage={6} field="tech_implementation_uat_upload" value={stageData.stage6.tech_implementation_uat_upload} />
                 )}
              </div>
              
              <YesNoSelect label="Admin Training" stage={6} field="admin_training" value={stageData.stage6.admin_training} />
              
              <div>
                 <YesNoSelect label="Handover and Signoff (Project-Doc)" stage={6} field="handover_signoff_yn" value={stageData.stage6.handover_signoff_yn} />
                 {stageData.stage6.handover_signoff_yn === 'Yes' && (
                    <FileUpload label="Upload Handover Doc" stage={6} field="handover_signoff_doc" value={stageData.stage6.handover_signoff_doc} />
                 )}
              </div>
              
              <YesNoSelect label="UAT Completion Document" stage={6} field="uat_completion_doc_yn" value={stageData.stage6.uat_completion_doc_yn} required={true} />
              <YesNoSelect label="Project Signoff" stage={6} field="project_signoff" value={stageData.stage6.project_signoff} required={true} />
              <YesNoSelect label="Closure Update Mail to OEM" stage={6} field="closure_mail_yn" value={stageData.stage6.closure_mail_yn} required={true} />
            </div>
          )}

          {/* STAGE 7 */}
          {activeStage === 7 && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
               <div>
                  <YesNoSelect label="Invoice Submission (Invoice)" stage={7} field="invoice_submission_yn" value={stageData.stage7.invoice_submission_yn} />
                  {stageData.stage7.invoice_submission_yn === 'Yes' && (
                     <FileUpload label="Upload Invoice" stage={7} field="invoice_submission_upload" value={stageData.stage7.invoice_submission_upload} />
                  )}
               </div>
               
               <YesNoSelect label="Payment Success" stage={7} field="payment_success" value={stageData.stage7.payment_success} />
               <YesNoSelect label="Finance Confirmation" stage={7} field="finance_confirmation" value={stageData.stage7.finance_confirmation} />
               <YesNoSelect label="Submit Project Document to IT/Finance" stage={7} field="submit_project_doc_finance" value={stageData.stage7.submit_project_doc_finance} />
               <YesNoSelect label="Project Sign-Off Approval" stage={7} field="project_signoff_approval" value={stageData.stage7.project_signoff_approval} />
               
               <div>
                 <label className="block text-sm font-medium mb-1 dark:text-gray-300">Invoice Submission Follow-up (Date)</label>
                 <input type="date" className="w-full border p-2 rounded dark:bg-servicenow-dark dark:border-slate-600 dark:text-gray-200" value={stageData.stage7.invoice_submission_followup} onChange={(e) => handleStageDataChange(7, 'invoice_submission_followup', e.target.value)} />
               </div>

               <YesNoSelect label="Payment Confirmation from Finance" stage={7} field="payment_confirmation_finance" value={stageData.stage7.payment_confirmation_finance} />
               <YesNoSelect label="Thanks Mail Closure (From Customer / OEM)" stage={7} field="thanks_mail_closure" value={stageData.stage7.thanks_mail_closure} />
               <YesNoSelect label="Recognition Internal Mail" stage={7} field="recognition_internal_mail" value={stageData.stage7.recognition_internal_mail} />
            </div>
          )}

        </div>

        {/* Action Buttons */}
        <div className="flex justify-between items-center mt-8 pb-8 border-t pt-6">
          <div>
            {isSuperAdminUser && isEditMode && (
              <button 
                onClick={handleDeleteOpportunity}
                className="px-6 py-2.5 rounded-lg bg-red-600 text-white font-medium hover:bg-red-700 shadow-sm transition-colors"
              >
                Delete Opportunity
              </button>
            )}
          </div>
          <div className="flex gap-4">
            <button 
              onClick={handleSaveDraft} 
              className="px-6 py-2.5 rounded-lg border border-gray-300 dark:border-slate-600 text-gray-700 dark:text-gray-200 font-medium hover:bg-gray-50 dark:hover:bg-servicenow flex items-center gap-2 transition-colors"
            >
              <Save className="w-4 h-4" /> Save Draft
            </button>
            
            <button 
              onClick={handleNextStage} 
              className="px-6 py-2.5 rounded-lg bg-primary-600 text-white font-medium hover:bg-primary-700 shadow-sm flex items-center gap-2 transition-colors"
            >
              Next Stage <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </EngineerLayout>
  );
}
