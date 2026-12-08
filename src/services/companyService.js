
import { supabase } from '../config/supabase';

const COMPANY_LOGO_BUCKET = 'company-logos';
const MAX_FILE_SIZE = 5 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png'];

// ==================================================
// VALIDATE COMPANY LOGO
// ==================================================

const validateLogo = logo => {
  if (!logo?.uri) {
    throw new Error('Invalid company logo');
  }

  if (!ALLOWED_IMAGE_TYPES.includes(logo.type)) {
    throw new Error('Only JPG and PNG images are allowed');
  }

  if (logo.fileSize > MAX_FILE_SIZE) {
    throw new Error('Logo size must not exceed 5 MB');
  }
};

// ==================================================
// GET ALL COMPANIES
// ==================================================

export const getCompanies = async () => {
  const { data, error } = await supabase
    .from('companies')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    throw new Error(error.message);
  }

  return data || [];
};

// ==================================================
// CREATE COMPANY
// ==================================================

export const createCompany = async (
  companyData,
  logo = null,
) => {
  const formData = new FormData();

  // Company information
  formData.append(
    'company_name',
    companyData.company_name.trim(),
  );

  formData.append(
    'phone_number',
    companyData.phone_number.trim(),
  );

  formData.append(
    'address',
    companyData.address.trim(),
  );

  // Login credentials
  formData.append(
    'email',
    companyData.email.trim().toLowerCase(),
  );

  formData.append(
    'password',
    companyData.password,
  );

  // Company branding
  formData.append(
    'primary_color',
    companyData.primary_color || '#2563EB',
  );

  formData.append(
    'secondary_color',
    companyData.secondary_color || '#0F172A',
  );

  // Optional company logo
  if (logo) {
    validateLogo(logo);

    formData.append('logo', {
      uri: logo.uri,
      type: logo.type,
      name:
        logo.fileName ||
        (logo.type === 'image/png'
          ? 'logo.png'
          : 'logo.jpg'),
    });
  }

  // Call create-company Edge Function
  const { data, error } = await supabase.functions.invoke(
    'create-company',
    {
      method: 'POST',
      body: formData,
    },
  );

  // Handle API errors
  if (error) {
    let errorMessage =
      error.message || 'Unable to create company';

    if (error.context?.json) {
      try {
        const response = await error.context.json();

        errorMessage =
          response?.message || errorMessage;
      } catch {
        // Use the original error message
      }
    }

    throw new Error(errorMessage);
  }

  // Validate API response
  if (!data?.success || !data?.data) {
    throw new Error(
      data?.message || 'Unable to create company',
    );
  }

  // Return newly created company
  return data.data;
};

// ==================================================
// GET COMPANY BY ID
// ==================================================

export const getCompanyById = async companyId => {
  if (!companyId) {
    throw new Error('Company ID is required');
  }

  const { data, error } = await supabase
    .from('companies')
    .select('*')
    .eq('id', companyId)
    .single();

  if (error) {
    throw new Error(error.message);
  }

  return data;
};

// ==================================================
// UPLOAD COMPANY LOGO
// ==================================================

const uploadCompanyLogo = async (userId, logo) => {
  if (!userId) {
    throw new Error('Company user ID is required');
  }

  validateLogo(logo);

  // Convert selected image into ArrayBuffer
  const response = await fetch(logo.uri);

  if (!response.ok) {
    throw new Error('Unable to read selected logo');
  }

  const arrayBuffer = await response.arrayBuffer();

  if (!arrayBuffer.byteLength) {
    throw new Error('Invalid logo file');
  }

  if (arrayBuffer.byteLength > MAX_FILE_SIZE) {
    throw new Error('Logo size must not exceed 5 MB');
  }

  // Generate unique logo filename
  const extension =
    logo.type === 'image/png' ? 'png' : 'jpg';

  const uniqueSuffix =
    `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;

  const filePath =
    `${userId}/logo-${uniqueSuffix}.${extension}`;

  // Upload logo to Supabase Storage
  const { error } = await supabase.storage
    .from(COMPANY_LOGO_BUCKET)
    .upload(filePath, arrayBuffer, {
      contentType: logo.type,
      cacheControl: '3600',
      upsert: false,
    });

  if (error) {
    throw new Error(error.message);
  }

  // Generate public logo URL
  const { data } = supabase.storage
    .from(COMPANY_LOGO_BUCKET)
    .getPublicUrl(filePath);

  return {
    path: filePath,
    url: data.publicUrl,
  };
};

// ==================================================
// REMOVE COMPANY LOGO
// ==================================================

const removeCompanyLogo = async (logoUrl, userId) => {
  if (!logoUrl) {
    return;
  }

  if (!userId) {
    throw new Error('Company user ID is required');
  }

  // Get the allowed company logo URL prefix
  const { data } = supabase.storage
    .from(COMPANY_LOGO_BUCKET)
    .getPublicUrl(`${userId}/`);

  const allowedPrefix = data.publicUrl;

  // Ensure the logo belongs to this company
  if (!logoUrl.startsWith(allowedPrefix)) {
    throw new Error('Invalid company logo path');
  }

  // Extract logo filename
  const fileName = decodeURIComponent(
    logoUrl
      .substring(allowedPrefix.length)
      .split('?')[0],
  );

  if (
    !fileName ||
    fileName.includes('/') ||
    fileName.includes('\\') ||
    fileName === '.' ||
    fileName === '..'
  ) {
    throw new Error('Invalid company logo path');
  }

  const filePath = `${userId}/${fileName}`;

  // Delete logo from Supabase Storage
  const { error } = await supabase.storage
    .from(COMPANY_LOGO_BUCKET)
    .remove([filePath]);

  if (error) {
    throw new Error(error.message);
  }
};

// ==================================================
// UPDATE COMPANY
// ==================================================

export const updateCompany = async (
  companyId,
  companyData,
  newLogo = null,
  removeLogo = false,
) => {
  if (!companyId) {
    throw new Error('Company ID is required');
  }

  if (newLogo && removeLogo) {
    throw new Error('Invalid logo update operation');
  }

  // Fetch existing company information
  const existingCompany = await getCompanyById(companyId);

  let uploadedLogo = null;
  let logoUrl = existingCompany.logo_url;

  // Prepare updated company information
  const updateData = {
    company_name:
      (companyData.company_name || '').trim(),

    phone_number:
      (companyData.phone_number || '')
        .trim()
        .replace(/[\s()-]/g, ''),

    address:
      (companyData.address || '').trim(),

    primary_color:
      (companyData.primary_color || '')
        .trim()
        .toUpperCase(),

    secondary_color:
      (companyData.secondary_color || '')
        .trim()
        .toUpperCase(),

    status: companyData.status,

    updated_at: new Date().toISOString(),
  };

  // Validate company name
  if (!updateData.company_name) {
    throw new Error('Company name is required');
  }

  // Validate phone number
  if (!/^\+?\d{7,15}$/.test(updateData.phone_number)) {
    throw new Error('Invalid phone number');
  }

  // Validate address
  if (!updateData.address) {
    throw new Error('Company address is required');
  }

  // Validate branding colors
  const colorRegex = /^#[0-9A-Fa-f]{6}$/;

  if (!colorRegex.test(updateData.primary_color)) {
    throw new Error('Invalid primary color');
  }

  if (!colorRegex.test(updateData.secondary_color)) {
    throw new Error('Invalid secondary color');
  }

  // Validate company status
  if (!['active', 'inactive'].includes(updateData.status)) {
    throw new Error('Invalid company status');
  }

  let updatedCompany;

  try {
    // Replace existing logo with a new logo
    if (newLogo) {
      uploadedLogo = await uploadCompanyLogo(
        existingCompany.user_id,
        newLogo,
      );

      logoUrl = uploadedLogo.url;
    }

    // Remove existing logo
    else if (removeLogo) {
      logoUrl = null;
    }

    // Update company record
    const { data, error } = await supabase
      .from('companies')
      .update({
        ...updateData,
        logo_url: logoUrl,
      })
      .eq('id', companyId)
      .select('*')
      .single();

    if (error) {
      throw new Error(error.message);
    }

    updatedCompany = data;

  } catch (error) {
    // Clean up newly uploaded logo if update fails.
    // Check the current record first in case the
    // database update succeeded but the response failed.
    if (uploadedLogo) {
      try {
        const currentCompany =
          await getCompanyById(companyId);

        if (currentCompany.logo_url !== uploadedLogo.url) {
          const { error: cleanupError } =
            await supabase.storage
              .from(COMPANY_LOGO_BUCKET)
              .remove([uploadedLogo.path]);

          if (cleanupError) {
            throw new Error(cleanupError.message);
          }
        }
      } catch {
        throw new Error(
          `${error.message}. Logo cleanup could not be confirmed.`,
        );
      }
    }

    throw error;
  }

  // Remove old logo after successful database update
  let warning = null;

  if (
    existingCompany.logo_url &&
    existingCompany.logo_url !== logoUrl
  ) {
    try {
      await removeCompanyLogo(
        existingCompany.logo_url,
        existingCompany.user_id,
      );
    } catch {
      warning =
        'Company updated, but old logo cleanup failed.';
    }
  }

  // Return updated company information
  return {
    ...updatedCompany,
    warning,
  };
};


// ==================================================
// GET COMPANY STATISTICS
// ==================================================

export const getCompanyStats = async () => {
  const [activeResult, inactiveResult] =
    await Promise.all([
      supabase
        .from('companies')
        .select('id', {
          count: 'exact',
          head: true,
        })
        .eq('status', 'active'),

      supabase
        .from('companies')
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

  const activeCompanies = activeResult.count ?? 0;
  const inactiveCompanies = inactiveResult.count ?? 0;

  return {
    totalCompanies: activeCompanies + inactiveCompanies,
    activeCompanies,
    inactiveCompanies,
  };
};


// ==================================================
// GET LOGGED-IN COMPANY
// ==================================================

export const getCurrentCompany = async () => {
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError) {
    throw new Error(authError.message);
  }

  if (!user) {
    throw new Error('User is not authenticated');
  }

  const { data, error } = await supabase
    .from('companies')
    .select('*')
    .eq('user_id', user.id)
    .single();

  if (error) {
    throw new Error(error.message);
  }

  return data;
};


// ==================================================
// GET COMPANY PROFILE
// ==================================================

export const getCompanyProfile = async () => {
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError) {
    throw new Error(authError.message);
  }

  if (!user) {
    throw new Error('User is not authenticated');
  }

  const { data: company, error: companyError } =
    await supabase
      .from('companies')
      .select('*')
      .eq('user_id', user.id)
      .single();

  if (companyError) {
    throw new Error(companyError.message);
  }

  return {
    ...company,
    email: user.email || '',
    last_sign_in_at: user.last_sign_in_at,
  };
};

// ==================================================
// LOGOUT COMPANY
// ==================================================

export const logoutCompany = async () => {
  const { error } = await supabase.auth.signOut({
    scope: 'local',
  });

  if (error) {
    throw new Error(error.message);
  }

  return true;
};


// ==================================================
// DELETE COMPANY
// ==================================================

export const deleteCompany = async (
    companyId,
    confirmationCode,
) => {
    console.log('[Delete Company] Request started');
    console.log('[Delete Company] Company UUID:', companyId);
    console.log('[Delete Company] Company Code:', confirmationCode);

    if (!companyId) {
        throw new Error('Company ID is required');
    }

    if (!confirmationCode?.trim()) {
        throw new Error('Confirmation code is required');
    }

    try {
        console.log('[Delete Company] Calling Edge Function');

        const { data, error } = await supabase.functions.invoke(
            'delete-company',
            {
                method: 'POST',
                body: {
                    company_id: companyId,
                    confirmation_code: confirmationCode.trim(),
                },
            },
        );

        console.log('[Delete Company] Response:', data);

        if (error) {
            console.log('[Delete Company] API Error:', error.message);

            let errorMessage =
                error.message || 'Unable to delete company';

            if (error.context) {
                console.log(
                    '[Delete Company] HTTP Status:',
                    error.context.status,
                );

                try {
                    const response = await error.context.json();

                    console.log(
                        '[Delete Company] Error Response:',
                        response,
                    );

                    errorMessage =
                        response?.message ||
                        response?.error ||
                        errorMessage;
                } catch (parseError) {
                    console.log(
                        '[Delete Company] Response Parse Error:',
                        parseError.message,
                    );
                }
            }

            throw new Error(errorMessage);
        }

        if (!data?.success) {
            throw new Error(
                data?.message || 'Unable to delete company',
            );
        }

        console.log('[Delete Company] Deletion successful');

        return data.data;

    } catch (error) {
        console.log('[Delete Company] Final Error:', error);
        console.log('[Delete Company] Error Message:', error?.message);
        console.log('[Delete Company] Error Stack:', error?.stack);

        throw error;
    }
};