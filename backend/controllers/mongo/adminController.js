import User from '../../models/mongo/User.js';
import Attendance from '../../models/mongo/Attendance.js';
import Worklog from '../../models/mongo/Worklog.js';
import Holiday from '../../models/mongo/Holiday.js';
import CompOffRequest from '../../models/mongo/CompOffRequest.js';
import Leave from '../../models/mongo/Leave.js';

import generateCSV from '../../utils/generateCSV.js';
// Google Drive service imported dynamically below to avoid crash if googleapis not installed

// @desc    Get all employees
// @route   GET /api/admin/employees
// @access  Private (Admin)
export const getAllEmployees = async (req, res, next) => {
  try {
    const { search, sortBy = 'createdAt', order = 'desc' } = req.query;
    
    // Build query
    const query = {};
    
    if (search) {
      query.$or = [
        { fullName: { $regex: search, $options: 'i' } },
        { employeeId: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
      ];
    }
    
    // Build sort
    const sortOrder = order === 'asc' ? 1 : -1;
    const sort = { [sortBy]: sortOrder };
    
    // Get employees
    const employees = await User.find(query).sort(sort);
    
    res.status(200).json({
      success: true,
      data: { 
        employees: employees.map(emp => ({
          id: emp._id,
          fullName: emp.fullName,
          employeeId: emp.employeeId,
          email: emp.email,
          phoneNumber: emp.phoneNumber,
          profilePicture: emp.profilePicture,
          joinedDate: emp.createdAt,
        }))
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get employee details
// @route   GET /api/admin/employees/:id
// @access  Private (Admin)
export const getEmployeeById = async (req, res, next) => {
  try {
    const employee = await User.findOne({
      _id: req.params.id,
    });
    
    if (!employee) {
      return res.status(404).json({
        success: false,
        message: 'Employee not found',
      });
    }
    
    res.status(200).json({
      success: true,
      data: {
        employee: {
          id: employee._id,
          fullName: employee.fullName,
          employeeId: employee.employeeId,
          email: employee.email,
          role: employee.role,
          phoneNumber: employee.phoneNumber,
          profilePicture: employee.profilePicture,
          joinedDate: employee.createdAt,
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get employee worklogs
// @route   GET /api/admin/employees/:id/worklogs?month=YYYY-MM
// @access  Private (Admin)
export const getEmployeeWorklogs = async (req, res, next) => {
  try {
    const { month } = req.query;
    
    if (!month || !/^\d{4}-\d{2}$/.test(month)) {
      return res.status(400).json({
        success: false,
        message: 'Month must be in YYYY-MM format',
      });
    }
    
    const worklogs = await Worklog.find({
      userId: req.params.id,
      date: { $regex: `^${month}` },
    }).sort({ date: 1, fromTime: 1 });
    
    res.status(200).json({
      success: true,
      data: { worklogs },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get employee attendance
// @route   GET /api/admin/employees/:id/attendance?month=YYYY-MM
// @access  Private (Admin)
export const getEmployeeAttendance = async (req, res, next) => {
  try {
    const { month } = req.query;
    
    if (!month || !/^\d{4}-\d{2}$/.test(month)) {
      return res.status(400).json({
        success: false,
        message: 'Month must be in YYYY-MM format',
      });
    }
    
    const attendance = await Attendance.find({
      userId: req.params.id,
      date: { $regex: `^${month}` },
    }).sort({ date: 1 });
    
    res.status(200).json({
      success: true,
      data: { attendance },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Export employee worklogs as CSV
// @route   GET /api/admin/employees/:id/export/csv?from=YYYY-MM-DD&to=YYYY-MM-DD
// @access  Private (Admin)
export const exportEmployeeCSV = async (req, res, next) => {
  try {
    const { from, to } = req.query;
    
    if (!from || !/^\d{4}-\d{2}-\d{2}$/.test(from)) {
      return res.status(400).json({
        success: false,
        message: 'From date must be in YYYY-MM-DD format',
      });
    }
    
    if (!to || !/^\d{4}-\d{2}-\d{2}$/.test(to)) {
      return res.status(400).json({
        success: false,
        message: 'To date must be in YYYY-MM-DD format',
      });
    }
    
    // Get employee (Allow both employees and admins)
    const employee = await User.findOne({
      _id: req.params.id,
    });
    
    if (!employee) {
      return res.status(404).json({
        success: false,
        message: 'Employee not found',
      });
    }
    
    // Get worklogs
    const worklogs = await Worklog.find({
      userId: req.params.id,
      date: { $gte: from, $lte: to },
    }).sort({ date: 1, fromTime: 1 });
    
    if (worklogs.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'CSV File is Empty - No worklogs found for the specified date range',
      });
    }
    
    // Generate CSV
    const csv = generateCSV(worklogs);
    
    // Upload to Google Drive (asynchronous, don't wait for it)
    const filename = `${employee.employeeId}_worklogs_${from}_to_${to}.csv`;
    
    // Try to upload to Google Drive if available
    try {
      const { uploadCSVToDrive, isGoogleDriveConfigured } = await import('../../services/googleDriveService.js');
      
      if (isGoogleDriveConfigured()) {
        // Upload asynchronously without blocking the response
        // Use specific worklog folder for CSVs, or fall back to generic CSV folder, or default
        const folderId = process.env.GOOGLE_DRIVE_FOLDER_ID_WORKLOG || process.env.GOOGLE_DRIVE_FOLDER_ID_CSV;
        uploadCSVToDrive(csv, filename, folderId)
          .then(result => {
            if (result.success) {
              console.log(`✅ CSV uploaded to Google Drive: ${filename}`);
              if (result.webViewLink) {
                console.log(`   View link: ${result.webViewLink}`);
              }
            } else {
              console.error(`❌ Failed to upload CSV to Google Drive: ${result.error}`);
            }
          })
          .catch(error => {
            console.error('❌ Google Drive upload error:', error.message);
          });
      } else {
        console.warn('⚠️ Google Drive not configured, skipping upload');
      }
    } catch (importError) {
      // Google Drive service not available (googleapis not installed)
      console.warn('⚠️ Google Drive service not available (run: npm install googleapis)');
    }
    
    // Send CSV file
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${filename}"`
    );
    res.status(200).send(csv);
  } catch (error) {
    next(error);
  }
};

// @desc    Export global attendance as CSV
// @route   GET /api/admin/attendance/export?from=YYYY-MM-DD&to=YYYY-MM-DD
// @access  Private (Admin)
export const exportGlobalAttendanceCSV = async (req, res, next) => {
  try {
    const { from, to } = req.query;
    
    if (!from || !/^\d{4}-\d{2}-\d{2}$/.test(from)) {
      return res.status(400).json({
        success: false,
        message: 'From date must be in YYYY-MM-DD format',
      });
    }
    
    if (!to || !/^\d{4}-\d{2}-\d{2}$/.test(to)) {
      return res.status(400).json({
        success: false,
        message: 'To date must be in YYYY-MM-DD format',
      });
    }
    
    // 1. Get all employees (all roles)
    const employees = await User.find({}).sort({ employeeId: 1 }).select('fullName employeeId email');
    
    // 2. Get all attendance records in range
    const attendanceRecords = await Attendance.find({
      date: { $gte: from, $lte: to }
    });
    
    // Create a map for quick lookup: "date_userId" -> attendance record
    const attendanceMap = new Map();
    attendanceRecords.forEach(record => {
      attendanceMap.set(`${record.date}_${record.userId.toString()}`, record);
    });
    
    // 3. Generate dates in range
    const dates = [];
    const currentDate = new Date(from);
    const endDate = new Date(to);
    
    while (currentDate <= endDate) {
      dates.push(currentDate.toISOString().split('T')[0]);
      currentDate.setDate(currentDate.getDate() + 1);
    }
    
    // 4. Build CSV Data
    // Header: Date | Employee ID | Full Name | Email | Status | Work Location
    const csvRows = [];
    csvRows.push(['Date', 'Employee ID', 'Full Name', 'Email', 'Status', 'Work Location'].join(','));
    
    dates.forEach(date => {
        employees.forEach(emp => {
            const record = attendanceMap.get(`${date}_${emp._id.toString()}`);
            const status = record ? 'Present' : 'Absent';
            const workLocation = record ? record.workLocation : 'N/A';
            
            // CSV Safe strings (handle commas)
            const safeName = `"${emp.fullName.replace(/"/g, '""')}"`;
            const safeEmail = `"${emp.email.replace(/"/g, '""')}"`;
            const safeId = `"${emp.employeeId.replace(/"/g, '""')}"`;
            const safeLocation = `"${workLocation.replace(/"/g, '""')}"`;
            
            csvRows.push([date, safeId, safeName, safeEmail, status, safeLocation].join(','));
        });
    });
    
    const csvContent = csvRows.join('\n');
    const filename = `attendance_report_${from}_to_${to}.csv`;
    
    // 5. Upload to Google Drive
    try {
        const { uploadCSVToDrive, isGoogleDriveConfigured } = await import('../../services/googleDriveService.js');
        if (isGoogleDriveConfigured()) {
            const folderId = process.env.GOOGLE_DRIVE_FOLDER_ID_ATTENDANCE || process.env.GOOGLE_DRIVE_FOLDER_ID; // Use specific attendance folder
            
            uploadCSVToDrive(csvContent, filename, folderId)
                 .then(result => {
                    if (result.success) {
                        console.log(`✅ Global Attendance CSV uploaded: ${filename}`);
                    } else {
                        console.error(`❌ Global CSV Upload Failed: ${result.error}`);
                    }
                 })
                 .catch(err => console.error('❌ Async upload error:', err));
        }
    } catch (err) {
        console.warn('Google Drive service optional dependency issue:', err.message);
    }
    
    // 6. Send Response
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.status(200).send(csvContent);
    

  } catch (error) {
    next(error);
  }
};

// Helper: Get date string in IST (YYYY-MM-DD)
const getISTDateString = (date = new Date()) => {
  const istOffset = 5.5 * 60 * 60 * 1000;
  return new Date(date.getTime() + istOffset).toISOString().split('T')[0];
};

// Helper: Find previous working day (skips weekends + holidays)
const getPreviousWorkingDay = async () => {
  // Fetch all holiday dates once for checking
  const holidays = await Holiday.find({}, 'date').lean();
  const holidaySet = new Set(holidays.map((h) => h.date));

  let cursor = new Date();
  // Walk backwards until we find a weekday non-holiday
  while (true) {
    cursor.setDate(cursor.getDate() - 1);
    const dateStr = getISTDateString(cursor);
    const dayOfWeek = cursor.getDay(); // 0 = Sunday, 6 = Saturday
    if (dayOfWeek !== 0 && dayOfWeek !== 6 && !holidaySet.has(dateStr)) {
      return dateStr;
    }
  }
};

// @desc    Get dashboard stats
// @route   GET /api/admin/stats
// @access  Private (Admin)
export const getDashboardStats = async (req, res, next) => {
  try {
    // 1. Total Users (Employees + Admins)
    const totalEmployees = await User.countDocuments({});

    // 2. Active Today
    const today = getISTDateString();
    const activeTodayRecords = await Attendance.find({ date: today }).populate('userId', 'fullName employeeId profilePicture');
    const activeToday = activeTodayRecords.length;
    const activeTodayEmployees = activeTodayRecords.map(r => {
      if (r.userId) {
        return {
          id: r.userId._id,
          fullName: r.userId.fullName,
          employeeId: r.userId.employeeId,
          profilePicture: r.userId.profilePicture,
          workLocation: r.workLocation
        };
      }
      return null;
    }).filter(Boolean);

    // 3. Pending Approvals
    const pendingLeaves = await Leave.countDocuments({ status: 'Pending' });
    const pendingCompOff = await CompOffRequest.countDocuments({ status: 'Pending' });

    // 4. Upcoming Holidays
    const upcomingHolidays = await Holiday.countDocuments({ date: { $gte: today } });

    // 5. Missing Attendance & Worklog for previous working day
    const prevWorkingDay = await getPreviousWorkingDay();

    // Get all employees (non-admin roles)
    const allEmployees = await User.find({ role: 'employee' })
      .select('_id fullName employeeId email')
      .lean();

    // Who HAS attendance on prevWorkingDay?
    const attendanceOnDay = await Attendance.find({ date: prevWorkingDay })
      .select('userId')
      .lean();
    const attendedUserIds = new Set(attendanceOnDay.map((a) => a.userId.toString()));

    // Who HAS worklogs on prevWorkingDay?
    const worklogsOnDay = await Worklog.find({ date: prevWorkingDay })
      .select('userId')
      .lean();
    const loggedUserIds = new Set(worklogsOnDay.map((w) => w.userId.toString()));

    // Build missing lists
    const missingAttendance = allEmployees
      .filter((emp) => !attendedUserIds.has(emp._id.toString()))
      .map((emp) => ({
        id: emp._id,
        fullName: emp.fullName,
        employeeId: emp.employeeId,
        email: emp.email,
      }));

    const missingWorklog = allEmployees
      .filter((emp) => !loggedUserIds.has(emp._id.toString()))
      .map((emp) => ({
        id: emp._id,
        fullName: emp.fullName,
        employeeId: emp.employeeId,
        email: emp.email,
      }));

    res.status(200).json({
      success: true,
      data: {
        totalEmployees,
        activeToday,
        activeTodayEmployees,
        pendingLeaves,
        pendingCompOff,
        upcomingHolidays,
        alerts: {
          previousWorkingDay: prevWorkingDay,
          missingAttendance,
          missingWorklog,
        },
      },
    });
  } catch (error) {
    next(error);
  }
};
