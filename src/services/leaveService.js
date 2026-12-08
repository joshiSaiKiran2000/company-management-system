import {supabase} from '../config/supabase';


// ==================================================
// CONSTANTS
// ==================================================

const LEAVE_TIMEZONE = 'Asia/Kolkata';

export const LEAVE_TYPES = [
  {
    label: 'Sick Leave',
    value: 'sick_leave',
  },
  {
    label: 'Emergency Leave',
    value: 'emergency_leave',
  },
];

export const LEAVE_STATUSES = [
  {
    label: 'All',
    value: 'all',
  },
  {
    label: 'Pending',
    value: 'pending',
  },
  {
    label: 'Approved',
    value: 'approved',
  },
  {
    label: 'Rejected',
    value: 'rejected',
  },
  {
    label: 'Cancelled',
    value: 'cancelled',
  },
];


// ==================================================
// VALIDATE DATE
// ==================================================

const isValidDate = value => {

  if (
    typeof value !== 'string' ||
    !/^\d{4}-\d{2}-\d{2}$/.test(value)
  ) {
    return false;
  }

  const date = new Date(`${value}T00:00:00Z`);

  return (
    Number.isFinite(date.getTime()) &&
    date.toISOString().slice(0, 10) === value
  );

};


// ==================================================
// VALIDATE PAGINATION
// ==================================================

const validatePagination = (page, pageSize) => {

  if (
    !Number.isInteger(page) ||
    page < 1 ||
    !Number.isInteger(pageSize) ||
    pageSize < 1 ||
    pageSize > 100
  ) {
    throw new Error('Invalid pagination values');
  }

};


// ==================================================
// VALIDATE STATUS
// ==================================================

const validateStatus = status => {

  const validStatuses = LEAVE_STATUSES.map(
    item => item.value,
  );

  if (!validStatuses.includes(status)) {
    throw new Error('Invalid leave status');
  }

};


// ==================================================
// EMPLOYEE APPLY LEAVE
// ==================================================

export const applyLeave = async (
  leaveType,
  startDate,
  endDate,
) => {

  const validTypes = LEAVE_TYPES.map(
    item => item.value,
  );

  if (!validTypes.includes(leaveType)) {
    throw new Error('Invalid leave type');
  }

  if (
    !isValidDate(startDate) ||
    !isValidDate(endDate)
  ) {
    throw new Error('Invalid leave dates');
  }

  if (endDate < startDate) {
    throw new Error(
      'End date cannot be before start date',
    );
  }


  const {data, error} = await supabase.rpc(
    'employee_apply_leave',
    {
      p_leave_type: leaveType,
      p_start_date: startDate,
      p_end_date: endDate,
    },
  );


  if (error) {

    throw new Error(
      error.message ||
      'Unable to submit leave request',
    );

  }

  return data;

};


// ==================================================
// EMPLOYEE CANCEL LEAVE
// ==================================================

export const cancelLeave = async (
  leaveRequestId,
) => {

  if (!leaveRequestId) {
    throw new Error(
      'Leave request ID is required',
    );
  }


  const {data, error} = await supabase.rpc(
    'employee_cancel_leave',
    {
      p_leave_request_id: leaveRequestId,
    },
  );


  if (error) {

    throw new Error(
      error.message ||
      'Unable to cancel leave request',
    );

  }

  return data;

};


// ==================================================
// COMPANY APPROVE LEAVE
// ==================================================

export const approveLeave = async (
  leaveRequestId,
) => {

  if (!leaveRequestId) {
    throw new Error(
      'Leave request ID is required',
    );
  }


  const {data, error} = await supabase.rpc(
    'company_approve_leave',
    {
      p_leave_request_id: leaveRequestId,
    },
  );


  if (error) {

    throw new Error(
      error.message ||
      'Unable to approve leave request',
    );

  }

  return data;

};


// ==================================================
// COMPANY REJECT LEAVE
// ==================================================

export const rejectLeave = async (
  leaveRequestId,
) => {

  if (!leaveRequestId) {
    throw new Error(
      'Leave request ID is required',
    );
  }


  const {data, error} = await supabase.rpc(
    'company_reject_leave',
    {
      p_leave_request_id: leaveRequestId,
    },
  );


  if (error) {

    throw new Error(
      error.message ||
      'Unable to reject leave request',
    );

  }

  return data;

};


// ==================================================
// GET EMPLOYEE LEAVE HISTORY
// ==================================================

export const getEmployeeLeaves = async (
  employeeId,
  status = 'all',
  page = 1,
  pageSize = 20,
) => {

  if (!employeeId) {
    throw new Error('Employee ID is required');
  }

  validateStatus(status);

  validatePagination(page, pageSize);


  const from = (page - 1) * pageSize;

  const to = from + pageSize - 1;


  let query = supabase

    .from('leave_requests')

    .select('*', {
      count: 'exact',
    })

    .eq('employee_id', employeeId);


  // Apply status filter

  if (status !== 'all') {

    query = query.eq('status', status);

  }


  const {data, error, count} = await query

    .order('created_at', {
      ascending: false,
    })

    .order('id', {
      ascending: false,
    })

    .range(from, to);


  if (error) {

    throw new Error(
      error.message ||
      'Unable to fetch leave history',
    );

  }


  const total = count ?? 0;


  return {

    leaves: data || [],

    total,

    page,

    pageSize,

    totalPages: Math.ceil(
      total / pageSize,
    ),

    hasMore: page * pageSize < total,

  };

};


// ==================================================
// GET COMPANY LEAVE REQUESTS
// ==================================================

export const getCompanyLeaves = async (
  companyId,
  status = 'all',
  page = 1,
  pageSize = 20,
  search = '',
) => {

  if (!companyId) {
    throw new Error('Company ID is required');
  }

  validateStatus(status);

  validatePagination(page, pageSize);


  const from = (page - 1) * pageSize;

  const to = from + pageSize - 1;


  let query = supabase

    .from('leave_requests')

    .select(
      `
        *,

        employee:employees!leave_employee_company_fk!inner (

          id,
          company_id,
          employee_name,
          employee_code,
          designation,
          status

        )
      `,
      {
        count: 'exact',
      },
    )

    .eq('company_id', companyId);


  // Apply leave status filter

  if (status !== 'all') {

    query = query.eq('status', status);

  }


  // Search by employee name or employee code

  const searchTerm = String(search || '')
    .trim()
    .slice(0, 100);


  if (searchTerm) {

    const escapedSearch = searchTerm

      .replace(/\\/g, '\\\\')

      .replace(/[%_]/g, '\\$&');


    const pattern = `%${escapedSearch}%`;


    const quotedPattern = `"${pattern

      .replace(/\\/g, '\\\\')

      .replace(/"/g, '\\"')}"`;


    query = query.or(

      `employee_name.ilike.${quotedPattern},employee_code.ilike.${quotedPattern}`,

      {
        referencedTable: 'employee',
      },

    );

  }


  const {data, error, count} = await query

    .order('created_at', {
      ascending: false,
    })

    .order('id', {
      ascending: false,
    })

    .range(from, to);


  if (error) {

    throw new Error(
      error.message ||
      'Unable to fetch company leave requests',
    );

  }


  const total = count ?? 0;


  return {

    leaves: data || [],

    total,

    page,

    pageSize,

    totalPages: Math.ceil(
      total / pageSize,
    ),

    hasMore: page * pageSize < total,

  };

};


// ==================================================
// GET INDIVIDUAL LEAVE DETAILS
// ==================================================

export const getLeaveById = async (
  leaveRequestId,
) => {

  if (!leaveRequestId) {

    throw new Error(
      'Leave request ID is required',
    );

  }


  const {data, error} = await supabase

    .from('leave_requests')

    .select(
      `
        *,

        employee:employees!leave_employee_company_fk (

          id,
          company_id,
          employee_name,
          employee_code,
          designation,
          status

        )
      `,
    )

    .eq('id', leaveRequestId)

    .single();


  if (error) {

    throw new Error(
      error.message ||
      'Unable to fetch leave details',
    );

  }

  return data;

};


// ==================================================
// GET LEAVE TYPE LABEL
// ==================================================

export const getLeaveTypeLabel = leaveType => {

  const item = LEAVE_TYPES.find(
    type => type.value === leaveType,
  );

  return item?.label || 'Unknown Leave';

};


// ==================================================
// GET LEAVE STATUS LABEL
// ==================================================

export const getLeaveStatusLabel = status => {

  const item = LEAVE_STATUSES.find(
    leaveStatus => leaveStatus.value === status,
  );

  return item?.label || 'Unknown';

};


// ==================================================
// GET LEAVE STATUS CONFIGURATION
// ==================================================

export const getLeaveStatusConfig = status => {

  const configurations = {

    pending: {

      label: 'Pending',

      color: '#B45309',

      background: '#FEF3C7',

      icon: 'clock',

    },

    approved: {

      label: 'Approved',

      color: '#15803D',

      background: '#DCFCE7',

      icon: 'check-circle',

    },

    rejected: {

      label: 'Rejected',

      color: '#DC2626',

      background: '#FEE2E2',

      icon: 'x-circle',

    },

    cancelled: {

      label: 'Cancelled',

      color: '#64748B',

      background: '#F1F5F9',

      icon: 'slash',

    },

  };


  return configurations[status] || {

    label: 'Unknown',

    color: '#64748B',

    background: '#F1F5F9',

    icon: 'help-circle',

  };

};


// ==================================================
// FORMAT LEAVE DATE
// ==================================================

export const formatLeaveDate = value => {

  if (!isValidDate(value)) {
    return '--';
  }


  const date = new Date(
    `${value}T00:00:00Z`,
  );


  return date.toLocaleDateString(
    'en-GB',
    {
      timeZone: 'UTC',
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    },
  );

};


// ==================================================
// FORMAT LEAVE TIMESTAMP
// ==================================================

export const formatLeaveDateTime = value => {

  if (!value) {
    return '--';
  }


  const date = new Date(value);


  if (!Number.isFinite(date.getTime())) {
    return '--';
  }


  return date.toLocaleString(
    'en-IN',
    {
      timeZone: LEAVE_TIMEZONE,
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    },
  );

};


// ==================================================
// GET TODAY'S DATE
// ==================================================

export const getLeaveTodayDate = (
  date = new Date(),
) => {

  const parts = new Intl.DateTimeFormat(
    'en-GB',
    {
      timeZone: LEAVE_TIMEZONE,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    },
  ).formatToParts(date);


  const year = parts.find(
    part => part.type === 'year',
  ).value;


  const month = parts.find(
    part => part.type === 'month',
  ).value;


  const day = parts.find(
    part => part.type === 'day',
  ).value;


  return `${year}-${month}-${day}`;

};


// ==================================================
// FORMAT DATE FOR DATABASE
// ==================================================

export const formatLeaveDateForAPI = date => {

  if (
    !(date instanceof Date) ||
    !Number.isFinite(date.getTime())
  ) {
    throw new Error('Invalid date');
  }


  const year = String(
    date.getFullYear(),
  ).padStart(4, '0');


  const month = String(
    date.getMonth() + 1,
  ).padStart(2, '0');


  const day = String(
    date.getDate(),
  ).padStart(2, '0');


  return `${year}-${month}-${day}`;

};


// ==================================================
// CALCULATE TOTAL LEAVE DAYS
// ==================================================

export const calculateLeaveDays = (
  startDate,
  endDate,
) => {

  if (
    !isValidDate(startDate) ||
    !isValidDate(endDate)
  ) {
    return 0;
  }


  const start = new Date(
    `${startDate}T00:00:00Z`,
  ).getTime();


  const end = new Date(
    `${endDate}T00:00:00Z`,
  ).getTime();


  if (end < start) {
    return 0;
  }


  return Math.floor(
    (end - start) / 86400000,
  ) + 1;

};