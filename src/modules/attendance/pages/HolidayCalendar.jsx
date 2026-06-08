import { useState, useEffect, useRef } from 'react';
import FullCalendar from '@fullcalendar/react';
import dayGridPlugin from '@fullcalendar/daygrid';
import interactionPlugin from '@fullcalendar/interaction';
import { format } from 'date-fns';
import toast from 'react-hot-toast';
import { holidayAPI } from '../api/holiday';
import { employeeAPI } from '../api/employee';
import Card from '../components/ui/Card';

const HolidayCalendar = () => {
  const [holidays, setHolidays] = useState([]);
  const [absences, setAbsences] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [yearFilter, setYearFilter] = useState(new Date().getFullYear().toString());
  const [selectedHoliday, setSelectedHoliday] = useState(null);
  const calendarRef = useRef(null);

  useEffect(() => {
    loadHolidays();
    if (calendarRef.current) {
      const calendarApi = calendarRef.current.getApi();
      const currentViewDate = calendarApi.getDate();
      const targetYear = parseInt(yearFilter);
      if (currentViewDate.getFullYear() !== targetYear) {
        calendarApi.gotoDate(`${targetYear}-01-01`);
      }
    }
  }, [yearFilter]);

  const loadHolidays = async () => {
    try {
      setIsLoading(true);
      const [holidayRes, absencesRes] = await Promise.all([
        holidayAPI.getHolidays(yearFilter),
        employeeAPI.getUpcomingAbsences()
      ]);
      setHolidays(holidayRes.data.holidays);
      if (absencesRes.success) {
        setAbsences(absencesRes.data.leaves || []);
      }
    } catch (error) {
      toast.error('Failed to load holiday calendar data');
    } finally {
      setIsLoading(false);
    }
  };

  const getEventColor = (type) => {
    switch (type) {
      case 'National':
        return {
          backgroundColor: 'rgba(239, 68, 68, 0.95)', // bg-red-500
          borderColor: '#dc2626',
        };
      case 'Regional':
        return {
          backgroundColor: 'rgba(245, 158, 11, 0.95)', // bg-amber-500
          borderColor: '#d97706',
        };
      case 'Company':
        return {
          backgroundColor: 'rgba(59, 130, 246, 0.95)', // bg-blue-500
          borderColor: '#2563eb',
        };
      default:
        return {
          backgroundColor: 'rgba(100, 116, 139, 0.95)', // bg-slate-500
          borderColor: '#475569',
        };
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

  // Format holidays for FullCalendar
  const holidayEvents = holidays.map((h) => {
    const colors = getEventColor(h.type);
    return {
      id: h._id,
      title: `🎉 ${h.title}`,
      date: h.date,
      allDay: true,
      backgroundColor: colors.backgroundColor,
      borderColor: colors.borderColor,
      textColor: '#ffffff',
      display: 'block',
      extendedProps: {
        description: h.description,
        type: h.type,
        location: h.location,
      },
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

  const handleEventClick = (info) => {
    const { event } = info;
    if (event.extendedProps.isLeaveGroup) {
      setSelectedHoliday({
        isLeaveGroup: true,
        date: format(new Date(event.extendedProps.dateStr), 'MMMM dd, yyyy'),
        absentees: event.extendedProps.absentees,
      });
    } else {
      setSelectedHoliday({
        title: event.title.replace('🎉 ', ''),
        date: format(new Date(event.start), 'EEEE, MMMM dd, yyyy'),
        type: event.extendedProps.type,
        description: event.extendedProps.description,
        location: event.extendedProps.location || 'All Locations',
      });
    }
  };

  const years = [];
  const currentYear = new Date().getFullYear();
  for (let y = currentYear - 2; y <= currentYear + 2; y++) {
    years.push(y);
  }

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
          <h1 className="text-3xl font-bold text-dark-900 dark:text-white">Holiday Calendar</h1>
          <p className="text-dark-600 dark:text-slate-400">View upcoming and past holidays in a calendar view</p>
        </div>
        <div className="flex items-center gap-3">
          <label className="text-sm font-semibold text-dark-600 dark:text-slate-400">Go to Year:</label>
          <select
            value={yearFilter}
            onChange={(e) => setYearFilter(e.target.value)}
            className="px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-servicenow text-dark-900 dark:text-white shadow-sm font-semibold"
          >
            {years.map((y) => (
              <option key={y} value={y}>{y}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Calendar Card */}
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

        {/* Sidebar / Detail Card */}
        <div className="lg:col-span-1 space-y-6">
          {/* Detail Card */}
          <Card title={selectedHoliday ? (selectedHoliday.isLeaveGroup ? "Absence Details" : "Holiday Details") : "Details"}>
            {selectedHoliday ? (
              selectedHoliday.isLeaveGroup ? (
                <div className="space-y-4 animate-fade-in">
                  <div>
                    <h3 className="text-xl font-bold text-dark-900 dark:text-white leading-tight">
                      Absentees
                    </h3>
                    <p className="text-sm text-purple-600 dark:text-purple-400 font-semibold mt-1">
                      {selectedHoliday.date}
                    </p>
                  </div>

                  <div className="space-y-3 max-h-[350px] overflow-y-auto custom-scrollbar pr-1">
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
                    <p className="text-sm text-primary-600 dark:text-primary-400 font-semibold mt-1">
                      {selectedHoliday.date}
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
                      <span className="text-dark-900 dark:text-white font-medium">{selectedHoliday.location}</span>
                    </div>
                  </div>

                  {selectedHoliday.description && (
                    <div className="border-t border-slate-100 dark:border-slate-800 pt-3">
                      <p className="text-xs font-semibold text-dark-400 uppercase tracking-wider mb-1">Description</p>
                      <p className="text-sm text-dark-600 dark:text-slate-300 leading-relaxed">
                        {selectedHoliday.description}
                      </p>
                    </div>
                  )}
                </div>
              )
            ) : (
              <div className="text-center py-8 text-dark-500">
                <svg className="w-12 h-12 text-dark-300 dark:text-slate-600 mx-auto mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <p className="text-sm">Click on any event in the calendar to view its details.</p>
              </div>
            )}
          </Card>

          {/* Legend Card */}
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
    </div>
  );
};

export default HolidayCalendar;