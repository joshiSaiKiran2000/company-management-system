
import { createClient } from 'npm:@supabase/supabase-js@2';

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

const BATCH_SIZE = 50;
const MAX_EXECUTION_TIME = 20000;

const jsonResponse = (
  body: Record<string, unknown>,
  status = 200,
) => {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json',
    },
  });
};

Deno.serve(async (req) => {
  const startTime = Date.now();

  let deletedEmployees = 0;
  let companyDeactivated = false;

  try {
    // ==========================================
    // VALIDATE REQUEST METHOD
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
    // VALIDATE AUTHENTICATION
    // ==========================================

    const authHeader = req.headers.get('Authorization');

    if (!authHeader?.startsWith('Bearer ')) {
      return jsonResponse(
        {
          success: false,
          message: 'Authorization token is required',
        },
        401,
      );
    }

    const token = authHeader.substring(7).trim();

    const {
      data: { user },
      error: authError,
    } = await supabaseAdmin.auth.getUser(token);

    if (authError || !user) {
      return jsonResponse(
        {
          success: false,
          message: 'Invalid or expired authentication token',
        },
        401,
      );
    }

    // ==========================================
    // VERIFY SUPER ADMIN PERMISSION
    // ==========================================

    const {
      data: adminProfile,
      error: adminError,
    } = await supabaseAdmin
      .from('profiles')
      .select('id, role, status')
      .eq('id', user.id)
      .maybeSingle();

    if (adminError) {
      throw new Error(adminError.message);
    }

    if (
      !adminProfile ||
      adminProfile.role !== 'admin' ||
      adminProfile.status !== 'active'
    ) {
      return jsonResponse(
        {
          success: false,
          message: 'Only active Super Admins can delete companies',
        },
        403,
      );
    }

    // ==========================================
    // VALIDATE REQUEST BODY
    // ==========================================

    let body;

    try {
      body = await req.json();
    } catch {
      return jsonResponse(
        {
          success: false,
          message: 'Invalid request body',
        },
        400,
      );
    }

    const companyId =
      typeof body?.company_id === 'string'
        ? body.company_id.trim()
        : '';

    const confirmationCode =
      typeof body?.confirmation_code === 'string'
        ? body.confirmation_code.trim()
        : '';

    const uuidRegex =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

    if (!uuidRegex.test(companyId)) {
      return jsonResponse(
        {
          success: false,
          message: 'Valid company ID is required',
        },
        400,
      );
    }

    if (!confirmationCode) {
      return jsonResponse(
        {
          success: false,
          message: 'Confirmation code is required',
        },
        400,
      );
    }

    // ==========================================
    // FETCH COMPANY
    // ==========================================

    const {
      data: company,
      error: companyError,
    } = await supabaseAdmin
      .from('companies')
      .select('id, user_id, company_name, company_code, status')
      .eq('id', companyId)
      .maybeSingle();

    if (companyError) {
      throw new Error(companyError.message);
    }

    if (!company) {
      return jsonResponse(
        {
          success: false,
          message: 'Company not found',
        },
        404,
      );
    }

    if (company.company_code !== confirmationCode) {
      return jsonResponse(
        {
          success: false,
          message: 'Invalid company confirmation code',
        },
        400,
      );
    }

    // Prevent deleting the current admin account

    if (company.user_id === user.id) {
      return jsonResponse(
        {
          success: false,
          message: 'You cannot delete your own account',
        },
        403,
      );
    }

    // ==========================================
    // VERIFY COMPANY PROFILE
    // ==========================================

    const {
      data: companyProfile,
      error: profileError,
    } = await supabaseAdmin
      .from('profiles')
      .select('id, role')
      .eq('id', company.user_id)
      .maybeSingle();

    if (profileError) {
      throw new Error(profileError.message);
    }

    if (!companyProfile || companyProfile.role !== 'company') {
      return jsonResponse(
        {
          success: false,
          message: 'Invalid company authentication profile',
        },
        409,
      );
    }

    // ==========================================
    // DEACTIVATE COMPANY BEFORE DELETION
    // ==========================================

    const { error: deactivateError } = await supabaseAdmin
      .from('companies')
      .update({
        status: 'inactive',
        updated_at: new Date().toISOString(),
      })
      .eq('id', companyId)
      .select('id')
      .single();

    if (deactivateError) {
      throw new Error(
        `Unable to deactivate company: ${deactivateError.message}`,
      );
    }

    companyDeactivated = true;

    // ==========================================
    // DELETE ALL COMPANY EMPLOYEES
    // ==========================================

    while (true) {
      if (Date.now() - startTime >= MAX_EXECUTION_TIME) {
        return jsonResponse(
          {
            success: false,
            retryable: true,
            message:
              'Company deletion is partially completed. Retry deletion to continue.',
            deleted_employees: deletedEmployees,
          },
          503,
        );
      }

      const {
        data: employees,
        error: employeesError,
      } = await supabaseAdmin
        .from('employees')
        .select('id, user_id, employee_name')
        .eq('company_id', companyId)
        .order('id', { ascending: true })
        .limit(BATCH_SIZE);

      if (employeesError) {
        throw new Error(employeesError.message);
      }

      if (!employees || employees.length === 0) {
        break;
      }

      for (const employee of employees) {
        if (Date.now() - startTime >= MAX_EXECUTION_TIME) {
          return jsonResponse(
            {
              success: false,
              retryable: true,
              message:
                'Company deletion is partially completed. Retry deletion to continue.',
              deleted_employees: deletedEmployees,
            },
            503,
          );
        }

        // Protect admin and company accounts

        if (
          employee.user_id === user.id ||
          employee.user_id === company.user_id
        ) {
          throw new Error('Invalid employee account reference');
        }

        // Verify employee profile

        const {
          data: employeeProfile,
          error: employeeProfileError,
        } = await supabaseAdmin
          .from('profiles')
          .select('id, role')
          .eq('id', employee.user_id)
          .maybeSingle();

        if (employeeProfileError) {
          throw new Error(employeeProfileError.message);
        }

        if (
          !employeeProfile ||
          employeeProfile.role !== 'employee'
        ) {
          throw new Error(
            `Invalid employee profile: ${employee.employee_name}`,
          );
        }

        // Delete employee authentication account.
        // Profiles and employees are deleted through CASCADE.

        const { error: deleteEmployeeError } =
          await supabaseAdmin.auth.admin.deleteUser(
            employee.user_id,
          );

        if (deleteEmployeeError) {
          throw new Error(
            `Unable to delete employee ${employee.employee_name}: ${deleteEmployeeError.message}`,
          );
        }

        // Verify employee record was removed

        const {
          data: remainingEmployee,
          error: verifyEmployeeError,
        } = await supabaseAdmin
          .from('employees')
          .select('id')
          .eq('id', employee.id)
          .maybeSingle();

        if (verifyEmployeeError) {
          throw new Error(verifyEmployeeError.message);
        }

        if (remainingEmployee) {
          throw new Error(
            'Employee record was not removed through cascade deletion',
          );
        }

        deletedEmployees++;
      }
    }

    // ==========================================
    // DELETE COMPANY LOGOS FROM STORAGE
    // ==========================================

    while (true) {
      if (Date.now() - startTime >= MAX_EXECUTION_TIME) {
        return jsonResponse(
          {
            success: false,
            retryable: true,
            message:
              'Employee deletion completed. Retry to finish company deletion.',
            deleted_employees: deletedEmployees,
          },
          503,
        );
      }

      const {
        data: logoFiles,
        error: storageListError,
      } = await supabaseAdmin.storage
        .from('company-logos')
        .list(company.user_id, {
          limit: BATCH_SIZE,
          offset: 0,
        });

      if (storageListError) {
        throw new Error(
          `Unable to fetch company logos: ${storageListError.message}`,
        );
      }

      if (!logoFiles || logoFiles.length === 0) {
        break;
      }

      if (logoFiles.some((file) => !file.id)) {
        throw new Error(
          'Unexpected nested folder in company logo storage',
        );
      }

      const filePaths = logoFiles.map(
        (file) => `${company.user_id}/${file.name}`,
      );

      const { error: storageDeleteError } =
        await supabaseAdmin.storage
          .from('company-logos')
          .remove(filePaths);

      if (storageDeleteError) {
        throw new Error(
          `Unable to delete company logos: ${storageDeleteError.message}`,
        );
      }
    }

    // ==========================================
    // REVALIDATE SUPER ADMIN
    // ==========================================

    const {
      data: currentAdmin,
      error: currentAdminError,
    } = await supabaseAdmin
      .from('profiles')
      .select('role, status')
      .eq('id', user.id)
      .maybeSingle();

    if (currentAdminError) {
      throw new Error(currentAdminError.message);
    }

    if (
      !currentAdmin ||
      currentAdmin.role !== 'admin' ||
      currentAdmin.status !== 'active'
    ) {
      throw new Error('Super Admin permission is no longer valid');
    }

    // ==========================================
    // VERIFY COMPANY STATUS
    // ==========================================

    const {
      data: currentCompany,
      error: currentCompanyError,
    } = await supabaseAdmin
      .from('companies')
      .select('id, user_id, status')
      .eq('id', companyId)
      .maybeSingle();

    if (currentCompanyError) {
      throw new Error(currentCompanyError.message);
    }

    if (
      !currentCompany ||
      currentCompany.status !== 'inactive' ||
      currentCompany.user_id !== company.user_id
    ) {
      throw new Error('Company information changed during deletion');
    }

    // ==========================================
    // VERIFY NO EMPLOYEES REMAIN
    // ==========================================

    const {
      count: remainingEmployees,
      error: countError,
    } = await supabaseAdmin
      .from('employees')
      .select('id', {
        count: 'exact',
        head: true,
      })
      .eq('company_id', companyId);

    if (countError) {
      throw new Error(countError.message);
    }

    if (remainingEmployees !== 0) {
      throw new Error(
        'Company still has employees. Retry deletion.',
      );
    }

    // ==========================================
    // DELETE COMPANY AUTHENTICATION ACCOUNT
    // ==========================================

    const { error: deleteCompanyError } =
      await supabaseAdmin.auth.admin.deleteUser(
        company.user_id,
      );

    if (deleteCompanyError) {
      throw new Error(
        `Unable to delete company account: ${deleteCompanyError.message}`,
      );
    }

    // ==========================================
    // VERIFY COMPANY DELETION
    // ==========================================

    const {
      data: remainingCompany,
      error: verifyCompanyError,
    } = await supabaseAdmin
      .from('companies')
      .select('id')
      .eq('id', companyId)
      .maybeSingle();

    if (verifyCompanyError) {
      throw new Error(verifyCompanyError.message);
    }

    if (remainingCompany) {
      throw new Error(
        'Company record was not removed through cascade deletion',
      );
    }

    // ==========================================
    // SUCCESS RESPONSE
    // ==========================================

    return jsonResponse(
      {
        success: true,
        message: 'Company deleted successfully',
        data: {
          id: company.id,
          company_name: company.company_name,
          company_code: company.company_code,
          deleted_employees: deletedEmployees,
        },
      },
      200,
    );

  } catch (error) {
    const errorMessage =
      error instanceof Error
        ? error.message
        : 'Unable to delete company';

    console.error('[Delete Company]', {
      message: errorMessage,
      deletedEmployees,
      companyDeactivated,
    });

    return jsonResponse(
      {
        success: false,
        message: companyDeactivated
          ? `${errorMessage}. Company deletion may be partially completed. Review the company before retrying.`
          : errorMessage,
        deleted_employees: deletedEmployees,
      },
      500,
    );
  }
});
