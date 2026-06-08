import React, { useState, useEffect } from 'react';
import EngineerLayout from '../../../components/common/EngineerLayout';
import { 
  Server, Monitor, HardDrive, Headphones, Cpu, Shield,
  Search, Plus, Filter, Database, Edit, Trash2, 
  UserCheck, Building2, Package, Tag, Hash, Calendar, Notebook
} from 'lucide-react';
import toast from 'react-hot-toast';

const ASSET_TYPES = [
  'Laptop', 'Desktop', 'Monitor', 'Keyboard', 'Mouse', 
  'Headphone', 'Server', 'Firewall', 'Switch', 'Router', 
  'Hard Drive', 'Other'
];

export default function AdminAssetManagement() {
  const [assets, setAssets] = useState([]);
  const [users, setUsers] = useState([]);
  const [customers, setCustomers] = useState([]);
  
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('inventory'); // inventory, employees, customers
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState('All');
  
  const [showModal, setShowModal] = useState(false);
  const [editingAsset, setEditingAsset] = useState(null);
  const [formData, setFormData] = useState({
    asset_type: '',
    custom_type: '',
    model_no: '',
    serial_no: '',
    specs: '',
    status: 'available',
    user_id: '',
    customer_id: '',
    given_date: new Date().toISOString().split('T')[0],
    license_no: '',
    expiry_date: ''
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [assetsRes, usersRes, customersRes] = await Promise.all([
        fetch(`${import.meta.env.VITE_API_URL}/api/assets`, {
          headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
        }),
        fetch(`${import.meta.env.VITE_API_URL}/api/auth/users`, {
          headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
        }),
        fetch(`${import.meta.env.VITE_API_URL}/api/customers`, {
          headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
        })
      ]);

      if (assetsRes.ok) setAssets(await assetsRes.json());
      if (usersRes.ok) setUsers(await usersRes.json());
      if (customersRes.ok) setCustomers(await customersRes.json());
    } catch (error) {
      console.error('Error fetching data:', error);
      toast.error('Failed to load asset data');
    } finally {
      setLoading(false);
    }
  };

  const handleOpenModal = (asset = null) => {
    if (asset) {
      const isCustomType = !ASSET_TYPES.includes(asset.asset_type);
      setFormData({
        asset_type: isCustomType ? 'Other' : asset.asset_type,
        custom_type: isCustomType ? asset.asset_type : '',
        model_no: asset.model_no || '',
        serial_no: asset.serial_no || '',
        specs: asset.specs || '',
        status: asset.status || 'available',
        user_id: asset.user_id || '',
        customer_id: asset.customer_id || '',
        given_date: asset.given_date ? new Date(asset.given_date).toISOString().split('T')[0] : new Date().toISOString().split('T')[0],
        license_no: asset.license_no || '',
        expiry_date: asset.expiry_date ? new Date(asset.expiry_date).toISOString().split('T')[0] : ''
      });
      setEditingAsset(asset);
    } else {
      setFormData({
        asset_type: '',
        custom_type: '',
        model_no: '',
        serial_no: '',
        specs: '',
        status: 'available',
        user_id: '',
        customer_id: '',
        given_date: new Date().toISOString().split('T')[0],
        license_no: '',
        expiry_date: ''
      });
      setEditingAsset(null);
    }
    setShowModal(true);
  };

  const handleSaveAsset = async (e) => {
    e.preventDefault();
    try {
      const finalType = formData.asset_type === 'Other' ? formData.custom_type : formData.asset_type;
      
      const payload = {
        asset_type: finalType,
        model_no: formData.model_no || null,
        serial_no: formData.serial_no || null,
        specs: formData.specs || null,
        status: formData.status,
        given_date: formData.given_date || null,
        user_id: formData.status === 'assigned' ? formData.user_id : null,
        customer_id: formData.status === 'assigned_customer' ? formData.customer_id : null,
        license_no: formData.license_no || null,
        expiry_date: formData.expiry_date || null
      };

      const url = editingAsset 
        ? `${import.meta.env.VITE_API_URL}/api/assets/${editingAsset.id}`
        : `${import.meta.env.VITE_API_URL}/api/assets`;
      
      const method = editingAsset ? 'PUT' : 'POST';

      const response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify(payload)
      });

      if (!response.ok) throw new Error('Failed to save asset');

      toast.success(`Asset ${editingAsset ? 'updated' : 'added'} successfully`);
      setShowModal(false);
      fetchData();
    } catch (error) {
      console.error(error);
      toast.error('Failed to save asset');
    }
  };

  const handleDeleteAsset = async (id) => {
    if (!window.confirm('Are you sure you want to delete this asset?')) return;
    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL}/api/assets/${id}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });
      
      if (!response.ok) throw new Error('Failed to delete asset');
      
      toast.success('Asset deleted successfully');
      fetchData();
    } catch (error) {
      console.error(error);
      toast.error('Failed to delete asset');
    }
  };

  const getAssetIcon = (type) => {
    const t = type?.toLowerCase() || '';
    if (t.includes('server')) return Server;
    if (t.includes('monitor')) return Monitor;
    if (t.includes('hard drive') || t.includes('hdd') || t.includes('ssd')) return HardDrive;
    if (t.includes('headphone')) return Headphones;
    if (t.includes('desktop') || t.includes('cpu')) return Cpu;
    return Database;
  };

  const filteredAssets = assets.filter(asset => {
    if (activeTab === 'inventory' && asset.status !== 'available') return false;
    if (activeTab === 'employees' && asset.status !== 'assigned') return false;
    if (activeTab === 'customers' && asset.status !== 'assigned_customer') return false;

    if (typeFilter !== 'All' && asset.asset_type !== typeFilter) return false;

    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      const matchText = [
        asset.model_no, 
        asset.serial_no, 
        asset.specs, 
        asset.user_name, 
        asset.customer_name,
        asset.license_no
      ].filter(Boolean).join(' ').toLowerCase();
      if (!matchText.includes(q)) return false;
    }

    return true;
  });

  const getStatusBadge = (status) => {
    const s = String(status || 'available').toLowerCase();
    if (s === 'available') {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-50 text-emerald-700 dark:bg-emerald-950/20 dark:text-emerald-450 border border-emerald-250 dark:border-emerald-900/30">
          Available
        </span>
      );
    }
    if (s === 'assigned') {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-semibold bg-indigo-50 text-indigo-700 dark:bg-indigo-950/20 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-900/30">
          Assigned to Staff
        </span>
      );
    }
    if (s === 'assigned_customer') {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-semibold bg-sky-50 text-sky-700 dark:bg-sky-950/20 dark:text-sky-400 border border-sky-200 dark:border-sky-900/30">
          Deployed
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-semibold bg-slate-100 text-slate-700 dark:bg-zinc-800 dark:text-zinc-350 border border-slate-200 dark:border-zinc-700">
        {s.toUpperCase()}
      </span>
    );
  };

  if (loading) {
    return (
      <EngineerLayout>
        <div className="flex justify-center items-center h-screen bg-slate-50/50 dark:bg-zinc-950">
          <div className="w-6 h-6 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin"></div>
        </div>
      </EngineerLayout>
    );
  }

  return (
    <EngineerLayout>
      <div className="p-8 max-w-[1600px] mx-auto min-h-screen bg-slate-50/50 dark:bg-zinc-950/40 text-slate-800 dark:text-zinc-150">
        
        {/* Header Section */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center pb-6 mb-8 border-b border-slate-200 dark:border-zinc-800 gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white flex items-center gap-2">
              <Database className="w-6 h-6 text-indigo-600 dark:text-indigo-400" />
              Assets
            </h1>
            <p className="text-sm text-slate-555 dark:text-zinc-455 mt-1">
              Track company hardware inventory, software licenses, and deployments
            </p>
          </div>
          <button
            onClick={() => handleOpenModal()}
            className="flex items-center gap-2 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-sm font-semibold shadow-sm hover:shadow transition-all duration-150"
          >
            <Plus className="w-4 h-4" />
            Add Asset
          </button>
        </div>

        {/* Tab Navigation */}
        <div className="flex flex-wrap gap-2 mb-6">
          {[
            { id: 'inventory', label: 'In Inventory', icon: Package, count: assets.filter(a => a.status === 'available').length },
            { id: 'employees', label: 'Assigned to Staff', icon: UserCheck, count: assets.filter(a => a.status === 'assigned').length },
            { id: 'customers', label: 'Deployed to Clients', icon: Building2, count: assets.filter(a => a.status === 'assigned_customer').length }
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs font-semibold uppercase tracking-wider transition-all duration-150 ${
                activeTab === tab.id
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'bg-white text-slate-650 hover:bg-slate-100 dark:bg-zinc-900 dark:text-zinc-350 dark:hover:bg-zinc-800 border border-slate-200 dark:border-zinc-800'
              }`}
            >
              <tab.icon className="w-4 h-4" />
              {tab.label}
              <span className={`ml-2 px-1.5 py-0.2 rounded text-[10px] ${
                activeTab === tab.id 
                  ? 'bg-indigo-500 text-white' 
                  : 'bg-slate-100 text-slate-600 dark:bg-zinc-850 dark:text-zinc-400'
              }`}>
                {tab.count}
              </span>
            </button>
          ))}
        </div>

        {/* Filters */}
        <div className="p-4 rounded-xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 shadow-sm mb-6 flex flex-col md:flex-row gap-4 items-center justify-between">
          <div className="relative w-full md:w-96">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search specs, model, serial, license..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-2.5 rounded-lg border border-slate-200 dark:border-zinc-800 bg-slate-50/50 dark:bg-zinc-950 text-sm focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none text-slate-800 dark:text-white"
            />
          </div>
          <div className="flex items-center gap-2 w-full md:w-auto justify-end">
            <Filter className="w-4 h-4 text-slate-455" />
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="px-3 py-2 rounded-lg border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 text-sm focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none text-slate-850 dark:text-white"
            >
              <option value="All">All Asset Types</option>
              {[...new Set(assets.map(a => a.asset_type))].map(type => (
                <option key={type} value={type}>{type}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Asset List Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {filteredAssets.length === 0 ? (
            <div className="col-span-full bg-white dark:bg-zinc-900 rounded-xl p-12 text-center border border-slate-200 dark:border-zinc-800 shadow-sm">
              <Package className="w-12 h-12 mx-auto text-slate-300 dark:text-zinc-650 mb-4" />
              <h3 className="text-sm font-semibold uppercase tracking-wider mb-1">No Assets Registered</h3>
              <p className="text-xs text-slate-500">
                {searchQuery || typeFilter !== 'All' 
                  ? 'Refine search keywords or filters.' 
                  : `There are currently no items under '${activeTab}'.`}
              </p>
            </div>
          ) : (
            filteredAssets.map(asset => {
              const Icon = getAssetIcon(asset.asset_type);
              
              return (
                <div key={asset.id} className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-xl p-6 relative group hover:border-indigo-300 dark:hover:border-indigo-700/50 hover:shadow-md transition-all duration-200">
                  
                  {/* Actions Drawer */}
                  <div className="absolute top-4 right-4 flex gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button 
                      onClick={() => handleOpenModal(asset)}
                      className="p-1.5 hover:bg-slate-100 text-slate-500 hover:text-slate-800 dark:hover:bg-zinc-850 dark:text-zinc-400 dark:hover:text-white rounded-lg transition-colors"
                      title="Edit Record"
                    >
                      <Edit className="w-3.5 h-3.5" />
                    </button>
                    <button 
                      onClick={() => handleDeleteAsset(asset.id)}
                      className="p-1.5 hover:bg-red-50 text-slate-500 hover:text-red-650 dark:hover:bg-red-950/20 dark:text-zinc-400 dark:hover:text-red-400 rounded-lg transition-colors"
                      title="Delete Record"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {/* Top Block */}
                  <div className="flex items-start gap-4 mb-4">
                    <div className="p-2.5 rounded-lg bg-indigo-50 text-indigo-650 dark:bg-indigo-950/20 dark:text-indigo-400">
                      <Icon className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-base font-bold text-slate-900 dark:text-white">{asset.asset_type}</h3>
                      <div className="flex gap-2 mt-1.5">
                        {getStatusBadge(asset.status)}
                      </div>
                    </div>
                  </div>

                  {/* Specifications Grid */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-x-4 gap-y-2 mb-4 text-xs border-t border-b border-slate-100 dark:border-zinc-800/80 py-3 text-slate-600 dark:text-zinc-400">
                    {asset.model_no && (
                      <div className="flex items-center gap-2">
                        <Tag className="w-3.5 h-3.5 text-slate-400" />
                        <span>Model: <span className="font-semibold text-slate-900 dark:text-white">{asset.model_no}</span></span>
                      </div>
                    )}
                    {asset.serial_no && (
                      <div className="flex items-center gap-2">
                        <Hash className="w-3.5 h-3.5 text-slate-400" />
                        <span>Serial: <span className="font-semibold text-slate-900 dark:text-white">{asset.serial_no}</span></span>
                      </div>
                    )}
                    {asset.license_no && (
                      <div className="flex items-center gap-2 col-span-2 text-indigo-600 dark:text-indigo-400 font-medium">
                        <Shield className="w-3.5 h-3.5" />
                        <span>License: <span className="font-semibold">{asset.license_no}</span></span>
                      </div>
                    )}
                    {asset.expiry_date && (
                      <div className="flex items-center gap-2 col-span-2">
                        <Calendar className="w-3.5 h-3.5 text-slate-400" />
                        <span>Expiry Date: <span className="font-semibold text-slate-900 dark:text-white">{new Date(asset.expiry_date).toLocaleDateString()}</span></span>
                      </div>
                    )}
                  </div>

                  {/* Specs Details */}
                  {asset.specs && (
                    <div className="mb-4 bg-slate-50/50 dark:bg-zinc-950/20 p-3 rounded-lg border border-slate-100 dark:border-zinc-850">
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-zinc-300 mb-1">
                        <Notebook className="w-3.5 h-3.5 text-slate-455" />
                        Specifications
                      </div>
                      <p className="text-xs text-slate-600 dark:text-zinc-400 whitespace-pre-wrap font-mono">
                        {asset.specs}
                      </p>
                    </div>
                  )}

                  {/* Footer Assignment Block */}
                  <div className="pt-3 border-t border-slate-100 dark:border-zinc-800/80 flex justify-between items-center text-xs">
                    {activeTab === 'employees' && asset.user_name && (
                      <div className="flex items-center gap-2 font-semibold text-slate-700 dark:text-zinc-300">
                        <div className="w-5 h-5 rounded bg-indigo-50 dark:bg-indigo-950/30 flex items-center justify-center text-[10px] font-bold text-indigo-650">
                          {asset.user_name.charAt(0).toUpperCase()}
                        </div>
                        <span>Staff: <span className="text-slate-900 dark:text-white">{asset.user_name}</span></span>
                      </div>
                    )}
                    {activeTab === 'customers' && asset.customer_name && (
                      <div className="flex items-center gap-2 font-semibold text-slate-700 dark:text-zinc-300">
                        <div className="w-5 h-5 rounded bg-sky-50 dark:bg-sky-950/30 flex items-center justify-center text-[10px] font-bold text-sky-650">
                          {asset.customer_name.charAt(0).toUpperCase()}
                        </div>
                        <span>Customer: <span className="text-slate-900 dark:text-white">{asset.customer_name}</span></span>
                      </div>
                    )}
                    <div className="flex items-center gap-1 text-slate-400 ml-auto font-mono text-[10px]">
                      <Calendar className="w-3 h-3" />
                      {new Date(asset.given_date || asset.created_at).toISOString().split('T')[0]}
                    </div>
                  </div>

                </div>
              );
            })
          )}
        </div>

      </div>

      {/* Add/Edit Modal (Modern Theme) */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 dark:bg-black/80 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-xl">
            
            {/* Modal Header */}
            <div className="p-5 border-b border-slate-150 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-900/50 sticky top-0 z-10 flex justify-between items-center">
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                {editingAsset ? 'Edit Asset Record' : 'Add New Asset'}
              </h2>
              <button 
                onClick={() => setShowModal(false)}
                className="text-slate-400 hover:text-slate-650 dark:hover:text-zinc-200 p-1 border border-transparent rounded-lg hover:bg-slate-150 dark:hover:bg-zinc-800 transition-colors"
              >
                ✕
              </button>
            </div>
            
            {/* Modal Form */}
            <form onSubmit={handleSaveAsset} className="p-6 space-y-6">
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div>
                  <label className="block text-xs font-semibold text-slate-550 dark:text-zinc-450 mb-1.5 uppercase tracking-wide">Asset Type *</label>
                  <select
                    required
                    value={formData.asset_type}
                    onChange={(e) => setFormData({...formData, asset_type: e.target.value})}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-250 dark:border-zinc-750 bg-white dark:bg-zinc-900 text-sm outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-slate-800 dark:text-white"
                  >
                    <option value="">Select Type...</option>
                    {ASSET_TYPES.map(type => (
                      <option key={type} value={type}>{type}</option>
                    ))}
                  </select>
                </div>

                {formData.asset_type === 'Other' && (
                  <div>
                    <label className="block text-xs font-semibold text-slate-550 dark:text-zinc-450 mb-1.5 uppercase tracking-wide">Custom Type *</label>
                    <input
                      required
                      type="text"
                      value={formData.custom_type}
                      onChange={(e) => setFormData({...formData, custom_type: e.target.value})}
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-250 dark:border-zinc-750 bg-white dark:bg-zinc-900 text-sm outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-slate-800 dark:text-white"
                      placeholder="e.g. Projector"
                    />
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div>
                  <label className="block text-xs font-semibold text-slate-550 dark:text-zinc-450 mb-1.5 uppercase tracking-wide">Model Name</label>
                  <input
                    type="text"
                    value={formData.model_no}
                    onChange={(e) => setFormData({...formData, model_no: e.target.value})}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-250 dark:border-zinc-750 bg-white dark:bg-zinc-900 text-sm outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-slate-800 dark:text-white"
                    placeholder="e.g. Dell Latitude 5420"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-550 dark:text-zinc-450 mb-1.5 uppercase tracking-wide">Serial Number</label>
                  <input
                    type="text"
                    value={formData.serial_no}
                    onChange={(e) => setFormData({...formData, serial_no: e.target.value})}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-250 dark:border-zinc-750 bg-white dark:bg-zinc-900 text-sm outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-slate-800 dark:text-white"
                    placeholder="S/N or Asset Tag"
                  />
                </div>
              </div>

              {/* License Fields */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div>
                  <label className="block text-xs font-semibold text-slate-550 dark:text-zinc-450 mb-1.5 uppercase tracking-wide">License Key / Number</label>
                  <input
                    type="text"
                    value={formData.license_no}
                    onChange={(e) => setFormData({...formData, license_no: e.target.value})}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-250 dark:border-zinc-750 bg-white dark:bg-zinc-900 text-sm outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-slate-800 dark:text-white"
                    placeholder="e.g. LIC-XXXXX"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-550 dark:text-zinc-450 mb-1.5 uppercase tracking-wide">License Expiry Date</label>
                  <input
                    type="date"
                    value={formData.expiry_date}
                    onChange={(e) => setFormData({...formData, expiry_date: e.target.value})}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-250 dark:border-zinc-750 bg-white dark:bg-zinc-900 text-sm outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-slate-800 dark:text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-550 dark:text-zinc-450 mb-1.5 uppercase tracking-wide">Specifications & Notes</label>
                <textarea
                  rows="3"
                  value={formData.specs}
                  onChange={(e) => setFormData({...formData, specs: e.target.value})}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-250 dark:border-zinc-750 bg-white dark:bg-zinc-900 text-sm outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-slate-800 dark:text-white"
                  placeholder="e.g. 16GB RAM, 512GB SSD..."
                ></textarea>
              </div>

              {/* Assignment Controls */}
              <div className="border-t border-slate-150 dark:border-zinc-800 pt-6">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white mb-4">Deployment Status</h3>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div>
                    <label className="block text-xs font-semibold text-slate-550 dark:text-zinc-450 mb-1.5 uppercase tracking-wide">Status *</label>
                    <select
                      required
                      value={formData.status}
                      onChange={(e) => setFormData({
                        ...formData, 
                        status: e.target.value,
                        user_id: e.target.value !== 'assigned' ? '' : formData.user_id,
                        customer_id: e.target.value !== 'assigned_customer' ? '' : formData.customer_id
                      })}
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-250 dark:border-zinc-750 bg-white dark:bg-zinc-900 text-sm outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-slate-800 dark:text-white"
                    >
                      <option value="available">Available (In Inventory)</option>
                      <option value="assigned">Assigned to Staff Member</option>
                      <option value="assigned_customer">Deployed to Customer Site</option>
                      <option value="returned">Returned / Pending Inspection</option>
                      <option value="damaged">Damaged / Non-operational</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-550 dark:text-zinc-450 mb-1.5 uppercase tracking-wide">Assignment Date</label>
                    <input
                      type="date"
                      value={formData.given_date}
                      onChange={(e) => setFormData({...formData, given_date: e.target.value})}
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-250 dark:border-zinc-750 bg-white dark:bg-zinc-900 text-sm outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-slate-800 dark:text-white"
                    />
                  </div>
                </div>

                {/* Staff Selection */}
                {formData.status === 'assigned' && (
                  <div className="mt-4 p-4 border border-slate-150 bg-slate-50 dark:border-zinc-800 dark:bg-zinc-950/20 rounded-xl">
                    <label className="block text-xs font-semibold text-slate-555 dark:text-zinc-450 mb-1.5 uppercase tracking-wide">Select Staff Assignee *</label>
                    <select
                      required
                      value={formData.user_id}
                      onChange={(e) => setFormData({...formData, user_id: e.target.value})}
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-250 dark:border-zinc-750 bg-white dark:bg-zinc-900 text-sm outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-slate-800 dark:text-white"
                    >
                      <option value="">Select staff...</option>
                      {users.map(u => (
                        <option key={u.id} value={u.id}>{u.name} ({u.email})</option>
                      ))}
                    </select>
                  </div>
                )}

                {/* Customer Selection */}
                {formData.status === 'assigned_customer' && (
                  <div className="mt-4 p-4 border border-slate-150 bg-slate-50 dark:border-zinc-800 dark:bg-zinc-950/20 rounded-xl">
                    <label className="block text-xs font-semibold text-slate-555 dark:text-zinc-450 mb-1.5 uppercase tracking-wide">Select Customer *</label>
                    <select
                      required
                      value={formData.customer_id}
                      onChange={(e) => setFormData({...formData, customer_id: e.target.value})}
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-250 dark:border-zinc-750 bg-white dark:bg-zinc-900 text-sm outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-slate-800 dark:text-white"
                    >
                      <option value="">Select customer...</option>
                      {customers.map(c => (
                        <option key={c.id} value={c.id}>{c.name}</option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              {/* Action Buttons */}
              <div className="flex justify-end gap-3 pt-6 border-t border-slate-150 dark:border-zinc-800">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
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
    </EngineerLayout>
  );
}
