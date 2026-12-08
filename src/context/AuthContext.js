import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useMemo,
  useRef,
} from 'react';

import { supabase } from '../config/supabase';

// ==================================================
// CREATE AUTH CONTEXT
// ==================================================

const AuthContext = createContext(null);

// ==================================================
// AUTH PROVIDER
// ==================================================

export const AuthProvider = ({ children }) => {

  // ==================================================
  // AUTH STATE
  // ==================================================

  const [session, setSession] = useState(null);

  const [user, setUser] = useState(null);

  const [profile, setProfile] = useState(null);

  const [company, setCompany] = useState(null);

  const [employee, setEmployee] = useState(null);

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState('');

  const [loginLoading, setLoginLoading] = useState(false);

  const [logoutLoading, setLogoutLoading] = useState(false);

  const requestId = useRef(0);

  const loginInProgress = useRef(false);

  const logoutInProgress = useRef(false);

  // ==================================================
  // CLEAR AUTH STATE
  // ==================================================

  const clearAuthState = useCallback(() => {
    setSession(null);
    setUser(null);
    setProfile(null);
    setCompany(null);
    setEmployee(null);
    setError('');
  }, []);

  // ==================================================
  // FETCH USER PROFILE AND VERIFY ACCOUNT
  // ==================================================

  const fetchUserDetails = useCallback(
    async (currentUser, selectedRole = null) => {
      if (!currentUser?.id) {
        throw new Error('User is not authenticated');
      }

      // Fetch user profile

      const {
        data: profileData,
        error: profileError,
      } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', currentUser.id)
        .maybeSingle();

      if (profileError) {
        throw profileError;
      }

      if (!profileData) {
        throw new Error('User profile not found');
      }

      // Verify selected login role

      const roleMapping = {
        super_admin: 'admin',
        company_admin: 'company',
        employee: 'employee',
      };

      if (
        selectedRole &&
        profileData.role !== roleMapping[selectedRole]
      ) {
        throw new Error('Please select the correct login role');
      }

      // Verify profile status

      if (profileData.status !== 'active') {
        throw new Error('Your account is inactive');
      }

      // ==============================================
      // SUPER ADMIN
      // ==============================================

      if (profileData.role === 'admin') {
        return {
          profile: profileData,
          company: null,
          employee: null,
        };
      }

      // ==============================================
      // COMPANY ADMIN
      // ==============================================

      if (profileData.role === 'company') {
        const {
          data: companyData,
          error: companyError,
        } = await supabase
          .from('companies')
          .select('*')
          .eq('user_id', currentUser.id)
          .maybeSingle();

        if (companyError) {
          throw companyError;
        }

        if (!companyData) {
          throw new Error(
            'Company account is inactive or unavailable',
          );
        }

        if (companyData.status !== 'active') {
          throw new Error('Company account is inactive');
        }

        return {
          profile: profileData,
          company: companyData,
          employee: null,
        };
      }

      // ==============================================
      // EMPLOYEE
      // ==============================================

      if (profileData.role === 'employee') {
        const {
          data: employeeData,
          error: employeeError,
        } = await supabase
          .from('employees')
          .select('*, company:companies(*)')
          .eq('user_id', currentUser.id)
          .maybeSingle();

        if (employeeError) {
          throw employeeError;
        }

        if (!employeeData) {
          throw new Error(
            'Employee account is inactive or unavailable',
          );
        }

        if (employeeData.status !== 'active') {
          throw new Error('Employee account is inactive');
        }

        if (employeeData.company?.status !== 'active') {
          throw new Error(
            'Company account is inactive or unavailable',
          );
        }

        return {
          profile: profileData,
          company: employeeData.company,
          employee: employeeData,
        };
      }

      throw new Error('Invalid user role');
    },
    [],
  );

  // ==================================================
  // SET AUTHENTICATED USER
  // ==================================================

  const setAuthenticatedUser = useCallback(
    (currentSession, currentUser, details) => {
      setSession(currentSession);
      setUser(currentUser);
      setProfile(details.profile);
      setCompany(details.company);
      setEmployee(details.employee);
      setError('');
    },
    [],
  );

  // ==================================================
  // RESTORE EXISTING SESSION
  // ==================================================

  const restoreSession = useCallback(async () => {
    const currentRequest = ++requestId.current;

    setLoading(true);
    setError('');

    try {
      const {
        data: { session: savedSession },
        error: sessionError,
      } = await supabase.auth.getSession();

      if (sessionError) {
        throw sessionError;
      }

      if (currentRequest !== requestId.current) {
        return;
      }

      // No saved session

      if (!savedSession) {
        clearAuthState();
        return;
      }

      // Verify authenticated user with Supabase

      const {
        data: { user: currentUser },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError) {
        throw userError;
      }

      if (!currentUser) {
        clearAuthState();
        return;
      }

      // Fetch role and account information

      const details = await fetchUserDetails(currentUser);

      if (currentRequest !== requestId.current) {
        return;
      }

      // Get latest session in case token was refreshed

      const {
        data: { session: latestSession },
        error: latestSessionError,
      } = await supabase.auth.getSession();

      if (latestSessionError) {
        throw latestSessionError;
      }

      if (currentRequest !== requestId.current) {
        return;
      }

      if (
        !latestSession ||
        latestSession.user.id !== currentUser.id
      ) {
        clearAuthState();
        return;
      }

      setAuthenticatedUser(
        latestSession,
        currentUser,
        details,
      );

    } catch (error) {
      if (currentRequest !== requestId.current) {
        return;
      }

      clearAuthState();

      setError(
        error?.message || 'Unable to restore session',
      );

    } finally {
      if (currentRequest === requestId.current) {
        setLoading(false);
      }
    }
  }, [
    clearAuthState,
    fetchUserDetails,
    setAuthenticatedUser,
  ]);

  // ==================================================
  // INITIALIZE AUTHENTICATION
  // ==================================================

  useEffect(() => {
    restoreSession();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(
      (event, currentSession) => {

        // User logged out

        if (event === 'SIGNED_OUT') {
          requestId.current += 1;

          clearAuthState();

          setLoading(false);

          return;
        }

        // Access token refreshed

        if (event === 'TOKEN_REFRESHED') {
          setSession(previousSession => {
            if (
              previousSession?.user?.id ===
              currentSession?.user?.id
            ) {
              return currentSession;
            }

            return previousSession;
          });
        }

        // Auth user information updated

        if (event === 'USER_UPDATED') {
          setUser(previousUser => {
            if (
              previousUser?.id ===
              currentSession?.user?.id
            ) {
              return currentSession.user;
            }

            return previousUser;
          });
        }
      },
    );

    // Cleanup subscription

    return () => {
      requestId.current += 1;

      subscription.unsubscribe();
    };
  }, [restoreSession, clearAuthState]);

  // ==================================================
  // LOGIN
  // ==================================================

  const login = useCallback(
    async (username, password, selectedRole) => {

      if (
        loginInProgress.current ||
        logoutInProgress.current
      ) {
        throw new Error(
          'Authentication is already in progress',
        );
      }

      if (!username?.trim() || !password) {
        throw new Error(
          'Email and password are required',
        );
      }

      if (
        !['super_admin', 'company_admin', 'employee']
          .includes(selectedRole)
      ) {
        throw new Error('Please select a valid login role');
      }

      loginInProgress.current = true;

      const currentRequest = ++requestId.current;

      setLoginLoading(true);
      setError('');

      let authenticated = false;

      try {
        // Sign in using Supabase Auth

        const {
          data,
          error: loginError,
        } = await supabase.auth.signInWithPassword({
          email: username.trim(),
          password,
        });

        if (loginError) {
          throw loginError;
        }

        authenticated = true;

        if (!data.session || !data.user) {
          throw new Error('Unable to create login session');
        }

        // Verify role and account status

        const details = await fetchUserDetails(
          data.user,
          selectedRole,
        );

        if (currentRequest !== requestId.current) {
          throw new Error('Authentication was interrupted');
        }

        // Save authentication state

        setAuthenticatedUser(
          data.session,
          data.user,
          details,
        );

        return {
          user: data.user,
          profile: details.profile,
          company: details.company,
          employee: details.employee,
          role: details.profile.role,
        };

      } catch (error) {

        // Remove session if account validation fails

        if (authenticated) {
          const {
            error: signOutError,
          } = await supabase.auth.signOut({
            scope: 'local',
          });

          if (signOutError) {
            clearAuthState();

            throw new Error(
              'Unable to clear the invalid login session',
            );
          }
        }

        clearAuthState();

        throw new Error(
          error?.message || 'Unable to login',
        );

      } finally {
        loginInProgress.current = false;

        setLoginLoading(false);
        setLoading(false);
      }
    },
    [
      clearAuthState,
      fetchUserDetails,
      setAuthenticatedUser,
    ],
  );

  // ==================================================
  // LOGOUT
  // ==================================================

  const logout = useCallback(async () => {

    if (
      logoutInProgress.current ||
      loginInProgress.current
    ) {
      throw new Error(
        'Authentication is already in progress',
      );
    }

    logoutInProgress.current = true;

    requestId.current += 1;

    setLogoutLoading(true);

    try {
      const { error: logoutError } =
        await supabase.auth.signOut({
          scope: 'local',
        });

      if (logoutError) {
        throw logoutError;
      }

      clearAuthState();

    } catch (error) {
      throw new Error(
        error?.message || 'Unable to logout',
      );

    } finally {
      logoutInProgress.current = false;

      setLogoutLoading(false);
      setLoading(false);
    }
  }, [clearAuthState]);

  // ==================================================
  // AUTHENTICATION STATUS
  // ==================================================

  const role = profile?.role || null;

  const isAuthenticated = Boolean(
    session && user && profile,
  );

  const isSuperAdmin =
    isAuthenticated && role === 'admin';

  const isCompanyAdmin =
    isAuthenticated && role === 'company';

  const isEmployee =
    isAuthenticated && role === 'employee';

  // ==================================================
  // CONTEXT VALUE
  // ==================================================

  const contextValue = useMemo(
    () => ({
      session,
      user,
      profile,
      company,
      employee,

      role,

      loading,
      loginLoading,
      logoutLoading,

      error,

      isAuthenticated,
      isSuperAdmin,
      isCompanyAdmin,
      isEmployee,

      login,
      logout,
      restoreSession,
    }),
    [
      session,
      user,
      profile,
      company,
      employee,

      role,

      loading,
      loginLoading,
      logoutLoading,

      error,

      isAuthenticated,
      isSuperAdmin,
      isCompanyAdmin,
      isEmployee,

      login,
      logout,
      restoreSession,
    ],
  );

  // ==================================================
  // PROVIDER
  // ==================================================

  return (
    <AuthContext.Provider value={contextValue}>
      {children}
    </AuthContext.Provider>
  );
};

// ==================================================
// CUSTOM AUTH HOOK
// ==================================================

export const useAuth = () => {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error(
      'useAuth must be used inside AuthProvider',
    );
  }

  return context;
};