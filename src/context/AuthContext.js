import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useRef,
} from 'react';

import {
  supabase,
  AUTH_STORAGE_KEY,
  pauseAuthAutoRefresh,
  resumeAuthAutoRefresh,
  createTemporarySupabaseClient,
} from '../config/supabase';

import {
  clearAuthStorage,
  hasStoredAuthSession,
  waitForAuthStorage,
} from '../services/secureStorage';

import {
  saveCompanyAccount,
  getSavedCompanyAccounts,
  getSavedCompanyAccount,
  getCompanySession,
  getActiveCompanyId,
  updateCompanySession,
  setActiveCompany,
  clearActiveCompany,
  removeCompanyAccount,
  clearAllCompanyAccounts,
} from '../services/companyAccountService';


// ==================================================
// CREATE AUTH CONTEXT
// ==================================================

const AuthContext = createContext(null);


// ==================================================
// ROLE MAPPING
// ==================================================

const ROLE_MAPPING = {
  super_admin: 'admin',
  company_admin: 'company',
  employee: 'employee',
};


// ==================================================
// FETCH AND VALIDATE USER DETAILS
// ==================================================

const fetchUserDetails = async (
  currentUser,
  selectedRole = null,
  client = supabase,
) => {

  if (!currentUser?.id) {
    throw new Error('User is not authenticated');
  }

  // Fetch profile.

  const {
    data: profileData,
    error: profileError,
  } = await client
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

  // Verify selected role.

  if (
    selectedRole &&
    profileData.role !== ROLE_MAPPING[selectedRole]
  ) {
    throw new Error(
      'Please select the correct login role',
    );
  }

  // Verify profile status.

  if (profileData.status !== 'active') {
    throw new Error('Your account is inactive');
  }


  // ==================================================
  // SUPER ADMIN
  // ==================================================

  if (profileData.role === 'admin') {

    return {
      profile: profileData,
      company: null,
      employee: null,
    };

  }


  // ==================================================
  // COMPANY ADMIN
  // ==================================================

  if (profileData.role === 'company') {

    const {
      data: companyData,
      error: companyError,
    } = await client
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


  // ==================================================
  // EMPLOYEE
  // ==================================================

  if (profileData.role === 'employee') {

    const {
      data: employeeData,
      error: employeeError,
    } = await client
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

};


// ==================================================
// GET LATEST SESSION
// ==================================================

const getLatestSession = async (
  expectedUserId = null,
  client = supabase,
) => {

  const {
    data,
    error,
  } = await client.auth.getSession();

  if (error) {
    throw error;
  }

  const currentSession = data?.session;

  if (!currentSession?.user?.id) {
    throw new Error(
      'Authentication session is unavailable',
    );
  }

  if (
    expectedUserId &&
    currentSession.user.id !== expectedUserId
  ) {
    throw new Error(
      'Authentication session does not match the user',
    );
  }

  return currentSession;

};


// ==================================================
// CLEAR MAIN AUTHENTICATION STORAGE
// ==================================================

const clearMainAuthStorage = async () => {

  await waitForAuthStorage();

  await clearAuthStorage(AUTH_STORAGE_KEY);

  const sessionExists =
    await hasStoredAuthSession(AUTH_STORAGE_KEY);

  if (sessionExists) {
    throw new Error(
      'Unable to completely remove authentication credentials',
    );
  }

};


// ==================================================
// REVOKE MAIN SESSION
// ==================================================

const revokeMainSession = async () => {

  let serverRevoked = false;

  try {

    const {error} = await supabase.auth.signOut({
      scope: 'local',
    });

    serverRevoked = !error;

  } catch {

    serverRevoked = false;

  }

  // Remove persisted credentials even when
  // server-side revocation fails.

  await clearMainAuthStorage();

  return serverRevoked;

};


// ==================================================
// REVOKE SAVED SESSION USING TEMPORARY CLIENT
// ==================================================

const revokeSavedSession = async (
  savedSession,
  expectedUserId,
) => {

  if (
    !savedSession?.access_token ||
    !savedSession?.refresh_token
  ) {
    return false;
  }

  const client = createTemporarySupabaseClient();

  try {

    const {
      data,
      error,
    } = await client.auth.setSession({
      access_token: savedSession.access_token,
      refresh_token: savedSession.refresh_token,
    });

    if (error) {
      return false;
    }

    if (
      !data?.session ||
      data.session.user?.id !== expectedUserId
    ) {
      return false;
    }

    const {
      error: logoutError,
    } = await client.auth.signOut({
      scope: 'local',
    });

    return !logoutError;

  } catch {

    return false;

  } finally {

    await client.auth.stopAutoRefresh()
      .catch(() => {});

  }

};


// ==================================================
// AUTH PROVIDER
// ==================================================

export const AuthProvider = ({children}) => {

  // ==================================================
  // AUTHENTICATION STATES
  // ==================================================

  const [session, setSession] = useState(null);

  const [user, setUser] = useState(null);

  const [profile, setProfile] = useState(null);

  const [company, setCompany] = useState(null);

  const [employee, setEmployee] = useState(null);

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState('');

  const [loginLoading, setLoginLoading] =
    useState(false);

  const [logoutLoading, setLogoutLoading] =
    useState(false);


  // ==================================================
  // COMPANY ACCOUNT STATES
  // ==================================================

  const [savedCompanies, setSavedCompanies] =
    useState([]);

  const [activeCompanyId, setActiveCompanyId] =
    useState(null);

  const [accountsLoading, setAccountsLoading] =
    useState(false);

  const [accountsError, setAccountsError] =
    useState('');

  const [switchingCompany, setSwitchingCompany] =
    useState(false);

  const [addingCompany, setAddingCompany] =
    useState(false);

  const [logoutAllLoading, setLogoutAllLoading] =
    useState(false);

  const [navigationVersion, setNavigationVersion] =
    useState(0);


  // ==================================================
  // REFERENCES
  // ==================================================

  const operationRef = useRef(null);

  const authRef = useRef(null);

  const mountedRef = useRef(false);

  const tokenSyncRef = useRef(Promise.resolve());

  const accountGenerationRef = useRef(0);

  const cleanupRequiredRef = useRef(false);


  // ==================================================
  // RESET NAVIGATION
  // ==================================================

  const resetNavigation = useCallback(() => {

    setNavigationVersion(previous => previous + 1);

  }, []);


  // ==================================================
  // CLEAR AUTHENTICATION STATE
  // ==================================================

  const clearAuthState = useCallback(() => {

    accountGenerationRef.current += 1;

    authRef.current = null;

    setSession(null);
    setUser(null);
    setProfile(null);
    setCompany(null);
    setEmployee(null);

    setSavedCompanies([]);

    setActiveCompanyId(null);

    setAccountsError('');

    setError('');

  }, []);


  // ==================================================
  // BEGIN AUTHENTICATION OPERATION
  // ==================================================

  const beginOperation = useCallback(async operation => {

    if (operationRef.current) {
      throw new Error(
        'Authentication is already in progress',
      );
    }

    operationRef.current = operation;

    try {

      await pauseAuthAutoRefresh();

      await tokenSyncRef.current;

      await waitForAuthStorage();

    } catch (err) {

      operationRef.current = null;

      if (!cleanupRequiredRef.current) {
        await resumeAuthAutoRefresh()
          .catch(() => {});
      }

      throw err;

    }

  }, []);


  // ==================================================
  // FINISH AUTHENTICATION OPERATION
  // ==================================================

  const finishOperation = useCallback(async () => {

    try {

      if (!cleanupRequiredRef.current) {

        await resumeAuthAutoRefresh();

      }

    } catch {

      if (mountedRef.current) {
        setAccountsError(
          'Unable to resume automatic session refresh',
        );
      }

    } finally {

      operationRef.current = null;

    }

  }, []);


  // ==================================================
  // REFRESH SAVED COMPANY ACCOUNTS
  // ==================================================

  const refreshSavedCompanies = useCallback(async () => {

    if (authRef.current?.profile?.role !== 'company') {
      return [];
    }

    const generation =
      accountGenerationRef.current;

    setAccountsLoading(true);

    setAccountsError('');

    try {

      const accounts =
        await getSavedCompanyAccounts();

      if (
        mountedRef.current &&
        generation === accountGenerationRef.current &&
        authRef.current?.profile?.role === 'company'
      ) {

        setSavedCompanies(accounts);

      }

      return accounts;

    } catch (err) {

      if (
        generation === accountGenerationRef.current
      ) {

        setAccountsError(
          err?.message ||
            'Unable to load saved companies',
        );

      }

      throw err;

    } finally {

      setAccountsLoading(false);

    }

  }, []);


  // ==================================================
  // SET AUTHENTICATED USER
  // ==================================================

  const setAuthenticatedUser = useCallback(
    async (currentSession, currentUser, details) => {

      if (
        currentSession?.user?.id !== currentUser?.id
      ) {
        throw new Error(
          'Authentication session ownership is invalid',
        );
      }

      let accounts = [];

      let currentCompanyId = null;

      // Save only Company Admin accounts.

      if (details.profile.role === 'company') {

        await saveCompanyAccount({
          company: details.company,
          user: currentUser,
          session: currentSession,
        });

        await setActiveCompany(
          details.company.id,
        );

        accounts =
          await getSavedCompanyAccounts();

        currentCompanyId = details.company.id;

      } else {

        await clearActiveCompany();

      }

      if (!mountedRef.current) {
        throw new Error(
          'Authentication was interrupted',
        );
      }

      accountGenerationRef.current += 1;

      authRef.current = {
        session: currentSession,
        user: currentUser,
        profile: details.profile,
        company: details.company,
        employee: details.employee,
      };

      cleanupRequiredRef.current = false;

      setSession(currentSession);

      setUser(currentUser);

      setProfile(details.profile);

      setCompany(details.company);

      setEmployee(details.employee);

      setSavedCompanies(accounts);

      setActiveCompanyId(currentCompanyId);

      setAccountsError('');

      setError('');

      return {
        user: currentUser,
        profile: details.profile,
        company: details.company,
        employee: details.employee,
        role: details.profile.role,
      };

    },
    [],
  );


  // ==================================================
  // VALIDATE CURRENT MAIN SESSION
  // ==================================================

  const activateCurrentSession = useCallback(
    async (
      selectedRole = null,
      expectedCompanyId = null,
      expectedUserId = null,
    ) => {

      const {
        data,
        error: userError,
      } = await supabase.auth.getUser();

      if (userError) {
        throw userError;
      }

      const currentUser = data?.user;

      if (!currentUser?.id) {
        throw new Error(
          'Unable to verify authenticated user',
        );
      }

      if (
        expectedUserId &&
        currentUser.id !== expectedUserId
      ) {
        throw new Error(
          'Saved account ownership is invalid',
        );
      }

      const details = await fetchUserDetails(
        currentUser,
        selectedRole,
        supabase,
      );

      if (
        expectedCompanyId &&
        details.company?.id !== expectedCompanyId
      ) {
        throw new Error(
          'Selected company does not match the session',
        );
      }

      const latestSession =
        await getLatestSession(currentUser.id);

      return setAuthenticatedUser(
        latestSession,
        currentUser,
        details,
      );

    },
    [setAuthenticatedUser],
  );


  // ==================================================
  // PRESERVE CURRENT COMPANY SESSION
  // ==================================================

  const preserveCurrentCompany = useCallback(async () => {

    const currentAuth = authRef.current;

    if (
      currentAuth?.profile?.role !== 'company' ||
      !currentAuth.company?.id
    ) {
      throw new Error(
        'Company authentication is required',
      );
    }

    const latestSession = await getLatestSession(
      currentAuth.user.id,
    );

    // Wait for any token refresh storage writes.

    await tokenSyncRef.current;

    await saveCompanyAccount({
      company: currentAuth.company,
      user: latestSession.user,
      session: latestSession,
    });

    return {
      companyId: currentAuth.company.id,
      userId: currentAuth.user.id,
      session: latestSession,
    };

  }, []);


  // ==================================================
  // RESTORE SAVED COMPANY
  // ==================================================

  const restoreCompanyAccount = useCallback(
    async companyId => {

      const account =
        await getSavedCompanyAccount(companyId);

      if (!account) {
        throw new Error(
          'Saved company account was not found',
        );
      }

      const savedSession =
        await getCompanySession(companyId);

      if (!savedSession) {
        throw new Error(
          'Company session is unavailable. Please login again.',
        );
      }

      const {
        data,
        error: restoreError,
      } = await supabase.auth.setSession({
        access_token: savedSession.access_token,
        refresh_token: savedSession.refresh_token,
      });

      if (restoreError) {
        throw restoreError;
      }

      if (
        !data?.session ||
        data.session.user?.id !== account.userId
      ) {
        throw new Error(
          'Unable to restore the saved company session',
        );
      }

      // Save any rotated tokens immediately.

      await updateCompanySession(
        companyId,
        data.session,
      );

      return activateCurrentSession(
        'company_admin',
        companyId,
        account.userId,
      );

    },
    [activateCurrentSession],
  );


  // ==================================================
  // RESTORE PREVIOUS COMPANY AFTER FAILURE
  // ==================================================

  const recoverPreviousCompany = useCallback(
    async previousAccount => {

      try {

        await restoreCompanyAccount(
          previousAccount.companyId,
        );

        resetNavigation();

      } catch {

        clearAuthState();

        resetNavigation();

        cleanupRequiredRef.current = true;

        setError(
          'Unable to restore the previous company. Please retry or return to login.',
        );

      }

    },
    [
      restoreCompanyAccount,
      resetNavigation,
      clearAuthState,
    ],
  );


  // ==================================================
  // RESTORE EXISTING SESSION
  // ==================================================

  const restoreSession = useCallback(async () => {

    if (operationRef.current) {
      return;
    }

    setLoading(true);

    setError('');

    try {

      await beginOperation('restore');

      const {
        data,
        error: sessionError,
      } = await supabase.auth.getSession();

      if (sessionError) {
        throw sessionError;
      }

      const savedSession = data?.session;

      if (!savedSession) {

        const previousCompanyId =
          await getActiveCompanyId();

        // Do not automatically restore an outdated
        // saved copy of a missing active session.

        if (previousCompanyId) {

          await removeCompanyAccount(
            previousCompanyId,
          );

        }

        await clearActiveCompany();

        clearAuthState();

        cleanupRequiredRef.current = false;

        return;

      }

      // The main persisted session is authoritative
      // when restoring the active account.

      await activateCurrentSession();

    } catch (err) {

      clearAuthState();

      cleanupRequiredRef.current = true;

      setError(
        err?.message ||
          'Unable to restore session',
      );

    } finally {

      await finishOperation();

      if (mountedRef.current) {
        setLoading(false);
      }

    }

  }, [
    beginOperation,
    finishOperation,
    activateCurrentSession,
    clearAuthState,
  ]);


  // ==================================================
  // AUTHENTICATION EVENT LISTENER
  // ==================================================

  useEffect(() => {

    mountedRef.current = true;

    const {
      data: {subscription},
    } = supabase.auth.onAuthStateChange(
      (event, currentSession) => {

        // ==========================================
        // SIGNED OUT
        // ==========================================

        if (event === 'SIGNED_OUT') {

          if (operationRef.current) {
            return;
          }

          const previousAuth = authRef.current;

          const previousCompanyId =
            previousAuth?.profile?.role === 'company'
              ? previousAuth.company?.id
              : null;

          clearAuthState();

          resetNavigation();

          setLoading(false);

          // Serialize saved credential cleanup.

          tokenSyncRef.current =
            tokenSyncRef.current
              .catch(() => {})
              .then(async () => {

                if (previousCompanyId) {

                  await removeCompanyAccount(
                    previousCompanyId,
                  );

                }

                await clearActiveCompany();

              })
              .catch(err => {

                cleanupRequiredRef.current = true;

                if (mountedRef.current) {

                  setError(
                    err?.message ||
                      'Unable to remove saved credentials',
                  );

                }

              });

          return;

        }


        // ==========================================
        // TOKEN REFRESH / USER UPDATE
        // ==========================================

        if (
          event === 'TOKEN_REFRESHED' ||
          event === 'USER_UPDATED'
        ) {

          const currentAuth = authRef.current;

          if (
            !currentSession?.user?.id ||
            !currentAuth ||
            currentAuth.user.id !==
              currentSession.user.id
          ) {
            return;
          }

          authRef.current = {
            ...currentAuth,
            session: currentSession,
            user: currentSession.user,
          };

          setSession(currentSession);

          setUser(currentSession.user);

          if (
            currentAuth.profile?.role === 'company' &&
            currentAuth.company?.id
          ) {

            const companyId =
              currentAuth.company.id;

            const generation =
              accountGenerationRef.current;

            // Do not call Supabase Auth methods
            // from inside this callback.

            tokenSyncRef.current =
              tokenSyncRef.current
                .catch(() => {})
                .then(async () => {

                  if (
                    generation !==
                    accountGenerationRef.current
                  ) {
                    return;
                  }

                  await updateCompanySession(
                    companyId,
                    currentSession,
                  );

                })
                .catch(err => {

                  if (mountedRef.current) {

                    setAccountsError(
                      err?.message ||
                        'Unable to synchronize company session',
                    );

                  }

                });

          }

        }

      },
    );

    restoreSession();

    return () => {

      mountedRef.current = false;

      subscription.unsubscribe();

    };

  }, [
    restoreSession,
    clearAuthState,
    resetNavigation,
  ]);


  // ==================================================
  // LOGIN
  // ==================================================

  const login = useCallback(
    async (username, password, selectedRole) => {

      if (operationRef.current) {
        throw new Error(
          'Authentication is already in progress',
        );
      }

      if (authRef.current) {
        throw new Error(
          'An account is already authenticated',
        );
      }

      if (cleanupRequiredRef.current) {
        throw new Error(
          'Previous session cleanup is required',
        );
      }

      if (!username?.trim() || !password) {
        throw new Error(
          'Email and password are required',
        );
      }

      if (!ROLE_MAPPING[selectedRole]) {
        throw new Error(
          'Please select a valid login role',
        );
      }

      setLoginLoading(true);

      setError('');

      let mainSessionChanged = false;

      try {

        await beginOperation('login');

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

        mainSessionChanged = true;

        if (!data?.session || !data?.user) {
          throw new Error(
            'Unable to create login session',
          );
        }

        const result =
          await activateCurrentSession(
            selectedRole,
            null,
            data.user.id,
          );

        resetNavigation();

        return result;

      } catch (err) {

        clearAuthState();

        if (mainSessionChanged) {

          try {

            const currentCompanyId =
              await getActiveCompanyId();

            if (currentCompanyId) {

              await removeCompanyAccount(
                currentCompanyId,
              );

            }

            await revokeMainSession();

            await clearActiveCompany();

          } catch {

            cleanupRequiredRef.current = true;

            setError(
              'Unable to clear the unsuccessful login session',
            );

          }

        }

        throw new Error(
          err?.message || 'Unable to login',
        );

      } finally {

        await finishOperation();

        setLoginLoading(false);

        setLoading(false);

      }

    },
    [
      beginOperation,
      finishOperation,
      activateCurrentSession,
      clearAuthState,
      resetNavigation,
    ],
  );


  // ==================================================
  // ADD ANOTHER COMPANY ACCOUNT
  // ==================================================

  const addCompanyAccount = useCallback(
    async (email, password) => {

      if (operationRef.current) {
        throw new Error(
          'Authentication is already in progress',
        );
      }

      if (
        authRef.current?.profile?.role !== 'company'
      ) {
        throw new Error(
          'Only company administrators can add company accounts',
        );
      }

      if (!email?.trim() || !password) {
        throw new Error(
          'Email and password are required',
        );
      }

      if (
        authRef.current.user?.email?.toLowerCase() ===
        email.trim().toLowerCase()
      ) {
        throw new Error(
          'This company is already active',
        );
      }

      setAccountsError('');

      let temporaryClient = null;

      let temporarySession = null;

      let previousAccount = null;

      let mainSessionChanged = false;

      let accountActivated = false;

      try {

        await beginOperation('add_company');

        // Authenticate independently so that an
        // invalid password does not replace the
        // currently authenticated company.

        temporaryClient =
          createTemporarySupabaseClient();

        const {
          data,
          error: loginError,
        } = await temporaryClient.auth
          .signInWithPassword({
            email: email.trim(),
            password,
          });

        if (loginError) {
          throw loginError;
        }

        temporarySession = data?.session;

        const newUser = data?.user;

        if (
          !temporarySession ||
          !newUser?.id
        ) {
          throw new Error(
            'Unable to create company session',
          );
        }

        // Validate the new company using its
        // own authentication session.

        const details = await fetchUserDetails(
          newUser,
          'company_admin',
          temporaryClient,
        );

        if (
          details.company.id ===
          authRef.current?.company?.id
        ) {
          throw new Error(
            'This company is already active',
          );
        }

        // Preserve current company before switching.

        previousAccount =
          await preserveCurrentCompany();

        const latestTemporarySession =
          await getLatestSession(
            newUser.id,
            temporaryClient,
          );

        temporarySession =
          latestTemporarySession;

        // Only show the global transition screen
        // after credentials have been validated.

        setAddingCompany(true);

        setLoading(true);

        clearAuthState();

        resetNavigation();

        mainSessionChanged = true;

        // Activate the newly authenticated company.

        const {
          data: activatedData,
          error: activationError,
        } = await supabase.auth.setSession({
          access_token:
            latestTemporarySession.access_token,

          refresh_token:
            latestTemporarySession.refresh_token,
        });

        if (activationError) {
          throw activationError;
        }

        if (
          activatedData?.session?.user?.id !==
          newUser.id
        ) {
          throw new Error(
            'Unable to activate the new company',
          );
        }

        const result =
          await activateCurrentSession(
            'company_admin',
            details.company.id,
            newUser.id,
          );

        accountActivated = true;

        resetNavigation();

        return result;

      } catch (err) {

        // Restore the old company only if the main
        // authentication session was changed.

        if (
          mainSessionChanged &&
          previousAccount
        ) {

          await recoverPreviousCompany(
            previousAccount,
          );

        }

        throw new Error(
          err?.message ||
            'Unable to add company account',
        );

      } finally {

        if (temporaryClient) {

          // Never sign out the temporary session
          // after successfully transferring it to
          // the main client.

          if (
            temporarySession &&
            !accountActivated &&
            !mainSessionChanged
          ) {

            await temporaryClient.auth.signOut({
              scope: 'local',
            }).catch(() => {});

          }

          await temporaryClient.auth
            .stopAutoRefresh()
            .catch(() => {});

        }

        await finishOperation();

        setAddingCompany(false);

        setLoading(false);

      }

    },
    [
      beginOperation,
      finishOperation,
      preserveCurrentCompany,
      activateCurrentSession,
      recoverPreviousCompany,
      clearAuthState,
      resetNavigation,
    ],
  );


  // ==================================================
  // SWITCH COMPANY
  // ==================================================

  const switchCompany = useCallback(
    async companyId => {

      if (operationRef.current) {
        throw new Error(
          'Authentication is already in progress',
        );
      }

      if (
        authRef.current?.profile?.role !== 'company'
      ) {
        throw new Error(
          'Only company administrators can switch companies',
        );
      }

      if (!companyId) {
        throw new Error(
          'Company ID is required',
        );
      }

      if (
        authRef.current.company?.id === companyId
      ) {

        return {
          company: authRef.current.company,
          alreadyActive: true,
        };

      }

      setAccountsError('');

      let previousAccount = null;

      let mainSessionChanged = false;

      try {

        await beginOperation('switch_company');

        const selectedAccount =
          await getSavedCompanyAccount(companyId);

        if (!selectedAccount) {
          throw new Error(
            'Selected company account was not found',
          );
        }

        previousAccount =
          await preserveCurrentCompany();

        setSwitchingCompany(true);

        setLoading(true);

        clearAuthState();

        resetNavigation();

        mainSessionChanged = true;

        // Do not revoke the previous company.
        // Restore the selected company's session.

        const result =
          await restoreCompanyAccount(companyId);

        resetNavigation();

        return result;

      } catch (err) {

        if (
          mainSessionChanged &&
          previousAccount
        ) {

          await recoverPreviousCompany(
            previousAccount,
          );

        }

        throw new Error(
          err?.message ||
            'Unable to switch company',
        );

      } finally {

        await finishOperation();

        setSwitchingCompany(false);

        setLoading(false);

      }

    },
    [
      beginOperation,
      finishOperation,
      preserveCurrentCompany,
      restoreCompanyAccount,
      recoverPreviousCompany,
      clearAuthState,
      resetNavigation,
    ],
  );


  // ==================================================
  // LOGOUT CURRENT ACCOUNT
  // ==================================================

  const logout = useCallback(async () => {

    if (operationRef.current) {
      throw new Error(
        'Authentication is already in progress',
      );
    }

    setLogoutLoading(true);

    setAccountsError('');

    try {

      await beginOperation('logout');

      const currentAuth = authRef.current;

      let currentCompanyId = null;

      if (
        currentAuth?.profile?.role === 'company'
      ) {

        currentCompanyId =
          currentAuth.company?.id;

      } else if (!currentAuth) {

        // Support logout from the session
        // restoration error screen.

        currentCompanyId =
          await getActiveCompanyId();

      }

      const shouldSwitchCompany =
        currentAuth?.profile?.role === 'company';

      setLoading(true);

      clearAuthState();

      resetNavigation();

      cleanupRequiredRef.current = true;

      // Remove the saved copy before removing
      // the main authentication session.

      if (currentCompanyId) {

        await removeCompanyAccount(
          currentCompanyId,
        );

      }

      const serverRevoked =
        await revokeMainSession();

      await clearActiveCompany();

      cleanupRequiredRef.current = false;


      // ==========================================
      // SUPER ADMIN / EMPLOYEE / ERROR RECOVERY
      // ==========================================

      if (!shouldSwitchCompany) {

        return {
          loggedOut: true,
          switchedCompany: false,
          serverRevoked,
        };

      }


      // ==========================================
      // COMPANY ADMIN
      // ==========================================

      const remainingAccounts =
        await getSavedCompanyAccounts();

      // Accounts are returned in most recently
      // used order by companyAccountService.

      for (const account of remainingAccounts) {

        try {

          const result =
            await restoreCompanyAccount(
              account.companyId,
            );

          resetNavigation();

          return {
            loggedOut: true,
            switchedCompany: true,
            company: result.company,
            serverRevoked,
          };

        } catch {

          // Preserve the saved account if it
          // could not be validated or restored.
          // Do not revoke it because of a
          // temporary network failure.

          cleanupRequiredRef.current = true;

          await clearMainAuthStorage();

          await clearActiveCompany();

          clearAuthState();

          cleanupRequiredRef.current = false;

        }

      }

      // No remaining account could be restored.

      await clearActiveCompany();

      clearAuthState();

      return {
        loggedOut: true,
        switchedCompany: false,
        serverRevoked,
      };

    } catch (err) {

      clearAuthState();

      cleanupRequiredRef.current = true;

      setError(
        err?.message ||
          'Unable to complete logout',
      );

      throw new Error(
        err?.message || 'Unable to logout',
      );

    } finally {

      await finishOperation();

      setLogoutLoading(false);

      setLoading(false);

    }

  }, [
    beginOperation,
    finishOperation,
    restoreCompanyAccount,
    clearAuthState,
    resetNavigation,
  ]);


  // ==================================================
  // LOGOUT ALL SAVED COMPANY ACCOUNTS
  // ==================================================

  const logoutAllAccounts = useCallback(async () => {

    if (operationRef.current) {
      throw new Error(
        'Authentication is already in progress',
      );
    }

    setLogoutAllLoading(true);

    setAccountsError('');

    let failedRevocations = 0;

    const cleanupErrors = [];

    try {

      await beginOperation('logout_all');

      const currentAuth = authRef.current;

      const currentCompanyId =
        currentAuth?.profile?.role === 'company'
          ? currentAuth.company?.id
          : await getActiveCompanyId();

      setLoading(true);

      clearAuthState();

      resetNavigation();

      cleanupRequiredRef.current = true;

      let accounts = [];

      try {

        accounts =
          await getSavedCompanyAccounts();

      } catch {

        failedRevocations += 1;

      }

      // Capture inactive account sessions before
      // removing them from secure storage.

      const inactiveSessions = [];

      for (const account of accounts) {

        if (
          account.companyId === currentCompanyId
        ) {
          continue;
        }

        try {

          const savedSession =
            await getCompanySession(
              account.companyId,
            );

          if (savedSession) {

            inactiveSessions.push({
              userId: account.userId,
              session: savedSession,
            });

          } else {

            failedRevocations += 1;

          }

        } catch {

          failedRevocations += 1;

        }

      }

      // ==========================================
      // REMOVE SAVED COMPANY CREDENTIALS
      // ==========================================

      try {

        await clearAllCompanyAccounts();

      } catch (err) {

        cleanupErrors.push(
          err?.message ||
            'Unable to remove saved company accounts',
        );

      }

      // ==========================================
      // REVOKE AND CLEAR MAIN SESSION
      // ==========================================

      try {

        const serverRevoked =
          await revokeMainSession();

        if (!serverRevoked) {

          failedRevocations += 1;

        }

      } catch (err) {

        cleanupErrors.push(
          err?.message ||
            'Unable to clear the active session',
        );

      }

      // ==========================================
      // REVOKE INACTIVE SAVED SESSIONS
      // ==========================================

      // Use isolated clients so inactive accounts
      // are never restored into the main client.

      for (const account of inactiveSessions) {

        const revoked =
          await revokeSavedSession(
            account.session,
            account.userId,
          );

        if (!revoked) {

          failedRevocations += 1;

        }

      }

      // Remove temporary references.

      inactiveSessions.length = 0;

      // ==========================================
      // FINAL LOCAL STORAGE VERIFICATION
      // ==========================================

      try {

        await clearMainAuthStorage();

        const remainingAccounts =
          await getSavedCompanyAccounts();

        if (remainingAccounts.length > 0) {
          throw new Error(
            'Some saved company accounts could not be removed',
          );
        }

      } catch (err) {

        cleanupErrors.push(
          err?.message ||
            'Unable to verify local credential cleanup',
        );

      }

      if (cleanupErrors.length > 0) {

        throw new Error(
          'Unable to completely remove all local accounts. Please retry logout all.',
        );

      }

      cleanupRequiredRef.current = false;

      clearAuthState();

      resetNavigation();

      return {
        loggedOut: true,

        allAccountsCleared: true,

        failedRevocations,

        message:
          failedRevocations > 0
            ? 'All local accounts were removed, but some server sessions could not be revoked.'
            : 'All accounts logged out successfully.',
      };

    } catch (err) {

      clearAuthState();

      cleanupRequiredRef.current = true;

      setError(
        err?.message ||
          'Unable to logout all accounts',
      );

      throw new Error(
        err?.message ||
          'Unable to logout all accounts',
      );

    } finally {

      await finishOperation();

      setLogoutAllLoading(false);

      setLoading(false);

    }

  }, [
    beginOperation,
    finishOperation,
    clearAuthState,
    resetNavigation,
  ]);


  // ==================================================
  // AUTHENTICATION STATUS
  // ==================================================

  const role = profile?.role || null;

  const isAuthenticated = Boolean(
    session &&
    user &&
    profile &&
    session.user?.id === user.id,
  );

  const isSuperAdmin =
    isAuthenticated &&
    role === 'admin';

  const isCompanyAdmin =
    isAuthenticated &&
    role === 'company';

  const isEmployee =
    isAuthenticated &&
    role === 'employee';

  const authenticationBusy =
    loading ||
    loginLoading ||
    logoutLoading ||
    switchingCompany ||
    addingCompany ||
    logoutAllLoading;


  // ==================================================
  // CONTEXT VALUE
  // ==================================================

  const contextValue = {

    // ==========================================
    // AUTHENTICATION DATA
    // ==========================================

    session,
    user,
    profile,
    company,
    employee,

    role,


    // ==========================================
    // LOADING STATES
    // ==========================================

    loading,
    loginLoading,
    logoutLoading,

    authenticationBusy,

    error,


    // ==========================================
    // ROLE STATUS
    // ==========================================

    isAuthenticated,
    isSuperAdmin,
    isCompanyAdmin,
    isEmployee,


    // ==========================================
    // AUTHENTICATION FUNCTIONS
    // ==========================================

    login,
    logout,
    restoreSession,


    // ==========================================
    // SAVED COMPANY ACCOUNTS
    // ==========================================

    savedCompanies,

    activeCompanyId,

    accountsLoading,

    accountsError,

    savedCompanyCount:
      savedCompanies.length,


    // ==========================================
    // COMPANY ACCOUNT LOADING STATES
    // ==========================================

    switchingCompany,

    addingCompany,

    logoutAllLoading,


    // ==========================================
    // COMPANY ACCOUNT FUNCTIONS
    // ==========================================

    refreshSavedCompanies,

    addCompanyAccount,

    switchCompany,

    logoutAllAccounts,


    // ==========================================
    // NAVIGATION RESET
    // ==========================================

    navigationVersion,

  };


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