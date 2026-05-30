import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { format, subDays, parseISO } from 'date-fns';
import toast from 'react-hot-toast';
import { adminAPI } from '../api/admin';
import { useAuth } from '../hooks/useAuth';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';
import Loading from '../components/ui/Loading';
import FullCalendar from '@fullcalendar/react';
import dayGridPlugin from '@fullcalendar/daygrid';
import interactionPlugin from '@fullcalendar/interaction';
import { holidayAPI } from '../api/holiday';

const ALERT_ADMIN_EMAIL = 'rambalaji@tutelartechlabs.com';

// ── Missing Records Panel ──────────────────────────────────────────────────
const MissingRecordsPanel = ({ alerts }) => {
  const [showAttendance, setShowAttendance] = useState(true);
  const [showWorklog, setShowWorklog] = useState(true);

  if (!alerts) return null;

  const { previousWorkingDay, missingAttendance = [], missingWorklog = [] } = alerts;
  const allClear = missingAttendance.length === 0 && missingWorklog.length === 0;
  const dayLabel = previousWorkingDay
    ? format(parseISO(previousWorkingDay), 'EEEE, MMM d yyyy')
    : '';

  return (
    <div className="mb-8">
      {/* Panel header */}
      <div className="flex items-center gap-3 mb-3">
        <div className="w-9 h-9 rounded-full bg-orange-100 dark:bg-orange-900/30 flex items-center justify-center">
          <svg className="w-5 h-5 text-orange-600 dark:text-orange-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
          </svg>
        </div>
        <div>
          <h2 className="text-lg font-bold text-dark-900 dark:text-white leading-tight">
            Yesterday's Missing Records
          </h2>
          <p className="text-xs text-dark-500 dark:text-slate-400">Previous working day: {dayLabel}</p>
        </div>

      </div>

      {allClear ? (
        <Card className="border-l-4 border-l-green-500 bg-green-50 dark:bg-green-900/10">
          <p className="text-green-700 dark:text-green-300 text-sm font-medium text-center py-2">
            ✅ All employees marked attendance and submitted worklogs for {dayLabel}.
          </p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Missing Attendance */}
          <Card className="border-l-4 border-l-red-500">
            <button
              className="w-full flex items-center justify-between mb-3"
              onClick={() => setShowAttendance((prev) => !prev)}
            >
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-red-100 dark:bg-red-900/30 flex items-center justify-center">
                  <svg className="w-4 h-4 text-red-600 dark:text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636" />
                  </svg>
                </div>
                <span className="font-semibold text-dark-900 dark:text-white text-sm">Missed Attendance</span>
                <span className="px-2 py-0.5 rounded-full bg-red-100 dark:bg-red-900/40 text-red-700 dark:text-red-300 text-xs font-bold">
                  {missingAttendance.length}
                </span>
              </div>
              <svg
                className={`w-4 h-4 text-dark-400 transition-transform duration-200 ${showAttendance ? 'rotate-180' : ''}`}
                fill="none" stroke="currentColor" viewBox="0 0 24 24"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
              </svg>
            </button>

            {showAttendance && (
              <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                {missingAttendance.length === 0 ? (
                  <p className="text-sm text-green-600 dark:text-green-400 text-center py-2">✅ All good!</p>
                ) : (
                  missingAttendance.map((emp) => (
                    <div
                      key={emp.id}
                      className="flex items-center gap-3 p-2.5 rounded-lg bg-red-50 dark:bg-red-900/10 border border-red-100 dark:border-red-800/30"
                    >
                      <div className="w-8 h-8 rounded-full bg-gradient-to-br from-red-400 to-red-600 flex items-center justify-center text-white text-xs font-bold flex-shrink-0">
                        {emp.fullName.charAt(0)}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-dark-900 dark:text-white truncate">{emp.fullName}</p>
                        <p className="text-xs text-dark-500 dark:text-slate-400 font-mono">{emp.employeeId}</p>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}
          </Card>

          {/* Missing Worklog */}
          <Card className="border-l-4 border-l-orange-500">
            <button
              className="w-full flex items-center justify-between mb-3"
              onClick={() => setShowWorklog((prev) => !prev)}
            >
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-orange-100 dark:bg-orange-900/30 flex items-center justify-center">
                  <svg className="w-4 h-4 text-orange-600 dark:text-orange-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                </div>
                <span className="font-semibold text-dark-900 dark:text-white text-sm">Missed Worklog</span>
                <span className="px-2 py-0.5 rounded-full bg-orange-100 dark:bg-orange-900/40 text-orange-700 dark:text-orange-300 text-xs font-bold">
                  {missingWorklog.length}
                </span>
              </div>
              <svg
                className={`w-4 h-4 text-dark-400 transition-transform duration-200 ${showWorklog ? 'rotate-180' : ''}`}
                fill="none" stroke="currentColor" viewBox="0 0 24 24"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
              </svg>
            </button>

            {showWorklog && (
              <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                {missingWorklog.length === 0 ? (
                  <p className="text-sm text-green-600 dark:text-green-400 text-center py-2">✅ All good!</p>
                ) : (
                  missingWorklog.map((emp) => (
                    <div
                      key={emp.id}
                      className="flex items-center gap-3 p-2.5 rounded-lg bg-orange-50 dark:bg-orange-900/10 border border-orange-100 dark:border-orange-800/30"
                    >
                      <div className="w-8 h-8 rounded-full bg-gradient-to-br from-orange-400 to-orange-600 flex items-center justify-center text-white text-xs font-bold flex-shrink-0">
                        {emp.fullName.charAt(0)}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-dark-900 dark:text-white truncate">{emp.fullName}</p>
                        <p className="text-xs text-dark-500 dark:text-slate-400 font-mono">{emp.employeeId}</p>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}
          </Card>
        </div>
      )}
    </div>
  );
};
// ────────────────────────────────────────────────────────────────────────────

const AdminDashboard = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [employees, setEmployees] = useState([]);
  const [filteredEmployees, setFilteredEmployees] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState('createdAt');
  const [sortOrder, setSortOrder] = useState('desc');
  const [stats, setStats] = useState({ totalEmployees: 0, activeToday: 0 });
  const [alerts, setAlerts] = useState(null);
  // Date range for report
  const [startDate, setStartDate] = useState(format(subDays(new Date(), 1), 'yyyy-MM-dd'));
  const [endDate, setEndDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [isDownloading, setIsDownloading] = useState(false);
  const [showActiveModal, setShowActiveModal] = useState(false);
  const [showHolidayModal, setShowHolidayModal] = useState(false);
  const [holidays, setHolidays] = useState([]);

  useEffect(() => {
    if (showHolidayModal) {
      loadHolidaysForModal();
    }
  }, [showHolidayModal]);

  const loadHolidaysForModal = async () => {
    try {
      const response = await holidayAPI.getHolidays(new Date().getFullYear().toString());
      setHolidays(response.data.holidays || []);
    } catch (error) {
      console.error('Failed to load holidays:', error);
    }
  };

  useEffect(() => {
    loadEmployees();
  }, [sortBy, sortOrder]);

  useEffect(() => {
    filterEmployees();
  }, [employees, searchQuery]);

  const loadEmployees = async () => {
    setIsLoading(true);
    try {
      const response = await adminAPI.getAllEmployees({ sortBy, order: sortOrder });
      setEmployees(response.data.employees);
      
      // Load stats
      const statsResponse = await adminAPI.getDashboardStats();
      if (statsResponse.success) {
        setStats(statsResponse.data);
        if (statsResponse.data.alerts) {
          setAlerts(statsResponse.data.alerts);
        }
      }
    } catch (error) {
      console.error('Failed to load employees:', error);
      toast.error('Failed to load employees');
    } finally {
      setIsLoading(false);
    }
  };

  const filterEmployees = () => {
    if (!searchQuery.trim()) {
      setFilteredEmployees(employees);
      return;
    }

    const filtered = employees.filter(
      (emp) =>
        emp.fullName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        emp.employeeId.toLowerCase().includes(searchQuery.toLowerCase()) ||
        emp.email.toLowerCase().includes(searchQuery.toLowerCase())
    );
    setFilteredEmployees(filtered);
  };

  const handleViewEmployee = (employeeId) => {
    navigate(`/attendance/admin/employees/${employeeId}`);
  };

  const handleDownloadReport = async () => {
    if (!startDate || !endDate) {
      toast.error('Please select both start and end dates');
      return;
    }
    
    setIsDownloading(true);
    const toastId = toast.loading('Generating and uploading report...');
    
    try {
      const data = await adminAPI.exportGlobalAttendanceCSV(startDate, endDate);
      
      // Create download link
      const url = window.URL.createObjectURL(new Blob([data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `attendance_report_${startDate}_to_${endDate}.csv`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      
      toast.success('Report downloaded and uploaded to Drive!', { id: toastId });
    } catch (error) {
      console.error('Download failed:', error);
      toast.error('Failed to download report', { id: toastId });
    } finally {
      setIsDownloading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-purple-50 dark:from-servicenow-dark dark:to-servicenow-dark p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-4xl font-bold text-gradient mb-2">Admin Dashboard</h1>
            <p className="text-dark-600 dark:text-slate-400 text-lg">Tutelar Tech Labs - Employee Management</p>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <Card className="bg-gradient-to-br from-blue-500 to-blue-600 text-white">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-blue-100 mb-1">Total Employees</p>
                <p className="text-4xl font-bold">{employees.length}</p>
              </div>
              <div className="w-16 h-16 bg-white/20 rounded-full flex items-center justify-center">
                <svg className="w-8 h-8" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M9 6a3 3 0 11-6 0 3 3 0 016 0zM17 6a3 3 0 11-6 0 3 3 0 016 0zM12.93 17c.046-.327.07-.66.07-1a6.97 6.97 0 00-1.5-4.33A5 5 0 0119 16v1h-6.07zM6 11a5 5 0 015 5v1H1v-1a5 5 0 015-5z" />
                </svg>
              </div>
            </div>
          </Card>

          <Card onClick={() => setShowActiveModal(true)} className="bg-gradient-to-br from-green-500 to-green-600 text-white cursor-pointer hover:scale-[1.02] transition-transform">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-green-100 mb-1">Active Today</p>
                <p className="text-4xl font-bold">{stats.activeToday}</p>
              </div>
              <div className="w-16 h-16 bg-white/20 rounded-full flex items-center justify-center">
                <svg className="w-8 h-8" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                </svg>
              </div>
            </div>
          </Card>

          <Card onClick={() => setShowHolidayModal(true)} className="bg-gradient-to-br from-purple-500 to-purple-600 text-white cursor-pointer hover:scale-[1.02] transition-transform">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-purple-100 mb-1">Upcoming Holidays</p>
                <p className="text-4xl font-bold">{stats.upcomingHolidays || 0}</p>
              </div>
              <div className="w-16 h-16 bg-white/20 rounded-full flex items-center justify-center">
                <svg className="w-8 h-8" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M6 2a1 1 0 00-1 1v1H4a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V6a2 2 0 00-2-2h-1V3a1 1 0 10-2 0v1H7V3a1 1 0 00-1-1zm0 5a1 1 0 000 2h8a1 1 0 100-2H6z" clipRule="evenodd" />
                </svg>
              </div>
            </div>
          </Card>
        </div>

        {/* Missing Records Notification — only for rambalaji */}
        {user && user.email && user.email.toLowerCase().trim() === ALERT_ADMIN_EMAIL && (
          <MissingRecordsPanel alerts={alerts} />
        )}

        {/* Action Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
           <Card onClick={() => navigate('/admin/leave-approval')} className="cursor-pointer hover:scale-[1.02] transition-transform border-l-4 border-l-amber-500">
              <div className="flex items-center justify-between">
                 <div>
                    <p className="text-dark-500 dark:text-slate-400 text-sm font-medium">Pending Leaves</p>
                    <p className="text-2xl font-bold text-dark-900 dark:text-white">{stats.pendingLeaves || 0}</p>
                 </div>
                 <div className="text-amber-500">
                    <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                       <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                    </svg>
                 </div>
              </div>
           </Card>
           
           <Card onClick={() => navigate('/admin/compoff-approval')} className="cursor-pointer hover:scale-[1.02] transition-transform border-l-4 border-l-blue-500">
              <div className="flex items-center justify-between">
                 <div>
                    <p className="text-dark-500 dark:text-slate-400 text-sm font-medium">Pending Comp Off</p>
                    <p className="text-2xl font-bold text-dark-900 dark:text-white">{stats.pendingCompOff || 0}</p>
                 </div>
                 <div className="text-blue-500">
                    <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                       <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                 </div>
              </div>
           </Card>

           <Card onClick={() => navigate('/admin/holidays')} className="cursor-pointer hover:scale-[1.02] transition-transform border-l-4 border-l-red-500">
              <div className="flex items-center justify-between">
                 <div>
                    <p className="text-dark-500 dark:text-slate-400 text-sm font-medium">Manage Holidays</p>
                    <p className="text-sm text-dark-400">Click to view/add</p>
                 </div>
                 <div className="text-red-500">
                    <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                       <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                    </svg>
                 </div>
              </div>
           </Card>

           <Card onClick={() => navigate('/admin/activity')} className="cursor-pointer hover:scale-[1.02] transition-transform border-l-4 border-l-green-500">
              <div className="flex items-center justify-between">
                 <div>
                    <p className="text-dark-500 dark:text-slate-400 text-sm font-medium">Live Activity</p>
                    <p className="text-sm text-dark-400">Real-time status</p>
                 </div>
                 <div className="text-green-500">
                    <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                       <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                    </svg>
                 </div>
              </div>
           </Card>
        </div>

        {/* Attendance Report Section */}
        <Card className="mb-8 border-l-4 border-l-primary-500">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-bold text-dark-900 dark:text-white">Attendance Report</h2>
              <p className="text-dark-600 dark:text-slate-400 text-sm">Download global attendance report (CSV) and auto-upload to Drive</p>
            </div>
            
            <div className="flex flex-wrap items-end gap-3">
              <div>
                <label className="block text-xs font-semibold text-dark-500 dark:text-slate-400 uppercase tracking-wider mb-1">From Date</label>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="input-premium py-2"
                />
              </div>
              
              <div>
                <label className="block text-xs font-semibold text-dark-500 dark:text-slate-400 uppercase tracking-wider mb-1">To Date</label>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="input-premium py-2"
                />
              </div>
              
              <Button 
                onClick={handleDownloadReport} 
                className="bg-primary-600 text-white shadow-lg hover:bg-primary-700"
                disabled={isDownloading}
              >
                {isDownloading ? (
                   <>
                     <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin mr-2"></span>
                     Processing...
                   </>
                ) : (
                   <>
                     <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                       <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                     </svg>
                     Download Report
                   </>
                )}
              </Button>
            </div>
          </div>
        </Card>

        {/* Employee Table */}
        <Card>
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-bold text-dark-900 dark:text-white">All Employees</h2>
            <Button onClick={loadEmployees} variant="secondary">
              <svg className="w-5 h-5 inline-block mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
              Refresh
            </Button>
          </div>

          {/* Search and Sort */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
            <div className="md:col-span-2">
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <svg className="h-5 w-5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                  </svg>
                </div>
                <input
                  type="text"
                  placeholder="Search by name, ID, or email..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="input-premium pl-10"
                />
              </div>
            </div>
            <div className="flex gap-2">
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="input-premium"
              >
                <option value="createdAt">Join Date</option>
                <option value="fullName">Name</option>
                <option value="employeeId">Employee ID</option>
              </select>
              <button
                onClick={() => setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc')}
                className="px-4 py-2 bg-white dark:bg-servicenow-dark border-2 border-slate-200 dark:border-slate-600 rounded-xl hover:bg-slate-50 dark:hover:bg-servicenow transition-colors text-slate-700 dark:text-slate-200"
                title={`Sort ${sortOrder === 'asc' ? 'Descending' : 'Ascending'}`}
              >
                <svg className={`w-5 h-5 transform ${sortOrder === 'desc' ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
              </button>
            </div>
          </div>

          {/* Table */}
          {isLoading ? (
            <Loading />
          ) : filteredEmployees.length === 0 ? (
            <div className="text-center py-12">
              <svg className="w-16 h-16 text-dark-300 dark:text-slate-600 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
              </svg>
              <p className="text-dark-600 dark:text-slate-400">No employees found</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b-2 border-dark-200 dark:border-slate-700">
                    <th className="text-left p-4 text-sm font-semibold text-dark-700 dark:text-slate-300">Name</th>
                    <th className="text-left p-4 text-sm font-semibold text-dark-700 dark:text-slate-300">Employee ID</th>
                    <th className="text-left p-4 text-sm font-semibold text-dark-700 dark:text-slate-300">Email</th>
                    <th className="text-left p-4 text-sm font-semibold text-dark-700 dark:text-slate-300">Joined Date</th>
                    <th className="text-center p-4 text-sm font-semibold text-dark-700 dark:text-slate-300">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredEmployees.map((emp, index) => (
                    <tr
                      key={emp.id}
                      className={`border-b border-dark-100 dark:border-slate-700 hover:bg-purple-50 dark:hover:bg-purple-900/10 transition-colors cursor-pointer ${
                        index % 2 === 0 ? 'bg-white dark:bg-servicenow-light' : 'bg-dark-50 dark:bg-servicenow-dark'
                      }`}
                      onClick={() => handleViewEmployee(emp.id)}
                    >
                      <td className="p-4">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-full bg-gradient-to-r from-primary-600 to-purple-600 flex items-center justify-center text-white font-bold overflow-hidden shadow-sm border border-white/20">
                            {emp.profilePicture ? (
                              <img src={emp.profilePicture} alt={emp.fullName} className="w-full h-full object-cover" />
                            ) : (
                              emp.fullName.charAt(0)
                            )}
                          </div>
                          <span className="font-semibold text-dark-900 dark:text-white">{emp.fullName}</span>
                        </div>
                      </td>
                      <td className="p-4 text-dark-700 dark:text-slate-300 font-mono">{emp.employeeId}</td>
                      <td className="p-4 text-dark-700 dark:text-slate-300">{emp.email}</td>
                      <td className="p-4 text-dark-700 dark:text-slate-300">
                        {format(new Date(emp.joinedDate), 'MMM d, yyyy')}
                      </td>
                      <td className="p-4 text-center">
                        <Button
                          variant="secondary"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleViewEmployee(emp.id);
                          }}
                        >
                          View Details
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </div>

      {/* Active Employees Modal */}
      {showActiveModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-white dark:bg-servicenow-light rounded-2xl shadow-2xl border border-slate-100 dark:border-slate-800 w-full max-w-lg overflow-hidden animate-fade-in">
            <div className="bg-gradient-to-r from-green-600 to-emerald-600 px-6 py-5 flex justify-between items-center">
              <div>
                <h3 className="text-white font-bold text-lg">Active Employees Today</h3>
                <p className="text-white/80 text-xs mt-0.5">Currently marked present ({stats.activeTodayEmployees?.length || 0})</p>
              </div>
              <button onClick={() => setShowActiveModal(false)} className="text-white/80 hover:text-white text-xl leading-none font-bold">✕</button>
            </div>
            
            <div className="p-6 max-h-[350px] overflow-y-auto custom-scrollbar space-y-3">
              {!stats.activeTodayEmployees || stats.activeTodayEmployees.length === 0 ? (
                <p className="text-center text-dark-500 py-6">No employees active today yet.</p>
              ) : (
                stats.activeTodayEmployees.map((emp) => (
                  <div key={emp.id} className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-servicenow-dark border border-slate-100 dark:border-slate-800">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-full bg-gradient-to-r from-primary-600 to-purple-600 flex items-center justify-center text-white text-sm font-bold overflow-hidden shadow-sm">
                        {emp.profilePicture ? (
                          <img src={emp.profilePicture} alt={emp.fullName} className="w-full h-full object-cover" />
                        ) : (
                          emp.fullName.charAt(0)
                        )}
                      </div>
                      <div>
                        <p className="text-sm font-bold text-dark-900 dark:text-white leading-tight">{emp.fullName}</p>
                        <p className="text-xs text-dark-500 font-mono mt-0.5">{emp.employeeId}</p>
                      </div>
                    </div>
                    <span className="text-xs font-semibold bg-green-100 text-green-800 dark:bg-green-950 dark:text-green-300 px-2.5 py-1 rounded-full">
                      📍 {emp.workLocation}
                    </span>
                  </div>
                ))
              )}
            </div>

            <div className="bg-slate-50 dark:bg-servicenow-dark px-6 py-4 flex justify-end border-t border-slate-100 dark:border-slate-800">
              <Button onClick={() => setShowActiveModal(false)} variant="secondary">
                Close
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Holiday Calendar Modal */}
      {showHolidayModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-white dark:bg-servicenow-light rounded-2xl shadow-2xl border border-slate-100 dark:border-slate-800 w-full max-w-2xl overflow-hidden animate-fade-in">
            <div className="bg-gradient-to-r from-purple-600 to-indigo-600 px-6 py-5 flex justify-between items-center">
              <div>
                <h3 className="text-white font-bold text-lg">Upcoming Holidays</h3>
                <p className="text-white/80 text-xs mt-0.5">Calendar view of all company holidays</p>
              </div>
              <button onClick={() => setShowHolidayModal(false)} className="text-white/80 hover:text-white text-xl leading-none font-bold">✕</button>
            </div>
            
            <div className="p-6 overflow-y-auto max-h-[450px] custom-scrollbar">
              <div className="calendar-container">
                <style>{`
                  .modal-calendar .fc-event {
                    font-size: 0.75rem;
                    padding: 1px 3px;
                    border-radius: 4px;
                    font-weight: 500;
                    cursor: default;
                  }
                  .modal-calendar .fc-header-toolbar {
                    margin-bottom: 1rem !important;
                    font-size: 0.85rem;
                  }
                `}</style>
                <div className="modal-calendar">
                  <FullCalendar
                    plugins={[dayGridPlugin, interactionPlugin]}
                    initialView="dayGridMonth"
                    events={holidays.map(h => ({
                      id: h._id,
                      title: `🎉 ${h.title}`,
                      date: h.date,
                      backgroundColor: h.type === 'National' ? '#ef4444' : (h.type === 'Regional' ? '#f59e0b' : '#3b82f6'),
                      borderColor: h.type === 'National' ? '#dc2626' : (h.type === 'Regional' ? '#d97706' : '#2563eb'),
                      textColor: '#ffffff',
                      display: 'block'
                    }))}
                    headerToolbar={{
                      left: 'prev,next',
                      center: 'title',
                      right: 'today',
                    }}
                    height="auto"
                  />
                </div>
              </div>
              
              <div className="mt-4 flex gap-4 text-xs justify-center border-t border-slate-100 dark:border-slate-800 pt-3">
                <div className="flex items-center gap-1.5">
                  <div className="w-3 h-3 bg-red-500 rounded"></div>
                  <span className="text-dark-600 dark:text-slate-300">National</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <div className="w-3 h-3 bg-amber-500 rounded"></div>
                  <span className="text-dark-600 dark:text-slate-300">Regional</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <div className="w-3 h-3 bg-blue-500 rounded"></div>
                  <span className="text-dark-600 dark:text-slate-300">Company</span>
                </div>
              </div>
            </div>

            <div className="bg-slate-50 dark:bg-servicenow-dark px-6 py-4 flex justify-end border-t border-slate-100 dark:border-slate-800">
              <Button onClick={() => setShowHolidayModal(false)} variant="secondary">
                Close
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminDashboard;
