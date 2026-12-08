import 'react-native-url-polyfill/auto';

import {createClient} from '@supabase/supabase-js';

import {AppState} from 'react-native';

import {secureStorage} from '../services/secureStorage';


// ==================================================
// SUPABASE CONFIGURATION
// ==================================================

const SUPABASE_URL =
  'https://fppciehfaqgpcbxtctqh.supabase.co';

const SUPABASE_KEY =
  'sb_publishable_KtScPt25I2BP5xaG5WpClQ_h8a_YDHD';


// ==================================================
// AUTHENTICATION STORAGE KEY
// ==================================================

const SUPABASE_PROJECT_REF =
  new URL(SUPABASE_URL).hostname.split('.')[0];

export const AUTH_STORAGE_KEY =
  `sb-${SUPABASE_PROJECT_REF}-auth-token`;


// ==================================================
// MAIN SUPABASE CLIENT
// ==================================================

export const supabase = createClient(
  SUPABASE_URL,
  SUPABASE_KEY,
  {
    auth: {

      // Store authentication securely in Keychain.

      storage: secureStorage,

      // Explicit authentication storage key.

      storageKey: AUTH_STORAGE_KEY,

      // Automatically refresh expired access tokens.

      autoRefreshToken: true,

      // Restore authentication after application restart.

      persistSession: true,

      // Disable browser URL session detection.

      detectSessionInUrl: false,

    },
  },
);


// ==================================================
// AUTH SESSION TRANSITION STATE
// ==================================================

let authTransitionInProgress = false;

let refreshOperationQueue = Promise.resolve();


// ==================================================
// SYNCHRONIZE AUTOMATIC TOKEN REFRESH
// ==================================================

const syncAutoRefresh = () => {

  const operation = refreshOperationQueue
    .catch(() => {})
    .then(async () => {

      const shouldRefresh =
        !authTransitionInProgress &&
        AppState.currentState === 'active';

      if (shouldRefresh) {

        await supabase.auth.startAutoRefresh();

      } else {

        await supabase.auth.stopAutoRefresh();

      }

    });

  refreshOperationQueue = operation;

  return operation;

};


// ==================================================
// PAUSE AUTOMATIC TOKEN REFRESH
// ==================================================

export const pauseAuthAutoRefresh = async () => {

  authTransitionInProgress = true;

  await syncAutoRefresh();

};


// ==================================================
// RESUME AUTOMATIC TOKEN REFRESH
// ==================================================

export const resumeAuthAutoRefresh = async () => {

  authTransitionInProgress = false;

  await syncAutoRefresh();

};


// ==================================================
// CHECK AUTH TRANSITION STATUS
// ==================================================

export const isAuthTransitionInProgress = () => {

  return authTransitionInProgress;

};


// ==================================================
// TEMPORARY SUPABASE AUTH CLIENT
// ==================================================

export const createTemporarySupabaseClient = () => {

  return createClient(
    SUPABASE_URL,
    SUPABASE_KEY,
    {
      auth: {

        // Keep temporary authentication separate
        // from the main authentication client.

        storageKey: `${AUTH_STORAGE_KEY}-temporary`,

        // Do not persist temporary sessions.

        persistSession: false,

        // Do not automatically refresh temporary sessions.

        autoRefreshToken: false,

        // Disable browser URL session detection.

        detectSessionInUrl: false,

      },
    },
  );

};


// ==================================================
// AUTH SESSION LIFECYCLE
// ==================================================

AppState.addEventListener('change', () => {

  syncAutoRefresh().catch(() => {});

});


// ==================================================
// INITIALIZE AUTOMATIC TOKEN REFRESH
// ==================================================

syncAutoRefresh().catch(() => {});