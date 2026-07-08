import React, { useState, useEffect } from "react";
import toast from 'react-hot-toast';
import { 
  Building, Search, AlertCircle, CheckCircle, Clock, Activity, Eye
} from "lucide-react";
import EngineerLayout from "../../components/common/EngineerLayout";
import { Link } from "react-router-dom";

export default function CustomerDashboard() {
  const [data, setData] = useState({
    stats: { totalCustomers: 0, healthyCustomers: 0, renewalsDue: 0, attentionRequired: 0 },
    upcomingRenewals: [],
    recentActivities: [],
    customerList: []
  });
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");

  const API_URL = import.meta.env.VITE_API_URL || `http://${window.location.hostname}:5000`;

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        const token = localStorage.getItem("token");
        const res = await fetch(`${API_URL}/api/customers/dashboard`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        
        if (res.ok) {
          const dashboardData = await res.json();
          setData(dashboardData);
        } else {
          toast.error("Failed to fetch dashboard data");
        }
      } catch (error) {
        console.error("Error fetching data:", error);
        toast.error("Error connecting to server");
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const customersNeedingAction = data.customerList.filter(c => c.health !== 'Green');

  const filteredCustomers = data.customerList.filter(c => {
    const term = (searchTerm || "").toLowerCase().trim();
    if (!term) return true;
    
    const matchName = c.name ? c.name.toLowerCase().includes(term) : false;
    const matchContact = (c.contactNames || []).some(name => 
      name ? name.toLowerCase().includes(term) : false
    );
    const matchProduct = (c.productNames || []).some(prod => 
      prod ? prod.toLowerCase().includes(term) : false
    );
    return matchName || matchContact || matchProduct;
  });

  return (
    <EngineerLayout>
      <div className="p-8 max-w-[1600px] mx-auto min-h-screen bg-slate-50/50 dark:bg-zinc-950/40 text-slate-800 dark:text-zinc-150">
        
        {/* Top Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center pb-6 mb-8 border-b border-slate-200 dark:border-zinc-800 gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white flex items-center gap-2">
              <Building className="w-6 h-6 text-indigo-600 dark:text-indigo-400" />
              Customer Management Portal
            </h1>
          </div>
          
          <div className="flex gap-4 items-center w-full md:w-auto">
            <div className="relative w-full md:w-80">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="text"
                placeholder="Search Customer, Contact, Product..."
                className="w-full pl-9 pr-4 py-2 rounded-lg border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            {/* Quick link to the old Customer Management list for Add functionality until Screen 3 is built */}
            <Link to="/admin/customers/manage" className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-sm font-semibold shadow-sm whitespace-nowrap">
              Manage Customers
            </Link>
          </div>
        </div>

        {/* Metrics Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 mb-8">
          <div className="p-6 rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-sm flex flex-col">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Total Customers</span>
            <span className="text-3xl font-bold mt-2 text-indigo-600 dark:text-indigo-400">{data.stats.totalCustomers}</span>
          </div>
          <div className="p-6 rounded-xl border border-emerald-100 dark:border-emerald-900/30 bg-emerald-50/30 dark:bg-emerald-950/10 shadow-sm flex flex-col">
            <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-500 uppercase tracking-wider">Healthy</span>
            <span className="text-3xl font-bold mt-2 text-emerald-600 dark:text-emerald-400">{data.stats.healthyCustomers}</span>
          </div>
          <div className="p-6 rounded-xl border border-amber-100 dark:border-amber-900/30 bg-amber-50/30 dark:bg-amber-950/10 shadow-sm flex flex-col">
            <span className="text-xs font-semibold text-amber-600 dark:text-amber-500 uppercase tracking-wider">Renewal Due</span>
            <span className="text-3xl font-bold mt-2 text-amber-600 dark:text-amber-400">{data.stats.renewalsDue}</span>
          </div>
          <div className="p-6 rounded-xl border border-red-100 dark:border-red-900/30 bg-red-50/30 dark:bg-red-950/10 shadow-sm flex flex-col">
            <span className="text-xs font-semibold text-red-600 dark:text-red-500 uppercase tracking-wider">Attention Req.</span>
            <span className="text-3xl font-bold mt-2 text-red-600 dark:text-red-400">{data.stats.attentionRequired}</span>
          </div>
        </div>

        {/* Middle Section */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-xl shadow-sm overflow-hidden flex flex-col h-72">
            <div className="p-4 border-b border-slate-200 dark:border-zinc-800 flex items-center gap-2">
              <Clock className="w-4 h-4 text-amber-500" />
              <h2 className="text-sm font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">Upcoming Renewals</h2>
            </div>
            <div className="flex-1 overflow-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 dark:bg-zinc-800/50 text-xs uppercase text-slate-500 sticky top-0">
                  <tr>
                    <th className="px-4 py-3">Customer</th>
                    <th className="px-4 py-3">Product</th>
                    <th className="px-4 py-3">Days Remaining</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-zinc-800">
                  {data.upcomingRenewals.map((r, idx) => (
                    <tr key={idx} className="hover:bg-slate-50 dark:hover:bg-zinc-800/30">
                      <td className="px-4 py-3 font-semibold text-slate-800 dark:text-slate-200">{r.customer}</td>
                      <td className="px-4 py-3 text-slate-600 dark:text-slate-400">{r.product}</td>
                      <td className="px-4 py-3">
                        <span className={`px-2 py-1 rounded text-xs font-bold ${r.daysRemaining < 0 ? 'bg-red-100 text-red-700' : 'bg-amber-100 text-amber-700'}`}>
                          {r.daysRemaining < 0 ? 'Expired' : `${r.daysRemaining} Days`}
                        </span>
                      </td>
                    </tr>
                  ))}
                  {data.upcomingRenewals.length === 0 && !loading && (
                    <tr>
                      <td colSpan="3" className="px-4 py-6 text-center text-slate-400">No upcoming renewals</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-xl shadow-sm overflow-hidden flex flex-col h-72">
            <div className="p-4 border-b border-slate-200 dark:border-zinc-800 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-red-500" />
              <h2 className="text-sm font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">Customers Needing Action</h2>
            </div>
            <div className="flex-1 overflow-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 dark:bg-zinc-800/50 text-xs uppercase text-slate-500 sticky top-0">
                  <tr>
                    <th className="px-4 py-3">Customer</th>
                    <th className="px-4 py-3">Status Reason</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-zinc-800">
                    {customersNeedingAction.map((c, idx) => {
                      const hasMultiple = c.reasons && c.reasons.length > 1;
                      const displayReasons = c.reasons || [];
                      const firstReason = displayReasons[0] || (c.health === 'Red' ? 'Health Red' : 'Renewal Due');
                      const isRed = firstReason.toLowerCase().includes('expired') || firstReason.toLowerCase().includes('red');
                      
                      return (
                        <tr key={idx} className="hover:bg-slate-50 dark:hover:bg-zinc-800/30">
                          <td className="px-4 py-3 font-semibold text-slate-800 dark:text-slate-200">{c.name}</td>
                          <td className="px-4 py-3">
                            <div 
                              className="group relative inline-flex items-center gap-1.5 cursor-pointer"
                            >
                              <span className={`px-2 py-0.5 rounded text-xs font-bold whitespace-nowrap ${
                                isRed
                                  ? 'bg-red-100 text-red-700 dark:bg-red-950/30 dark:text-red-400'
                                  : 'bg-amber-100 text-amber-700 dark:bg-amber-950/30 dark:text-amber-400'
                              }`}>
                                {firstReason}
                              </span>
                              
                              {hasMultiple && (
                                <span className="px-1.5 py-0.5 rounded text-xs font-bold bg-slate-100 text-slate-600 dark:bg-zinc-800 dark:text-zinc-300 whitespace-nowrap">
                                  +{displayReasons.length - 1} more
                                </span>
                              )}
                              
                              {/* Custom Tooltip */}
                              {displayReasons.length > 0 && (
                                <div className={`absolute right-0 ${
                                  idx === 0 ? 'top-full mt-1.5' : 'bottom-full mb-1.5'
                                } hidden group-hover:block z-50 bg-slate-900 text-white dark:bg-zinc-800 dark:text-zinc-100 text-[11px] rounded-lg py-2 px-3 shadow-xl w-52 pointer-events-none transition-all duration-200`}>
                                  <div className="font-bold mb-1 border-b border-slate-700 dark:border-zinc-700 pb-1 text-slate-400 dark:text-zinc-400 uppercase tracking-wider text-[9px]">
                                    Pending Action Reasons
                                  </div>
                                  <ul className="list-disc pl-3.5 space-y-1 text-left">
                                    {displayReasons.map((reason, rIdx) => {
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
                                  {/* Arrow */}
                                  <div className={`absolute right-6 border-4 border-transparent ${
                                    idx === 0 
                                      ? 'bottom-full border-b-slate-900 dark:border-b-zinc-800' 
                                      : 'top-full border-t-slate-900 dark:border-t-zinc-800'
                                  }`} />
                                </div>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  {customersNeedingAction.length === 0 && !loading && (
                    <tr>
                      <td colSpan="2" className="px-4 py-6 text-center text-slate-400">All customers healthy</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Recent Customer Activities */}
        <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-xl shadow-sm overflow-hidden mb-8 flex flex-col h-64">
          <div className="p-4 border-b border-slate-200 dark:border-zinc-800 flex items-center gap-2">
            <Activity className="w-4 h-4 text-indigo-500" />
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">Recent Customer Activities</h2>
          </div>
          <div className="flex-1 overflow-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 dark:bg-zinc-800/50 text-xs uppercase text-slate-500 sticky top-0">
                <tr>
                  <th className="px-4 py-2 w-32">Date</th>
                  <th className="px-4 py-2 w-48">Customer</th>
                  <th className="px-4 py-2">Activity</th>
                  <th className="px-4 py-2 w-40">Owner</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-zinc-800">
                {data.recentActivities.map((act, idx) => (
                  <tr key={idx} className="hover:bg-slate-50 dark:hover:bg-zinc-800/30">
                    <td className="px-4 py-3 text-slate-500">{new Date(act.date).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })}</td>
                    <td className="px-4 py-3 font-semibold text-slate-800 dark:text-slate-200">{act.customer}</td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-400">{act.activity}</td>
                    <td className="px-4 py-3 text-slate-500 font-medium">{act.owner || 'N/A'}</td>
                  </tr>
                ))}
                {data.recentActivities.length === 0 && !loading && (
                  <tr>
                    <td colSpan="4" className="px-4 py-6 text-center text-slate-400">No recent activities</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Customer List */}
        <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-xl shadow-sm overflow-hidden">
          <div className="p-4 border-b border-slate-200 dark:border-zinc-800">
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">Customer List</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 dark:bg-zinc-800/50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Customer</th>
                  <th className="px-4 py-3">Health</th>
                  <th className="px-4 py-3">Products</th>
                  <th className="px-4 py-3">Renewals</th>
                  <th className="px-4 py-3">Support</th>
                  <th className="px-4 py-3">Last Activity</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-zinc-800">
                {filteredCustomers.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-50 dark:hover:bg-zinc-800/30">
                    <td className="px-4 py-3 font-semibold text-slate-800 dark:text-slate-200">{c.name}</td>
                    <td className="px-4 py-3">
                      <span className={`flex items-center gap-1.5 text-xs font-bold ${
                        c.health === 'Green' ? 'text-emerald-600' :
                        c.health === 'Amber' ? 'text-amber-600' : 'text-red-600'
                      }`}>
                        <div className={`w-2 h-2 rounded-full ${
                          c.health === 'Green' ? 'bg-emerald-500' :
                          c.health === 'Amber' ? 'bg-amber-500' : 'bg-red-500'
                        }`} />
                        {c.health}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-400">{c.products}</td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-400">{c.renewals}</td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-400">{c.support}</td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-400">{c.lastActivity ? new Date(c.lastActivity).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: '2-digit' }) : '-'}</td>
                    <td className="px-4 py-3 text-right">
                      <Link to={`/admin/customers/${c.id}`} className="px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-600 dark:bg-indigo-900/30 dark:hover:bg-indigo-900/50 dark:text-indigo-400 rounded-lg text-xs font-semibold flex items-center gap-1.5 ml-auto transition-colors w-fit">
                        <Eye className="w-3.5 h-3.5" /> View
                      </Link>
                    </td>
                  </tr>
                ))}
                {filteredCustomers.length === 0 && (
                  <tr>
                    <td colSpan="7" className="px-4 py-8 text-center text-slate-400">
                      {loading ? "Loading..." : "No customers found."}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

      </div>
    </EngineerLayout> 
  );
}