
import { useState, useEffect } from "react";
import toast from 'react-hot-toast';
import { 
  Plus, 
  Search, 
  Edit2, 
  Trash2, 
  User, 
  Mail, 
  Phone, 
  X,
  Building,
  Shield,
  Minus,
  Calendar,
  Tag,
  Check,
  Briefcase,
  Laptop,
  Server,
  HardDrive,
  Monitor,
  Headphones
} from "lucide-react";
import EngineerLayout from "../../components/common/EngineerLayout";

export default function CustomerManagement() {
  const [customers, setCustomers] = useState([]);
  const [assets, setAssets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState(null);

  // Form state
  const [formData, setFormData] = useState({
    name: "",
    industry: "",
    customer_tier: "",
    sales_owner: "",
    status: "Active",
    onboarding_date: new Date().toISOString().split('T')[0],
    serials: [{ serial_no: "", unique_id: "" }],
    contacts: [{ contact_name: "", phone: "", email: "" }],
    assets: []
  });

  const API_URL = import.meta.env.VITE_API_URL || `http://${window.location.hostname}:5000`;

  const fetchData = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem("token");
      const [custRes, assetRes] = await Promise.all([
        fetch(`${API_URL}/api/customers`, {
          headers: { 'Authorization': `Bearer ${token}` }
        }),
        fetch(`${API_URL}/api/assets`, {
          headers: { 'Authorization': `Bearer ${token}` }
        })
      ]);

      if (custRes.ok) {
        const custData = await custRes.json();
        setCustomers(custData);
      } else {
        toast.error("Failed to fetch customers");
      }

      if (assetRes.ok) {
        const assetData = await assetRes.json();
        setAssets(assetData);
      }
    } catch (error) {
      console.error("Error fetching data:", error);
      toast.error("Error connecting to server");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const addContact = () => {
    setFormData(prev => ({
      ...prev,
      contacts: [...prev.contacts, { contact_name: "", phone: "", email: "" }]
    }));
  };

  const removeContact = (index) => {
    setFormData(prev => ({
      ...prev,
      contacts: prev.contacts.filter((_, i) => i !== index)
    }));
  };

  const updateContact = (index, field, value) => {
    const newContacts = [...formData.contacts];
    newContacts[index][field] = value;
    setFormData({ ...formData, contacts: newContacts });
  };

  const handleAssetToggle = (assetId) => {
    const isSelected = formData.assets.includes(assetId);
    const newAssets = isSelected 
      ? formData.assets.filter(id => id !== assetId)
      : [...formData.assets, assetId];
    setFormData({ ...formData, assets: newAssets });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      for (const contact of formData.contacts) {
        if (contact.phone) {
          const phoneDigits = String(contact.phone).replace(/\D/g, '');
          if (phoneDigits.length !== 10) {
            toast.error(`Invalid phone for ${contact.contact_name || 'contact'}. Must be 10 digits.`);
            return;
          }
        }
      }

      const url = editingCustomer 
        ? `${API_URL}/api/customers/${editingCustomer.id}`
        : `${API_URL}/api/customers`;
      
      const method = editingCustomer ? 'PUT' : 'POST';

      const response = await fetch(url, {
        method,
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem("token")}`
        },
        body: JSON.stringify(formData)
      });

      if (response.ok) {
        toast.success(editingCustomer ? "Customer updated" : "Customer created");
        setIsModalOpen(false);
        setEditingCustomer(null);
        setFormData({
          name: "",
          industry: "",
          customer_tier: "",
          sales_owner: "",
          status: "Active",
          onboarding_date: new Date().toISOString().split('T')[0],
          serials: [{ serial_no: "", unique_id: "" }],
          contacts: [{ contact_name: "", phone: "", email: "" }],
          assets: []
        });
        fetchData();
      } else {
        const data = await response.json();
        toast.error(data.message || "Operation failed");
      }
    } catch (error) {
      console.error("Error saving customer:", error);
      toast.error("Error saving customer");
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this customer?")) return;
    try {
      const response = await fetch(`${API_URL}/api/customers/${id}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem("token")}`
        }
      });
      if (response.ok) {
        toast.success("Customer deleted");
        fetchData();
      } else {
        toast.error("Failed to delete customer");
      }
    } catch (error) {
      console.error("Error deleting customer:", error);
      toast.error("Error deleting customer");
    }
  };

  const handleEdit = (customer) => {
    setEditingCustomer(customer);
    setFormData({
      name: customer.name,
      industry: customer.industry || "",
      customer_tier: customer.customer_tier || "",
      sales_owner: customer.sales_owner || "",
      status: customer.status || "Active",
      onboarding_date: customer.onboarding_date ? new Date(customer.onboarding_date).toISOString().split('T')[0] : new Date().toISOString().split('T')[0],
      serials: customer.serials && customer.serials.length > 0 
        ? customer.serials.map(s => ({ serial_no: s.serial_no, unique_id: s.unique_id || "" }))
        : [{ serial_no: "", unique_id: "" }],
      contacts: customer.contacts && customer.contacts.length > 0
        ? customer.contacts.map(c => ({ contact_name: c.contact_name, phone: c.phone || "", email: c.email || "" }))
        : [{ contact_name: "", phone: "", email: "" }],
      assets: customer.assets && customer.assets.length > 0
        ? customer.assets.map(a => a.id)
        : []
    });
    setIsModalOpen(true);
  };

  const filteredCustomers = customers.filter(c => {
    const term = (searchTerm || "").toLowerCase().trim();
    if (!term) return true;

    const matchName = c.name ? c.name.toLowerCase().includes(term) : false;
    const matchContact = (c.contacts || []).some(con => 
      con.contact_name ? con.contact_name.toLowerCase().includes(term) : false
    );
    const matchIndustry = (c.industry || "").toLowerCase().includes(term);
    const matchSalesOwner = (c.sales_owner || "").toLowerCase().includes(term);

    return matchName || matchContact || matchIndustry || matchSalesOwner;
  });

  const totalCustomers = customers.length;
  const activeCustomers = customers.filter(c => c.status === "Active" || c.status === "active").length;
  const atRiskCustomers = customers.filter(c => c.status === "At Risk" || c.status === "at_risk").length;
  const inactiveCustomers = customers.filter(c => c.status === "Inactive" || c.status === "inactive").length;

  const selectableAssets = assets.filter(asset => 
    asset.status === 'available' || 
    (editingCustomer && asset.customer_id === editingCustomer.id)
  );

  const getAssetIcon = (type) => {
    const t = type?.toLowerCase() || '';
    if (t.includes('laptop')) return Laptop;
    if (t.includes('desktop')) return Monitor;
    if (t.includes('monitor')) return Monitor;
    if (t.includes('server')) return Server;
    if (t.includes('hard drive') || t.includes('hdd') || t.includes('ssd')) return HardDrive;
    if (t.includes('headphone')) return Headphones;
    return Shield;
  };

  const getAssetBulletColor = (type) => {
    const t = type?.toLowerCase() || '';
    if (t.includes('firewall') || t.includes('security')) return 'bg-red-500';
    if (t.includes('server') || t.includes('switch') || t.includes('router')) return 'bg-blue-500';
    if (t.includes('laptop') || t.includes('desktop') || t.includes('monitor')) return 'bg-emerald-500';
    return 'bg-amber-500';
  };

  const getStatusBadge = (status) => {
    const s = String(status || 'Active').toLowerCase();
    if (s === 'active') {
      return (
        <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 dark:text-emerald-400 uppercase tracking-wider">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
          Active
        </span>
      );
    }
    if (s === 'at risk' || s === 'at_risk') {
      return (
        <span className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-700 dark:text-amber-450 uppercase tracking-wider">
          <span className="w-1.5 h-1.5 rounded-full bg-amber-500"></span>
          At Risk
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 text-[10px] font-bold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">
        <span className="w-1.5 h-1.5 rounded-full bg-zinc-400"></span>
        Inactive
      </span>
    );
  };

  const getTierBadge = (tier) => {
    const t = String(tier || '').toLowerCase();
    if (t.includes('1')) {
      return <span className="inline-block text-[10px] px-2 py-0.5 font-bold uppercase tracking-wider rounded bg-indigo-50 text-indigo-700 dark:bg-indigo-950/30 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-900/30">Tier 1</span>;
    }
    if (t.includes('2')) {
      return <span className="inline-block text-[10px] px-2 py-0.5 font-bold uppercase tracking-wider rounded bg-sky-50 text-sky-700 dark:bg-sky-950/30 dark:text-sky-400 border border-sky-200 dark:border-sky-900/30">Tier 2</span>;
    }
    if (t.includes('3')) {
      return <span className="inline-block text-[10px] px-2 py-0.5 font-bold uppercase tracking-wider rounded bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-400 border border-zinc-200 dark:border-zinc-700">Tier 3</span>;
    }
    return null;
  };

  return (
    <EngineerLayout>
      <div className="p-8 max-w-[1600px] mx-auto min-h-screen bg-slate-50/50 dark:bg-zinc-950/40 text-slate-800 dark:text-zinc-150">
        
        {/* Top Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center pb-6 mb-8 border-b border-slate-200 dark:border-zinc-800 gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white flex items-center gap-2">
              <Building className="w-6 h-6 text-indigo-600 dark:text-indigo-400" />
              Customers
            </h1>
            <p className="text-sm text-slate-555 dark:text-zinc-450 mt-1">
              Manage client records, points of contact, and linked assets
            </p>
          </div>
          <button
            onClick={() => {
              setEditingCustomer(null);
              setFormData({ 
                name: "", 
                industry: "",
                customer_tier: "",
                sales_owner: "",
                status: "Active",
                onboarding_date: new Date().toISOString().split('T')[0],
                serials: [{ serial_no: "", unique_id: "" }], 
                contacts: [{ contact_name: "", phone: "", email: "" }],
                assets: []
              });
              setIsModalOpen(true);
            }}
            className="flex items-center gap-2 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-sm font-semibold shadow-sm hover:shadow transition-all duration-150"
          >
            <Plus className="w-4 h-4" />
            Add Customer
          </button>
        </div>

        {/* Metrics Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 mb-8">
          {[
            { label: "Total Customers", count: totalCustomers, bg: "bg-white dark:bg-zinc-900", border: "border-slate-200 dark:border-zinc-800", text: "text-indigo-650 dark:text-indigo-455" },
            { label: "Active Customers", count: activeCustomers, bg: "bg-emerald-50/30 dark:bg-emerald-950/5", border: "border-emerald-100 dark:border-emerald-950/20", text: "text-emerald-650 dark:text-emerald-450" },
            { label: "At Risk Customers", count: atRiskCustomers, bg: "bg-amber-50/30 dark:bg-amber-950/5", border: "border-amber-100 dark:border-amber-950/20", text: "text-amber-650 dark:text-amber-450" },
            { label: "Inactive Customers", count: inactiveCustomers, bg: "bg-slate-100/35 dark:bg-zinc-900/40", border: "border-slate-200 dark:border-zinc-800", text: "text-slate-550 dark:text-zinc-400" }
          ].map((stat, idx) => (
            <div key={idx} className={`p-6 rounded-xl border ${stat.bg} ${stat.border} shadow-sm flex flex-col justify-between`}>
              <span className="text-xs font-semibold text-slate-500 dark:text-zinc-400 uppercase tracking-wider">{stat.label}</span>
              <span className={`text-3xl font-bold mt-2 ${stat.text}`}>{stat.count}</span>
            </div>
          ))}
        </div>

        {/* Search */}
        <div className="mb-6 relative">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 dark:text-zinc-500" />
          <input
            type="text"
            placeholder="Search customers by name, contact, industry or owner..."
            className="w-full pl-11 pr-4 py-3 rounded-lg border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-sm focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 dark:focus:border-indigo-400 outline-none text-slate-800 dark:text-white shadow-sm"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        {/* Table Container - Flat Edge-to-Edge Layout */}
        <div className="w-full overflow-x-auto mt-6 pb-20">
          <table className="w-full text-left border-collapse min-w-[1100px] border-b border-slate-200 dark:border-zinc-800">
            <thead>
              <tr className="border-b-2 border-slate-250 dark:border-zinc-700 bg-slate-100 dark:bg-zinc-800/80 text-slate-700 dark:text-zinc-200 font-bold text-xs uppercase tracking-wider">
                <th className="p-4 py-3.5">Customer ID</th>
                <th className="p-4 py-3.5">Customer Name</th>
                <th className="p-4 py-3.5">Industry & Tier</th>
                <th className="p-4 py-3.5">Point of Contact</th>
                <th className="p-4 py-3.5">Deployed Assets</th>
                <th className="p-4 py-3.5">Account Details</th>
                <th className="p-4 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-150 dark:divide-zinc-800">
              {loading ? (
                <tr>
                  <td colSpan="7" className="p-10 text-center bg-white dark:bg-zinc-900">
                    <div className="flex flex-col items-center gap-2 justify-center">
                      <div className="w-6 h-6 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin"></div>
                      <span className="text-xs text-slate-400">Loading customers...</span>
                    </div>
                  </td>
                </tr>
              ) : filteredCustomers.length === 0 ? (
                <tr>
                  <td colSpan="7" className="p-10 text-center text-sm text-slate-450 bg-white dark:bg-zinc-900">
                    No customer records found.
                  </td>
                </tr>
              ) : (
                filteredCustomers.map((customer) => (
                  <tr key={customer.id} className="odd:bg-white even:bg-slate-50/50 dark:odd:bg-zinc-900/40 dark:even:bg-zinc-900/10 hover:bg-indigo-50/20 dark:hover:bg-indigo-950/10 transition-colors duration-100 group">
                    <td className="p-4 align-top text-xs font-semibold text-indigo-650 dark:text-indigo-400">
                      <span className="hover:underline cursor-pointer font-mono" onClick={() => handleEdit(customer)}>
                        CUST-{String(customer.id).padStart(3, '0')}
                      </span>
                    </td>
                    <td className="p-4 align-top font-bold text-sm text-slate-900 dark:text-white">
                      {customer.name}
                    </td>
                    <td className="p-4 align-top">
                      <div className="flex flex-col gap-1 text-[11px] font-semibold text-slate-900 dark:text-white">
                        {customer.industry ? (
                          <span>{customer.industry}</span>
                        ) : (
                          <span className="text-slate-400 dark:text-zinc-650">—</span>
                        )}
                        {customer.customer_tier && (
                          <span className="text-[10px] font-medium text-slate-500 dark:text-zinc-400">
                            {customer.customer_tier}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="p-4 align-top">
                      <div className="flex flex-col gap-2.5 text-[11px] text-slate-900 dark:text-white">
                        {customer.contacts && customer.contacts.length > 0 ? (
                          customer.contacts.map((contact, idx) => (
                            <div key={idx} className={`border-l-2 ${
                              idx === 0 ? 'border-indigo-400' : idx === 1 ? 'border-teal-400' : 'border-amber-400'
                            } pl-2`}>
                              <div className="font-bold text-slate-900 dark:text-white">{contact.contact_name}</div>
                              <div className="text-slate-500 dark:text-zinc-400 font-mono text-[10px] mt-0.5">
                                {[contact.phone, contact.email].filter(Boolean).join(" | ")}
                              </div>
                            </div>
                          ))
                        ) : (
                          <span className="text-slate-400 dark:text-zinc-600">No POC registered</span>
                        )}
                      </div>
                    </td>
                    <td className="p-4 align-top">
                      <div className="flex flex-col gap-2 text-[11px] text-slate-900 dark:text-white">
                        {customer.assets && customer.assets.length > 0 ? (
                          customer.assets.map((asset, idx) => (
                            <div key={idx} className="flex items-center gap-2 font-medium text-slate-800 dark:text-zinc-200">
                              <span className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${getAssetBulletColor(asset.asset_type)}`}></span>
                              <span className="truncate">
                                <span className="font-semibold text-slate-900 dark:text-white">{asset.asset_type}</span>
                                {asset.model_no && ` - ${asset.model_no}`}
                                {asset.serial_no && ` (S/N: ${asset.serial_no})`}
                                {asset.license_no && ` (LIC: ${asset.license_no})`}
                              </span>
                            </div>
                          ))
                        ) : (
                          <span className="text-slate-450 dark:text-zinc-500">No assets assigned</span>
                        )}
                      </div>
                    </td>
                    <td className="p-4 align-top">
                      <div className="flex flex-col gap-1 text-[11px] text-slate-800 dark:text-zinc-355">
                        {customer.sales_owner && (
                          <div>
                            Manager: <span className="font-bold text-slate-900 dark:text-white">{customer.sales_owner}</span>
                          </div>
                        )}
                        {customer.onboarding_date && (
                          <div className="text-[10px] text-slate-400">
                            Onboarded: {new Date(customer.onboarding_date).toLocaleDateString()}
                          </div>
                        )}
                        <div className="mt-1">
                          {getStatusBadge(customer.status)}
                        </div>
                      </div>
                    </td>
                    <td className="p-4 text-right">
                      <div className="flex items-center justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button
                          onClick={() => handleEdit(customer)}
                          className="p-1.5 hover:bg-slate-205 text-slate-500 hover:text-slate-800 dark:hover:bg-zinc-800 dark:text-zinc-400 dark:hover:text-white rounded-lg transition-colors"
                          title="Edit Customer"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleDelete(customer.id)}
                          className="p-1.5 hover:bg-red-50 text-slate-500 hover:text-red-655 dark:hover:bg-red-950/20 dark:text-zinc-400 dark:hover:text-red-400 rounded-lg transition-colors"
                          title="Delete Customer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

      </div>

      {/* Modern Modal Overlay */}
      {isModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 dark:bg-black/80 backdrop-blur-xs">
          <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-xl w-full max-w-3xl max-h-[90vh] overflow-hidden flex flex-col shadow-xl">
            
            {/* Modal Header */}
            <div className="flex items-center justify-between p-5 border-b border-slate-150 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-900/50">
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                {editingCustomer ? "Edit Customer Details" : "Add New Customer"}
              </h2>
              <button 
                onClick={() => setIsModalOpen(false)}
                className="text-slate-400 hover:text-slate-650 dark:hover:text-zinc-200 p-1 border border-transparent rounded-lg hover:bg-slate-150 dark:hover:bg-zinc-800 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Form */}
            <form onSubmit={handleSubmit} className="p-6 space-y-6 overflow-y-auto flex-1">
              
              {/* Form Grid Details */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pb-5 border-b border-slate-150 dark:border-zinc-800">
                <div className="md:col-span-2">
                  <label className="block text-xs font-semibold text-slate-550 dark:text-zinc-450 mb-1.5 uppercase tracking-wide">Customer / Company Name *</label>
                  <input
                    required
                    type="text"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-250 dark:border-zinc-750 bg-white dark:bg-zinc-900 text-sm outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-slate-800 dark:text-white"
                    placeholder="e.g. Groww"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-550 dark:text-zinc-450 mb-1.5 uppercase tracking-wide">Industry Vertical</label>
                  <select
                    value={formData.industry}
                    onChange={(e) => setFormData({ ...formData, industry: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-250 dark:border-zinc-750 bg-white dark:bg-zinc-900 text-sm outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-slate-800 dark:text-white"
                  >
                    <option value="">Select industry...</option>
                    <option value="Technology">Technology</option>
                    <option value="Banking">Banking & Finance</option>
                    <option value="Retail">Retail & E-commerce</option>
                    <option value="Healthcare">Healthcare & Life Sciences</option>
                    <option value="Education">Education</option>
                    <option value="Manufacturing">Manufacturing</option>
                    <option value="Logistics">Logistics & Transportation</option>
                    <option value="Other">Other</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-550 dark:text-zinc-450 mb-1.5 uppercase tracking-wide">Customer Tier</label>
                  <select
                    value={formData.customer_tier}
                    onChange={(e) => setFormData({ ...formData, customer_tier: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-250 dark:border-zinc-750 bg-white dark:bg-zinc-900 text-sm outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-slate-800 dark:text-white"
                  >
                    <option value="">Select tier...</option>
                    <option value="Tier 1">Tier 1 (Premium)</option>
                    <option value="Tier 2">Tier 2 (Standard)</option>
                    <option value="Tier 3">Tier 3 (Basic)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-550 dark:text-zinc-450 mb-1.5 uppercase tracking-wide">Account Manager (Sales)</label>
                  <input
                    type="text"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-250 dark:border-zinc-750 bg-white dark:bg-zinc-900 text-sm outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-slate-800 dark:text-white"
                    placeholder="e.g. John Smith"
                    value={formData.sales_owner}
                    onChange={(e) => setFormData({ ...formData, sales_owner: e.target.value })}
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-550 dark:text-zinc-450 mb-1.5 uppercase tracking-wide">Status</label>
                  <select
                    value={formData.status}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-250 dark:border-zinc-750 bg-white dark:bg-zinc-900 text-sm outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-slate-800 dark:text-white"
                  >
                    <option value="Active">Active</option>
                    <option value="At Risk">At Risk</option>
                    <option value="Inactive">Inactive</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-550 dark:text-zinc-450 mb-1.5 uppercase tracking-wide">Onboarding Date</label>
                  <input
                    type="date"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-250 dark:border-zinc-750 bg-white dark:bg-zinc-900 text-sm outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-slate-800 dark:text-white"
                    value={formData.onboarding_date}
                    onChange={(e) => setFormData({ ...formData, onboarding_date: e.target.value })}
                  />
                </div>
              </div>

              {/* Link Asset Section */}
              <div className="space-y-3 pb-5 border-b border-slate-150 dark:border-zinc-800">
                <div className="flex items-center gap-2 pl-1 border-l-2 border-indigo-500">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white">Link Inventory Assets</h3>
                </div>
                
                <div className="border border-slate-200 dark:border-zinc-800 rounded-lg p-4 max-h-[160px] overflow-y-auto bg-slate-50/50 dark:bg-zinc-950/20 space-y-2">
                  {selectableAssets.length === 0 ? (
                    <div className="text-xs text-slate-400 py-2">
                      No available assets found. Create available assets in Asset Management.
                    </div>
                  ) : (
                    selectableAssets.map(asset => {
                      const isChecked = formData.assets.includes(asset.id);
                      const AssetIcon = getAssetIcon(asset.asset_type);
                      return (
                        <label key={asset.id} className={`flex items-start gap-3 p-2.5 rounded-lg border transition-all cursor-pointer select-none ${
                          isChecked 
                            ? 'border-indigo-250 bg-indigo-50/20 dark:border-indigo-900/30 dark:bg-indigo-950/10' 
                            : 'border-slate-150 hover:bg-slate-100 dark:border-zinc-850 dark:hover:bg-zinc-800/40'
                        }`}>
                          <input
                            type="checkbox"
                            className="mt-0.5 text-indigo-650 rounded border-slate-350 focus:ring-0"
                            checked={isChecked}
                            onChange={() => handleAssetToggle(asset.id)}
                          />
                          <div className="flex items-center gap-2 text-xs text-slate-700 dark:text-zinc-350">
                            <AssetIcon className="w-3.5 h-3.5 text-slate-455" />
                            <span className="font-semibold text-slate-900 dark:text-white">{asset.asset_type}</span>
                            {asset.model_no && <span>{asset.model_no}</span>}
                            {asset.serial_no && <span className="text-slate-450 dark:text-zinc-500 font-mono">(S/N: {asset.serial_no})</span>}
                            {asset.license_no && <span className="text-indigo-600 dark:text-indigo-400 font-mono">(LIC: {asset.license_no})</span>}
                            {asset.customer_id && asset.customer_id === editingCustomer?.id && (
                              <span className="px-1.5 py-0.2 text-[9px] font-bold bg-indigo-100 dark:bg-indigo-900/30 text-indigo-750 dark:text-indigo-400 rounded">
                                Assigned
                              </span>
                            )}
                          </div>
                        </label>
                      );
                    })
                  )}
                </div>
              </div>

              {/* Point of Contacts Section */}
              <div className="space-y-4 pb-4">
                <div className="flex items-center justify-between border-l-2 border-indigo-500 pl-1">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white">Points of Contact (POC)</h3>
                  <button
                    type="button"
                    onClick={addContact}
                    className="flex items-center gap-1.5 px-3 py-1 bg-indigo-50 hover:bg-indigo-100 text-indigo-600 dark:bg-indigo-950/20 dark:hover:bg-indigo-950/40 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-900/30 rounded-lg text-xs font-semibold transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add POC
                  </button>
                </div>
                
                <div className="space-y-4">
                  {formData.contacts.map((contact, index) => (
                    <div key={index} className="border border-slate-150 dark:border-zinc-800 p-4 rounded-xl bg-slate-50/50 dark:bg-zinc-900/30 relative">
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div className="md:col-span-3 flex justify-between items-center pb-2 border-b border-slate-150 dark:border-zinc-800">
                          <span className="text-xs font-bold text-slate-450 dark:text-zinc-550">POC #{index + 1}</span>
                          {formData.contacts.length > 1 && (
                            <button
                              type="button"
                              onClick={() => removeContact(index)}
                              className="px-2 py-0.5 border border-red-200 text-red-650 hover:bg-red-500 hover:text-white text-[10px] font-bold rounded-lg transition-colors"
                            >
                              Remove
                            </button>
                          )}
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-slate-550 dark:text-zinc-450 mb-1">POC Name *</label>
                          <input
                            required
                            type="text"
                            className="w-full px-3 py-2 rounded-lg border border-slate-250 dark:border-zinc-750 bg-white dark:bg-zinc-900 text-sm outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-slate-800 dark:text-white"
                            placeholder="Full Name"
                            value={contact.contact_name}
                            onChange={(e) => updateContact(index, 'contact_name', e.target.value)}
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-slate-550 dark:text-zinc-450 mb-1">10-Digit Phone</label>
                          <input
                            type="tel"
                            className="w-full px-3 py-2 rounded-lg border border-slate-250 dark:border-zinc-750 bg-white dark:bg-zinc-900 text-sm outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-slate-800 dark:text-white"
                            placeholder="e.g. 9876543210"
                            value={contact.phone}
                            onChange={(e) => updateContact(index, 'phone', e.target.value)}
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-slate-550 dark:text-zinc-450 mb-1">Official Email</label>
                          <input
                            type="email"
                            className="w-full px-3 py-2 rounded-lg border border-slate-250 dark:border-zinc-750 bg-white dark:bg-zinc-900 text-sm outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-slate-800 dark:text-white"
                            placeholder="e.g. user@domain.com"
                            value={contact.email}
                            onChange={(e) => updateContact(index, 'email', e.target.value)}
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center justify-end gap-3 pt-6 border-t border-slate-150 dark:border-zinc-800 sticky bottom-0 bg-white dark:bg-zinc-900 p-2 z-10">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 border border-slate-250 dark:border-zinc-750 hover:bg-slate-100 dark:hover:bg-zinc-800 text-slate-600 dark:text-zinc-300 rounded-lg text-sm font-semibold transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-sm font-semibold shadow-sm transition-colors"
                >
                  {editingCustomer ? "Update Customer" : "Save Customer"}
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

    </EngineerLayout>
  );
}
