import { useState, useEffect, useRef } from 'react';
import { format } from 'date-fns';
import toast from 'react-hot-toast';
import { holidayAPI } from '../api/holiday';
import { employeeAPI } from '../api/employee';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';
import Input from '../components/ui/Input';
import FullCalendar from '@fullcalendar/react';
import dayGridPlugin from '@fullcalendar/daygrid';
import interactionPlugin from '@fullcalendar/interaction';

const AdminHolidayPage = () => {
  const [holidays, setHolidays] = useState([]);
  const [absences, setAbsences] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingHoliday, setEditingHoliday] = useState(null);
  const [selectedHoliday, setSelectedHoliday] = useState(null);
  const calendarRef = useRef(null);

  const [formData, setFormData] = useState({
    title: '',
    date: '',
    type: 'National',
    location: 'All',
    department: 'All',
    description: ''
  });

  useEffect(() => {
    loadHolidays();
  }, []);

  const loadHolidays = async () => {
    try {
      setIsLoading(true);
      const [holidayRes, absencesRes] = await Promise.all([
        holidayAPI.getHolidays(),
        employeeAPI.getUpcomingAbsences()
      ]);
      setHolidays(holidayRes.data.holidays);
      if (absencesRes.success) {
        setAbsences(absencesRes.data.leaves || []);
      }
      
      // Clear or refresh selected holiday detail if it changes
      setSelectedHoliday(null);
    } catch (error) {
      toast.error('Failed to load holiday data');
    } finally {
      setIsLoading(false);
    }
  };

  const handleOpenModal = (holiday = null) => {
    if (holiday) {
      setEditingHoliday(holiday);
      setFormData({
        title: holiday.title,
        date: holiday.date,
        type: holiday.type,
        location: holiday.location || 'All',
        department: holiday.department || 'All',
        description: holiday.description || ''
      });
    } else {
      setEditingHoliday(null);
      setFormData({
        title: '',
        date: '',
        type: 'National',
        location: 'All',
        department: 'All',
        description: ''
      });
    }
    setIsModalOpen(true);
  };

  const handleDateClick = (info) => {
    setEditingHoliday(null);
    setFormData({
      title: '',
      date: info.dateStr,
      type: 'National',
      location: 'All',
      department: 'All',
      description: ''
    });
    setIsModalOpen(true);
  };

  const handleEventClick = (info) => {
    const { event } = info;
    if (event.extendedProps.isLeaveGroup) {
      setSelectedHoliday({
        isLeaveGroup: true,
        date: format(new Date(event.extendedProps.dateStr), 'MMMM dd, yyyy'),
        absentees: event.extendedProps.absentees,
      });
    } else {
      const matchedHoliday = holidays.find(h => h._id === event.id);
      if (matchedHoliday) {
        setSelectedHoliday(matchedHoliday);
      }
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingHoliday) {
        await holidayAPI.updateHoliday(editingHoliday._id, formData);
        toast.success('Holiday updated successfully');
      } else {
        await holidayAPI.createHoliday(formData);
        toast.success('Holiday created successfully');
      }
      setIsModalOpen(false);
      loadHolidays();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to save holiday');
    }
  };

  const handleDelete = async (id) => {
    if (window.confirm('Are you sure you want to delete this holiday?')) {
      try {
        await holidayAPI.deleteHoliday(id);
        toast.success('Holiday deleted successfully');
        loadHolidays();
      } catch (error) {
        toast.error('Failed to delete holiday');
      }
    }
  };

  const getEventColors = (type) => {
    switch (type) {
      case 'National':
        return { backgroundColor: 'rgba(239, 68, 68, 0.95)', borderColor: '#dc2626' };
      case 'Regional':
        return { backgroundColor: 'rgba(245, 158, 11, 0.95)', borderColor: '#d97706' };
      case 'Company':
        return { backgroundColor: 'rgba(59, 130, 246, 0.95)', borderColor: '#2563eb' };
      default:
        return { backgroundColor: 'rgba(100, 116, 139, 0.95)', borderColor: '#475569' };
    }
  };

  const getExclusiveEndDate = (dateStr) => {
    try {
      const d = new Date(dateStr);
      d.setDate(d.getDate() + 1);
      return d.toISOString().split('T')[0];
    } catch {
      return dateStr;
    }
  };

  const holidayEvents = holidays.map(h => {
    const colors = getEventColors(h.type);
    return {
      id: h._id,
      title: `🎉 ${h.title}`,
      date: h.date,
      allDay: true,
      backgroundColor: colors.backgroundColor,
      borderColor: colors.borderColor,
      textColor: '#ffffff',
      display: 'block'
    };
  });

  // Group absences by date string (YYYY-MM-DD)
  const absencesByDate = {};
  absences.forEach(leave => {
    const start = new Date(leave.fromDate);
    const end = new Date(leave.toDate);
    const current = new Date(start);
    while (current <= end) {
      const dateStr = current.toISOString().split('T')[0];
      if (!absencesByDate[dateStr]) {
        absencesByDate[dateStr] = [];
      }
      absencesByDate[dateStr].push({
        _id: leave._id,
        employeeName: leave.userId?.fullName || 'Employee',
        email: leave.userId?.email || '',
        employeeId: leave.userId?.employeeId || '',
        type: leave.leaveType,
        reason: leave.reason || 'No reason provided',
        fromDate: leave.fromDate,
        toDate: leave.toDate,
      });
      current.setDate(current.getDate() + 1);
    }
  });

  // Format absences (leaves) for FullCalendar (aggregated per date)
  const leaveEvents = Object.keys(absencesByDate).map(dateStr => {
    const list = absencesByDate[dateStr];
    const count = list.length;
    return {
      id: `leaves-${dateStr}`,
      title: `👤 ${count} ${count === 1 ? 'Absent' : 'Absent'}`,
      date: dateStr,
      allDay: true,
      backgroundColor: 'rgba(168, 85, 247, 0.15)', // Soft purple bg
      borderColor: 'rgba(168, 85, 247, 0.4)', // Purple border
      textColor: '#a855f7', // Purple text
      display: 'block',
      extendedProps: {
        isLeaveGroup: true,
        dateStr: dateStr,
        absentees: list,
      }
    };
  });

  const events = [...holidayEvents, ...leaveEvents];

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-2">
        <div>
          <h1 className="text-3xl font-bold text-dark-900 dark:text-white">Holiday Management</h1>
          <p className="text-dark-600 dark:text-slate-400">Add, edit and manage company holidays on the calendar</p>
        </div>
        <Button onClick={() => handleOpenModal()} className="flex items-center gap-2">
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
          Add New Holiday
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Calendar View */}
        <div className="lg:col-span-3">
          <Card>
            <div className="calendar-container">
              <style>{`
                .fc-day-today {
                  background-color: rgba(99, 102, 241, 0.08) !important;
                }
                .fc-event {
                  cursor: pointer;
                  padding: 2px 4px;
                  font-weight: 500;
                  border-radius: 4px;
                }
                .fc-dayGridMonth-view .fc-daygrid-day {
                  cursor: pointer;
                }
                .fc-header-toolbar {
                  margin-bottom: 1.5rem !important;
                }
              `}</style>
              <FullCalendar
                ref={calendarRef}
                plugins={[dayGridPlugin, interactionPlugin]}
                initialView="dayGridMonth"
                events={events}
                eventClick={handleEventClick}
                dateClick={handleDateClick}
                headerToolbar={{
                  left: 'prev,next today',
                  center: 'title',
                  right: 'dayGridMonth,dayGridWeek',
                }}
                height="auto"
                eventDisplay="block"
              />
            </div>
          </Card>
        </div>

        {/* Management & Details Sidebar */}
        <div className="lg:col-span-1 space-y-6">
          <Card title={selectedHoliday ? (selectedHoliday.isLeaveGroup ? "Absence Details" : "Manage Holiday") : "Manage Holiday"}>
            {selectedHoliday ? (
              selectedHoliday.isLeaveGroup ? (
                <div className="space-y-4 animate-fade-in">
                  <div>
                    <h3 className="text-xl font-bold text-dark-900 dark:text-white leading-tight">
                      Absentees
                    </h3>
                    <p className="text-sm text-purple-650 dark:text-purple-400 font-semibold mt-1">
                      {selectedHoliday.date}
                    </p>
                  </div>

                  <div className="space-y-3 max-h-[300px] overflow-y-auto custom-scrollbar pr-1">
                    {selectedHoliday.absentees.map((emp, idx) => (
                      <div key={idx} className="p-3 rounded-xl bg-slate-50 dark:bg-servicenow-dark/50 border border-slate-100 dark:border-slate-800 text-xs">
                        <div className="flex items-center justify-between font-bold mb-1">
                          <span className="text-dark-900 dark:text-white">{emp.employeeName}</span>
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            emp.type === 'Sick'
                              ? 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400'
                              : emp.type === 'CompOff'
                              ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400'
                              : emp.type === 'HalfDay'
                              ? 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400'
                              : 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400'
                          }`}>
                            {emp.type}
                          </span>
                        </div>
                        <p className="text-[10px] text-dark-500 dark:text-slate-400 font-mono mb-1.5">{emp.employeeId || emp.email}</p>
                        {emp.reason && (
                          <p className="text-dark-600 dark:text-slate-350 italic bg-white dark:bg-servicenow p-1.5 rounded-lg border border-slate-100 dark:border-slate-800">
                            "{emp.reason}"
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="space-y-4 animate-fade-in">
                  <div>
                    <h3 className="text-xl font-bold text-dark-900 dark:text-white leading-tight">
                      {selectedHoliday.title}
                    </h3>
                    <p className="text-sm text-primary-600 dark:text-primary-400 font-semibold mt-1 font-mono">
                      {format(new Date(selectedHoliday.date), 'EEEE, MMM dd, yyyy')}
                    </p>
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-dark-500 dark:text-slate-400 font-medium">Type:</span>
                      <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                        selectedHoliday.type === 'National' 
                          ? 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400'
                          : selectedHoliday.type === 'Regional'
                          ? 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400'
                          : 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400'
                      }`}>
                        {selectedHoliday.type}
                      </span>
                    </div>

                    <div className="flex items-center justify-between text-sm">
                      <span className="text-dark-500 dark:text-slate-400 font-medium">Location:</span>
                      <span className="text-dark-900 dark:text-white font-semibold">{selectedHoliday.location || 'All'}</span>
                    </div>
                  </div>

                  {selectedHoliday.description && (
                    <div className="border-t border-slate-100 dark:border-slate-800 pt-3">
                      <p className="text-xs font-bold text-dark-400 uppercase tracking-wider mb-1">Description</p>
                      <p className="text-sm text-dark-600 dark:text-slate-300 leading-relaxed">
                        {selectedHoliday.description}
                      </p>
                    </div>
                  )}

                  <div className="border-t border-slate-100 dark:border-slate-800 pt-4 flex gap-3">
                    <Button 
                      onClick={() => handleOpenModal(selectedHoliday)} 
                      variant="secondary"
                      className="flex-1 flex items-center justify-center gap-1.5"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                      </svg>
                      Edit
                    </Button>
                    <Button 
                      onClick={() => handleDelete(selectedHoliday._id)} 
                      className="flex-1 bg-red-600 hover:bg-red-700 text-white flex items-center justify-center gap-1.5"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                      </svg>
                      Delete
                    </Button>
                  </div>
                </div>
              )
            ) : (
              <div className="text-center py-8 text-dark-500">
                <svg className="w-12 h-12 text-dark-300 dark:text-slate-600 mx-auto mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <p className="text-sm">Click on any event in the calendar to view, edit, or delete it.</p>
                <p className="text-xs text-dark-400 mt-2">Tip: Click an empty date cell to quickly add a new holiday for that date.</p>
              </div>
            )}
          </Card>

          <Card title="Legend">
            <div className="space-y-3">
              <div className="flex items-center gap-3">
                <div className="w-4 h-4 rounded bg-red-500 shadow-sm shrink-0"></div>
                <span className="text-sm font-medium text-dark-700 dark:text-slate-300">National Holiday</span>
              </div>
              <div className="flex items-center gap-3">
                <div className="w-4 h-4 rounded bg-amber-500 shadow-sm shrink-0"></div>
                <span className="text-sm font-medium text-dark-700 dark:text-slate-300">Regional Holiday</span>
              </div>
              <div className="flex items-center gap-3">
                <div className="w-4 h-4 rounded bg-blue-500 shadow-sm shrink-0"></div>
                <span className="text-sm font-medium text-dark-700 dark:text-slate-300">Company Holiday</span>
              </div>
              <div className="flex items-center gap-3">
                <div className="w-4 h-4 rounded bg-purple-500 shadow-sm shrink-0"></div>
                <span className="text-sm font-medium text-dark-700 dark:text-slate-300">Employee Absence</span>
              </div>
            </div>
          </Card>
        </div>
      </div>

      {/* Add / Edit Form Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-white dark:bg-servicenow-light rounded-2xl shadow-2xl w-full max-w-md overflow-hidden animate-fade-in">
            <div className="p-6 border-b border-slate-100 dark:border-slate-800">
              <h2 className="text-xl font-bold text-dark-900 dark:text-white">
                {editingHoliday ? 'Edit Holiday' : 'Add New Holiday'}
              </h2>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <Input
                label="Holiday Title"
                required
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                placeholder="e.g. Independence Day"
              />
              <Input
                label="Date"
                type="date"
                required
                value={formData.date}
                onChange={(e) => setFormData({ ...formData, date: e.target.value })}
              />
              <div className="space-y-1">
                <label className="text-sm font-semibold text-dark-700 dark:text-slate-300">Holiday Type</label>
                <select
                  className="w-full px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-servicenow text-dark-900 dark:text-white"
                  value={formData.type}
                  onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                >
                  <option value="National">National</option>
                  <option value="Regional">Regional</option>
                  <option value="Company">Company</option>
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-sm font-semibold text-dark-700 dark:text-slate-300">Description</label>
                <textarea
                  className="w-full px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-servicenow text-dark-900 dark:text-white h-24"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Optional description..."
                />
              </div>
              <div className="flex gap-3 pt-4">
                <Button type="button" variant="ghost" onClick={() => setIsModalOpen(false)} className="flex-1">
                  Cancel
                </Button>
                <Button type="submit" className="flex-1">
                  {editingHoliday ? 'Update' : 'Create'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminHolidayPage;
