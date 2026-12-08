import { supabase } from '../config/supabase';

// ==================================================
// GET ADMIN PROFILE
// ==================================================

export const getAdminProfile = async () => {
  // Get authenticated user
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

  // Get admin profile
  const { data: profile, error: profileError } =
    await supabase
      .from('profiles')
      .select('*')
      .eq('id', user.id)
      .single();

  if (profileError) {
    throw new Error(profileError.message);
  }

  if (!profile) {
    throw new Error('Admin profile not found');
  }

  if (profile.role !== 'admin') {
    throw new Error('Unauthorized access');
  }

  return {
    ...profile,
    email: user.email || '',
    last_sign_in_at: user.last_sign_in_at,
  };
};

// ==================================================
// LOGOUT ADMIN
// ==================================================

export const logoutAdmin = async () => {
  const { error } = await supabase.auth.signOut({
    scope: 'local',
  });

  if (error) {
    throw new Error(error.message);
  }

  return true;
};