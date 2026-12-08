import * as Keychain from 'react-native-keychain';

import AsyncStorage from '@react-native-async-storage/async-storage';


// ==================================================
// STORAGE CONSTANTS
// ==================================================

const SERVICE_PREFIX = 'app.supabase.auth.v1.';

const STORAGE_USERNAME = 'supabase_auth';


// ==================================================
// SERIALIZE STORAGE OPERATIONS
// ==================================================

let storageQueue = Promise.resolve();

const runStorageOperation = operation => {

  const result = storageQueue.then(operation);

  storageQueue = result.catch(() => {});

  return result;

};


// ==================================================
// GET SECURE STORAGE SERVICE
// ==================================================

const getService = key => {

  return `${SERVICE_PREFIX}${key}`;

};


// ==================================================
// WRITE SECURE VALUE
// ==================================================

const writeSecureValue = async (key, value) => {

  const result = await Keychain.setGenericPassword(
    STORAGE_USERNAME,
    value,
    {
      service: getService(key),

      accessible:
        Keychain.ACCESSIBLE.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
    },
  );

  if (!result) {

    throw new Error(
      'Unable to save authentication securely.',
    );

  }

};


// ==================================================
// REMOVE SECURE VALUE
// ==================================================

const removeSecureValue = async key => {

  // Remove legacy session first to prevent
  // accidental restoration after logout.

  await AsyncStorage.removeItem(key);

  await Keychain.resetGenericPassword({
    service: getService(key),
  });

  // Verify secure credentials were removed.

  const remaining =
    await Keychain.getGenericPassword({
      service: getService(key),
    });

  if (remaining) {

    throw new Error(
      'Unable to remove authentication session.',
    );

  }

};


// ==================================================
// GET STORAGE ITEM
// ==================================================

const getItem = key =>
  runStorageOperation(async () => {

    const credentials =
      await Keychain.getGenericPassword({
        service: getService(key),
      });

    // Return existing secure session.

    if (credentials) {

      await AsyncStorage.removeItem(key);

      return credentials.password;

    }

    // Check for an existing AsyncStorage session.

    const existingValue =
      await AsyncStorage.getItem(key);

    if (existingValue === null) {

      return null;

    }

    // Migrate existing session to Keychain.

    await writeSecureValue(
      key,
      existingValue,
    );

    // Remove old unencrypted session only
    // after secure storage succeeds.

    await AsyncStorage.removeItem(key);

    return existingValue;

  });


// ==================================================
// SET STORAGE ITEM
// ==================================================

const setItem = (key, value) =>
  runStorageOperation(async () => {

    await writeSecureValue(
      key,
      value,
    );

    // Remove any old AsyncStorage copy.

    await AsyncStorage.removeItem(key);

  });


// ==================================================
// REMOVE STORAGE ITEM
// ==================================================

const removeItem = key =>
  runStorageOperation(async () => {

    await removeSecureValue(key);

  });


// ==================================================
// CLEAR SUPABASE AUTHENTICATION STORAGE
// ==================================================

export const clearAuthStorage = storageKey =>
  runStorageOperation(async () => {

    if (
      typeof storageKey !== 'string' ||
      !storageKey.trim()
    ) {

      throw new Error(
        'A valid authentication storage key is required.',
      );

    }

    // Supabase authentication storage keys.

    const authKeys = [
      storageKey,
      `${storageKey}-code-verifier`,
      `${storageKey}-user`,
    ];

    const failedKeys = [];

    // Attempt to remove every authentication key,
    // even if an individual removal fails.

    for (const key of authKeys) {

      try {

        await removeSecureValue(key);

      } catch {

        failedKeys.push(key);

      }

    }

    // Do not report successful cleanup if any
    // authentication credentials could not be removed.

    if (failedKeys.length > 0) {

      throw new Error(
        'Unable to completely clear authentication storage. Please retry.',
      );

    }

    return true;

  });


// ==================================================
// CHECK AUTHENTICATION STORAGE
// ==================================================

export const hasStoredAuthSession = storageKey =>
  runStorageOperation(async () => {

    if (
      typeof storageKey !== 'string' ||
      !storageKey.trim()
    ) {

      throw new Error(
        'A valid authentication storage key is required.',
      );

    }

    const credentials =
      await Keychain.getGenericPassword({
        service: getService(storageKey),
      });

    if (credentials) {

      return true;

    }

    const legacySession =
      await AsyncStorage.getItem(storageKey);

    return legacySession !== null;

  });


// ==================================================
// WAIT FOR PENDING STORAGE OPERATIONS
// ==================================================

export const waitForAuthStorage = () => {

  return storageQueue;

};


// ==================================================
// EXPORT STORAGE ADAPTER
// ==================================================

export const secureStorage = {

  getItem,

  setItem,

  removeItem,

};