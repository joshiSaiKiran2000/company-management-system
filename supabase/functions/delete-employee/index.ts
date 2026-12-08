
import { createClient } from 'npm:@supabase/supabase-js@2';

// ==================================================
// SUPABASE ADMIN CLIENT
// ==================================================

const supabaseAdmin = createClient(
  Deno.env.get('SUPABASE_URL')!,
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
  {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  },
);

// ==================================================
// JSON RESPONSE
// ==================================================

const jsonResponse = (
  body: object,
  status = 200,
) => {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json',
    },
  });
};

// ==================================================
// DELETE EMPLOYEE EDGE FUNCTION
// ==================================================

Deno.serve(async (req) => {
  try {
    // ==================================================
    // VALIDATE REQUEST METHOD
    // ==================================================

    if (req.method !== 'POST') {
      return jsonResponse(
        {
          success: false,
          message: 'Method not allowed',
        },
        405,
      );
    }

    // ==================================================
    // VALIDATE AUTHORIZATION HEADER
    // ==================================================

    const authHeader = req.headers.get('Authorization');

    if (!authHeader?.startsWith('Bearer ')) {
      return jsonResponse(
        {
          success: false,
          message: 'Unauthorized',
        },
        401,
      );
    }

    const token = authHeader.slice(7);

    // ==================================================
    // VALIDATE AUTHENTICATED USER
    // ==================================================

    const {
      data: { user },
      error: authError,
    } = await supabaseAdmin.auth.getUser(token);

    if (authError || !user) {
      return jsonResponse(
        {
          success: false,
          message: 'Invalid or expired session',
        },
        401,
      );
    }

    // ==================================================
    // GET LOGGED-IN USER PROFILE
    // ==================================================

    const {
      data: profile,
      error: profileError,
    } = await supabaseAdmin
      .from('profiles')
      .select('id, role, status')
      .eq('id', user.id)
      .single();

    if (profileError || !profile) {
      return jsonResponse(
        {
          success: false,
          message: 'User profile not found',
        },
        403,
      );
    }

    // ==================================================
    // VALIDATE ACCOUNT STATUS
    // ==================================================

    if (profile.status !== 'active') {
      return jsonResponse(
        {
          success: false,
          message: 'Your account is inactive',
        },
        403,
      );
    }

    // ==================================================
    // VALIDATE USER ROLE
    // ==================================================

    if (!['admin', 'company'].includes(profile.role)) {
      return jsonResponse(
        {
          success: false,
          message: 'You are not authorized to delete employees',
        },
        403,
      );
    }

    // ==================================================
    // VALIDATE REQUEST BODY
    // ==================================================

    let body: Record<string, unknown>;

    try {
      const parsedBody = await req.json();

      if (
        !parsedBody ||
        typeof parsedBody !== 'object' ||
        Array.isArray(parsedBody)
      ) {
        throw new Error('Invalid request body');
      }

      body = parsedBody;
    } catch {
      return jsonResponse(
        {
          success: false,
          message: 'Invalid request body',
        },
        400,
      );
    }

    const employeeId =
      typeof body.employee_id === 'string'
        ? body.employee_id.trim()
        : '';

    // ==================================================
    // VALIDATE EMPLOYEE UUID
    // ==================================================

    if (!employeeId) {
      return jsonResponse(
        {
          success: false,
          message: 'Employee ID is required',
        },
        400,
      );
    }

    const uuidRegex =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

    if (!uuidRegex.test(employeeId)) {
      return jsonResponse(
        {
          success: false,
          message: 'Invalid employee ID',
        },
        400,
      );
    }

    // ==================================================
    // VALIDATE COMPANY ADMIN
    // ==================================================

    let companyId: string | null = null;

    if (profile.role === 'company') {
      const {
        data: company,
        error: companyError,
      } = await supabaseAdmin
        .from('companies')
        .select('id, status')
        .eq('user_id', user.id)
        .single();

      if (companyError || !company) {
        return jsonResponse(
          {
            success: false,
            message: 'Company details not found',
          },
          403,
        );
      }

      if (company.status !== 'active') {
        return jsonResponse(
          {
            success: false,
            message: 'Company account is inactive',
          },
          403,
        );
      }

      companyId = company.id;
    }

    // ==================================================
    // FETCH EMPLOYEE DETAILS
    // ==================================================

    let employeeQuery = supabaseAdmin
      .from('employees')
      .select(`
        id,
        user_id,
        company_id,
        employee_name,
        employee_code,
        status
      `)
      .eq('id', employeeId);

    // Company Admin can access only own employees.
    // Super Admin can access employees of any company.

    if (companyId) {
      employeeQuery = employeeQuery.eq(
        'company_id',
        companyId,
      );
    }

    const {
      data: employee,
      error: employeeError,
    } = await employeeQuery.maybeSingle();

    if (employeeError) {
      return jsonResponse(
        {
          success: false,
          message: 'Unable to fetch employee details',
        },
        500,
      );
    }

    if (!employee) {
      return jsonResponse(
        {
          success: false,
          message: 'Employee not found or access denied',
        },
        404,
      );
    }

    // ==================================================
    // PREVENT SELF DELETION
    // ==================================================

    if (employee.user_id === user.id) {
      return jsonResponse(
        {
          success: false,
          message: 'You cannot delete your own account',
        },
        403,
      );
    }

    // ==================================================
    // VALIDATE TARGET EMPLOYEE PROFILE
    // ==================================================

    const {
      data: employeeProfile,
      error: employeeProfileError,
    } = await supabaseAdmin
      .from('profiles')
      .select('id, role')
      .eq('id', employee.user_id)
      .single();

    if (
      employeeProfileError ||
      !employeeProfile ||
      employeeProfile.role !== 'employee'
    ) {
      return jsonResponse(
        {
          success: false,
          message: 'Invalid employee account',
        },
        409,
      );
    }

    // ==================================================
    // DELETE EMPLOYEE AUTHENTICATION ACCOUNT
    // ==================================================

    const { error: deleteUserError } =
      await supabaseAdmin.auth.admin.deleteUser(
        employee.user_id,
      );

    if (deleteUserError) {
      return jsonResponse(
        {
          success: false,
          message: 'Unable to delete employee account',
        },
        500,
      );
    }

    // ==================================================
    // VERIFY EMPLOYEE RECORD WAS DELETED
    // ==================================================

    const {
      data: remainingEmployee,
      error: verificationError,
    } = await supabaseAdmin
      .from('employees')
      .select('id')
      .eq('id', employeeId)
      .maybeSingle();

    if (verificationError || remainingEmployee) {
      return jsonResponse(
        {
          success: false,
          message:
            'Authentication account deleted, but employee cleanup could not be verified. Administrator attention is required.',
        },
        500,
      );
    }

    // ==================================================
    // SUCCESS RESPONSE
    // ==================================================

    return jsonResponse(
      {
        success: true,
        message: 'Employee deleted successfully',
        data: {
          id: employee.id,
          employee_name: employee.employee_name,
          employee_code: employee.employee_code,
        },
      },
      200,
    );

  } catch {
    return jsonResponse(
      {
        success: false,
        message: 'Something went wrong while deleting employee',
      },
      500,
    );
  }
});
