import React, { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import toast from "react-hot-toast";
import {
  Building, Users, Cpu, ShieldCheck, StickyNote, Clock, Activity,
  Plus, Trash2, Edit, Save, Search, ArrowLeft, Calendar, Mail,
  Phone, Briefcase, MapPin, Globe, CheckCircle2, AlertTriangle,
  FileText, Shield, HardDrive, Info, FileSpreadsheet, Upload,
  X, CheckCircle, AlertCircle, Download, Ticket, ClipboardList
} from "lucide-react";
import EngineerLayout from "../../components/common/EngineerLayout";

const ASSET_SEARCH_COLUMNS = [
  { label: "All", key: null },
  { label: "OEM", key: "oem" },
  { label: "Asset Name", key: "asset_name" },
  { label: "Type", key: "type" },
  { label: "Model", key: "model_no" },
  { label: "Serial Number", key: "serial_no" },
  { label: "Licenses", key: "license_no" },
  { label: "Expiry Date", key: "expiry_date" },
  { label: "Location", key: "location" },
  { label: "Status", key: "status" },
  { label: "Manual", key: "manual" },
  { label: "OEM Account 1", key: "oem_account_number" },
  { label: "OEM Account 2", key: "oem_account_number_2" },
  { label: "Specs & Notes", key: "specs" }
];

export default function CustomerDetailDashboard() {
  const { id } = useParams();
  const navigate = useNavigate();
  const API_URL = import.meta.env.VITE_API_URL || `http://${window.location.hostname}:5000`;

  const [activeTab, setActiveTab] = useState("overview");
  const [customer, setCustomer] = useState(null);
  const [loading, setLoading] = useState(true);
  const [users, setUsers] = useState([]);

  // Editing state for Basic Info (Screen 3)
  const [isEditingBasic, setIsEditingBasic] = useState(false);
  const [basicForm, setBasicForm] = useState({
    name: "",
    industry: "",
    customer_type: "Enterprise",
    hq_location: "",
    website: "",
    num_users: 0,
    num_sites: 0,
    business_notes: ""
  });

  // Modal / Form state for Office Locations
  const [showLocModal, setShowLocModal] = useState(false);
  const [editingLoc, setEditingLoc] = useState(null);
  const [locForm, setLocForm] = useState({
    location_name: "",
    address: "",
    city: "",
    country: "",
    contact_person: ""
  });

  // Contact/Employee State (Screen 4)
  const [searchContact, setSearchContact] = useState("");
  const [deptFilter, setDeptFilter] = useState("All");
  const [showContactModal, setShowContactModal] = useState(false);
  const [editingContact, setEditingContact] = useState(null);
  const [contactForm, setContactForm] = useState({
    contact_name: "",
    designation: "",
    department: "IT",
    email: "",
    phone: "",
    is_primary: false,
    is_inactive: false
  });

  // Technology State (Screen 5)
  const [showTechModal, setShowTechModal] = useState(false);
  const [editingTech, setEditingTech] = useState(null);
  const [customCategories, setCustomCategories] = useState([]);
  const [customCategoryInput, setCustomCategoryInput] = useState("");
  const [techForm, setTechForm] = useState({
    technology: "Firewall",
    product: "",
    licenses: "",
    oem: ""
  });

  // OEM Contacts State
  const [showOemContactModal, setShowOemContactModal] = useState(false);
  const [editingOemContact, setEditingOemContact] = useState(null);
  const [oemContactForm, setOemContactForm] = useState({
    oem: "",
    name: "",
    phone: "",
    email: "",
    relation: "",
    remarks: ""
  });

  // Support Contract State (Screen 6)
  const [showContractModal, setShowContractModal] = useState(false);
  const [editingContract, setEditingContract] = useState(null);
  const [contractForm, setContractForm] = useState({
    support_type: "Premium",
    coverage: "24x7",
    start_date: "",
    end_date: "",
    status: "Active"
  });

  // Notes & Meetings State (Screen 7)
  const [notesSubTab, setNotesSubTab] = useState("mom"); // mom, action-items, internal-notes
  const [showMomModal, setShowMomModal] = useState(false);
  const [momForm, setMomForm] = useState({
    meeting_title: "",
    meeting_date: new Date().toISOString().split("T")[0],
    participants: "",
    discussion: "",
    internal_notes: "",
    opportunity_name: "",
    next_action_id: "",
    ticket_number: "",
    actionItems: []
  });
  const [newActionItem, setNewActionItem] = useState({
    owner: "",
    task: "",
    due_date: "",
    status: "Pending"
  });

  // Timeline State (Screen 8)
  const [searchTimeline, setSearchTimeline] = useState("");
  const [showTimelineModal, setShowTimelineModal] = useState(false);
  const [timelineForm, setTimelineForm] = useState({
    date: new Date().toISOString().split("T")[0],
    type: "Meeting",
    activity: "",
    description: "",
    owner: ""
  });

  // Direct Add/Edit/Delete Client Assets CRUD States & Methods
  const [selectedAssetIds, setSelectedAssetIds] = useState([]);
  const [hwSearchColumn, setHwSearchColumn] = useState("All");
  const [hwSearchTerm, setHwSearchTerm] = useState("");
  const [licSearchColumn, setLicSearchColumn] = useState("All");
  const [licSearchTerm, setLicSearchTerm] = useState("");
  const [showAssetModal, setShowAssetModal] = useState(false);
  const [editingAsset, setEditingAsset] = useState(null);
  const [assetModalType, setAssetModalType] = useState("hardware"); // hardware or license
  const [assetForm, setAssetForm] = useState({
    oem: "",
    asset_name: "",
    type: "Hardware",
    model_no: "",
    serial_no: "",
    license_no: "",
    expiry_date: "",
    location: "",
    status: "Active",
    manual: "",
    oem_account_number: "",
    oem_account_number_2: "",
    specs: "",
    given_date: new Date().toISOString().split("T")[0]
  });

  // Excel Import States
  const [showExcelModal, setShowExcelModal] = useState(false);
  const [excelModalType, setExcelModalType] = useState('hardware'); // 'hardware' | 'license'
  const [excelStep, setExcelStep] = useState(1); // 1=drop, 2=preview, 3=done
  const [excelFile, setExcelFile] = useState(null);
  const [excelDragging, setExcelDragging] = useState(false);
  const [excelPreview, setExcelPreview] = useState({ valid: [], errors: [], totalParsed: 0 });
  const [excelImporting, setExcelImporting] = useState(false);
  const [excelResult, setExcelResult] = useState(null);
  const excelInputRef = useRef(null);

  const handleOpenAssetModal = (typeVal, asset = null) => {
    setAssetModalType(typeVal);
    if (asset) {
      setEditingAsset(asset);
      setAssetForm({
        oem: asset.oem || "",
        asset_name: asset.asset_name || "",
        type: asset.type || (typeVal === 'license' ? 'Software' : 'Hardware'),
        model_no: asset.model_no || "",
        serial_no: asset.serial_no || "",
        license_no: asset.license_no || "",
        expiry_date: asset.expiry_date ? new Date(asset.expiry_date).toISOString().split("T")[0] : "",
        location: asset.location || "",
        status: asset.status || "Active",
        manual: asset.manual || "",
        oem_account_number: asset.oem_account_number || "",
        oem_account_number_2: asset.oem_account_number_2 || "",
        specs: asset.specs || "",
        given_date: asset.given_date ? new Date(asset.given_date).toISOString().split("T")[0] : new Date().toISOString().split("T")[0]
      });
    } else {
      setEditingAsset(null);
      setAssetForm({
        oem: "",
        asset_name: "",
        type: typeVal === 'license' ? 'Software' : 'Hardware',
        model_no: "",
        serial_no: "",
        license_no: "",
        expiry_date: "",
        location: "",
        status: "Active",
        manual: "",
        oem_account_number: "",
        oem_account_number_2: "",
        specs: "",
        given_date: new Date().toISOString().split("T")[0]
      });
    }
    setShowAssetModal(true);
  };

  const handleSaveAsset = async (e) => {
    e.preventDefault();
    try {
      const token = localStorage.getItem("token");
      const url = editingAsset
        ? `${API_URL}/api/customers/${id}/assets/${editingAsset.id}`
        : `${API_URL}/api/customers/${id}/assets`;

      const method = editingAsset ? "PUT" : "POST";
      const payload = {
        ...assetForm
      };

      const res = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(payload)
      });

      if (res.ok) {
        toast.success(`Client ${assetModalType === "license" ? "license" : "hardware asset"} ${editingAsset ? "updated" : "added"} successfully`);
        setShowAssetModal(false);
        fetchCustomerDetails();
      } else {
        const errData = await res.json();
        toast.error(errData.message || "Failed to save asset");
      }
    } catch (err) {
      console.error(err);
      toast.error("Error saving asset");
    }
  };

  const handleDeleteAsset = async (assetId) => {
    if (!window.confirm("Are you sure you want to delete this client asset?")) return;
    try {
      const token = localStorage.getItem("token");
      const res = await fetch(`${API_URL}/api/customers/${id}/assets/${assetId}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        toast.success("Client asset deleted successfully");
        setSelectedAssetIds(prev => prev.filter(aId => aId !== assetId));
        fetchCustomerDetails();
      } else {
        toast.error("Failed to delete asset");
      }
    } catch (err) {
      console.error(err);
      toast.error("Error deleting asset");
    }
  };

  const handleToggleSelectAsset = (assetId) => {
    setSelectedAssetIds(prev => 
      prev.includes(assetId) ? prev.filter(aId => aId !== assetId) : [...prev, assetId]
    );
  };

  const handleToggleSelectAllAssets = (assetsToSelect) => {
    const assetIds = (assetsToSelect || []).map(a => a.id);
    if (assetIds.length === 0) return;
    const allSelected = assetIds.every(aId => selectedAssetIds.includes(aId));
    if (allSelected) {
      setSelectedAssetIds(prev => prev.filter(aId => !assetIds.includes(aId)));
    } else {
      setSelectedAssetIds(prev => Array.from(new Set([...prev, ...assetIds])));
    }
  };

  const handleDeleteSelectedAssets = async () => {
    if (selectedAssetIds.length === 0) return;
    if (!window.confirm(`Are you sure you want to delete ${selectedAssetIds.length} selected asset(s)?`)) return;
    try {
      const token = localStorage.getItem("token");
      const res = await fetch(`${API_URL}/api/customers/${id}/assets/delete-batch`, {
        method: "POST",
        headers: { 
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}` 
        },
        body: JSON.stringify({ assetIds: selectedAssetIds })
      });
      if (res.ok) {
        toast.success(`${selectedAssetIds.length} asset(s) deleted successfully`);
        setSelectedAssetIds([]);
        fetchCustomerDetails();
      } else {
        toast.error("Failed to delete selected assets");
      }
    } catch (err) {
      console.error(err);
      toast.error("Error deleting selected assets");
    }
  };

  const handleDeleteAllAssets = async () => {
    const totalAssets = customer?.assets?.length || 0;
    if (totalAssets === 0) {
      toast.error("No assets to delete");
      return;
    }
    if (!window.confirm(`DANGER: Are you sure you want to delete ALL ${totalAssets} assets for this customer? This action CANNOT be undone!`)) return;
    try {
      const token = localStorage.getItem("token");
      const res = await fetch(`${API_URL}/api/customers/${id}/assets/delete-batch`, {
        method: "POST",
        headers: { 
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}` 
        },
        body: JSON.stringify({ deleteAll: true })
      });
      if (res.ok) {
        toast.success("All customer assets deleted successfully");
        setSelectedAssetIds([]);
        fetchCustomerDetails();
      } else {
        toast.error("Failed to delete all assets");
      }
    } catch (err) {
      console.error(err);
      toast.error("Error deleting all assets");
    }
  };

  // Excel Import Handlers
  const handleExcelUpload = (type) => {
    setExcelModalType(type);
    setExcelStep(1);
    setExcelFile(null);
    setExcelPreview({ valid: [], errors: [], totalParsed: 0 });
    setExcelResult(null);
    setExcelImporting(false);
    setShowExcelModal(true);
  };

  const handleExportExcel = async () => {
    try {
      const token = localStorage.getItem("token");
      const res = await fetch(`${API_URL}/api/customers/${id}/assets/export`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!res.ok) {
        toast.error("Failed to export assets");
        return;
      }
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${customer?.name || "customer"}_assets.xlsx`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
      toast.success("Assets exported successfully!");
    } catch (err) {
      console.error(err);
      toast.error("Error exporting assets");
    }
  };

  const processExcelFile = useCallback(async (file) => {
    if (!file) return;
    const ext = file.name.split('.').pop().toLowerCase();
    if (!['xlsx', 'xls'].includes(ext)) {
      toast.error('Only .xlsx or .xls files are accepted');
      return;
    }
    setExcelFile(file);
    setExcelImporting(true);
    try {
      const token = localStorage.getItem('token');
      const form = new FormData();
      form.append('file', file);
      form.append('assetType', excelModalType === 'license' ? 'Software' : 'Hardware');
      const res = await fetch(`${API_URL}/api/customers/${id}/assets/import-excel`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: form
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.message || 'Failed to parse file');
        setExcelImporting(false);
        return;
      }
      setExcelPreview(data);
      setExcelStep(2);
    } catch (err) {
      console.error(err);
      toast.error('Error uploading file');
    } finally {
      setExcelImporting(false);
    }
  }, [API_URL, id, excelModalType]);

  const handleExcelConfirm = async () => {
    if (excelPreview.valid.length === 0) {
      toast.error('No valid rows to import');
      return;
    }
    setExcelImporting(true);
    try {
      const token = localStorage.getItem('token');
      const rows = excelPreview.valid.map(r => r.data);
      const res = await fetch(`${API_URL}/api/customers/${id}/assets/import-excel/confirm`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ rows })
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.message || 'Import failed');
        return;
      }
      setExcelResult(data);
      setExcelStep(3);
      fetchCustomerDetails();
    } catch (err) {
      console.error(err);
      toast.error('Error confirming import');
    } finally {
      setExcelImporting(false);
    }
  };

  const handleExcelDrop = useCallback((e) => {
    e.preventDefault();
    setExcelDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) processExcelFile(file);
  }, [processExcelFile]);

  const handleExcelDragOver = (e) => { e.preventDefault(); setExcelDragging(true); };
  const handleExcelDragLeave = () => setExcelDragging(false);

  // Fetch all details
  const fetchCustomerDetails = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem("token");
      const [res, usersRes] = await Promise.all([
        fetch(`${API_URL}/api/customers/${id}/details`, {
          headers: { Authorization: `Bearer ${token}` }
        }),
        fetch(`${API_URL}/api/auth/users`, {
          headers: { Authorization: `Bearer ${token}` }
        })
      ]);

      if (res.ok) {
        const data = await res.json();
        setCustomer(data.customer);
        setCustomCategories(data.customTechCategories || []);
        setBasicForm({
          name: data.customer.name || "",
          industry: data.customer.industry || "",
          customer_type: data.customer.customer_type || "Enterprise",
          hq_location: data.customer.hq_location || "",
          website: data.customer.website || "",
          num_users: data.customer.num_users || 0,
          num_sites: data.customer.num_sites || 0,
          business_notes: data.customer.business_notes || ""
        });
      } else {
        toast.error("Failed to load customer details");
      }

      if (usersRes.ok) {
        const uList = await usersRes.json();
        setUsers(uList);
      }
    } catch (e) {
      console.error(e);
      toast.error("Error fetching data from server");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCustomerDetails();
  }, [id]);

  // Hardware Assets search
  const hardwareAssets = useMemo(
    () => customer?.assets?.filter(a => a.type === "Hardware" || (!a.type && !a.license_no)) || [],
    [customer]
  );

  const filteredHardwareAssets = useMemo(() => {
    const term = hwSearchTerm.trim().toLowerCase();
    if (!term) return hardwareAssets;
    const activeColumns = hwSearchColumn === "All"
      ? ASSET_SEARCH_COLUMNS.filter(c => c.key)
      : ASSET_SEARCH_COLUMNS.filter(c => c.label === hwSearchColumn);
    return hardwareAssets.filter(asset =>
      activeColumns.some(({ key }) => String(asset[key] ?? "").toLowerCase().includes(term))
    );
  }, [hardwareAssets, hwSearchColumn, hwSearchTerm]);

  const hwSearchSuggestions = useMemo(() => {
    const term = hwSearchTerm.trim().toLowerCase();
    if (!term) return [];
    const activeColumns = hwSearchColumn === "All"
      ? ASSET_SEARCH_COLUMNS.filter(c => c.key)
      : ASSET_SEARCH_COLUMNS.filter(c => c.label === hwSearchColumn);
    const values = new Set();
    hardwareAssets.forEach(asset => {
      activeColumns.forEach(({ key }) => {
        const val = asset[key];
        if (val && String(val).toLowerCase().includes(term)) values.add(String(val));
      });
    });
    return Array.from(values).slice(0, 10);
  }, [hardwareAssets, hwSearchColumn, hwSearchTerm]);

  // License Assets search
  const licenseAssets = useMemo(
    () => customer?.assets?.filter(a => a.type === "Software" || (!a.type && a.license_no)) || [],
    [customer]
  );

  const filteredLicenseAssets = useMemo(() => {
    const term = licSearchTerm.trim().toLowerCase();
    if (!term) return licenseAssets;
    const activeColumns = licSearchColumn === "All"
      ? ASSET_SEARCH_COLUMNS.filter(c => c.key)
      : ASSET_SEARCH_COLUMNS.filter(c => c.label === licSearchColumn);
    return licenseAssets.filter(asset =>
      activeColumns.some(({ key }) => String(asset[key] ?? "").toLowerCase().includes(term))
    );
  }, [licenseAssets, licSearchColumn, licSearchTerm]);

  const licSearchSuggestions = useMemo(() => {
    const term = licSearchTerm.trim().toLowerCase();
    if (!term) return [];
    const activeColumns = licSearchColumn === "All"
      ? ASSET_SEARCH_COLUMNS.filter(c => c.key)
      : ASSET_SEARCH_COLUMNS.filter(c => c.label === licSearchColumn);
    const values = new Set();
    licenseAssets.forEach(asset => {
      activeColumns.forEach(({ key }) => {
        const val = asset[key];
        if (val && String(val).toLowerCase().includes(term)) values.add(String(val));
      });
    });
    return Array.from(values).slice(0, 10);
  }, [licenseAssets, licSearchColumn, licSearchTerm]);

  if (loading) {
    return (
      <EngineerLayout>
        <div className="flex items-center justify-center h-screen bg-slate-50 dark:bg-zinc-950">
          <div className="flex flex-col items-center gap-3">
            <div className="w-8 h-8 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin"></div>
            <span className="text-sm text-slate-400">Loading Customer Portal...</span>
          </div>
        </div>
      </EngineerLayout>
    );
  }

  if (!customer) {
    return (
      <EngineerLayout>
        <div className="p-8 text-center bg-slate-50 dark:bg-zinc-950 min-h-screen flex flex-col items-center justify-center">
          <Building className="w-12 h-12 text-slate-455 mb-2" />
          <h2 className="text-xl font-bold">Customer not found</h2>
          <Link to="/admin/customers" className="mt-4 text-indigo-500 font-semibold hover:underline">
            Back to Dashboard
          </Link>
        </div>
      </EngineerLayout>
    );
  }

  // Calculate overall health (Screen 2 indicator)
  const now = new Date();
  const expiringWithin30Days = (dateStr) => {
    if (!dateStr) return false;
    const diff = new Date(dateStr) - now;
    const days = Math.ceil(diff / (1000 * 60 * 60 * 24));
    return days >= 0 && days <= 30;
  };
  const isExpired = (dateStr) => {
    if (!dateStr) return false;
    return new Date(dateStr) < now;
  };

  const healthReasons = [];
  const hasExpiredAsset = (customer.assets || []).some(a => isExpired(a.expiry_date));
  const hasExpiredSupport = (customer.support || []).some(s => s.status === "Expired" || isExpired(s.end_date));
  const hasExpiringAsset = (customer.assets || []).some(a => expiringWithin30Days(a.expiry_date));
  const hasExpiringSupport = (customer.support || []).some(s => expiringWithin30Days(s.end_date));
  const hasPendingActions = (customer.actionItems || []).some(a => a.status === "Pending" || a.status === "In Progress" || a.status === "open");
  const hasRecentTimeline = (customer.timeline || []).some(t => {
    const diff = now - new Date(t.date);
    return diff <= 30 * 24 * 60 * 60 * 1000;
  });
  const hasNoSupportContract = (customer.support || []).length === 0;

  if (hasExpiredAsset) healthReasons.push("Expired Asset");
  if (hasExpiredSupport) healthReasons.push("Expired Support Contract");
  if (hasExpiringAsset) healthReasons.push("Asset Expiring Soon");
  if (hasExpiringSupport) healthReasons.push("Contract Expiring Soon");
  if (hasPendingActions) healthReasons.push("Open Action Items");
  if (!hasRecentTimeline) healthReasons.push("No Recent Engagement");
  if (hasNoSupportContract) healthReasons.push("No Support Purchased");

  let computedHealth = "Green";
  if (hasExpiredAsset || hasExpiredSupport) {
    computedHealth = "Red";
  } else if (hasExpiringAsset || hasExpiringSupport || hasPendingActions || !hasRecentTimeline || hasNoSupportContract) {
    computedHealth = "Amber";
  }

  // --- Handlers ---
  const handleSaveBasic = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch(`${API_URL}/api/customers/${id}/basic`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("token")}`
        },
        body: JSON.stringify(basicForm)
      });
      if (res.ok) {
        toast.success("Basic information updated");
        setIsEditingBasic(false);
        fetchCustomerDetails();
      } else {
        toast.error("Failed to update basic info");
      }
    } catch (e) {
      toast.error("Error communicating with server");
    }
  };

  const handleSaveLocation = async (e) => {
    e.preventDefault();
    try {
      const url = editingLoc
        ? `${API_URL}/api/customers/${id}/locations/${editingLoc.id}`
        : `${API_URL}/api/customers/${id}/locations`;
      const method = editingLoc ? "PUT" : "POST";
      const res = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("token")}`
        },
        body: JSON.stringify(locForm)
      });
      if (res.ok) {
        toast.success(editingLoc ? "Location updated" : "Location added");
        setShowLocModal(false);
        setEditingLoc(null);
        fetchCustomerDetails();
      } else {
        toast.error("Operation failed");
      }
    } catch (e) {
      toast.error("Error communicating with server");
    }
  };

  const handleDeleteLocation = async (locId) => {
    if (!window.confirm("Delete this location?")) return;
    try {
      const res = await fetch(`${API_URL}/api/customers/${id}/locations/${locId}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${localStorage.getItem("token")}` }
      });
      if (res.ok) {
        toast.success("Location deleted");
        fetchCustomerDetails();
      }
    } catch (e) {
      toast.error("Delete failed");
    }
  };

  const handleSaveContact = async (e) => {
    e.preventDefault();
    try {
      const updatedContacts = [...(customer.contacts || [])];
      if (editingContact) {
        const idx = updatedContacts.findIndex(c => c.id === editingContact.id);
        if (idx !== -1) updatedContacts[idx] = { ...updatedContacts[idx], ...contactForm };
      } else {
        updatedContacts.push(contactForm);
      }

      const res = await fetch(`${API_URL}/api/customers/${id}/contacts`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("token")}`
        },
        body: JSON.stringify({ contacts: updatedContacts })
      });
      if (res.ok) {
        toast.success("Contacts saved");
        setShowContactModal(false);
        setEditingContact(null);
        fetchCustomerDetails();
      } else {
        toast.error("Sync failed");
      }
    } catch (e) {
      toast.error("Error saving contact");
    }
  };

  const handleDeleteContact = async (contact) => {
    if (!window.confirm("Remove this contact?")) return;
    try {
      const updatedContacts = (customer.contacts || []).filter(c => c.id !== contact.id);
      const res = await fetch(`${API_URL}/api/customers/${id}/contacts`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("token")}`
        },
        body: JSON.stringify({ contacts: updatedContacts })
      });
      if (res.ok) {
        toast.success("Contact removed");
        fetchCustomerDetails();
      }
    } catch (e) {
      toast.error("Removal failed");
    }
  };

  const handleSaveTech = async (e) => {
    e.preventDefault();
    try {
      const finalCategory = techForm.technology === "Other" ? customCategoryInput.trim() : techForm.technology;
      if (!finalCategory) {
        toast.error("Please select or enter a technology category");
        return;
      }
      const payload = {
        ...techForm,
        technology: finalCategory
      };

      const url = editingTech
        ? `${API_URL}/api/customers/${id}/technologies/${editingTech.id}`
        : `${API_URL}/api/customers/${id}/technologies`;
      const method = editingTech ? "PUT" : "POST";
      const res = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("token")}`
        },
        body: JSON.stringify(payload)
      });
      if (res.ok) {
        toast.success(editingTech ? "Technology updated" : "Technology added");
        setShowTechModal(false);
        setEditingTech(null);
        setCustomCategoryInput("");
        fetchCustomerDetails();
      }
    } catch (e) {
      toast.error("Operation failed");
    }
  };

  const handleDeleteTech = async (techId) => {
    if (!window.confirm("Delete this technology?")) return;
    try {
      const res = await fetch(`${API_URL}/api/customers/${id}/technologies/${techId}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${localStorage.getItem("token")}` }
      });
      if (res.ok) {
        toast.success("Technology deleted");
        fetchCustomerDetails();
      }
    } catch (e) {
      toast.error("Delete failed");
    }
  };

  const handleSaveOemContact = async (e) => {
    e.preventDefault();
    try {
      const token = localStorage.getItem("token");
      const url = editingOemContact
        ? `${API_URL}/api/customers/${id}/oem-contacts/${editingOemContact.id}`
        : `${API_URL}/api/customers/${id}/oem-contacts`;
      const method = editingOemContact ? "PUT" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify(oemContactForm)
      });
      if (res.ok) {
        toast.success(editingOemContact ? "OEM contact updated" : "OEM contact added");
        setShowOemContactModal(false);
        setEditingOemContact(null);
        fetchCustomerDetails();
      } else {
        const err = await res.json();
        toast.error(err.message || "Failed to save OEM contact");
      }
    } catch (e) {
      toast.error("Operation failed");
    }
  };

  const handleDeleteOemContact = async (contactId) => {
    if (!window.confirm("Delete this OEM contact?")) return;
    try {
      const res = await fetch(`${API_URL}/api/customers/${id}/oem-contacts/${contactId}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${localStorage.getItem("token")}` }
      });
      if (res.ok) {
        toast.success("OEM contact deleted");
        fetchCustomerDetails();
      }
    } catch (e) {
      toast.error("Delete failed");
    }
  };

  const handleSaveContract = async (e) => {
    e.preventDefault();
    try {
      const url = editingContract
        ? `${API_URL}/api/customers/${id}/support/${editingContract.id}`
        : `${API_URL}/api/customers/${id}/support`;
      const method = editingContract ? "PUT" : "POST";
      const res = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("token")}`
        },
        body: JSON.stringify(contractForm)
      });
      if (res.ok) {
        toast.success(editingContract ? "Contract updated" : "Contract added");
        setShowContractModal(false);
        setEditingContract(null);
        fetchCustomerDetails();
      }
    } catch (e) {
      toast.error("Operation failed");
    }
  };

  const handleDeleteContract = async (cId) => {
    if (!window.confirm("Delete this contract?")) return;
    try {
      const res = await fetch(`${API_URL}/api/customers/${id}/support/${cId}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${localStorage.getItem("token")}` }
      });
      if (res.ok) {
        toast.success("Contract deleted");
        fetchCustomerDetails();
      }
    } catch (e) {
      toast.error("Delete failed");
    }
  };

  const handleAddActionItem = () => {
    if (!newActionItem.owner || !newActionItem.task) {
      toast.error("Owner and Task details are required");
      return;
    }
    setMomForm(prev => ({
      ...prev,
      actionItems: [...prev.actionItems, newActionItem]
    }));
    setNewActionItem({ owner: "", task: "", due_date: "", status: "Pending" });
  };

  const handleSaveMom = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch(`${API_URL}/api/customers/${id}/moms`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("token")}`
        },
        body: JSON.stringify({
          ...momForm,
          userName: localStorage.getItem("userName") || "Admin"
        })
      });
      if (res.ok) {
        toast.success("MOM logged");
        setShowMomModal(false);
        setMomForm({
          meeting_title: "",
          meeting_date: new Date().toISOString().split("T")[0],
          participants: "",
          discussion: "",
          internal_notes: "",
          opportunity_name: "",
          next_action_id: "",
          ticket_number: "",
          actionItems: []
        });
        fetchCustomerDetails();
      }
    } catch (e) {
      toast.error("Save MOM failed");
    }
  };

  const handleDeleteMom = async (momId) => {
    if (!window.confirm("Delete this MOM record?")) return;
    try {
      const res = await fetch(`${API_URL}/api/customers/${id}/moms/${momId}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${localStorage.getItem("token")}` }
      });
      if (res.ok) {
        toast.success("MOM deleted");
        fetchCustomerDetails();
      }
    } catch (e) {
      toast.error("Delete failed");
    }
  };

  const handleSaveTimeline = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch(`${API_URL}/api/customers/${id}/timeline`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("token")}`
        },
        body: JSON.stringify(timelineForm)
      });
      if (res.ok) {
        toast.success("Timeline entry added");
        setShowTimelineModal(false);
        setTimelineForm({
          date: new Date().toISOString().split("T")[0],
          type: "Meeting",
          activity: "",
          description: "",
          owner: ""
        });
        fetchCustomerDetails();
      }
    } catch (e) {
      toast.error("Save failed");
    }
  };

  const handleDeleteTimeline = async (timeId) => {
    if (!window.confirm("Delete timeline log?")) return;
    try {
      const res = await fetch(`${API_URL}/api/customers/${id}/timeline/${timeId}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${localStorage.getItem("token")}` }
      });
      if (res.ok) {
        toast.success("Log deleted");
        fetchCustomerDetails();
      }
    } catch (e) {
      toast.error("Delete failed");
    }
  };

  return (
    <EngineerLayout>
      <div className="p-8 max-w-[1600px] mx-auto min-h-screen bg-slate-50/50 dark:bg-zinc-950/40 text-slate-800 dark:text-zinc-150">

        {/* Breadcrumb Header */}
        <div className="flex justify-between items-center pb-4 mb-6 border-b border-slate-200 dark:border-zinc-800">
          <div className="flex items-center gap-3">
            <button onClick={() => navigate("/admin/customers")} className="p-2 hover:bg-slate-200 dark:hover:bg-zinc-800 rounded-lg text-slate-500 hover:text-slate-800 dark:hover:text-white transition-colors">
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-mono font-bold text-indigo-500 bg-indigo-500/10 px-2 py-0.5 rounded">CUST-{String(customer.id).padStart(3, '0')}</span>
                <span className="text-xs text-slate-400">Onboarded: {customer.onboarding_date ? new Date(customer.onboarding_date).toLocaleDateString() : 'N/A'}</span>
              </div>
              <h1 className="text-2xl font-bold text-slate-900 dark:text-white mt-1">{customer.name}</h1>
            </div>
          </div>
          <div className="flex gap-2">
            <button onClick={() => { setIsEditingBasic(true); setActiveTab("basic"); }} className="flex items-center gap-1.5 px-3 py-1.5 border border-slate-300 dark:border-zinc-750 hover:bg-slate-100 dark:hover:bg-zinc-850 rounded-lg text-xs font-semibold">
              <Edit className="w-3.5 h-3.5" /> Edit Profile
            </button>
          </div>
        </div>

        {/* Tab Controls */}
        <div className="flex flex-wrap gap-2 mb-6 border-b border-slate-200 dark:border-zinc-800 pb-px overflow-x-auto">
          {[
            { id: "overview", label: "Overview", icon: Building },
            { id: "basic", label: "Basic Info", icon: Info },
            { id: "employees", label: "Contacts", icon: Users },
            { id: "technology", label: "Technology Overview", icon: Cpu },
            { id: "assets", label: "Assets & Renewals", icon: HardDrive },
            { id: "notes", label: "Notes & Meetings", icon: StickyNote },
            { id: "timeline", label: "Timeline", icon: Clock }
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-4 py-2.5 text-xs font-bold uppercase tracking-wider border-b-2 transition-all -mb-px whitespace-nowrap ${activeTab === tab.id
                ? "border-indigo-600 text-indigo-600 dark:text-indigo-400 dark:border-indigo-400 bg-indigo-500/5"
                : "border-transparent text-slate-500 hover:text-slate-800 dark:text-zinc-400 dark:hover:text-white"
                }`}
            >
              <tab.icon className="w-4 h-4" />
              {tab.label}
            </button>
          ))}
        </div>

        {/* TAB CONTENTS */}
        <div className="space-y-6">

          {/* Overview Tab (Screen 2) */}
          {activeTab === "overview" && (
            <div className="space-y-6">
              {/* Core Cards Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">

                {/* Health Score Card */}
                <div className="p-6 rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-sm flex flex-col justify-between">
                  <div>
                    <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Health Status</span>
                    <div
                      className="group relative flex items-center gap-2 mt-2 cursor-pointer w-fit"
                    >
                      <span className={`w-3.5 h-3.5 rounded-full ${computedHealth === "Green" ? "bg-emerald-500" :
                        computedHealth === "Amber" ? "bg-amber-500" : "bg-red-500"
                        }`} />
                      <span className="text-xl font-bold">{computedHealth}</span>

                      {/* Custom Tooltip */}
                      {healthReasons.length > 0 && (
                        <div className="absolute left-0 top-full mt-2 hidden group-hover:block z-50 bg-slate-900 text-white dark:bg-zinc-800 dark:text-zinc-100 text-[11px] rounded-lg py-2 px-3 shadow-xl w-52 pointer-events-none transition-all duration-200">
                          <div className="font-bold mb-1 border-b border-slate-700 dark:border-zinc-700 pb-1 text-slate-400 dark:text-zinc-400 uppercase tracking-wider text-[9px]">
                            Health Status Reasons
                          </div>
                          <ul className="list-disc pl-3.5 space-y-1 text-left">
                            {healthReasons.map((reason, rIdx) => {
                              const isReasonRed = reason.toLowerCase().includes('expired') || reason.toLowerCase().includes('red');
                              return (
                                <li
                                  key={rIdx}
                                  className={isReasonRed ? 'text-red-400 font-semibold' : 'text-amber-400 font-medium'}
                                >
                                  {reason}
                                </li>
                              );
                            })}
                          </ul>
                          {/* Arrow pointing upwards */}
                          <div className="absolute bottom-full left-4 border-4 border-transparent border-b-slate-900 dark:border-b-zinc-800" />
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="mt-4 pt-3 border-t border-slate-100 dark:border-zinc-800 flex justify-between text-xs text-slate-450">
                    <span>Status: <strong className="text-slate-700 dark:text-white capitalize">{customer.status}</strong></span>
                    <span>Last Activity: <strong className="text-slate-700 dark:text-white">{customer.timeline?.[0]?.date ? new Date(customer.timeline[0].date).toLocaleDateString() : 'N/A'}</strong></span>
                  </div>
                </div>

                {/* Sales Card */}
                <div className="p-6 rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-sm flex flex-col justify-between">
                  <div>
                    <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Sales Status</span>
                    <div className="flex items-center justify-between mt-2">
                      <span className="text-3xl font-bold text-indigo-650 dark:text-indigo-400">
                        {customer.opportunities?.filter(o => o.stage_status === 'In Progress' || o.current_stage < 7).length || 0}
                      </span>
                      <span className="text-xs text-slate-400">Open Opportunities</span>
                    </div>
                  </div>
                  <div className="mt-4 pt-3 border-t border-slate-100 dark:border-zinc-800 flex justify-between items-center text-xs">
                    <span className="text-slate-450">Last Act: <strong className="text-slate-705 dark:text-white">{customer.opportunities?.[0]?.updated_at ? new Date(customer.opportunities[0].updated_at).toLocaleDateString() : 'N/A'}</strong></span>
                    <Link to="/sales/dashboard" className="text-indigo-500 hover:underline font-bold">Sales Portal →</Link>
                  </div>
                </div>

                {/* Asset Summary Card */}
                <div className="p-6 rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-sm flex flex-col justify-between">
                  <div>
                    <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Asset Summary</span>
                    <div className="grid grid-cols-3 gap-2 mt-3 text-center">
                      <div>
                        <p className="text-lg font-bold text-slate-800 dark:text-white">{customer.assets?.filter(a => !a.license_no).length || 0}</p>
                        <p className="text-[10px] text-slate-455 font-semibold uppercase">Hardware</p>
                      </div>
                      <div>
                        <p className="text-lg font-bold text-slate-800 dark:text-white">{customer.assets?.filter(a => a.license_no).length || 0}</p>
                        <p className="text-[10px] text-slate-455 font-semibold uppercase">Licenses</p>
                      </div>
                      <div>
                        <p className="text-lg font-bold text-slate-800 dark:text-white">{customer.support?.length || 0}</p>
                        <p className="text-[10px] text-slate-455 font-semibold uppercase">Contracts</p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Renewal Summary Card */}
                <div className="p-6 rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-sm flex flex-col justify-between">
                  <div>
                    <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Renewal Summary</span>
                    <div className="grid grid-cols-2 gap-4 mt-3 text-center">
                      <div>
                        <p className="text-xl font-bold text-amber-600 dark:text-amber-450">
                          {(customer.assets?.filter(a => { if (!a.expiry_date) return false; const diff = new Date(a.expiry_date) - now; const days = Math.ceil(diff / (1000 * 60 * 60 * 24)); return days >= 0 && days <= 90; }).length || 0) + (customer.support?.filter(s => { if (!s.end_date) return false; const diff = new Date(s.end_date) - now; const days = Math.ceil(diff / (1000 * 60 * 60 * 24)); return days >= 0 && days <= 90; }).length || 0)}
                        </p>
                        <p className="text-[10px] text-slate-455 font-semibold uppercase">Due 90 Days</p>
                      </div>
                      <div>
                        <p className="text-xl font-bold text-red-650 dark:text-red-400">
                          {(customer.assets?.filter(a => isExpired(a.expiry_date)).length || 0) + (customer.support?.filter(s => s.status === 'Expired' || isExpired(s.end_date)).length || 0)}
                        </p>
                        <p className="text-[10px] text-slate-455 font-semibold uppercase">Expired</p>
                      </div>
                    </div>
                  </div>
                </div>

              </div>

              {/* Middle Section: Customer Details & Tech Summary */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Sales Status Card */}
                <div className="lg:col-span-2 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-xl p-6 shadow-sm flex flex-col justify-between">
                  <div>
                    <h2 className="text-sm font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 pl-2 border-l-2 border-indigo-500 mb-4">
                      Sales Status
                    </h2>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs border-collapse">
                        <thead className="bg-slate-50 dark:bg-zinc-800/50 text-slate-550 dark:text-slate-400 uppercase sticky top-0 font-semibold border-b border-slate-100 dark:border-zinc-800">
                          <tr>
                            <th className="px-4 py-2">Opportunity</th>
                            <th className="px-4 py-2">Next Action</th>
                            <th className="px-4 py-2">Dependency</th>
                            <th className="px-4 py-2">Due Date</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-zinc-800">
                          {customer.opportunities?.map((opp) => {
                            const pendingActions = (opp.next_actions || []).filter(act => !act.completed);
                            return (
                            <tr key={opp.id} className="hover:bg-slate-50 dark:hover:bg-zinc-850/20 text-slate-750 dark:text-slate-255 align-top">
                              <td className="px-4 py-3 font-semibold text-indigo-600 dark:text-indigo-400">
                                <Link to={`/sales/${opp.id}`} className="hover:underline">
                                  {opp.opportunity_name}
                                </Link>
                              </td>
                              <td className="px-4 py-3">
                                <div className="space-y-2">
                                  {pendingActions.length > 0 ? (
                                    pendingActions.map((act, idx) => (
                                      <div key={idx} className="h-6 flex items-center">
                                        {act.next_item ? (
                                          <span className="bg-indigo-50 text-indigo-700 dark:bg-indigo-950/20 dark:text-indigo-400 px-2 py-0.5 rounded font-medium text-[11px]">
                                            {act.next_item}
                                          </span>
                                        ) : (
                                          <span className="text-slate-400 italic text-[11px]">—</span>
                                        )}
                                      </div>
                                    ))
                                  ) : (
                                    <span className="text-slate-400 italic text-[11px]">—</span>
                                  )}
                                </div>
                              </td>
                              <td className="px-4 py-3">
                                <div className="space-y-2">
                                  {pendingActions.length > 0 ? (
                                    pendingActions.map((act, idx) => (
                                      <div key={idx} className="h-6 flex items-center">
                                        {act.dependency ? (
                                          <span className="bg-amber-50 text-amber-700 dark:bg-amber-950/20 dark:text-amber-400 px-2 py-0.5 rounded font-medium text-[11px]">
                                            {act.dependency}
                                          </span>
                                        ) : (
                                          <span className="text-slate-400 italic text-[11px]">—</span>
                                        )}
                                      </div>
                                    ))
                                  ) : (
                                    <span className="text-slate-400 italic text-[11px]">—</span>
                                  )}
                                </div>
                              </td>
                              <td className="px-4 py-3">
                                <div className="space-y-2">
                                  {pendingActions.length > 0 ? (
                                    pendingActions.map((act, idx) => (
                                      <div key={idx} className="h-6 flex items-center font-mono text-slate-500 dark:text-slate-400 text-[11px] whitespace-nowrap">
                                        {act.due_date ? new Date(act.due_date).toLocaleDateString() : <span className="text-slate-400 italic">—</span>}
                                      </div>
                                    ))
                                  ) : (
                                    <span className="text-slate-400 italic text-[11px]">—</span>
                                  )}
                                </div>
                              </td>
                            </tr>
                            );
                          })}
                          {(!customer.opportunities || customer.opportunities.length === 0) && (
                            <tr>
                              <td colSpan="4" className="px-4 py-6 text-center text-slate-455 italic">
                                No sales opportunities registered for this customer.
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>

                {/* Technology Summary Card */}
                <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-xl p-6 shadow-sm flex flex-col justify-between">
                  <div>
                    <h2 className="text-sm font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 pl-2 border-l-2 border-indigo-500 mb-4">
                      Technology Summary
                    </h2>
                    <div className="space-y-3">
                      {customer.technologies?.map((tech) => (
                        <div key={tech.id} className="flex justify-between items-center text-xs p-2.5 rounded bg-slate-50 dark:bg-zinc-800/30 border border-slate-100 dark:border-zinc-800">
                          <span className="font-bold text-slate-900 dark:text-white">{tech.technology}</span>
                          <span className="text-slate-500 dark:text-zinc-400">{tech.product}</span>
                        </div>
                      ))}
                      {(!customer.technologies || customer.technologies.length === 0) && (
                        <p className="text-xs text-slate-400 italic">No technologies registered yet</p>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Lower Section: Utilization & Recent Activities */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

                {/* Employee Utilization Table */}
                <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-xl p-6 shadow-sm flex flex-col h-72">
                  <div className="pb-3 border-b border-slate-200 dark:border-zinc-800 flex items-center gap-2">
                    <Users className="w-4 h-4 text-indigo-500" />
                    <h2 className="text-sm font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">Employee Utilization</h2>
                  </div>
                  <div className="flex-1 overflow-auto mt-3">
                    <table className="w-full text-left text-sm border-collapse">
                      <thead className="bg-slate-50 dark:bg-zinc-800/50 text-xs uppercase text-slate-500 sticky top-0">
                        <tr>
                          <th className="px-4 py-2">Engineer</th>
                          <th className="px-4 py-2">Tickets Assigned</th>
                          <th className="px-4 py-2">Last Activity</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-zinc-800">
                        {customer.employeeUtilization?.map((util, idx) => (
                          <tr key={idx} className="hover:bg-slate-50 dark:hover:bg-zinc-850/20">
                            <td className="px-4 py-3 font-semibold text-slate-800 dark:text-slate-200">{util.engineer}</td>
                            <td className="px-4 py-3 text-slate-600 dark:text-slate-350">{util.ticketsAssigned ?? 0}</td>
                            <td className="px-4 py-3 text-slate-500 font-mono text-xs">
                              {util.lastActivity ? new Date(util.lastActivity).toLocaleDateString() : 'N/A'}
                            </td>
                          </tr>
                        ))}
                        {(!customer.employeeUtilization || customer.employeeUtilization.length === 0) && (
                          <tr>
                            <td colSpan="3" className="px-4 py-6 text-center text-slate-400 italic">No ticket activity found for this customer</td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Recent Activities (Last 5 Timeline Entries) */}
                <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-xl p-6 shadow-sm overflow-hidden flex flex-col h-72">
                  <div className="pb-3 border-b border-slate-200 dark:border-zinc-800 flex items-center gap-2">
                    <Activity className="w-4 h-4 text-indigo-500" />
                    <h2 className="text-sm font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">Recent Activities (Last 5 Entries)</h2>
                  </div>
                  <div className="flex-1 overflow-auto mt-3">
                    <table className="w-full text-left text-sm">
                      <thead className="bg-slate-50 dark:bg-zinc-800/50 text-xs uppercase text-slate-500 sticky top-0">
                        <tr>
                          <th className="px-4 py-2 w-32">Date</th>
                          <th className="px-4 py-2 w-48">Type</th>
                          <th className="px-4 py-2">Activity Details</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-zinc-800">
                        {customer.timeline?.slice(0, 5).map((act, idx) => (
                          <tr key={idx} className="hover:bg-slate-50 dark:hover:bg-zinc-800/30">
                            <td className="px-4 py-3 text-slate-500">{new Date(act.date).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })}</td>
                            <td className="px-4 py-3 font-semibold text-slate-800 dark:text-slate-200">{act.type}</td>
                            <td className="px-4 py-3 text-slate-600 dark:text-slate-400">{act.activity}</td>
                          </tr>
                        ))}
                        {(!customer.timeline || customer.timeline.length === 0) && (
                          <tr>
                            <td colSpan="3" className="px-4 py-6 text-center text-slate-400">No activities logged</td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>

              </div>
            </div>
          )}

          {/* Basic Info Tab (Screen 3) */}
          {activeTab === "basic" && (
            <div className="space-y-6">
              <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-xl p-6 shadow-sm">
                <div className="flex justify-between items-center mb-6">
                  <h2 className="text-sm font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 pl-2 border-l-2 border-indigo-500">
                    Organization Info
                  </h2>
                  <button
                    onClick={() => {
                      if (isEditingBasic) {
                        setIsEditingBasic(false);
                      } else {
                        setIsEditingBasic(true);
                      }
                    }}
                    className="flex items-center gap-1.5 px-3.5 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-650 rounded-lg text-xs font-semibold transition-colors"
                  >
                    {isEditingBasic ? "Cancel" : <><Edit className="w-3.5 h-3.5" /> Edit Profile</>}
                  </button>
                </div>

                <form onSubmit={handleSaveBasic} className="space-y-5">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                    <div>
                      <label className="block text-xs font-bold uppercase text-slate-450 dark:text-zinc-550 mb-1.5">Customer Name</label>
                      <input
                        required
                        type="text"
                        readOnly={!isEditingBasic}
                        className={`w-full px-3 py-2 rounded-lg border text-sm focus:ring-2 focus:ring-indigo-500 outline-none ${isEditingBasic ? 'bg-white dark:bg-zinc-900 border-slate-250 dark:border-zinc-750' : 'bg-slate-50 dark:bg-zinc-950/20 border-transparent cursor-not-allowed'
                          }`}
                        value={basicForm.name}
                        onChange={e => setBasicForm({ ...basicForm, name: e.target.value })}
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold uppercase text-slate-450 dark:text-zinc-550 mb-1.5">Industry Type</label>
                      <input
                        type="text"
                        readOnly={!isEditingBasic}
                        className={`w-full px-3 py-2 rounded-lg border text-sm focus:ring-2 focus:ring-indigo-500 outline-none ${isEditingBasic ? 'bg-white dark:bg-zinc-900 border-slate-250 dark:border-zinc-750' : 'bg-slate-50 dark:bg-zinc-950/20 border-transparent cursor-not-allowed'
                          }`}
                        value={basicForm.industry}
                        onChange={e => setBasicForm({ ...basicForm, industry: e.target.value })}
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold uppercase text-slate-450 dark:text-zinc-550 mb-1.5">Customer Type</label>
                      {isEditingBasic ? (
                        <select
                          className="w-full px-3 py-2 rounded-lg border border-slate-250 dark:border-zinc-750 bg-white dark:bg-zinc-900 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                          value={basicForm.customer_type}
                          onChange={e => setBasicForm({ ...basicForm, customer_type: e.target.value })}
                        >
                          <option value="Enterprise">Enterprise</option>
                          <option value="SME">SME</option>
                          <option value="Startup">Startup</option>
                          <option value="Government">Government</option>
                        </select>
                      ) : (
                        <input
                          type="text"
                          readOnly
                          className="w-full px-3 py-2 rounded-lg border border-transparent bg-slate-50 dark:bg-zinc-950/20 text-sm cursor-not-allowed"
                          value={basicForm.customer_type}
                        />
                      )}
                    </div>
                    <div>
                      <label className="block text-xs font-bold uppercase text-slate-450 dark:text-zinc-550 mb-1.5">HQ Location</label>
                      <input
                        type="text"
                        readOnly={!isEditingBasic}
                        className={`w-full px-3 py-2 rounded-lg border text-sm focus:ring-2 focus:ring-indigo-500 outline-none ${isEditingBasic ? 'bg-white dark:bg-zinc-900 border-slate-250 dark:border-zinc-750' : 'bg-slate-50 dark:bg-zinc-950/20 border-transparent cursor-not-allowed'
                          }`}
                        value={basicForm.hq_location}
                        onChange={e => setBasicForm({ ...basicForm, hq_location: e.target.value })}
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold uppercase text-slate-450 dark:text-zinc-550 mb-1.5">Website</label>
                      <input
                        type="text"
                        readOnly={!isEditingBasic}
                        className={`w-full px-3 py-2 rounded-lg border text-sm focus:ring-2 focus:ring-indigo-500 outline-none ${isEditingBasic ? 'bg-white dark:bg-zinc-900 border-slate-250 dark:border-zinc-750' : 'bg-slate-50 dark:bg-zinc-950/20 border-transparent cursor-not-allowed'
                          }`}
                        value={basicForm.website}
                        onChange={e => setBasicForm({ ...basicForm, website: e.target.value })}
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold uppercase text-slate-450 dark:text-zinc-550 mb-1.5">Support Type</label>
                      <input
                        type="text"
                        readOnly
                        className="w-full px-3 py-2 rounded-lg border border-transparent bg-slate-50 dark:bg-zinc-950/20 text-sm cursor-not-allowed font-medium text-slate-700 dark:text-zinc-300"
                        value={(() => {
                          const activeContracts = customer.support?.filter(s => s.status !== 'Expired' && !isExpired(s.end_date)) || [];
                          if (activeContracts.length === 0) return "No Support";
                          return [...new Set(activeContracts.map(s => s.support_type))].join(', ');
                        })()}
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-bold uppercase text-slate-450 dark:text-zinc-550 mb-1.5">Users</label>
                        <input
                          type="number"
                          readOnly={!isEditingBasic}
                          className={`w-full px-3 py-2 rounded-lg border text-sm focus:ring-2 focus:ring-indigo-500 outline-none ${isEditingBasic ? 'bg-white dark:bg-zinc-900 border-slate-250 dark:border-zinc-750' : 'bg-slate-50 dark:bg-zinc-950/20 border-transparent cursor-not-allowed'
                            }`}
                          value={basicForm.num_users}
                          onChange={e => setBasicForm({ ...basicForm, num_users: parseInt(e.target.value) || 0 })}
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold uppercase text-slate-450 dark:text-zinc-550 mb-1.5">Sites</label>
                        <input
                          type="number"
                          readOnly={!isEditingBasic}
                          className={`w-full px-3 py-2 rounded-lg border text-sm focus:ring-2 focus:ring-indigo-500 outline-none ${isEditingBasic ? 'bg-white dark:bg-zinc-900 border-slate-250 dark:border-zinc-750' : 'bg-slate-50 dark:bg-zinc-950/20 border-transparent cursor-not-allowed'
                            }`}
                          value={basicForm.num_sites}
                          onChange={e => setBasicForm({ ...basicForm, num_sites: parseInt(e.target.value) || 0 })}
                        />
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase text-slate-450 dark:text-zinc-550 mb-1.5">Business Notes</label>
                    <textarea
                      rows={3}
                      readOnly={!isEditingBasic}
                      className={`w-full px-3 py-2 rounded-lg border text-sm focus:ring-2 focus:ring-indigo-500 outline-none resize-none ${isEditingBasic ? 'bg-white dark:bg-zinc-900 border-slate-250 dark:border-zinc-750' : 'bg-slate-50 dark:bg-zinc-950/20 border-transparent cursor-not-allowed'
                        }`}
                      value={basicForm.business_notes}
                      onChange={e => setBasicForm({ ...basicForm, business_notes: e.target.value })}
                    />
                  </div>

                  {isEditingBasic && (
                    <div className="flex justify-end gap-3 pt-2">
                      <button type="submit" className="flex items-center gap-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-bold shadow-sm">
                        <Save className="w-3.5 h-3.5" /> Save Changes
                      </button>
                    </div>
                  )}
                </form>
              </div>

              {/* Office Locations */}
              <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-xl p-6 shadow-sm space-y-4">
                <div className="flex justify-between items-center">
                  <h2 className="text-sm font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 pl-2 border-l-2 border-indigo-500">
                    Office Locations
                  </h2>
                  <button
                    onClick={() => {
                      setLocForm({ location_name: "", address: "", city: "", country: "", contact_person: "" });
                      setEditingLoc(null);
                      setShowLocModal(true);
                    }}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-600 dark:bg-indigo-900/30 dark:hover:bg-indigo-900/50 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-900/30 rounded-lg text-xs font-bold"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add Location
                  </button>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm border-collapse">
                    <thead>
                      <tr className="border-b border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-800/40 text-xs uppercase text-slate-500">
                        <th className="p-3">Location</th>
                        <th className="p-3">Address</th>
                        <th className="p-3">City</th>
                        <th className="p-3">Country</th>
                        <th className="p-3">Contact Person</th>
                        <th className="p-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-zinc-800">
                      {customer.locations?.map((loc) => (
                        <tr key={loc.id} className="hover:bg-slate-50 dark:hover:bg-zinc-850/20 group">
                          <td className="p-3 font-semibold">{loc.location_name}</td>
                          <td className="p-3 text-slate-500">{loc.address || "—"}</td>
                          <td className="p-3 text-slate-500">{loc.city || "—"}</td>
                          <td className="p-3 text-slate-500">{loc.country || "—"}</td>
                          <td className="p-3 font-medium text-slate-800 dark:text-slate-200">{loc.contact_person || "—"}</td>
                          <td className="p-3 text-right">
                            <div className="flex items-center justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                              <button onClick={() => { setEditingLoc(loc); setLocForm(loc); setShowLocModal(true); }} className="text-slate-500 hover:text-indigo-600">
                                <Edit className="w-4 h-4" />
                              </button>
                              <button onClick={() => handleDeleteLocation(loc.id)} className="text-slate-500 hover:text-red-600">
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                      {(!customer.locations || customer.locations.length === 0) && (
                        <tr>
                          <td colSpan="6" className="p-4 text-center text-slate-400 italic">No locations registered</td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* Employee Details Tab (Screen 4) */}
          {activeTab === "employees" && (
            <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-xl p-6 shadow-sm space-y-6">

              {/* Header Controls */}
              <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <h2 className="text-sm font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 pl-2 border-l-2 border-indigo-500">
                  Employee Contacts
                </h2>
                <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
                  <div className="relative flex-1 md:flex-initial">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                    <input
                      type="text"
                      placeholder="Search contacts..."
                      className="w-full pl-9 pr-4 py-2 border border-slate-250 dark:border-zinc-750 bg-white dark:bg-zinc-900 text-xs rounded-lg outline-none focus:ring-2 focus:ring-indigo-500"
                      value={searchContact}
                      onChange={e => setSearchContact(e.target.value)}
                    />
                  </div>
                  <button
                    onClick={() => {
                      setContactForm({ contact_name: "", designation: "", department: "IT", email: "", phone: "", is_primary: false, is_inactive: false });
                      setEditingContact(null);
                      setShowContactModal(true);
                    }}
                    className="flex items-center gap-1.5 px-3 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-bold"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add Contact
                  </button>
                </div>
              </div>

              {/* Department Filters */}
              <div className="flex flex-wrap gap-2">
                {["All", "IT", "Management", "Finance", "Procurement", "Security"].map(dept => (
                  <button
                    key={dept}
                    onClick={() => setDeptFilter(dept)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all ${deptFilter === dept
                      ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                      : 'bg-white hover:bg-slate-50 text-slate-600 border-slate-200 dark:bg-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:border-zinc-850'
                      }`}
                  >
                    {dept}
                  </button>
                ))}
              </div>

              {/* Contacts Table */}
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-800/40 text-xs uppercase text-slate-500">
                      <th className="p-3">Name</th>
                      <th className="p-3">Designation</th>
                      <th className="p-3">Department</th>
                      <th className="p-3">Email</th>
                      <th className="p-3">Mobile</th>
                      <th className="p-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-zinc-800">
                    {customer.contacts
                      ?.filter(c => {
                        const term = searchContact.toLowerCase();
                        const matchesSearch = c.contact_name.toLowerCase().includes(term) || (c.email || "").toLowerCase().includes(term);
                        const matchesDept = deptFilter === "All" || (c.department || "IT").toLowerCase() === deptFilter.toLowerCase();
                        return matchesSearch && matchesDept;
                      })
                      .map((c) => (
                        <tr key={c.id} className="hover:bg-slate-50 dark:hover:bg-zinc-850/20 group">
                          <td className={`p-3 font-semibold ${c.is_inactive ? 'text-red-600 dark:text-red-400' : 'text-slate-900 dark:text-white'}`}>{c.contact_name}</td>
                          <td className="p-3 text-slate-600 dark:text-zinc-350">{c.designation || "—"}</td>
                          <td className="p-3">
                            <span className="px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider rounded bg-slate-100 text-slate-700 dark:bg-zinc-800 dark:text-zinc-300">
                              {c.department || "IT"}
                            </span>
                          </td>
                          <td className="p-3 text-slate-500 font-mono text-xs">{c.email || "—"}</td>
                          <td className="p-3 text-slate-500 font-mono text-xs">{c.phone || "—"}</td>
                          <td className="p-3 text-right">
                            <div className="flex items-center justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                              <button onClick={() => { setEditingContact(c); setContactForm(c); setShowContactModal(true); }} className="text-slate-500 hover:text-indigo-600">
                                <Edit className="w-4 h-4" />
                              </button>
                              <button onClick={() => handleDeleteContact(c)} className="text-slate-500 hover:text-red-600">
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    {(!customer.contacts || customer.contacts.length === 0) && (
                      <tr>
                        <td colSpan="6" className="p-4 text-center text-slate-400 italic">No contacts registered</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Technology Overview Tab (Screen 5) */}
          {activeTab === "technology" && (
            <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-xl p-6 shadow-sm space-y-4">
              <div className="flex justify-between items-center">
                <h2 className="text-sm font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 pl-2 border-l-2 border-indigo-500">
                  Technologies Overview
                </h2>
                <button
                  onClick={() => {
                    setTechForm({ technology: "Firewall", product: "", licenses: "", oem: "" });
                    setCustomCategoryInput("");
                    setEditingTech(null);
                    setShowTechModal(true);
                  }}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-650 rounded-lg text-xs font-bold border border-indigo-200 dark:bg-indigo-950/20 dark:text-indigo-400 dark:border-indigo-900/30"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Technology
                </button>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-800/40 text-xs uppercase text-slate-500">
                      <th className="p-3">OEM</th>
                      <th className="p-3">Technology</th>
                      <th className="p-3">Product Model</th>
                      <th className="p-3">Licenses Detail</th>
                      <th className="p-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-zinc-800">
                    {customer.technologies?.map((tech) => (
                      <tr key={tech.id} className="hover:bg-slate-50 dark:hover:bg-zinc-850/20 group">
                        <td className="p-3 font-semibold text-slate-900 dark:text-white">{tech.oem || "—"}</td>
                        <td className="p-3 font-semibold text-slate-900 dark:text-white">{tech.technology}</td>
                        <td className="p-3 font-medium text-slate-700 dark:text-slate-300">{tech.product}</td>
                        <td className="p-3 text-slate-500">{tech.licenses || "—"}</td>
                        <td className="p-3 text-right">
                          <div className="flex items-center justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                            <button onClick={() => { setEditingTech(tech); setTechForm(tech); setCustomCategoryInput(""); setShowTechModal(true); }} className="text-slate-500 hover:text-indigo-600">
                              <Edit className="w-4 h-4" />
                            </button>
                            <button onClick={() => handleDeleteTech(tech.id)} className="text-slate-500 hover:text-red-600">
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                    {(!customer.technologies || customer.technologies.length === 0) && (
                      <tr>
                        <td colSpan="6" className="p-4 text-center text-slate-400 italic">No technologies listed</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* OEM Information Table */}
          {activeTab === "technology" && (
            <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-xl p-6 shadow-sm space-y-4">
              <div className="flex justify-between items-center">
                <h2 className="text-sm font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 pl-2 border-l-2 border-indigo-500">
                  OEM Information
                </h2>
                <button
                  onClick={() => {
                    setEditingOemContact(null);
                    setOemContactForm({ oem: "", name: "", phone: "", email: "", relation: "", remarks: "" });
                    setShowOemContactModal(true);
                  }}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-650 rounded-lg text-xs font-bold border border-indigo-200 dark:bg-indigo-950/20 dark:text-indigo-400 dark:border-indigo-900/30"
                >
                  <Plus className="w-3.5 h-3.5" /> Add OEM Contact
                </button>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-800/40 text-xs uppercase text-slate-500">
                      <th className="p-3">OEM</th>
                      <th className="p-3">Name</th>
                      <th className="p-3">Phone</th>
                      <th className="p-3">Email</th>
                      <th className="p-3">Relation</th>
                      <th className="p-3">Remarks</th>
                      <th className="p-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-zinc-800">
                    {customer.oemContacts?.map((oc) => (
                      <tr key={oc.id} className="hover:bg-slate-50 dark:hover:bg-zinc-850/20 group">
                        <td className="p-3 font-semibold text-slate-900 dark:text-white">{oc.oem}</td>
                        <td className="p-3 text-slate-700 dark:text-slate-300">{oc.name || "—"}</td>
                        <td className="p-3 text-slate-600 dark:text-slate-400 font-mono text-xs">{oc.phone || "—"}</td>
                        <td className="p-3 text-indigo-600 dark:text-indigo-400 text-xs">{oc.email || "—"}</td>
                        <td className="p-3 text-slate-600 dark:text-slate-400">{oc.relation || "—"}</td>
                        <td className="p-3 text-slate-500 max-w-[180px] truncate" title={oc.remarks}>{oc.remarks || "—"}</td>
                        <td className="p-3 text-right">
                          <div className="flex items-center justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                            <button
                              onClick={() => {
                                setEditingOemContact(oc);
                                setOemContactForm({ oem: oc.oem, name: oc.name || "", phone: oc.phone || "", email: oc.email || "", relation: oc.relation || "", remarks: oc.remarks || "" });
                                setShowOemContactModal(true);
                              }}
                              className="text-slate-500 hover:text-indigo-600"
                            >
                              <Edit className="w-4 h-4" />
                            </button>
                            <button onClick={() => handleDeleteOemContact(oc.id)} className="text-slate-500 hover:text-red-600">
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                    {(!customer.oemContacts || customer.oemContacts.length === 0) && (
                      <tr>
                        <td colSpan="7" className="p-4 text-center text-slate-400 italic">No OEM contacts listed</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Assets & Renewals Tab (Screen 6) */}
          {activeTab === "assets" && (
            <div className="space-y-6">

              {/* Renewal Alerts Widgets */}
              <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-xl p-6 shadow-sm space-y-3">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">Renewal Alerts</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
                  {[
                    { label: "Expired", count: (customer.assets?.filter(a => isExpired(a.expiry_date)).length || 0) + (customer.support?.filter(s => s.status === 'Expired' || isExpired(s.end_date)).length || 0), color: "bg-red-50 text-red-700 border-red-200 dark:bg-red-950/20 dark:text-red-400 dark:border-red-900/30" },
                    { label: "30 Days Remaining", count: (customer.assets?.filter(a => { if (!a.expiry_date) return false; const diff = new Date(a.expiry_date) - now; const days = Math.ceil(diff / (1000 * 60 * 60 * 24)); return days >= 0 && days <= 30; }).length || 0) + (customer.support?.filter(s => { if (!s.end_date) return false; const diff = new Date(s.end_date) - now; const days = Math.ceil(diff / (1000 * 60 * 60 * 24)); return days >= 0 && days <= 30; }).length || 0), color: "bg-amber-50 text-amber-755 border-amber-255 dark:bg-amber-950/20 dark:text-amber-400 dark:border-amber-900/30" },
                    { label: "60 Days Remaining", count: (customer.assets?.filter(a => { if (!a.expiry_date) return false; const diff = new Date(a.expiry_date) - now; const days = Math.ceil(diff / (1000 * 60 * 60 * 24)); return days > 30 && days <= 60; }).length || 0) + (customer.support?.filter(s => { if (!s.end_date) return false; const diff = new Date(s.end_date) - now; const days = Math.ceil(diff / (1000 * 60 * 60 * 24)); return days > 30 && days <= 60; }).length || 0), color: "bg-yellow-50 text-yellow-755 border-yellow-255 dark:bg-yellow-950/10 dark:text-yellow-400 dark:border-yellow-900/30" },
                    { label: "90 Days Remaining", count: (customer.assets?.filter(a => { if (!a.expiry_date) return false; const diff = new Date(a.expiry_date) - now; const days = Math.ceil(diff / (1000 * 60 * 60 * 24)); return days > 60 && days <= 90; }).length || 0) + (customer.support?.filter(s => { if (!s.end_date) return false; const diff = new Date(s.end_date) - now; const days = Math.ceil(diff / (1000 * 60 * 60 * 24)); return days > 60 && days <= 90; }).length || 0), color: "bg-indigo-50 text-indigo-755 border-indigo-255 dark:bg-indigo-950/20 dark:text-indigo-400 dark:border-indigo-900/30" }
                  ].map((alert, idx) => (
                    <div key={idx} className={`p-4 rounded-xl border flex items-center justify-between font-bold ${alert.color}`}>
                      <span className="text-xs uppercase tracking-wide flex items-center gap-1.5">
                        <AlertTriangle className="w-4 h-4" /> {alert.label}
                      </span>
                      <span className="text-lg">{alert.count}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Hardware Assets */}
              <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-xl p-6 shadow-sm space-y-4">
                <div className="flex justify-between items-center">
                  <h2 className="text-sm font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 pl-2 border-l-2 border-indigo-500">
                    Hardware Assets
                  </h2>
                  <div className="flex items-center gap-2">
                    {selectedAssetIds.length > 0 && (
                      <button
                        onClick={handleDeleteSelectedAssets}
                        className="flex items-center gap-1.5 px-3 py-1.5 bg-red-600 hover:bg-red-700 text-white rounded-lg text-xs font-bold shadow-sm transition-all cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" /> Delete Selected ({selectedAssetIds.length})
                      </button>
                    )}
                    <button
                      onClick={handleDeleteAllAssets}
                      className="flex items-center gap-1.5 px-3 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 rounded-lg text-xs font-bold border border-rose-200 dark:bg-rose-950/20 dark:text-rose-400 dark:border-rose-900/30 cursor-pointer"
                      title="Delete all assets for this customer"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> Delete All Assets
                    </button>
                    <button
                      onClick={handleExportExcel}
                      className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-705 rounded-lg text-xs font-bold border border-blue-200 dark:bg-blue-950/20 dark:text-blue-400 dark:border-blue-900/30 cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" /> Export Excel
                    </button>
                    <button
                      onClick={() => handleOpenAssetModal('hardware')}
                      className="flex items-center gap-1.5 px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-655 rounded-lg text-xs font-bold border border-indigo-200 dark:bg-indigo-950/20 dark:text-indigo-400 dark:border-indigo-900/30 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" /> Add Asset
                    </button>
                    <button
                      onClick={() => handleExcelUpload('hardware')}
                      className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 rounded-lg text-xs font-bold border border-emerald-200 dark:bg-emerald-950/20 dark:text-emerald-400 dark:border-emerald-900/30 cursor-pointer"
                    >
                      <FileSpreadsheet className="w-3.5 h-3.5" /> Import Excel
                    </button>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={hwSearchColumn}
                    onChange={(e) => setHwSearchColumn(e.target.value)}
                    className="text-xs rounded-lg border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-slate-700 dark:text-slate-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-400"
                  >
                    {ASSET_SEARCH_COLUMNS.map(c => (
                      <option key={c.label} value={c.label}>{c.label}</option>
                    ))}
                  </select>
                  <div className="relative flex-1 min-w-[220px] max-w-sm">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      list="hw-asset-search-suggestions"
                      value={hwSearchTerm}
                      onChange={(e) => setHwSearchTerm(e.target.value)}
                      placeholder={hwSearchColumn === "All" ? "Search all columns…" : `Search ${hwSearchColumn}…`}
                      className="w-full pl-8 pr-8 py-2 text-xs rounded-lg border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-slate-700 dark:text-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-400"
                    />
                    <datalist id="hw-asset-search-suggestions">
                      {hwSearchSuggestions.map(s => <option key={s} value={s} />)}
                    </datalist>
                    {hwSearchTerm && (
                      <button
                        onClick={() => setHwSearchTerm("")}
                        className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                        title="Clear search"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                  {hwSearchTerm && (
                    <span className="text-[11px] text-slate-450">{filteredHardwareAssets.length} of {hardwareAssets.length} match</span>
                  )}
                </div>

                <div className="overflow-auto max-h-[530px] border border-slate-200 dark:border-zinc-800 rounded-xl">
                  <table className="w-full text-left text-xs border-collapse min-w-[1700px]">
                    <thead className="sticky top-0 bg-white dark:bg-zinc-900 z-10 shadow-[0_1px_0_0_rgba(226,232,240,1)] dark:shadow-[0_1px_0_0_rgba(63,63,70,1)]">
                      <tr className="bg-slate-50 dark:bg-zinc-800/40 text-xs uppercase text-slate-500">
                        <th className="p-3 w-10 text-center">
                          <input
                            type="checkbox"
                            className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                            checked={
                              filteredHardwareAssets.length > 0 &&
                              filteredHardwareAssets.every(a => selectedAssetIds.includes(a.id))
                            }
                            onChange={() => handleToggleSelectAllAssets(filteredHardwareAssets)}
                          />
                        </th>
                        <th className="p-3">OEM</th>
                        <th className="p-3">Asset Name</th>
                        <th className="p-3">Type</th>
                        <th className="p-3">Model</th>
                        <th className="p-3">Serial Number</th>
                        <th className="p-3">Licenses</th>
                        <th className="p-3">Expiry Date</th>
                        <th className="p-3">Location</th>
                        <th className="p-3">Status</th>
                        <th className="p-3">Manual</th>
                        <th className="p-3">OEM Account 1</th>
                        <th className="p-3">OEM Account 2</th>
                        <th className="p-3">Specs & Notes</th>
                        <th className="p-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-zinc-800">
                      {filteredHardwareAssets.map((asset) => (
                        <tr key={asset.id} className={`hover:bg-slate-50 dark:hover:bg-zinc-850/20 group ${selectedAssetIds.includes(asset.id) ? 'bg-indigo-50/40 dark:bg-indigo-950/20' : ''}`}>
                          <td className="p-3 text-center">
                            <input 
                              type="checkbox"
                              className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                              checked={selectedAssetIds.includes(asset.id)}
                              onChange={() => handleToggleSelectAsset(asset.id)}
                            />
                          </td>
                          <td className="p-3 font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                            <Shield className="w-4 h-4 text-indigo-500" />
                            {asset.oem || "—"}
                          </td>
                          <td className="p-3 font-medium text-slate-700 dark:text-slate-350">{asset.asset_name || "—"}</td>
                          <td className="p-3 text-slate-500">{asset.type || "Hardware"}</td>
                          <td className="p-3 text-slate-700 dark:text-slate-300">{asset.model_no || "—"}</td>
                          <td className="p-3 font-mono text-xs text-slate-500">{asset.serial_no || "—"}</td>
                          <td className="p-3 text-slate-500 max-w-[150px] truncate" title={asset.license_no}>{asset.license_no || "—"}</td>
                          <td className="p-3 font-mono text-xs text-slate-500">
                            {asset.expiry_date ? new Date(asset.expiry_date).toLocaleDateString() : "—"}
                          </td>
                          <td className="p-3 text-slate-500">{asset.location || "—"}</td>
                          <td className="p-3">
                            <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${asset.status === 'Active' ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/20 dark:text-emerald-455' :
                                asset.status === 'EOL' ? 'bg-red-50 text-red-700 dark:bg-red-950/20 dark:text-red-400' :
                                  'bg-amber-50 text-amber-700 dark:bg-amber-950/20 dark:text-amber-400'
                              }`}>
                              {asset.status || "Active"}
                            </span>
                          </td>
                          <td className="p-3 text-slate-500">{asset.manual || "—"}</td>
                          <td className="p-3 font-mono text-xs text-slate-500">{asset.oem_account_number || "—"}</td>
                          <td className="p-3 font-mono text-xs text-slate-500">{asset.oem_account_number_2 || "—"}</td>
                          <td className="p-3 text-slate-500 max-w-[150px] truncate" title={asset.specs}>{asset.specs || "—"}</td>
                          <td className="p-3 text-right">
                            <div className="flex items-center justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                              <button onClick={() => handleOpenAssetModal('hardware', asset)} className="text-slate-500 hover:text-indigo-650" title="Edit Asset">
                                <Edit className="w-4 h-4" />
                              </button>
                              <button onClick={() => handleDeleteAsset(asset.id)} className="text-slate-500 hover:text-red-600" title="Delete Asset">
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                      {filteredHardwareAssets.length === 0 && (
                        <tr>
                          <td colSpan="15" className="p-4 text-center text-slate-400 italic">
                            {hardwareAssets.length === 0 ? "No hardware assets registered" : "No assets match your search"}
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Licenses Assets */}
              <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-xl p-6 shadow-sm space-y-4">
                <div className="flex justify-between items-center">
                  <h2 className="text-sm font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 pl-2 border-l-2 border-indigo-500">
                    Licenses
                  </h2>
                  <div className="flex items-center gap-2">
                    {selectedAssetIds.length > 0 && (
                      <button
                        onClick={handleDeleteSelectedAssets}
                        className="flex items-center gap-1.5 px-3 py-1.5 bg-red-600 hover:bg-red-700 text-white rounded-lg text-xs font-bold shadow-sm transition-all cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" /> Delete Selected ({selectedAssetIds.length})
                      </button>
                    )}
                    <button
                      onClick={handleDeleteAllAssets}
                      className="flex items-center gap-1.5 px-3 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 rounded-lg text-xs font-bold border border-rose-200 dark:bg-rose-950/20 dark:text-rose-400 dark:border-rose-900/30 cursor-pointer"
                      title="Delete all assets for this customer"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> Delete All Assets
                    </button>
                    <button
                      onClick={handleExportExcel}
                      className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-705 rounded-lg text-xs font-bold border border-blue-200 dark:bg-blue-950/20 dark:text-blue-400 dark:border-blue-900/30 cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" /> Export Excel
                    </button>
                    <button
                      onClick={() => handleOpenAssetModal('license')}
                      className="flex items-center gap-1.5 px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-655 rounded-lg text-xs font-bold border border-indigo-200 dark:bg-indigo-950/20 dark:text-indigo-400 dark:border-indigo-900/30 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" /> Add License
                    </button>
                    <button
                      onClick={() => handleExcelUpload('license')}
                      className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 rounded-lg text-xs font-bold border border-emerald-200 dark:bg-emerald-950/20 dark:text-emerald-400 dark:border-emerald-900/30 cursor-pointer"
                    >
                      <FileSpreadsheet className="w-3.5 h-3.5" /> Import Excel
                    </button>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={licSearchColumn}
                    onChange={(e) => setLicSearchColumn(e.target.value)}
                    className="text-xs rounded-lg border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-slate-700 dark:text-slate-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-400"
                  >
                    {ASSET_SEARCH_COLUMNS.map(c => (
                      <option key={c.label} value={c.label}>{c.label}</option>
                    ))}
                  </select>
                  <div className="relative flex-1 min-w-[220px] max-w-sm">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      list="lic-asset-search-suggestions"
                      value={licSearchTerm}
                      onChange={(e) => setLicSearchTerm(e.target.value)}
                      placeholder={licSearchColumn === "All" ? "Search all columns…" : `Search ${licSearchColumn}…`}
                      className="w-full pl-8 pr-8 py-2 text-xs rounded-lg border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-slate-700 dark:text-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-400"
                    />
                    <datalist id="lic-asset-search-suggestions">
                      {licSearchSuggestions.map(s => <option key={s} value={s} />)}
                    </datalist>
                    {licSearchTerm && (
                      <button
                        onClick={() => setLicSearchTerm("")}
                        className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                        title="Clear search"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                  {licSearchTerm && (
                    <span className="text-[11px] text-slate-450">{filteredLicenseAssets.length} of {licenseAssets.length} match</span>
                  )}
                </div>

                <div className="overflow-auto max-h-[530px] border border-slate-200 dark:border-zinc-800 rounded-xl">
                  <table className="w-full text-left text-xs border-collapse min-w-[1700px]">
                    <thead className="sticky top-0 bg-white dark:bg-zinc-900 z-10 shadow-[0_1px_0_0_rgba(226,232,240,1)] dark:shadow-[0_1px_0_0_rgba(63,63,70,1)]">
                      <tr className="bg-slate-50 dark:bg-zinc-800/40 text-xs uppercase text-slate-500">
                        <th className="p-3 w-10 text-center">
                          <input
                            type="checkbox"
                            className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                            checked={
                              filteredLicenseAssets.length > 0 &&
                              filteredLicenseAssets.every(a => selectedAssetIds.includes(a.id))
                            }
                            onChange={() => handleToggleSelectAllAssets(filteredLicenseAssets)}
                          />
                        </th>
                        <th className="p-3">OEM</th>
                        <th className="p-3">Asset Name</th>
                        <th className="p-3">Type</th>
                        <th className="p-3">Model</th>
                        <th className="p-3">Serial Number</th>
                        <th className="p-3">Licenses</th>
                        <th className="p-3">Expiry Date</th>
                        <th className="p-3">Location</th>
                        <th className="p-3">Status</th>
                        <th className="p-3">Manual</th>
                        <th className="p-3">OEM Account 1</th>
                        <th className="p-3">OEM Account 2</th>
                        <th className="p-3">Specs & Notes</th>
                        <th className="p-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-zinc-800">
                      {filteredLicenseAssets.map((asset) => (
                        <tr key={asset.id} className={`hover:bg-slate-50 dark:hover:bg-zinc-850/20 group ${selectedAssetIds.includes(asset.id) ? 'bg-indigo-50/40 dark:bg-indigo-950/20' : ''}`}>
                          <td className="p-3 text-center">
                            <input 
                              type="checkbox"
                              className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                              checked={selectedAssetIds.includes(asset.id)}
                              onChange={() => handleToggleSelectAsset(asset.id)}
                            />
                          </td>
                          <td className="p-3 font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                            <ShieldCheck className="w-4 h-4 text-emerald-500" />
                            {asset.oem || "—"}
                          </td>
                          <td className="p-3 font-medium text-slate-700 dark:text-slate-355">{asset.asset_name || "—"}</td>
                          <td className="p-3 text-slate-500">{asset.type || "Software"}</td>
                          <td className="p-3 text-slate-750 dark:text-slate-300">{asset.model_no || "—"}</td>
                          <td className="p-3 font-mono text-xs text-slate-500">{asset.serial_no || "—"}</td>
                          <td className="p-3 text-slate-500 max-w-[150px] truncate" title={asset.license_no}>{asset.license_no || "—"}</td>
                          <td className="p-3 font-mono text-xs text-slate-500">
                            {asset.expiry_date ? new Date(asset.expiry_date).toLocaleDateString() : "—"}
                          </td>
                          <td className="p-3 text-slate-500">{asset.location || "—"}</td>
                          <td className="p-3">
                            <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${asset.status === 'Active' ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/20 dark:text-emerald-455' :
                                asset.status === 'EOL' ? 'bg-red-50 text-red-700 dark:bg-red-950/20 dark:text-red-400' :
                                  'bg-amber-50 text-amber-700 dark:bg-amber-950/20 dark:text-amber-400'
                              }`}>
                              {asset.status || "Active"}
                            </span>
                          </td>
                          <td className="p-3 text-slate-500">{asset.manual || "—"}</td>
                          <td className="p-3 font-mono text-xs text-slate-500">{asset.oem_account_number || "—"}</td>
                          <td className="p-3 font-mono text-xs text-slate-500">{asset.oem_account_number_2 || "—"}</td>
                          <td className="p-3 text-slate-500 max-w-[150px] truncate" title={asset.specs}>{asset.specs || "—"}</td>
                          <td className="p-3 text-right">
                            <div className="flex items-center justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                              <button onClick={() => handleOpenAssetModal('license', asset)} className="text-slate-500 hover:text-indigo-650" title="Edit License">
                                <Edit className="w-4 h-4" />
                              </button>
                              <button onClick={() => handleDeleteAsset(asset.id)} className="text-slate-500 hover:text-red-600" title="Delete License">
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                      {filteredLicenseAssets.length === 0 && (
                        <tr>
                          <td colSpan="15" className="p-4 text-center text-slate-400 italic">
                            {licenseAssets.length === 0 ? "No license assets registered" : "No licenses match your search"}
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Support Purchased contracts */}
              <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-xl p-6 shadow-sm space-y-4">
                <div className="flex justify-between items-center">
                  <h2 className="text-sm font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 pl-2 border-l-2 border-indigo-500">
                    Support Purchased
                  </h2>
                  <button
                    onClick={() => {
                      setContractForm({ support_type: "Premium", coverage: "24x7", start_date: "", end_date: "", status: "Active" });
                      setEditingContract(null);
                      setShowContractModal(true);
                    }}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-650 rounded-lg text-xs font-bold border border-indigo-200 dark:bg-indigo-950/20 dark:text-indigo-400 dark:border-indigo-900/30"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add Support
                  </button>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm border-collapse">
                    <thead>
                      <tr className="border-b border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-800/40 text-xs uppercase text-slate-500">
                        <th className="p-3">Support Type</th>
                        <th className="p-3">Coverage</th>
                        <th className="p-3">Start Date</th>
                        <th className="p-3">End Date</th>
                        <th className="p-3">Status</th>
                        <th className="p-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-zinc-800">
                      {customer.support?.map((c) => (
                        <tr key={c.id} className="hover:bg-slate-50 dark:hover:bg-zinc-850/20 group">
                          <td className="p-3 font-semibold text-slate-900 dark:text-white">{c.support_type}</td>
                          <td className="p-3 text-slate-600 dark:text-slate-350">{c.coverage}</td>
                          <td className="p-3 text-slate-500 font-mono text-xs">{c.start_date ? new Date(c.start_date).toLocaleDateString() : "—"}</td>
                          <td className="p-3 text-slate-500 font-mono text-xs">{c.end_date ? new Date(c.end_date).toLocaleDateString() : "—"}</td>
                          <td className="p-3">
                            <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${isExpired(c.end_date) || c.status === 'Expired'
                              ? 'bg-red-50 text-red-700 dark:bg-red-950/20 dark:text-red-400'
                              : expiringWithin30Days(c.end_date)
                                ? 'bg-amber-50 text-amber-700 dark:bg-amber-950/20 dark:text-amber-400'
                                : 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/20 dark:text-emerald-450'
                              }`}>
                              {isExpired(c.end_date) ? "Expired" : c.status}
                            </span>
                          </td>
                          <td className="p-3 text-right">
                            <div className="flex items-center justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                              <button onClick={() => { setEditingContract(c); setContractForm(c); setShowContractModal(true); }} className="text-slate-500 hover:text-indigo-600">
                                <Edit className="w-4 h-4" />
                              </button>
                              <button onClick={() => handleDeleteContract(c.id)} className="text-slate-500 hover:text-red-600">
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                      {(!customer.support || customer.support.length === 0) && (
                        <tr>
                          <td colSpan="6" className="p-4 text-center text-slate-400 italic">No support packages registered</td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* Notes & Meetings Tab (Screen 7) */}
          {activeTab === "notes" && (
            <div className="space-y-6">
              {/* Sub-tabs Row */}
              <div className="flex gap-2 border-b border-slate-200 dark:border-zinc-800 pb-2">
                {[
                  { id: "next-steps", label: "Next Steps" },
                  { id: "mom", label: "MOM" },
                  { id: "action-items", label: "Action Items" },
                  { id: "internal-notes", label: "Internal Notes" }
                ].map(subTab => (
                  <button
                    key={subTab.id}
                    onClick={() => setNotesSubTab(subTab.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all ${notesSubTab === subTab.id
                      ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                      : 'bg-white hover:bg-slate-50 text-slate-600 border-slate-200 dark:bg-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:border-zinc-850'
                      }`}
                  >
                    {subTab.label}
                  </button>
                ))}
              </div>

              {/* Next Steps Sub-tab */}
              {notesSubTab === "next-steps" && (() => {
                const pendingSteps = (customer.opportunities || []).flatMap(opp =>
                  (opp.next_actions || [])
                    .filter(na => na.next_item && !na.completed)
                    .map(na => ({ ...na, opportunity_id: opp.id, opportunity_name: opp.opportunity_name }))
                );
                return (
                  <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-xl p-6 shadow-sm space-y-4">
                    <h2 className="text-sm font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                      Pending Next Steps (from Sales)
                    </h2>
                    <div className="space-y-3">
                      {pendingSteps.map((na) => (
                        <div key={na.id} className="border border-slate-200 dark:border-zinc-800 rounded-xl p-4 flex flex-wrap items-start justify-between gap-3">
                          <div className="space-y-1">
                            <Link to={`/sales/${na.opportunity_id}`} className="text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1">
                              <Briefcase className="w-3 h-3" /> {na.opportunity_name}
                            </Link>
                            <p className="text-sm font-semibold text-slate-800 dark:text-white">{na.next_item}</p>
                            <div className="flex flex-wrap gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                              {na.dependency && (
                                <span className="px-1.5 py-0.5 rounded bg-amber-50 dark:bg-amber-950/20 text-amber-700 dark:text-amber-400 font-semibold">
                                  Dependency: {na.dependency}
                                </span>
                              )}
                              {na.due_date && (
                                <span className="font-mono">Due {new Date(na.due_date).toLocaleDateString()}</span>
                              )}
                            </div>
                            {na.remarks && (
                              <p className="text-xs text-slate-500 dark:text-slate-400 italic mt-1">{na.remarks}</p>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              setMomForm(prev => ({
                                ...prev,
                                opportunity_name: na.opportunity_name,
                                next_action_id: na.id
                              }));
                              setShowMomModal(true);
                            }}
                            className="flex items-center gap-1.5 px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 dark:bg-indigo-950/20 dark:hover:bg-indigo-950/40 dark:text-indigo-400 rounded-lg text-xs font-bold transition-colors whitespace-nowrap"
                          >
                            <Plus className="w-3.5 h-3.5" /> Log Meeting
                          </button>
                        </div>
                      ))}
                      {pendingSteps.length === 0 && (
                        <p className="text-sm text-slate-400 italic">No pending next steps from sales opportunities.</p>
                      )}
                    </div>
                  </div>
                );
              })()}

              {/* MOM Sub-tab */}
              {notesSubTab === "mom" && (
                <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-xl p-6 shadow-sm space-y-6">
                  <div className="flex justify-between items-center">
                    <h2 className="text-sm font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                      Minutes of Meetings (MOM)
                    </h2>
                    <button
                      onClick={() => setShowMomModal(true)}
                      className="flex items-center gap-1.5 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-bold"
                    >
                      <Plus className="w-3.5 h-3.5" /> Add Meeting
                    </button>
                  </div>

                  <div className="space-y-4">
                    {customer.moms?.map((mom) => (
                      <div key={mom.id} className="border border-slate-200 dark:border-zinc-800 p-5 rounded-xl space-y-3 relative group">
                        <button onClick={() => handleDeleteMom(mom.id)} className="absolute top-4 right-4 text-slate-400 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity">
                          <Trash2 className="w-4 h-4" />
                        </button>

                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 dark:border-zinc-850 pb-2">
                          <div>
                            <h3 className="font-bold text-slate-900 dark:text-white">{mom.meeting_title}</h3>
                            <p className="text-xs text-slate-450 mt-0.5">Participants: {mom.participants || "N/A"}</p>
                            {(mom.opportunity_name || mom.ticket_number) && (
                              <div className="flex flex-wrap gap-2 mt-1.5">
                                {mom.opportunity_name && (
                                  <span className="px-2 py-0.5 rounded bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 font-semibold text-[11px] border border-indigo-200 dark:border-indigo-800 flex items-center gap-1">
                                    <Briefcase className="w-3 h-3 text-indigo-500" /> Opp: {mom.opportunity_name}
                                  </span>
                                )}
                                {mom.ticket_number && (
                                  <span className="px-2 py-0.5 rounded bg-sky-50 dark:bg-sky-950/40 text-sky-700 dark:text-sky-300 font-semibold text-[11px] border border-sky-200 dark:border-sky-800 flex items-center gap-1">
                                    <Ticket className="w-3 h-3 text-sky-500" /> Ticket: {mom.ticket_number}
                                  </span>
                                )}
                                {mom.next_action_id && (() => {
                                  const linkedStep = customer?.opportunities
                                    ?.flatMap(opp => opp.next_actions || [])
                                    .find(na => na.id === mom.next_action_id);
                                  return linkedStep ? (
                                    <span className="px-2 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 font-semibold text-[11px] border border-emerald-200 dark:border-emerald-800 flex items-center gap-1">
                                      <ClipboardList className="w-3 h-3 text-emerald-500" /> Next Step: {linkedStep.next_item}
                                    </span>
                                  ) : null;
                                })()}
                              </div>
                            )}
                          </div>
                          <span className="text-xs text-slate-450 font-mono flex items-center gap-1"><Calendar className="w-3.5 h-3.5" /> {new Date(mom.meeting_date).toLocaleDateString()}</span>
                        </div>

                        <div>
                          <p className="text-xs text-slate-400 uppercase font-bold">Discussion Summary</p>
                          <p className="text-sm text-slate-700 dark:text-slate-300 mt-1 whitespace-pre-wrap">{mom.discussion || "No summary provided."}</p>
                        </div>

                        {/* Action items generated from MOM */}
                        {customer.actionItems?.filter(i => i.mom_id === mom.id).length > 0 && (
                          <div className="pt-2">
                            <p className="text-xs text-slate-400 uppercase font-bold mb-2">Meeting Action Items</p>
                            <div className="border border-slate-150 dark:border-zinc-850 rounded-lg overflow-hidden">
                              <table className="w-full text-left text-xs border-collapse">
                                <thead className="bg-slate-50 dark:bg-zinc-800/40 text-slate-500 uppercase">
                                  <tr>
                                    <th className="p-2">Owner</th>
                                    <th className="p-2">Task</th>
                                    <th className="p-2">Due Date</th>
                                    <th className="p-2">Status</th>
                                  </tr>
                                </thead>
                                <tbody>
                                  {customer.actionItems?.filter(i => i.mom_id === mom.id).map((item) => (
                                    <tr key={item.id} className="border-t border-slate-100 dark:border-zinc-850 text-slate-655 dark:text-slate-350">
                                      <td className="p-2 font-semibold">{item.owner}</td>
                                      <td className="p-2">{item.task}</td>
                                      <td className="p-2 font-mono">{item.due_date ? new Date(item.due_date).toLocaleDateString() : "—"}</td>
                                      <td className="p-2">
                                        <span className={`px-1.5 py-0.2 rounded font-bold text-[9px] uppercase ${item.status === 'Completed' ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/20 dark:text-emerald-450' : 'bg-amber-50 text-amber-700 dark:bg-amber-950/20 dark:text-amber-400'
                                          }`}>
                                          {item.status}
                                        </span>
                                      </td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          </div>
                        )}
                      </div>
                    ))}
                    {(!customer.moms || customer.moms.length === 0) && (
                      <p className="text-sm text-slate-400 italic">No meetings logged yet</p>
                    )}
                  </div>
                </div>
              )}

              {/* Action Items Sub-tab */}
              {notesSubTab === "action-items" && (
                <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-xl p-6 shadow-sm space-y-4">
                  <h2 className="text-sm font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                    All Customer Action Items
                  </h2>

                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm border-collapse">
                      <thead>
                        <tr className="border-b border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-800/40 text-xs uppercase text-slate-500">
                          <th className="p-3">Owner</th>
                          <th className="p-3">Task Description</th>
                          <th className="p-3">Due Date</th>
                          <th className="p-3">Status</th>
                          <th className="p-3 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-zinc-800">
                        {customer.actionItems?.map((item) => (
                          <tr key={item.id} className="hover:bg-slate-50 dark:hover:bg-zinc-850/20">
                            <td className="p-3 font-semibold">{item.owner}</td>
                            <td className="p-3">{item.task}</td>
                            <td className="p-3 font-mono text-xs">{item.due_date ? new Date(item.due_date).toLocaleDateString() : "—"}</td>
                            <td className="p-3">
                              <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${item.status === "Completed"
                                ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/20 dark:text-emerald-450'
                                : 'bg-amber-50 text-amber-700 dark:bg-amber-950/20 dark:text-amber-400'
                                }`}>
                                {item.status}
                              </span>
                            </td>
                            <td className="p-3 text-right">
                              <button
                                onClick={async () => {
                                  const nextStatus = item.status === "Completed" ? "Pending" : "Completed";
                                  const res = await fetch(`${API_URL}/api/customers/${id}/action-items/${item.id}`, {
                                    method: "PUT",
                                    headers: {
                                      "Content-Type": "application/json",
                                      Authorization: `Bearer ${localStorage.getItem("token")}`
                                    },
                                    body: JSON.stringify({ ...item, status: nextStatus })
                                  });
                                  if (res.ok) {
                                    toast.success(`Marked as ${nextStatus}`);
                                    fetchCustomerDetails();
                                  }
                                }}
                                className="text-xs font-semibold text-indigo-500 hover:underline"
                              >
                                Toggle Status
                              </button>
                            </td>
                          </tr>
                        ))}
                        {(!customer.actionItems || customer.actionItems.length === 0) && (
                          <tr>
                            <td colSpan="5" className="p-4 text-center text-slate-400 italic">No action items registered</td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}



              {/* Internal Notes Sub-tab */}
              {notesSubTab === "internal-notes" && (
                <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-xl p-6 shadow-sm space-y-4">
                  <h2 className="text-sm font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                    Internal Interaction Notes
                  </h2>
                  <div className="space-y-4">
                    {customer.moms?.filter(m => m.internal_notes).map((mom) => (
                      <div key={mom.id} className="p-4 border border-slate-150 dark:border-zinc-850 bg-slate-50/50 dark:bg-zinc-900/10 rounded-xl space-y-1.5">
                        <div className="flex justify-between items-center text-[10px] text-slate-400">
                          <span className="font-bold">{mom.meeting_title}</span>
                          <span className="font-mono">{new Date(mom.meeting_date).toLocaleDateString()}</span>
                        </div>
                        <p className="text-sm text-slate-700 dark:text-slate-300 font-medium italic">"{mom.internal_notes}"</p>
                      </div>
                    ))}
                    {(!customer.moms || customer.moms.filter(m => m.internal_notes).length === 0) && (
                      <p className="text-sm text-slate-400 italic">No internal notes logged</p>
                    )}
                  </div>
                </div>
              )}

            </div>
          )}

          {/* Timeline Tab (Screen 8) */}
          {activeTab === "timeline" && (
            <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-xl p-6 shadow-sm space-y-6">

              {/* Header Controls */}
              <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <h2 className="text-sm font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 pl-2 border-l-2 border-indigo-500">
                  Customer Timeline History
                </h2>
                <div className="flex flex-wrap items-center gap-3 w-full md:w-auto font-bold">
                  <div className="relative flex-1 md:flex-initial">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                    <input
                      type="text"
                      placeholder="Search activity..."
                      className="w-full pl-9 pr-4 py-2 border border-slate-250 dark:border-zinc-750 bg-white dark:bg-zinc-900 text-xs rounded-lg outline-none focus:ring-2 focus:ring-indigo-500"
                      value={searchTimeline}
                      onChange={e => setSearchTimeline(e.target.value)}
                    />
                  </div>
                  <button
                    onClick={() => {
                      setTimelineForm({
                        date: new Date().toISOString().split("T")[0],
                        type: "Meeting",
                        activity: "",
                        description: "",
                        owner: localStorage.getItem("userName") || ""
                      });
                      setShowTimelineModal(true);
                    }}
                    className="flex items-center gap-1.5 px-3 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-bold"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add Activity
                  </button>
                </div>
              </div>

              {/* Timeline Table */}
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-800/40 text-xs uppercase text-slate-500">
                      <th className="p-3">Date</th>
                      <th className="p-3">Type</th>
                      <th className="p-3">Activity</th>
                      <th className="p-3">Description</th>
                      <th className="p-3">Owner</th>
                      <th className="p-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-zinc-800">
                    {customer.timeline
                      ?.filter(t => t.activity.toLowerCase().includes(searchTimeline.toLowerCase()) || (t.description || "").toLowerCase().includes(searchTimeline.toLowerCase()))
                      .map((log) => (
                        <tr key={log.id} className="hover:bg-slate-50 dark:hover:bg-zinc-850/20 group">
                          <td className="p-3 font-mono text-xs text-slate-500">{new Date(log.date).toLocaleDateString()}</td>
                          <td className="p-3">
                            <span className={`px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider rounded ${log.type === 'Meeting' ? 'bg-blue-50 text-blue-700 dark:bg-blue-950/20 dark:text-blue-400' :
                              log.type === 'Escalation' ? 'bg-red-50 text-red-700 dark:bg-red-950/20 dark:text-red-400' :
                                log.type === 'Implementation' ? 'bg-purple-50 text-purple-700 dark:bg-purple-950/20 dark:text-purple-400' :
                                  'bg-slate-100 text-slate-700 dark:bg-zinc-800 dark:text-zinc-350'
                              }`}>
                              {log.type}
                            </span>
                          </td>
                          <td className="p-3 font-semibold text-slate-900 dark:text-white">{log.activity}</td>
                          <td className="p-3 text-slate-500 max-w-xs truncate" title={log.description}>{log.description || "—"}</td>
                          <td className="p-3 font-medium text-slate-800 dark:text-slate-200">{log.owner || "—"}</td>
                          <td className="p-3 text-right">
                            <button onClick={() => handleDeleteTimeline(log.id)} className="text-slate-400 hover:text-red-600 opacity-0 group-hover:opacity-100 transition-opacity">
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    {(!customer.timeline || customer.timeline.length === 0) && (
                      <tr>
                        <td colSpan="6" className="p-4 text-center text-slate-400 italic">No timeline logs found</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

        </div>
      </div>

      {/* 1. Office Location Modal */}
      {showLocModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 dark:bg-black/80 backdrop-blur-xs">
          <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-xl w-full max-w-md shadow-xl overflow-hidden flex flex-col">
            <div className="flex items-center justify-between p-5 border-b border-slate-150 dark:border-zinc-800">
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                {editingLoc ? "Edit Office Location" : "Add Office Location"}
              </h2>
              <button onClick={() => setShowLocModal(false)} className="text-slate-400 hover:text-slate-600">✕</button>
            </div>
            <form onSubmit={handleSaveLocation} className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Location Name *</label>
                <input required type="text" className="w-full px-3 py-2 border rounded-lg text-sm bg-white dark:bg-zinc-900" placeholder="e.g. Branch Office" value={locForm.location_name} onChange={e => setLocForm({ ...locForm, location_name: e.target.value })} />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Address</label>
                <textarea rows={2} className="w-full px-3 py-2 border rounded-lg text-sm bg-white dark:bg-zinc-900 resize-none" value={locForm.address} onChange={e => setLocForm({ ...locForm, address: e.target.value })} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-500 mb-1">City</label>
                  <input type="text" className="w-full px-3 py-2 border rounded-lg text-sm bg-white dark:bg-zinc-900" value={locForm.city} onChange={e => setLocForm({ ...locForm, city: e.target.value })} />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Country</label>
                  <input type="text" className="w-full px-3 py-2 border rounded-lg text-sm bg-white dark:bg-zinc-900" value={locForm.country} onChange={e => setLocForm({ ...locForm, country: e.target.value })} />
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Contact Person</label>
                <input type="text" className="w-full px-3 py-2 border rounded-lg text-sm bg-white dark:bg-zinc-900" value={locForm.contact_person} onChange={e => setLocForm({ ...locForm, contact_person: e.target.value })} />
              </div>
              <div className="flex justify-end gap-3 pt-3">
                <button type="button" onClick={() => setShowLocModal(false)} className="px-4 py-2 border border-slate-250 dark:border-zinc-750 hover:bg-slate-100 dark:hover:bg-zinc-805 text-slate-600 dark:text-zinc-300 rounded-lg text-xs font-bold transition-colors">Cancel</button>
                <button type="submit" className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-bold">{editingLoc ? "Update" : "Save"}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 2. Contact Modal */}
      {showContactModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 dark:bg-black/80 backdrop-blur-xs">
          <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-xl w-full max-w-md shadow-xl overflow-hidden flex flex-col">
            <div className="flex items-center justify-between p-5 border-b border-slate-150 dark:border-zinc-800">
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                {editingContact ? "Edit Contact" : "Add Contact"}
              </h2>
              <button onClick={() => setShowContactModal(false)} className="text-slate-400 hover:text-slate-600">✕</button>
            </div>
            <form onSubmit={handleSaveContact} className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Full Name *</label>
                <input required type="text" className="w-full px-3 py-2 border rounded-lg text-sm bg-white dark:bg-zinc-900" placeholder="John Doe" value={contactForm.contact_name} onChange={e => setContactForm({ ...contactForm, contact_name: e.target.value })} />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Designation</label>
                <input type="text" className="w-full px-3 py-2 border rounded-lg text-sm bg-white dark:bg-zinc-900" placeholder="e.g. IT Manager" value={contactForm.designation} onChange={e => setContactForm({ ...contactForm, designation: e.target.value })} />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Department</label>
                <select className="w-full px-3 py-2 border rounded-lg text-sm bg-white dark:bg-zinc-900" value={contactForm.department} onChange={e => setContactForm({ ...contactForm, department: e.target.value })}>
                  <option value="IT">IT</option>
                  <option value="Management">Management</option>
                  <option value="Finance">Finance</option>
                  <option value="Procurement">Procurement</option>
                  <option value="Security">Security</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Email</label>
                  <input type="email" className="w-full px-3 py-2 border rounded-lg text-sm bg-white dark:bg-zinc-900" placeholder="user@company.com" value={contactForm.email} onChange={e => setContactForm({ ...contactForm, email: e.target.value })} />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Mobile</label>
                  <input type="tel" className="w-full px-3 py-2 border rounded-lg text-sm bg-white dark:bg-zinc-900" placeholder="10-digit number" value={contactForm.phone} onChange={e => setContactForm({ ...contactForm, phone: e.target.value })} />
                </div>
              </div>
              <div className="flex items-center gap-6 pt-2">
                <div className="flex items-center gap-2">
                  <input type="checkbox" className="text-indigo-600 rounded border-slate-350 focus:ring-0 cursor-pointer" id="is_primary" checked={!!contactForm.is_primary} onChange={e => setContactForm({ ...contactForm, is_primary: e.target.checked })} />
                  <label htmlFor="is_primary" className="text-xs font-bold uppercase text-slate-500 select-none cursor-pointer">Set as Primary Contact</label>
                </div>
                <div className="flex items-center gap-2">
                  <input type="checkbox" className="text-red-650 rounded border-slate-350 focus:ring-0 cursor-pointer" id="is_inactive" checked={!!contactForm.is_inactive} onChange={e => setContactForm({ ...contactForm, is_inactive: e.target.checked })} />
                  <label htmlFor="is_inactive" className="text-xs font-bold uppercase text-slate-500 select-none cursor-pointer">Set as Inactive</label>
                </div>
              </div>
              <div className="flex justify-end gap-3 pt-3">
                <button type="button" onClick={() => setShowContactModal(false)} className="px-4 py-2 border border-slate-250 dark:border-zinc-750 hover:bg-slate-100 dark:hover:bg-zinc-805 text-slate-600 dark:text-zinc-300 rounded-lg text-xs font-bold transition-colors">Cancel</button>
                <button type="submit" className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-bold">{editingContact ? "Update" : "Save"}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 3. Technology Modal */}
      {showTechModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 dark:bg-black/80 backdrop-blur-xs">
          <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-xl w-full max-w-md shadow-xl overflow-hidden flex flex-col">
            <div className="flex items-center justify-between p-5 border-b border-slate-150 dark:border-zinc-800">
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                {editingTech ? "Edit Tech Mapping" : "Add Technology Mapping"}
              </h2>
              <button onClick={() => setShowTechModal(false)} className="text-slate-400 hover:text-slate-600">✕</button>
            </div>
            <form onSubmit={handleSaveTech} className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Technology Category *</label>
                <select className="w-full px-3 py-2 border rounded-lg text-sm bg-white dark:bg-zinc-900" value={techForm.technology} onChange={e => setTechForm({ ...techForm, technology: e.target.value })}>
                  <option value="">-- Select Category --</option>
                  {Array.from(new Set([
                    "Firewall", "SIEM", "XDR", "Cloud", "IAM", "Endpoint",
                    ...(customCategories || [])
                  ])).map(cat => (
                    <option key={cat} value={cat}>
                      {cat === "Cloud" ? "Cloud Infrastructure" :
                        cat === "IAM" ? "IAM (Access Management)" :
                          cat === "Endpoint" ? "Endpoint Security" : cat}
                    </option>
                  ))}
                  <option value="Other">Add Custom Category...</option>
                </select>
              </div>
              {techForm.technology === "Other" && (
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Custom Category Name *</label>
                  <input required type="text" className="w-full px-3 py-2 border rounded-lg text-sm bg-white dark:bg-zinc-900" placeholder="e.g. WAF / Email Gateway" value={customCategoryInput} onChange={e => setCustomCategoryInput(e.target.value)} />
                </div>
              )}
              <div>
                <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Product Model *</label>
                <input required type="text" className="w-full px-3 py-2 border rounded-lg text-sm bg-white dark:bg-zinc-900" placeholder="e.g. QRadar / Cortex XDR" value={techForm.product} onChange={e => setTechForm({ ...techForm, product: e.target.value })} />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase text-slate-500 mb-1">OEM</label>
                <input type="text" className="w-full px-3 py-2 border rounded-lg text-sm bg-white dark:bg-zinc-900" placeholder="e.g. Palo Alto Networks, IBM" value={techForm.oem || ""} onChange={e => setTechForm({ ...techForm, oem: e.target.value })} />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Licenses Detail</label>
                <input type="text" className="w-full px-3 py-2 border rounded-lg text-sm bg-white dark:bg-zinc-900" placeholder="e.g. Threat + URL + WildFire" value={techForm.licenses} onChange={e => setTechForm({ ...techForm, licenses: e.target.value })} />
              </div>
              <div className="flex justify-end gap-3 pt-3">
                <button type="button" onClick={() => setShowTechModal(false)} className="px-4 py-2 border border-slate-250 dark:border-zinc-750 hover:bg-slate-100 dark:hover:bg-zinc-805 text-slate-600 dark:text-zinc-300 rounded-lg text-xs font-bold transition-colors">Cancel</button>
                <button type="submit" className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-bold">{editingTech ? "Update" : "Save"}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* OEM Contact Modal */}
      {showOemContactModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 dark:bg-black/80 backdrop-blur-xs">
          <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-xl w-full max-w-md shadow-xl overflow-hidden flex flex-col">
            <div className="flex items-center justify-between p-5 border-b border-slate-150 dark:border-zinc-800">
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                {editingOemContact ? "Edit OEM Contact" : "Add OEM Contact"}
              </h2>
              <button onClick={() => setShowOemContactModal(false)} className="text-slate-400 hover:text-slate-600">✕</button>
            </div>
            <form onSubmit={handleSaveOemContact} className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase text-slate-500 mb-1">OEM *</label>
                <input required type="text" className="w-full px-3 py-2 border rounded-lg text-sm bg-white dark:bg-zinc-900" value={oemContactForm.oem} onChange={e => setOemContactForm({ ...oemContactForm, oem: e.target.value })} />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Contact Name</label>
                <input type="text" className="w-full px-3 py-2 border rounded-lg text-sm bg-white dark:bg-zinc-900" value={oemContactForm.name} onChange={e => setOemContactForm({ ...oemContactForm, name: e.target.value })} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Phone</label>
                  <input type="text" className="w-full px-3 py-2 border rounded-lg text-sm bg-white dark:bg-zinc-900" value={oemContactForm.phone} onChange={e => setOemContactForm({ ...oemContactForm, phone: e.target.value })} />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Email</label>
                  <input type="email" className="w-full px-3 py-2 border rounded-lg text-sm bg-white dark:bg-zinc-900" value={oemContactForm.email} onChange={e => setOemContactForm({ ...oemContactForm, email: e.target.value })} />
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Relation </label>
                <input type="text" className="w-full px-3 py-2 border rounded-lg text-sm bg-white dark:bg-zinc-900" value={oemContactForm.relation} onChange={e => setOemContactForm({ ...oemContactForm, relation: e.target.value })} />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Remarks</label>
                <textarea rows="2" className="w-full px-3 py-2 border rounded-lg text-sm bg-white dark:bg-zinc-900 resize-none" value={oemContactForm.remarks} onChange={e => setOemContactForm({ ...oemContactForm, remarks: e.target.value })} />
              </div>
              <div className="flex justify-end gap-3 pt-3">
                <button type="button" onClick={() => setShowOemContactModal(false)} className="px-4 py-2 border border-slate-250 dark:border-zinc-750 hover:bg-slate-100 dark:hover:bg-zinc-805 text-slate-600 dark:text-zinc-300 rounded-lg text-xs font-bold transition-colors">Cancel</button>
                <button type="submit" className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-bold">{editingOemContact ? "Update" : "Save"}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 4. Support Contract Modal */}
      {showContractModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 dark:bg-black/80 backdrop-blur-xs">
          <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-xl w-full max-w-md shadow-xl overflow-hidden flex flex-col">
            <div className="flex items-center justify-between p-5 border-b border-slate-150 dark:border-zinc-800">
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                {editingContract ? "Edit Support Contract" : "Add Support Contract"}
              </h2>
              <button onClick={() => setShowContractModal(false)} className="text-slate-400 hover:text-slate-600">✕</button>
            </div>
            <form onSubmit={handleSaveContract} className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Support Type *</label>
                <select className="w-full px-3 py-2 border rounded-lg text-sm bg-white dark:bg-zinc-900" value={contractForm.support_type} onChange={e => setContractForm({ ...contractForm, support_type: e.target.value })}>
                  <option value="Premium">Premium</option>
                  <option value="Standard">Standard</option>
                  <option value="Basic">Basic</option>
                  <option value="L1 Support">L1 Support Only</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Coverage *</label>
                <input required type="text" className="w-full px-3 py-2 border rounded-lg text-sm bg-white dark:bg-zinc-900" placeholder="e.g. 24x7 / 8x5" value={contractForm.coverage} onChange={e => setContractForm({ ...contractForm, coverage: e.target.value })} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Start Date</label>
                  <input type="date" className="w-full px-3 py-2 border rounded-lg text-sm bg-white dark:bg-zinc-900" value={contractForm.start_date ? contractForm.start_date.split("T")[0] : ""} onChange={e => setContractForm({ ...contractForm, start_date: e.target.value })} />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-500 mb-1">End Date</label>
                  <input type="date" className="w-full px-3 py-2 border rounded-lg text-sm bg-white dark:bg-zinc-900" value={contractForm.end_date ? contractForm.end_date.split("T")[0] : ""} onChange={e => setContractForm({ ...contractForm, end_date: e.target.value })} />
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Status</label>
                <select className="w-full px-3 py-2 border rounded-lg text-sm bg-white dark:bg-zinc-900" value={contractForm.status} onChange={e => setContractForm({ ...contractForm, status: e.target.value })}>
                  <option value="Active">Active</option>
                  <option value="Expired">Expired</option>
                </select>
              </div>
              <div className="flex justify-end gap-3 pt-3">
                <button type="button" onClick={() => setShowContractModal(false)} className="px-4 py-2 border border-slate-250 dark:border-zinc-750 hover:bg-slate-100 dark:hover:bg-zinc-805 text-slate-600 dark:text-zinc-300 rounded-lg text-xs font-bold transition-colors">Cancel</button>
                <button type="submit" className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-bold">{editingContract ? "Update" : "Save"}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 5. MOM Modal */}
      {showMomModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 dark:bg-black/80 backdrop-blur-xs">
          <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-xl w-full max-w-lg shadow-xl overflow-hidden flex flex-col max-h-[90vh]">
            <div className="flex items-center justify-between p-5 border-b border-slate-150 dark:border-zinc-800">
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">Log Minutes of Meeting (MOM)</h2>
              <button onClick={() => setShowMomModal(false)} className="text-slate-400 hover:text-slate-600">✕</button>
            </div>
            <form onSubmit={handleSaveMom} className="p-5 space-y-4 overflow-y-auto flex-1">
              <div>
                <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Meeting Title *</label>
                <input required type="text" className="w-full px-3 py-2 border rounded-lg text-sm bg-white dark:bg-zinc-900" placeholder="e.g. Firewall Renewal Discussion" value={momForm.meeting_title} onChange={e => setMomForm({ ...momForm, meeting_title: e.target.value })} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Date *</label>
                  <input required type="date" className="w-full px-3 py-2 border rounded-lg text-sm bg-white dark:bg-zinc-900" value={momForm.meeting_date} onChange={e => setMomForm({ ...momForm, meeting_date: e.target.value })} />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Participants</label>
                  <input type="text" className="w-full px-3 py-2 border rounded-lg text-sm bg-white dark:bg-zinc-900" placeholder="e.g. Swiggy IT Team" value={momForm.participants} onChange={e => setMomForm({ ...momForm, participants: e.target.value })} />
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Discussion Summary *</label>
                <textarea required rows={3} className="w-full px-3 py-2 border rounded-lg text-sm bg-white dark:bg-zinc-900 resize-none" placeholder="Details of the discussion..." value={momForm.discussion} onChange={e => setMomForm({ ...momForm, discussion: e.target.value })} />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Internal Notes</label>
                <textarea rows={2} className="w-full px-3 py-2 border rounded-lg text-sm bg-white dark:bg-zinc-900 resize-none" placeholder="Confidential/Internal observations..." value={momForm.internal_notes} onChange={e => setMomForm({ ...momForm, internal_notes: e.target.value })} />
              </div>

              {/* Link Sales Opportunity & Technical Ticket */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Sales Opportunity / Activity</label>
                  <select
                    className="w-full px-3 py-2 border rounded-lg text-xs bg-white dark:bg-zinc-900 text-slate-800 dark:text-slate-200"
                    value={momForm.opportunity_name || ""}
                    onChange={e => setMomForm({ ...momForm, opportunity_name: e.target.value, next_action_id: "" })}
                  >
                    <option value="">-- Select Opportunity (Optional) --</option>
                    {customer?.opportunities?.map((opp) => (
                      <option key={opp.id} value={opp.opportunity_name}>
                        {opp.opportunity_name} (Stage {opp.current_stage})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Technical Ticket Number</label>
                  <select
                    className="w-full px-3 py-2 border rounded-lg text-xs bg-white dark:bg-zinc-900 text-slate-800 dark:text-slate-200"
                    value={momForm.ticket_number || ""}
                    onChange={e => setMomForm({ ...momForm, ticket_number: e.target.value })}
                  >
                    <option value="">-- Select Ticket Number (Optional) --</option>
                    {customer?.tickets?.map((t) => (
                      <option key={t.id || t.ticket_number} value={t.ticket_number}>
                        {t.ticket_number} - {t.issue_subject || 'Support Ticket'}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Map this meeting to one of the selected opportunity's Next Steps */}
              {momForm.opportunity_name && (
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Next Step (from Opportunity)</label>
                  <select
                    className="w-full px-3 py-2 border rounded-lg text-xs bg-white dark:bg-zinc-900 text-slate-800 dark:text-slate-200"
                    value={momForm.next_action_id || ""}
                    onChange={e => setMomForm({ ...momForm, next_action_id: e.target.value })}
                  >
                    <option value="">-- Select Next Step (Optional) --</option>
                    {customer?.opportunities
                      ?.find(opp => opp.opportunity_name === momForm.opportunity_name)
                      ?.next_actions?.filter(na => na.next_item && !na.completed)
                      .map((na) => (
                        <option key={na.id} value={na.id}>
                          {na.next_item}{na.due_date ? ` (Due ${new Date(na.due_date).toLocaleDateString()})` : ''}
                        </option>
                      ))}
                  </select>
                  {(!customer?.opportunities?.find(opp => opp.opportunity_name === momForm.opportunity_name)?.next_actions?.some(na => na.next_item && !na.completed)) && (
                    <p className="text-[11px] text-slate-400 italic mt-1">This opportunity has no Next Steps logged yet.</p>
                  )}
                </div>
              )}

              {/* Add Action Items in MOM */}
              <div className="border-t border-slate-150 dark:border-zinc-800 pt-4 space-y-2">
                <p className="text-xs font-bold uppercase text-slate-500">MOM Action Items</p>
                <div className="grid grid-cols-3 gap-2">
                  <select className="px-2 py-1.5 border rounded-lg text-xs bg-white dark:bg-zinc-900" value={newActionItem.owner} onChange={e => setNewActionItem({ ...newActionItem, owner: e.target.value })}>
                    <option value="">Select Owner...</option>
                    {users.map(u => <option key={u.id} value={u.name}>{u.name}</option>)}
                  </select>
                  <input type="text" placeholder="Task..." className="px-2 py-1.5 border rounded-lg text-xs bg-white dark:bg-zinc-900 col-span-2" value={newActionItem.task} onChange={e => setNewActionItem({ ...newActionItem, task: e.target.value })} />
                </div>
                <div className="flex gap-2 justify-between items-center">
                  <div className="flex items-center gap-2 text-xs">
                    <span className="text-slate-450 uppercase font-semibold">Due:</span>
                    <input type="date" className="px-2 py-1 border rounded-lg bg-white dark:bg-zinc-900 text-xs" value={newActionItem.due_date} onChange={e => setNewActionItem({ ...newActionItem, due_date: e.target.value })} />
                  </div>
                  <button type="button" onClick={handleAddActionItem} className="px-3 py-1 bg-indigo-50 hover:bg-indigo-100 text-indigo-650 border border-indigo-200 text-xs font-bold rounded-lg transition-all">Add Action Item</button>
                </div>

                {momForm.actionItems.length > 0 && (
                  <div className="border border-slate-150 dark:border-zinc-850 rounded-lg overflow-hidden mt-2">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead className="bg-slate-50 dark:bg-zinc-800/40 text-slate-500">
                        <tr>
                          <th className="p-2">Owner</th>
                          <th className="p-2">Task</th>
                          <th className="p-2">Due Date</th>
                        </tr>
                      </thead>
                      <tbody>
                        {momForm.actionItems.map((item, idx) => (
                          <tr key={idx} className="border-t border-slate-100 dark:border-zinc-850 text-slate-655 dark:text-slate-350">
                            <td className="p-2 font-semibold">{item.owner}</td>
                            <td className="p-2">{item.task}</td>
                            <td className="p-2 font-mono">{item.due_date || "—"}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-slate-150 dark:border-zinc-800 sticky bottom-0 bg-white dark:bg-zinc-900">
                <button type="button" onClick={() => setShowMomModal(false)} className="px-4 py-2 border border-slate-250 dark:border-zinc-750 hover:bg-slate-100 dark:hover:bg-zinc-805 text-slate-600 dark:text-zinc-300 rounded-lg text-xs font-bold transition-colors">Cancel</button>
                <button type="submit" className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-bold">Save MOM</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 6. Timeline/Activity Modal */}
      {showTimelineModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 dark:bg-black/80 backdrop-blur-xs">
          <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-xl w-full max-w-md shadow-xl overflow-hidden flex flex-col">
            <div className="flex items-center justify-between p-5 border-b border-slate-150 dark:border-zinc-800">
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">Add Customer Activity</h2>
              <button onClick={() => setShowTimelineModal(false)} className="text-slate-400 hover:text-slate-600">✕</button>
            </div>
            <form onSubmit={handleSaveTimeline} className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Date *</label>
                <input required type="date" className="w-full px-3 py-2 border rounded-lg text-sm bg-white dark:bg-zinc-900" value={timelineForm.date} onChange={e => setTimelineForm({ ...timelineForm, date: e.target.value })} />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Activity Type *</label>
                <select className="w-full px-3 py-2 border rounded-lg text-sm bg-white dark:bg-zinc-900" value={timelineForm.type} onChange={e => setTimelineForm({ ...timelineForm, type: e.target.value })}>
                  <option value="Meeting">Meeting</option>
                  <option value="Project">Project</option>
                  <option value="Support">Support</option>
                  <option value="Sales">Sales</option>
                  <option value="Renewal">Renewal</option>
                  <option value="Escalation">Escalation</option>
                  <option value="Implementation">Implementation</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Activity Title *</label>
                <input required type="text" className="w-full px-3 py-2 border rounded-lg text-sm bg-white dark:bg-zinc-900" placeholder="e.g. PA-3440 Deployment Started" value={timelineForm.activity} onChange={e => setTimelineForm({ ...timelineForm, activity: e.target.value })} />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Description</label>
                <textarea rows={2} className="w-full px-3 py-2 border rounded-lg text-sm bg-white dark:bg-zinc-900 resize-none" value={timelineForm.description} onChange={e => setTimelineForm({ ...timelineForm, description: e.target.value })} />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Owner / Engineer</label>
                <select className="w-full px-3 py-2 border rounded-lg text-sm bg-white dark:bg-zinc-900" value={timelineForm.owner} onChange={e => setTimelineForm({ ...timelineForm, owner: e.target.value })}>
                  <option value="">Select Owner...</option>
                  {users.map(u => <option key={u.id} value={u.name}>{u.name}</option>)}
                </select>
              </div>
              <div className="flex justify-end gap-3 pt-3">
                <button type="button" onClick={() => setShowTimelineModal(false)} className="px-4 py-2 border border-slate-250 dark:border-zinc-750 hover:bg-slate-100 dark:hover:bg-zinc-805 text-slate-600 dark:text-zinc-300 rounded-lg text-xs font-bold transition-colors">Cancel</button>
                <button type="submit" className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-bold">Add Activity</button>
              </div>
            </form>
          </div>
        </div>
      )}      {/* 7. Add/Edit Client Asset Modal */}
      {showAssetModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 dark:bg-black/80 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-xl w-full max-w-xl max-h-[90vh] overflow-y-auto shadow-xl">

            {/* Modal Header */}
            <div className="p-5 border-b border-slate-150 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-900/50 sticky top-0 z-10 flex justify-between items-center">
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                {editingAsset
                  ? `Edit Client ${assetModalType === 'license' ? 'License' : 'Asset'}`
                  : `Add Client ${assetModalType === 'license' ? 'License' : 'Asset'}`
                }
              </h2>
              <button
                type="button"
                onClick={() => setShowAssetModal(false)}
                className="text-slate-400 hover:text-slate-650 dark:hover:text-zinc-200 p-1 border border-transparent rounded-lg hover:bg-slate-150 dark:hover:bg-zinc-800 transition-colors"
              >
                ✕
              </button>
            </div>

            {/* Modal Form */}
            <form onSubmit={handleSaveAsset} className="p-6 space-y-6">

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div>
                  <label className="block text-xs font-semibold text-slate-555 dark:text-zinc-455 mb-1.5 uppercase tracking-wide">OEM</label>
                  <input
                    type="text"
                    value={assetForm.oem}
                    onChange={(e) => setAssetForm({ ...assetForm, oem: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-250 dark:border-zinc-750 bg-white dark:bg-zinc-900 text-sm outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-slate-800 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-555 dark:text-zinc-455 mb-1.5 uppercase tracking-wide">Asset Name</label>
                  <input
                    type="text"
                    value={assetForm.asset_name}
                    onChange={(e) => setAssetForm({ ...assetForm, asset_name: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-250 dark:border-zinc-750 bg-white dark:bg-zinc-900 text-sm outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-slate-800 dark:text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div>
                  <label className="block text-xs font-semibold text-slate-555 dark:text-zinc-455 mb-1.5 uppercase tracking-wide">Type *</label>
                  <select
                    required
                    value={assetForm.type}
                    onChange={(e) => setAssetForm({ ...assetForm, type: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-250 dark:border-zinc-750 bg-white dark:bg-zinc-900 text-sm outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-slate-800 dark:text-white"
                  >
                    <option value="Hardware">Hardware</option>
                    <option value="Software">Software</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-555 dark:text-zinc-455 mb-1.5 uppercase tracking-wide">Status *</label>
                  <select
                    required
                    value={assetForm.status}
                    onChange={(e) => setAssetForm({ ...assetForm, status: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-250 dark:border-zinc-750 bg-white dark:bg-zinc-900 text-sm outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-slate-800 dark:text-white"
                  >
                    <option value="Active">Active</option>
                    <option value="EOL">EOL</option>
                    <option value="pending license">pending license</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div>
                  <label className="block text-xs font-semibold text-slate-555 dark:text-zinc-455 mb-1.5 uppercase tracking-wide">Model</label>
                  <input
                    type="text"
                    value={assetForm.model_no}
                    onChange={(e) => setAssetForm({ ...assetForm, model_no: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-250 dark:border-zinc-750 bg-white dark:bg-zinc-900 text-sm outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-slate-800 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-555 dark:text-zinc-455 mb-1.5 uppercase tracking-wide">Serial Number</label>
                  <input
                    type="text"
                    value={assetForm.serial_no}
                    onChange={(e) => setAssetForm({ ...assetForm, serial_no: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-250 dark:border-zinc-750 bg-white dark:bg-zinc-900 text-sm outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-slate-800 dark:text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-555 dark:text-zinc-455 mb-1.5 uppercase tracking-wide">Licenses (Separate with comma for multiple licenses)</label>
                <input
                  type="text"
                  value={assetForm.license_no}
                  onChange={(e) => setAssetForm({ ...assetForm, license_no: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-250 dark:border-zinc-750 bg-white dark:bg-zinc-900 text-sm outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-slate-800 dark:text-white"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                <div>
                  <label className="block text-xs font-semibold text-slate-555 dark:text-zinc-455 mb-1.5 uppercase tracking-wide">Expiry Date</label>
                  <input
                    type="date"
                    value={assetForm.expiry_date}
                    onChange={(e) => setAssetForm({ ...assetForm, expiry_date: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-250 dark:border-zinc-750 bg-white dark:bg-zinc-900 text-sm outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-slate-800 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-555 dark:text-zinc-455 mb-1.5 uppercase tracking-wide">Location</label>
                  <input
                    type="text"
                    value={assetForm.location}
                    onChange={(e) => setAssetForm({ ...assetForm, location: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-250 dark:border-zinc-750 bg-white dark:bg-zinc-900 text-sm outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-slate-800 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-555 dark:text-zinc-455 mb-1.5 uppercase tracking-wide">Manual</label>
                  <input
                    type="text"
                    value={assetForm.manual}
                    onChange={(e) => setAssetForm({ ...assetForm, manual: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-250 dark:border-zinc-750 bg-white dark:bg-zinc-900 text-sm outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-slate-800 dark:text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div>
                  <label className="block text-xs font-semibold text-slate-555 dark:text-zinc-455 mb-1.5 uppercase tracking-wide">OEM Account Number 1</label>
                  <input
                    type="text"
                    value={assetForm.oem_account_number}
                    onChange={(e) => setAssetForm({ ...assetForm, oem_account_number: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-250 dark:border-zinc-750 bg-white dark:bg-zinc-900 text-sm outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-slate-800 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-555 dark:text-zinc-455 mb-1.5 uppercase tracking-wide">OEM Account Number 2</label>
                  <input
                    type="text"
                    value={assetForm.oem_account_number_2}
                    onChange={(e) => setAssetForm({ ...assetForm, oem_account_number_2: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-250 dark:border-zinc-750 bg-white dark:bg-zinc-900 text-sm outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-slate-800 dark:text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-555 dark:text-zinc-455 mb-1.5 uppercase tracking-wide">Specifications & Notes</label>
                <textarea
                  rows="3"
                  value={assetForm.specs}
                  onChange={(e) => setAssetForm({ ...assetForm, specs: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-250 dark:border-zinc-750 bg-white dark:bg-zinc-900 text-sm outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-slate-800 dark:text-white resize-none"
                ></textarea>
              </div>

              {/* Action Buttons */}
              <div className="flex justify-end gap-3 pt-4 border-t border-slate-150 dark:border-zinc-800">
                <button
                  type="button"
                  onClick={() => setShowAssetModal(false)}
                  className="px-4 py-2 border border-slate-250 dark:border-zinc-750 hover:bg-slate-100 dark:hover:bg-zinc-800 text-slate-600 dark:text-zinc-300 rounded-lg text-sm font-semibold transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-sm font-semibold shadow-sm transition-colors"
                >
                  {editingAsset ? 'Update Asset' : 'Save Asset'}
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

      {/* 8. Excel Import Modal */}
      {showExcelModal && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-slate-900/70 dark:bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-2xl w-full max-w-3xl max-h-[90vh] overflow-hidden shadow-2xl flex flex-col">

            {/* Modal Header */}
            <div className="p-5 border-b border-slate-150 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-900/70 flex justify-between items-center shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-lg bg-emerald-50 dark:bg-emerald-950/30">
                  <FileSpreadsheet className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                    Import {excelModalType === 'license' ? 'Licenses' : 'Hardware Assets'} from Excel
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-zinc-400 mt-0.5">
                    {excelStep === 1 && 'Upload an .xlsx file to bulk-import assets'}
                    {excelStep === 2 && `Preview — ${excelPreview.valid?.length || 0} valid row(s), ${excelPreview.errors?.length || 0} skipped`}
                    {excelStep === 3 && 'Import complete'}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowExcelModal(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 dark:hover:bg-zinc-800 dark:hover:text-white transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Step 1: Drop Zone */}
            {excelStep === 1 && (
              <div className="p-8 flex flex-col items-center gap-6">
                {/* Step Indicators */}
                <div className="flex items-center gap-2 text-xs text-slate-400">
                  <span className="flex items-center gap-1 font-semibold text-emerald-600"><span className="w-5 h-5 rounded-full bg-emerald-600 text-white flex items-center justify-center text-[10px]">1</span> Upload</span>
                  <span className="w-8 h-px bg-slate-200 dark:bg-zinc-700" />
                  <span className="flex items-center gap-1"><span className="w-5 h-5 rounded-full bg-slate-200 dark:bg-zinc-700 text-slate-400 flex items-center justify-center text-[10px]">2</span> Preview</span>
                  <span className="w-8 h-px bg-slate-200 dark:bg-zinc-700" />
                  <span className="flex items-center gap-1"><span className="w-5 h-5 rounded-full bg-slate-200 dark:bg-zinc-700 text-slate-400 flex items-center justify-center text-[10px]">3</span> Done</span>
                </div>

                {excelImporting ? (
                  <div className="flex flex-col items-center gap-3 py-8">
                    <div className="w-8 h-8 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin" />
                    <p className="text-sm text-slate-500">Parsing your Excel file…</p>
                  </div>
                ) : (
                  <>
                    <div
                      id="excel-drop-zone"
                      onDrop={handleExcelDrop}
                      onDragOver={handleExcelDragOver}
                      onDragLeave={handleExcelDragLeave}
                      onClick={() => excelInputRef.current?.click()}
                      className={`w-full border-2 border-dashed rounded-xl p-10 flex flex-col items-center gap-3 cursor-pointer transition-all duration-150 ${
                        excelDragging
                          ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/10'
                          : 'border-slate-300 dark:border-zinc-700 hover:border-emerald-400 hover:bg-slate-50 dark:hover:bg-zinc-850/30'
                      }`}
                    >
                      <div className={`p-3 rounded-xl transition-colors ${
                        excelDragging ? 'bg-emerald-100 dark:bg-emerald-950/30' : 'bg-slate-100 dark:bg-zinc-800'
                      }`}>
                        <Upload className={`w-6 h-6 ${excelDragging ? 'text-emerald-600' : 'text-slate-400'}`} />
                      </div>
                      <div className="text-center">
                        <p className="text-sm font-semibold text-slate-700 dark:text-zinc-200">
                          {excelFile ? excelFile.name : 'Drop your Excel file here'}
                        </p>
                        <p className="text-xs text-slate-400 mt-1">.xlsx or .xls — max 5MB</p>
                      </div>
                      {!excelFile && (
                        <span className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold transition-colors">
                          Browse Files
                        </span>
                      )}
                    </div>
                    <input
                      ref={excelInputRef}
                      type="file"
                      accept=".xlsx,.xls"
                      className="hidden"
                      onChange={(e) => processExcelFile(e.target.files[0])}
                    />

                    {/* Column Hint */}
                    <div className="w-full p-4 rounded-xl bg-slate-50 dark:bg-zinc-800/50 border border-slate-200 dark:border-zinc-700">
                      <p className="text-xs font-semibold text-slate-600 dark:text-zinc-300 mb-2">Expected columns (any order, case-insensitive):</p>
                      <div className="flex flex-wrap gap-1.5">
                        {['OEM', 'Asset Name', 'Type', 'Model', 'Serial No', 'License', 'Expiry Date', 'Location', 'Status', 'Manual', 'OEM Account 1', 'OEM Account 2', 'Specs', 'Given Date'].map(col => (
                          <span key={col} className="px-2 py-0.5 bg-slate-200 dark:bg-zinc-700 text-slate-600 dark:text-zinc-300 rounded text-[10px] font-mono">{col}</span>
                        ))}
                      </div>
                    </div>
                  </>
                )}
              </div>
            )}

            {/* Step 2: Preview */}
            {excelStep === 2 && (
              <div className="flex flex-col overflow-hidden">
                {/* Step Indicators */}
                <div className="px-6 pt-5 pb-3 flex items-center gap-2 text-xs text-slate-400 shrink-0">
                  <span className="flex items-center gap-1"><span className="w-5 h-5 rounded-full bg-slate-200 dark:bg-zinc-700 text-slate-400 flex items-center justify-center text-[10px]">1</span> Upload</span>
                  <span className="w-8 h-px bg-slate-200 dark:bg-zinc-700" />
                  <span className="flex items-center gap-1 font-semibold text-emerald-600"><span className="w-5 h-5 rounded-full bg-emerald-600 text-white flex items-center justify-center text-[10px]">2</span> Preview</span>
                  <span className="w-8 h-px bg-slate-200 dark:bg-zinc-700" />
                  <span className="flex items-center gap-1"><span className="w-5 h-5 rounded-full bg-slate-200 dark:bg-zinc-700 text-slate-400 flex items-center justify-center text-[10px]">3</span> Done</span>
                </div>

                {/* Summary bar */}
                <div className="px-6 pb-3 flex gap-3 shrink-0">
                  <div className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-50 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-900/30 rounded-lg text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                    <CheckCircle className="w-3.5 h-3.5" />
                    {excelPreview.valid?.length || 0} will be imported
                  </div>
                  {(excelPreview.errors?.length > 0) && (
                    <div className="flex items-center gap-1.5 px-3 py-1.5 bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-900/30 rounded-lg text-xs font-semibold text-red-700 dark:text-red-400">
                      <AlertCircle className="w-3.5 h-3.5" />
                      {excelPreview.errors?.length} skipped (duplicates)
                    </div>
                  )}
                </div>

                {/* Scrollable preview table */}
                <div className="overflow-auto flex-1 px-6 pb-2" style={{ maxHeight: '340px' }}>
                  {/* Valid rows */}
                  {excelPreview.valid?.length > 0 && (
                    <div className="mb-4">
                      <p className="text-xs font-bold text-slate-500 uppercase tracking-wide mb-2">Valid Rows</p>
                      <table className="w-full text-left text-xs border-collapse min-w-[700px]">
                        <thead>
                          <tr className="bg-slate-50 dark:bg-zinc-800/50 text-slate-500 border-b border-slate-200 dark:border-zinc-700">
                            <th className="p-2">Row</th>
                            <th className="p-2">OEM</th>
                            <th className="p-2">Asset Name</th>
                            <th className="p-2">Type</th>
                            <th className="p-2">Model</th>
                            <th className="p-2">Serial No</th>
                            <th className="p-2">License</th>
                            <th className="p-2">Status</th>
                            <th className="p-2">Expiry</th>
                            <th className="p-2">Warnings</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-zinc-800">
                          {excelPreview.valid.map((r, i) => (
                            <tr key={i} className={`${r.warnings?.length > 0 ? 'bg-amber-50/40 dark:bg-amber-950/10' : 'hover:bg-slate-50 dark:hover:bg-zinc-850/20'}`}>
                              <td className="p-2 text-slate-400 font-mono">{r.row}</td>
                              <td className="p-2 font-medium text-slate-700 dark:text-zinc-200">{r.data.oem || '—'}</td>
                              <td className="p-2 text-slate-600 dark:text-zinc-300">{r.data.asset_name || '—'}</td>
                              <td className="p-2">
                                <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                                  r.data.type === 'Software'
                                    ? 'bg-purple-50 text-purple-700 dark:bg-purple-950/20 dark:text-purple-400'
                                    : 'bg-blue-50 text-blue-700 dark:bg-blue-950/20 dark:text-blue-400'
                                }`}>{r.data.type}</span>
                              </td>
                              <td className="p-2 text-slate-500">{r.data.model_no || '—'}</td>
                              <td className="p-2 font-mono text-slate-500">{r.data.serial_no || '—'}</td>
                              <td className="p-2 text-slate-600 dark:text-zinc-300 max-w-[180px] truncate" title={r.data.license_no}>{r.data.license_no || '—'}</td>
                              <td className="p-2">
                                <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                                  r.data.status === 'Active' ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/20 dark:text-emerald-400'
                                  : r.data.status === 'EOL' ? 'bg-red-50 text-red-700 dark:bg-red-950/20 dark:text-red-400'
                                  : 'bg-amber-50 text-amber-700 dark:bg-amber-950/20 dark:text-amber-400'
                                }`}>{r.data.status}</span>
                              </td>
                              <td className="p-2 font-mono text-slate-500">{r.data.expiry_date || '—'}</td>
                              <td className="p-2">
                                {r.warnings?.length > 0 && (

                                  <span className="text-amber-600 dark:text-amber-400 text-[10px]" title={r.warnings.join('; ')}>⚠ {r.warnings.length} warning{r.warnings.length > 1 ? 's' : ''}</span>
                                )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}

                  {/* Skipped / Error rows */}
                  {excelPreview.errors?.length > 0 && (
                    <div>
                      <p className="text-xs font-bold text-red-500 uppercase tracking-wide mb-2">Skipped Rows (duplicates / errors)</p>
                      <div className="space-y-1.5">
                        {excelPreview.errors.map((r, i) => (
                          <div key={i} className="flex items-start gap-2 p-2.5 bg-red-50 dark:bg-red-950/10 border border-red-200 dark:border-red-900/20 rounded-lg text-xs">
                            <AlertCircle className="w-3.5 h-3.5 text-red-500 mt-0.5 shrink-0" />
                            <div>
                              <span className="font-semibold text-red-700 dark:text-red-400">Row {r.row}</span>
                              {r.data.serial_no && <span className="text-slate-500 ml-1">(S/N: {r.data.serial_no})</span>}
                              <span className="text-red-600 dark:text-red-400 ml-2">{r.errors.join('; ')}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {excelPreview.valid?.length === 0 && excelPreview.errors?.length === 0 && (
                    <div className="text-center py-10 text-slate-400 text-sm">No data rows found in the file.</div>
                  )}
                </div>

                {/* Footer buttons */}
                <div className="px-6 py-4 border-t border-slate-150 dark:border-zinc-800 flex justify-between items-center shrink-0">
                  <button
                    onClick={() => { setExcelStep(1); setExcelFile(null); }}
                    className="px-4 py-2 border border-slate-250 dark:border-zinc-700 hover:bg-slate-100 dark:hover:bg-zinc-800 text-slate-600 dark:text-zinc-300 rounded-lg text-sm font-semibold transition-colors"
                  >
                    ← Back
                  </button>
                  <button
                    onClick={handleExcelConfirm}
                    disabled={excelImporting || excelPreview.valid?.length === 0}
                    className="flex items-center gap-2 px-5 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-lg text-sm font-semibold shadow-sm transition-colors"
                  >
                    {excelImporting ? (
                      <><div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" /> Importing…</>
                    ) : (
                      <><CheckCircle className="w-4 h-4" /> Confirm Import ({excelPreview.valid?.length || 0} rows)</>
                    )}
                  </button>
                </div>
              </div>
            )}

            {/* Step 3: Done */}
            {excelStep === 3 && excelResult && (
              <div className="p-10 flex flex-col items-center gap-6">
                {/* Step Indicators */}
                <div className="flex items-center gap-2 text-xs text-slate-400">
                  <span className="flex items-center gap-1"><span className="w-5 h-5 rounded-full bg-slate-200 dark:bg-zinc-700 text-slate-400 flex items-center justify-center text-[10px]">1</span> Upload</span>
                  <span className="w-8 h-px bg-slate-200 dark:bg-zinc-700" />
                  <span className="flex items-center gap-1"><span className="w-5 h-5 rounded-full bg-slate-200 dark:bg-zinc-700 text-slate-400 flex items-center justify-center text-[10px]">2</span> Preview</span>
                  <span className="w-8 h-px bg-slate-200 dark:bg-zinc-700" />
                  <span className="flex items-center gap-1 font-semibold text-emerald-600"><span className="w-5 h-5 rounded-full bg-emerald-600 text-white flex items-center justify-center text-[10px]">3</span> Done</span>
                </div>
                <div className="w-16 h-16 rounded-full bg-emerald-50 dark:bg-emerald-950/30 flex items-center justify-center">
                  <CheckCircle className="w-8 h-8 text-emerald-600" />
                </div>
                <div className="text-center">
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">Import Complete!</h3>
                  <p className="text-sm text-slate-500 dark:text-zinc-400 mt-1">
                    <span className="font-semibold text-emerald-600">{excelResult.inserted}</span> asset{excelResult.inserted !== 1 ? 's' : ''} imported
                    {excelResult.skipped > 0 && <>, <span className="font-semibold text-amber-600">{excelResult.skipped}</span> skipped (duplicate serial)</>}.
                  </p>
                </div>
                <button
                  onClick={() => setShowExcelModal(false)}
                  className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-sm font-semibold shadow-sm transition-colors"
                >
                  Done
                </button>
              </div>
            )}

          </div>
        </div>
      )}

    </EngineerLayout>
  );
}
