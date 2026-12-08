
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

const BUCKET_NAME = 'company-logos';
const MAX_FILE_SIZE = 5 * 1024 * 1024;

// API response helper
const jsonResponse = (body: object, status = 200) => {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json',
    },
  });
};

Deno.serve(async (req) => {
  let createdUserId: string | null = null;
  let uploadedLogoPath: string | null = null;

  try {
    // 1. Validate request method
    if (req.method !== 'POST') {
      return jsonResponse(
        {
          success: false,
          message: 'Method not allowed',
        },
        405,
      );
    }

    // 2. Validate authorization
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

    // 3. Verify Super Admin permissions
    const {
      data: adminProfile,
      error: adminError,
    } = await supabaseAdmin
      .from('profiles')
      .select('role, status')
      .eq('id', user.id)
      .single();

    if (
      adminError ||
      !adminProfile ||
      adminProfile.role !== 'admin' ||
      adminProfile.status !== 'active'
    ) {
      return jsonResponse(
        {
          success: false,
          message: 'Only Super Admin can create companies',
        },
        403,
      );
    }

    // 4. Read multipart form data
    let formData: FormData;

    try {
      formData = await req.formData();
    } catch {
      return jsonResponse(
        {
          success: false,
          message: 'Invalid form data',
        },
        400,
      );
    }

    const getText = (key: string): string => {
      const value = formData.get(key);
      return typeof value === 'string' ? value : '';
    };

    const companyName = getText('company_name').trim();

    const phoneNumber = getText('phone_number')
      .trim()
      .replace(/[\s()-]/g, '');

    const address = getText('address').trim();

    const email = getText('email')
      .trim()
      .toLowerCase();

    const password = getText('password');

    const primaryColor = (
      getText('primary_color') || '#2563EB'
    ).trim().toUpperCase();

    const secondaryColor = (
      getText('secondary_color') || '#0F172A'
    ).trim().toUpperCase();

    const logo = formData.get('logo');

    // 5. Validate required fields
    if (
      !companyName ||
      !phoneNumber ||
      !address ||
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

    // 6. Validate email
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

    // 7. Validate phone number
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

    // 8. Validate password
    if (password.length < 8) {
      return jsonResponse(
        {
          success: false,
          message: 'Password must contain at least 8 characters',
        },
        400,
      );
    }

    // 9. Validate branding colors
    const colorRegex = /^#[0-9A-Fa-f]{6}$/;

    if (
      !colorRegex.test(primaryColor) ||
      !colorRegex.test(secondaryColor)
    ) {
      return jsonResponse(
        {
          success: false,
          message: 'Invalid company theme colors',
        },
        400,
      );
    }

    // 10. Validate company logo
    let logoBuffer: ArrayBuffer | null = null;
    let logoExtension: string | null = null;
    let logoMimeType: string | null = null;

    if (logo !== null) {
      if (!(logo instanceof File) || logo.size === 0) {
        return jsonResponse(
          {
            success: false,
            message: 'Invalid logo file',
          },
          400,
        );
      }

      if (logo.size > MAX_FILE_SIZE) {
        return jsonResponse(
          {
            success: false,
            message: 'Logo size must not exceed 5 MB',
          },
          400,
        );
      }

      if (
        logo.type !== 'image/jpeg' &&
        logo.type !== 'image/png'
      ) {
        return jsonResponse(
          {
            success: false,
            message: 'Only JPG and PNG images are allowed',
          },
          400,
        );
      }

      logoBuffer = await logo.arrayBuffer();

      const bytes = new Uint8Array(logoBuffer);

      const isPng =
        bytes.length >= 8 &&
        [137, 80, 78, 71, 13, 10, 26, 10].every(
          (value, index) => bytes[index] === value,
        );

      const isJpeg =
        bytes.length >= 3 &&
        bytes[0] === 255 &&
        bytes[1] === 216 &&
        bytes[2] === 255;

      if (
        (logo.type === 'image/png' && !isPng) ||
        (logo.type === 'image/jpeg' && !isJpeg)
      ) {
        return jsonResponse(
          {
            success: false,
            message: 'Invalid image content',
          },
          400,
        );
      }

      logoMimeType = logo.type;
      logoExtension = isPng ? 'png' : 'jpg';
    }

    // 11. Create company authentication account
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
            'Unable to create company account',
        },
        400,
      );
    }

    createdUserId = authData.user.id;

    // 12. Upload company logo
    let logoUrl: string | null = null;

    if (logoBuffer && logoExtension && logoMimeType) {
      const logoPath =
        `${createdUserId}/logo.${logoExtension}`;

      uploadedLogoPath = logoPath;

      const { error: uploadError } = await supabaseAdmin
        .storage
        .from(BUCKET_NAME)
        .upload(logoPath, logoBuffer, {
          contentType: logoMimeType,
          cacheControl: '3600',
          upsert: false,
        });

      if (uploadError) {
        throw new Error('Unable to upload company logo');
      }

      const { data: publicUrlData } = supabaseAdmin
        .storage
        .from(BUCKET_NAME)
        .getPublicUrl(logoPath);

      logoUrl = publicUrlData.publicUrl;
    }

    // 13. Create company profile
    const { error: profileError } = await supabaseAdmin
      .from('profiles')
      .insert({
        id: createdUserId,
        role: 'company',
        status: 'active',
      });

    if (profileError) {
      throw new Error('Unable to create company profile');
    }

    // 14. Insert company details
    const {
      data: company,
      error: companyError,
    } = await supabaseAdmin
      .from('companies')
      .insert({
        user_id: createdUserId,
        company_name: companyName,
        phone_number: phoneNumber,
        address,
        logo_url: logoUrl,
        primary_color: primaryColor,
        secondary_color: secondaryColor,
        status: 'active',
      })
      .select('*')
      .single();

    if (companyError || !company) {
      throw new Error('Unable to create company record');
    }

    // Registration completed successfully
    createdUserId = null;
    uploadedLogoPath = null;

    // 15. Return success response
    return jsonResponse(
      {
        success: true,
        message: 'Company created successfully',
        data: {
          ...company,
          email,
        },
      },
      201,
    );
  } catch (error) {
    // 16. Cleanup if registration fails
    let cleanupFailed = false;

    // Remove uploaded logo
    if (uploadedLogoPath) {
      try {
        const { error: storageError } = await supabaseAdmin
          .storage
          .from(BUCKET_NAME)
          .remove([uploadedLogoPath]);

        if (storageError) {
          cleanupFailed = true;
        }
      } catch {
        cleanupFailed = true;
      }
    }

    // Remove created authentication account
    if (createdUserId) {
      try {
        const { error: deleteUserError } =
          await supabaseAdmin.auth.admin.deleteUser(
            createdUserId,
          );

        if (deleteUserError) {
          cleanupFailed = true;
        }
      } catch {
        cleanupFailed = true;
      }
    }

    // Return error response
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
