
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
// CREATE EMPLOYEE EDGE FUNCTION
// ==================================================

Deno.serve(async (req) => {
  let createdUserId: string | null = null;

  try {
    // ==========================================
    // 1. VALIDATE REQUEST METHOD
    // ==========================================

    if (req.method !== 'POST') {
      return jsonResponse(
        {
          success: false,
          message: 'Method not allowed',
        },
        405,
      );
    }

    // ==========================================
    // 2. VALIDATE AUTHORIZATION
    // ==========================================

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

    // ==========================================
    // 3. VALIDATE COMPANY ADMIN PROFILE
    // ==========================================

    const {
      data: profile,
      error: profileError,
    } = await supabaseAdmin
      .from('profiles')
      .select('id, role, status')
      .eq('id', user.id)
      .single();

    if (
      profileError ||
      !profile ||
      profile.role !== 'company' ||
      profile.status !== 'active'
    ) {
      return jsonResponse(
        {
          success: false,
          message:
            'Only active Company Admins can create employees',
        },
        403,
      );
    }

    // ==========================================
    // 4. GET LOGGED-IN COMPANY
    // ==========================================

    const {
      data: company,
      error: companyError,
    } = await supabaseAdmin
      .from('companies')
      .select('id, company_code, company_name, status')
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

    // ==========================================
    // 5. GET REQUEST BODY
    // ==========================================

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

    const getText = (key: string): string => {
      const value = body[key];

      return typeof value === 'string'
        ? value
        : '';
    };

    const employeeName = getText(
      'employee_name',
    ).trim();

    const designation = getText(
      'designation',
    ).trim();

    const phoneNumber = getText('phone_number')
      .trim()
      .replace(/[\s()-]/g, '');

    const email = getText('email')
      .trim()
      .toLowerCase();

    const password = getText('password');

    // ==========================================
    // 6. VALIDATE REQUIRED FIELDS
    // ==========================================

    if (
      !employeeName ||
      !designation ||
      !phoneNumber ||
      !email ||
      !password
    ) {
      return jsonResponse(
        {
          success: false,
          message: 'All required fields must be provided',
        },
        400,
      );
    }

    // ==========================================
    // 7. VALIDATE EMAIL
    // ==========================================

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailRegex.test(email)) {
      return jsonResponse(
        {
          success: false,
          message: 'Invalid email address',
        },
        400,
      );
    }

    // ==========================================
    // 8. VALIDATE PHONE NUMBER
    // ==========================================

    const phoneRegex = /^\+?\d{7,15}$/;

    if (!phoneRegex.test(phoneNumber)) {
      return jsonResponse(
        {
          success: false,
          message: 'Invalid phone number',
        },
        400,
      );
    }

    // ==========================================
    // 9. VALIDATE PASSWORD
    // ==========================================

    if (password.length < 8) {
      return jsonResponse(
        {
          success: false,
          message:
            'Password must contain at least 8 characters',
        },
        400,
      );
    }

    // ==========================================
    // 10. CREATE EMPLOYEE AUTH ACCOUNT
    // ==========================================

    const {
      data: authData,
      error: createUserError,
    } = await supabaseAdmin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
    });

    if (createUserError || !authData.user) {
      return jsonResponse(
        {
          success: false,
          message:
            createUserError?.message ||
            'Unable to create employee account',
        },
        400,
      );
    }

    createdUserId = authData.user.id;

    // ==========================================
    // 11. CREATE EMPLOYEE PROFILE
    // ==========================================

    const {
      error: createProfileError,
    } = await supabaseAdmin
      .from('profiles')
      .insert({
        id: createdUserId,
        role: 'employee',
        status: 'active',
      });

    if (createProfileError) {
      throw new Error(
        'Unable to create employee profile',
      );
    }

    // ==========================================
    // 12. RECHECK COMPANY STATUS
    // ==========================================

    const {
      data: currentCompany,
      error: currentCompanyError,
    } = await supabaseAdmin
      .from('companies')
      .select('id, status')
      .eq('id', company.id)
      .eq('user_id', user.id)
      .single();

    const {
      data: currentProfile,
      error: currentProfileError,
    } = await supabaseAdmin
      .from('profiles')
      .select('role, status')
      .eq('id', user.id)
      .single();

    if (
      currentCompanyError ||
      !currentCompany ||
      currentCompany.status !== 'active' ||
      currentProfileError ||
      !currentProfile ||
      currentProfile.role !== 'company' ||
      currentProfile.status !== 'active'
    ) {
      throw new Error(
        'Company account is inactive or unavailable',
      );
    }

    // ==========================================
    // 13. CREATE EMPLOYEE RECORD
    // ==========================================

    const {
      data: employee,
      error: employeeError,
    } = await supabaseAdmin
      .from('employees')
      .insert({
        user_id: createdUserId,
        company_id: company.id,
        employee_name: employeeName,
        designation,
        phone_number: phoneNumber,
        status: 'active',
      })
      .select('*')
      .single();

    if (employeeError || !employee) {
      throw new Error(
        'Unable to create employee record',
      );
    }

    // Registration completed successfully.
    // Prevent cleanup of the created account.

    createdUserId = null;

    // ==========================================
    // 14. RETURN SUCCESS RESPONSE
    // ==========================================

    return jsonResponse(
      {
        success: true,
        message: 'Employee created successfully',
        data: {
          ...employee,
          email,
        },
      },
      201,
    );

  } catch (error) {
    // ==========================================
    // 15. CLEANUP ON REGISTRATION FAILURE
    // ==========================================

    let cleanupFailed = false;

    if (createdUserId) {
      try {
        const {
          error: deleteUserError,
        } = await supabaseAdmin.auth.admin.deleteUser(
          createdUserId,
        );

        if (deleteUserError) {
          cleanupFailed = true;
        }
      } catch {
        cleanupFailed = true;
      }
    }

    return jsonResponse(
      {
        success: false,
        message: cleanupFailed
          ? 'Registration failed. Account cleanup requires administrator attention.'
          : error instanceof Error
            ? error.message
            : 'Something went wrong',
      },
      500,
    );
  }
});
