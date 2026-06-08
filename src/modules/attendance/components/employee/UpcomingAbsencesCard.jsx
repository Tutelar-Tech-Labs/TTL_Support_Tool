import { useState, useEffect } from 'react';
import { format, parseISO, addDays } from 'date-fns';
import { employeeAPI } from '../../api/employee';
import Card from '../ui/Card';

const UpcomingAbsencesCard = ({ refreshTrigger }) => {
  const [absences, setAbsences] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadUpcomingAbsences();
  }, [refreshTrigger]);

  const loadUpcomingAbsences = async () => {
    try {
      setIsLoading(true);
      const res = await employeeAPI.getUpcomingAbsences();
      if (res.success) {
        setAbsences(res.data.leaves || []);
      }
    } catch (error) {
      console.error('Failed to load upcoming absences:', error);
    } finally {
      setIsLoading(false);
    }
  };

  // Group absences by date for the next 7 days
  const getUpcomingDaysList = () => {
    const list = [];
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    for (let i = 0; i < 7; i++) {
      const targetDate = addDays(today, i);
      const dateStr = format(targetDate, 'yyyy-MM-dd');
      
      // Find all employees on leave on this date
      const absentEmployees = absences.filter(leave => {
        const from = parseISO(leave.fromDate);
        const to = parseISO(leave.toDate);
        // Reset times for date-only comparison
        from.setHours(0, 0, 0, 0);
        to.setHours(0, 0, 0, 0);
        
        return targetDate >= from && targetDate <= to;
      }).map(leave => ({
        name: leave.userId?.fullName || 'Employee',
        type: leave.leaveType,
        profilePicture: leave.userId?.profilePicture,
      }));

      list.push({
        dateLabel: i === 0 ? 'Today' : i === 1 ? 'Tomorrow' : format(targetDate, 'EEEE, MMM d'),
        dateStr,
        employees: absentEmployees,
      });
    }
    return list;
  };

  const upcomingDays = getUpcomingDaysList();
  const totalUpcomingAbsences = upcomingDays.reduce((acc, day) => acc + day.employees.length, 0);

  if (isLoading) {
    return (
      <Card>
        <div className="flex items-center gap-2 mb-5">
          <div className="w-8 h-8 rounded-lg bg-purple-500 flex items-center justify-center">
            <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
            </svg>
          </div>
          <h3 className="text-lg font-bold text-dark-900 dark:text-white">Absentees Upto 7 Days</h3>
        </div>
        <div className="flex items-center justify-center h-48">
          <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-primary-600"></div>
        </div>
      </Card>
    );
  }

  return (
    <Card className="h-full flex flex-col justify-between">
      <div>
        {/* Header */}
        <div className="flex items-center gap-2 mb-5">
          <div className="w-8 h-8 rounded-lg bg-purple-500 flex items-center justify-center">
            <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
            </svg>
          </div>
          <h3 className="text-lg font-bold text-dark-900 dark:text-white">Absentees Upto 7 Days</h3>
        </div>

        {/* Content Container */}
        <div className="overflow-y-auto max-h-[260px] custom-scrollbar pr-1">
          {totalUpcomingAbsences === 0 ? (
            <div className="flex flex-col items-center justify-center h-48 text-center text-dark-500">
              <span className="text-3xl mb-2">🎉</span>
              <p className="text-sm font-semibold text-dark-700 dark:text-slate-300">No absences</p>
              <p className="text-xs text-dark-500 dark:text-slate-400 mt-1">All team members are active.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {upcomingDays.map((day) => {
                if (day.employees.length === 0) return null;
                return (
                  <div key={day.dateStr} className="border-b border-slate-100 dark:border-slate-800/60 last:border-0 pb-2 last:pb-0">
                    <h4 className="text-[10px] font-bold text-primary-600 dark:text-primary-400 uppercase tracking-wider mb-1">
                      {day.dateLabel}
                    </h4>
                    <div className="space-y-1">
                      {day.employees.map((emp, idx) => (
                        <div key={idx} className="flex items-center justify-between py-1 px-1.5 hover:bg-slate-50 dark:hover:bg-servicenow-dark/30 rounded-md transition-colors duration-150">
                          <div className="flex items-center gap-2 min-w-0">
                            <div className="w-5 h-5 rounded-full bg-gradient-to-r from-primary-600 to-purple-600 flex items-center justify-center text-white text-[9px] font-bold overflow-hidden shrink-0">
                              {emp.profilePicture ? (
                                <img src={emp.profilePicture} alt={emp.name} className="w-full h-full object-cover" />
                              ) : (
                                emp.name.charAt(0)
                              )}
                            </div>
                            <span className="text-xs font-semibold text-dark-800 dark:text-slate-200 truncate">
                              {emp.name}
                            </span>
                          </div>
                          <span className={`text-[8px] font-bold px-1.5 py-0.5 rounded shrink-0 uppercase tracking-wider ${
                            emp.type === 'Sick'
                              ? 'bg-red-50 text-red-600 dark:bg-red-950/20 dark:text-red-400'
                              : emp.type === 'CompOff'
                              ? 'bg-blue-50 text-blue-600 dark:bg-blue-900/20 dark:text-blue-400'
                              : emp.type === 'HalfDay'
                              ? 'bg-amber-50 text-amber-600 dark:bg-amber-900/20 dark:text-amber-400'
                              : 'bg-purple-50 text-purple-600 dark:bg-purple-900/20 dark:text-purple-400'
                          }`}>
                            {emp.type}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
      <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800 text-[10px] text-dark-500 dark:text-slate-400 text-center font-medium">
        Showing absences for the next 7 days
      </div>
    </Card>
  );
};

export default UpcomingAbsencesCard;
