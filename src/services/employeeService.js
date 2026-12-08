
import { supabase } from '../config/supabase';

// ==================================================
// GET ALL EMPLOYEES
// ==================================================

export const getEmployees = async () => {
  const { data, error } = await supabase
    .from('employees')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    throw new Error(error.message);
  }

  return data || [];
};

// ==================================================
// CREATE EMPLOYEE
// ==================================================

export const createEmployee = async employeeData => {
  const requestBody = {
    employee_name: employeeData.employee_name.trim(),

    designation: employeeData.designation.trim(),

    phone_number: employeeData.phone_number
      .trim()
      .replace(/[\s()-]/g, ''),

    email: employeeData.email.trim().toLowerCase(),

    password: employeeData.password,
  };

  const { data, error } = await supabase.functions.invoke(
    'create-employee',
    {
      method: 'POST',
      body: requestBody,
    },
  );

  if (error) {
    let errorMessage =
      error.message || 'Unable to create employee';

    if (error.context?.json) {
      try {
        const response = await error.context.json();

        errorMessage =
          response?.message || errorMessage;
      } catch {
        // Use original error message
      }
    }

    throw new Error(errorMessage);
  }

  if (!data?.success || !data?.data) {
    throw new Error(
      data?.message || 'Unable to create employee',
    );
  }

  return data.data;
};

// ==================================================
// GET EMPLOYEE BY ID
// ==================================================

export const getEmployeeById = async employeeId => {
  if (!employeeId) {
    throw new Error('Employee ID is required');
  }

  const { data, error } = await supabase
    .from('employees')
    .select('*')
    .eq('id', employeeId)
    .single();

  if (error) {
    throw new Error(error.message);
  }

  return data;
};

// ==================================================
// UPDATE EMPLOYEE
// ==================================================

export const updateEmployee = async (
  employeeId,
  employeeData,
) => {
  if (!employeeId) {
    throw new Error('Employee ID is required');
  }

  // Prepare employee update data
  const updateData = {
    employee_name: (
      employeeData.employee_name || ''
    ).trim(),

    designation: (
      employeeData.designation || ''
    ).trim(),

    phone_number: (
      employeeData.phone_number || ''
    )
      .trim()
      .replace(/[\s()-]/g, ''),

    status: employeeData.status,

    updated_at: new Date().toISOString(),
  };

  // ==========================================
  // VALIDATE EMPLOYEE NAME
  // ==========================================

  if (!updateData.employee_name) {
    throw new Error('Employee name is required');
  }

  // ==========================================
  // VALIDATE DESIGNATION
  // ==========================================

  if (!updateData.designation) {
    throw new Error('Designation is required');
  }

  // ==========================================
  // VALIDATE PHONE NUMBER
  // ==========================================

  const phoneRegex = /^\+?\d{7,15}$/;

  if (!phoneRegex.test(updateData.phone_number)) {
    throw new Error('Invalid phone number');
  }

  // ==========================================
  // VALIDATE STATUS
  // ==========================================

  if (
    !['active', 'inactive'].includes(
      updateData.status,
    )
  ) {
    throw new Error('Invalid employee status');
  }

  // ==========================================
  // UPDATE EMPLOYEE RECORD
  // ==========================================

  const { data, error } = await supabase
    .from('employees')
    .update(updateData)
    .eq('id', employeeId)
    .select('*')
    .single();

  if (error) {
    throw new Error(error.message);
  }

  return data;
};


// ==================================================
// GET EMPLOYEE STATISTICS
// ==================================================

export const getEmployeeStats = async () => {
  const [activeResult, inactiveResult] =
    await Promise.all([
      supabase
        .from('employees')
        .select('id', {
          count: 'exact',
          head: true,
        })
        .eq('status', 'active'),

      supabase
        .from('employees')
        .select('id', {
          count: 'exact',
          head: true,
        })
        .eq('status', 'inactive'),
    ]);

  if (activeResult.error) {
    throw new Error(activeResult.error.message);
  }

  if (inactiveResult.error) {
    throw new Error(inactiveResult.error.message);
  }

  const activeEmployees = activeResult.count ?? 0;

  const inactiveEmployees = inactiveResult.count ?? 0;

  return {
    totalEmployees: activeEmployees + inactiveEmployees,
    activeEmployees,
    inactiveEmployees,
  };
};



// ==================================================
// DELETE EMPLOYEE
// ==================================================

export const deleteEmployee = async employeeId => {
  if (!employeeId) {
    throw new Error('Employee ID is required');
  }

  const { data, error } = await supabase.functions.invoke(
    'delete-employee',
    {
      method: 'POST',
      body: {
        employee_id: employeeId,
      },
    },
  );

  if (error) {
    let errorMessage =
      error.message || 'Unable to delete employee';

    if (error.context?.json) {
      try {
        const response = await error.context.json();

        errorMessage =
          response?.message || errorMessage;
      } catch {
        // Use original error message
      }
    }

    throw new Error(errorMessage);
  }

  if (!data?.success) {
    throw new Error(
      data?.message || 'Unable to delete employee',
    );
  }

  return data.data;
};