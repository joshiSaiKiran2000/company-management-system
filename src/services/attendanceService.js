import { supabase } from '../config/supabase';

const ATTENDANCE_TIMEZONE = 'Asia/Kolkata';


// ==================================================
// DATE HELPERS
// ==================================================

export const getAttendanceDate = (date = new Date()) => {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: ATTENDANCE_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);

  const year = parts.find(part => part.type === 'year').value;
  const month = parts.find(part => part.type === 'month').value;
  const day = parts.find(part => part.type === 'day').value;

  return `${year}-${month}-${day}`;
};


const getMonthRange = (year, month) => {
  if (
    !Number.isInteger(year) ||
    !Number.isInteger(month) ||
    month < 1 ||
    month > 12 ||
    year < 1 ||
    year > 9998
  ) {
    throw new Error('Invalid year or month');
  }

  const startDate =
    `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-01`;

  const nextYear = month === 12 ? year + 1 : year;
  const nextMonth = month === 12 ? 1 : month + 1;

  const endDate =
    `${String(nextYear).padStart(4, '0')}-${String(nextMonth).padStart(2, '0')}-01`;

  return { startDate, endDate };
};


// ==================================================
// CHECK IN
// ==================================================

export const checkIn = async () => {
  const { data, error } = await supabase.rpc(
    'employee_check_in'
  );

  if (error) {
    throw new Error(error.message || 'Unable to check in');
  }

  return data;
};


// ==================================================
// CHECK OUT
// ==================================================

export const checkOut = async () => {
  const { data, error } = await supabase.rpc(
    'employee_check_out'
  );

  if (error) {
    throw new Error(error.message || 'Unable to check out');
  }

  return data;
};


// ==================================================
// GET TODAY'S EMPLOYEE ATTENDANCE
// ==================================================

export const getTodayAttendance = async (employeeId) => {
  if (!employeeId) {
    throw new Error('Employee ID is required');
  }

  const today = getAttendanceDate();

  const { data, error } = await supabase
    .from('attendance')
    .select('*')
    .eq('employee_id', employeeId)
    .eq('attendance_date', today)
    .maybeSingle();

  if (error) {
    throw new Error(
      error.message || 'Unable to fetch today attendance'
    );
  }

  return data;
};


// ==================================================
// GET EMPLOYEE ATTENDANCE HISTORY
// ==================================================

export const getEmployeeAttendance = async (
  employeeId,
  year,
  month
) => {
  if (!employeeId) {
    throw new Error('Employee ID is required');
  }

  const { startDate, endDate } = getMonthRange(year, month);

  const { data, error } = await supabase
    .from('attendance')
    .select('*')
    .eq('employee_id', employeeId)
    .gte('attendance_date', startDate)
    .lt('attendance_date', endDate)
    .order('attendance_date', { ascending: false });

  if (error) {
    throw new Error(
      error.message || 'Unable to fetch attendance history'
    );
  }

  return data || [];
};


// ==================================================
// GET COMPANY ATTENDANCE BY DATE
// ==================================================

export const getCompanyAttendance = async (
  companyId,
  date = getAttendanceDate(),
  page = 1,
  pageSize = 50
) => {
  if (!companyId) {
    throw new Error('Company ID is required');
  }

  if (
    !Number.isInteger(page) ||
    page < 1 ||
    !Number.isInteger(pageSize) ||
    pageSize < 1 ||
    pageSize > 100
  ) {
    throw new Error('Invalid pagination values');
  }

  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;

  const { data, error, count } = await supabase
    .from('employees')
    .select(`
      id,
      company_id,
      employee_name,
      employee_code,
      designation,
      status,
      attendance (
        id,
        attendance_date,
        check_in,
        check_out
      )
    `, { count: 'exact' })
    .eq('company_id', companyId)
    .eq('attendance.attendance_date', date)
    .order('employee_name', { ascending: true })
    .order('id', { ascending: true })
    .range(from, to);

  if (error) {
    throw new Error(
      error.message || 'Unable to fetch company attendance'
    );
  }

  return {
    employees: (data || []).map(employee => ({
      ...employee,
      attendance: employee.attendance?.[0] || null,
    })),
    total: count || 0,
    page,
    pageSize,
  };
};


// ==================================================
// GET ATTENDANCE RECORD BY ID
// ==================================================

export const getAttendanceById = async (attendanceId) => {
  if (!attendanceId) {
    throw new Error('Attendance ID is required');
  }

  const { data, error } = await supabase
    .from('attendance')
    .select('*')
    .eq('id', attendanceId)
    .single();

  if (error) {
    throw new Error(
      error.message || 'Unable to fetch attendance details'
    );
  }

  return data;
};


// ==================================================
// GET ATTENDANCE STATUS
// ==================================================

export const getAttendanceStatus = (attendance) => {
  if (!attendance?.check_in) {
    return 'not_checked_in';
  }

  if (!attendance.check_out) {
    return 'checked_in';
  }

  return 'completed';
};


// ==================================================
// CALCULATE WORKING DURATION
// ==================================================

export const calculateWorkingMinutes = (
  checkInTime,
  checkOutTime
) => {
  if (!checkInTime || !checkOutTime) {
    return 0;
  }

  const start = new Date(checkInTime).getTime();
  const end = new Date(checkOutTime).getTime();

  if (
    !Number.isFinite(start) ||
    !Number.isFinite(end) ||
    end < start
  ) {
    return 0;
  }

  return Math.floor((end - start) / 60000);
};


// ==================================================
// FORMAT WORKING DURATION
// ==================================================

export const formatWorkingDuration = (minutes = 0) => {
  const totalMinutes = Number.isFinite(minutes)
    ? Math.max(0, Math.floor(minutes))
    : 0;

  const hours = Math.floor(totalMinutes / 60);
  const remainingMinutes = totalMinutes % 60;

  return `${String(hours).padStart(2, '0')}h ${String(
    remainingMinutes
  ).padStart(2, '0')}m`;
};


// ==================================================
// FORMAT ATTENDANCE TIME
// ==================================================

export const formatAttendanceTime = (timestamp) => {
  if (!timestamp) {
    return '--:--';
  }

  const date = new Date(timestamp);

  if (!Number.isFinite(date.getTime())) {
    return '--:--';
  }

  return date.toLocaleTimeString('en-IN', {
    timeZone: ATTENDANCE_TIMEZONE,
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
};


// ==================================================
// GET MONTHLY EMPLOYEE ATTENDANCE SUMMARY
// ==================================================

export const getMonthlyAttendance = async (
  employeeId,
  year,
  month
) => {
  const attendance = await getEmployeeAttendance(
    employeeId,
    year,
    month
  );

  const presentDays = attendance.filter(
    record => record.check_in
  ).length;

  const completedDays = attendance.filter(
    record => record.check_in && record.check_out
  ).length;

  const incompleteDays = attendance.filter(
    record => record.check_in && !record.check_out
  ).length;

  const totalWorkingMinutes = attendance.reduce(
    (total, record) => {
      return total + calculateWorkingMinutes(
        record.check_in,
        record.check_out
      );
    },
    0
  );

  return {
    presentDays,
    completedDays,
    incompleteDays,
    totalWorkingMinutes,
    totalWorkingHours: formatWorkingDuration(
      totalWorkingMinutes
    ),
  };
};