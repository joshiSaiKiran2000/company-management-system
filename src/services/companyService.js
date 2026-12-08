
import { supabase } from '../config/supabase';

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

export const createCompany = async (companyData, logo = null) => {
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
    if (!logo.uri) {
      throw new Error('Invalid company logo');
    }

    const allowedTypes = [
      'image/jpeg',
      'image/png',
    ];

    if (!allowedTypes.includes(logo.type)) {
      throw new Error(
        'Only JPG and PNG images are allowed',
      );
    }

    const maxFileSize = 5 * 1024 * 1024;

    if (logo.fileSize > maxFileSize) {
      throw new Error(
        'Logo size must not exceed 5 MB',
      );
    }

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

export const getCompanyById = async (companyId) => {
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