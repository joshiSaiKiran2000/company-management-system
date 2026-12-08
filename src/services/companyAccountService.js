import * as Keychain from 'react-native-keychain';


// ==================================================
// STORAGE CONSTANTS
// ==================================================

const REGISTRY_SERVICE =
  'app.company.accounts.registry.v1';

const ACCOUNT_SERVICE_PREFIX =
  'app.company.accounts.account.v1.';

const STORAGE_USERNAME = 'company_account';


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
// DEFAULT REGISTRY
// ==================================================

const createEmptyRegistry = () => ({
  activeCompanyId: null,
  companyIds: [],
});


// ==================================================
// VALIDATE COMPANY ID
// ==================================================

const validateCompanyId = companyId => {
  if (
    typeof companyId !== 'string' ||
    !companyId.trim()
  ) {
    throw new Error('Company ID is required.');
  }
};


// ==================================================
// GET ACCOUNT STORAGE KEY
// ==================================================

const getAccountService = companyId => {
  validateCompanyId(companyId);

  return `${ACCOUNT_SERVICE_PREFIX}${companyId}`;
};


// ==================================================
// READ SECURE STORAGE
// ==================================================

const readSecureData = async service => {
  const credentials =
    await Keychain.getGenericPassword({
      service,
    });

  if (!credentials) {
    return null;
  }

  try {
    return JSON.parse(credentials.password);
  } catch {
    throw new Error(
      'Unable to read saved account information.',
    );
  }
};


// ==================================================
// WRITE SECURE STORAGE
// ==================================================

const writeSecureData = async (service, data) => {
  const result = await Keychain.setGenericPassword(
    STORAGE_USERNAME,
    JSON.stringify(data),
    {
      service,
      accessible:
        Keychain.ACCESSIBLE.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
    },
  );

  if (!result) {
    throw new Error(
      'Unable to save account information securely.',
    );
  }
};


// ==================================================
// REMOVE SECURE STORAGE
// ==================================================

const removeSecureData = async service => {
  await Keychain.resetGenericPassword({
    service,
  });

  // Verify that the credentials were removed.

  const remaining =
    await Keychain.getGenericPassword({
      service,
    });

  if (remaining) {
    throw new Error(
      'Unable to remove saved account information.',
    );
  }
};


// ==================================================
// GET COMPANY REGISTRY
// ==================================================

const readRegistry = async () => {
  const registry = await readSecureData(
    REGISTRY_SERVICE,
  );

  if (!registry) {
    return createEmptyRegistry();
  }

  if (!Array.isArray(registry.companyIds)) {
    throw new Error(
      'Saved company registry is invalid.',
    );
  }

  return {
    activeCompanyId:
      registry.activeCompanyId || null,

    companyIds: [
      ...new Set(
        registry.companyIds.filter(
          id =>
            typeof id === 'string' &&
            id.trim(),
        ),
      ),
    ],
  };
};


// ==================================================
// SAVE COMPANY REGISTRY
// ==================================================

const writeRegistry = async registry => {
  await writeSecureData(
    REGISTRY_SERVICE,
    registry,
  );
};


// ==================================================
// VALIDATE AUTHENTICATION SESSION
// ==================================================

const normalizeSession = session => {
  if (
    !session ||
    typeof session.access_token !== 'string' ||
    !session.access_token ||
    typeof session.refresh_token !== 'string' ||
    !session.refresh_token
  ) {
    throw new Error(
      'A valid authentication session is required.',
    );
  }

  return {
    access_token: session.access_token,

    refresh_token: session.refresh_token,

    expires_at: session.expires_at ?? null,

    token_type: session.token_type || 'bearer',
  };
};


// ==================================================
// GET SAVED ACCOUNT - INTERNAL
// ==================================================

const readAccount = async companyId => {
  validateCompanyId(companyId);

  const account = await readSecureData(
    getAccountService(companyId),
  );

  if (!account) {
    return null;
  }

  if (account.companyId !== companyId) {
    throw new Error(
      'Saved company account is invalid.',
    );
  }

  return account;
};


// ==================================================
// REMOVE SESSION FROM DISPLAY DATA
// ==================================================

const getPublicAccount = account => {
  if (!account) {
    return null;
  }

  return {
    companyId: account.companyId,
    userId: account.userId,
    companyName: account.companyName,
    companyCode: account.companyCode,
    logoUrl: account.logoUrl,
    email: account.email,
    savedAt: account.savedAt,
    updatedAt: account.updatedAt,
    lastUsedAt: account.lastUsedAt,
  };
};


// ==================================================
// SAVE COMPANY ACCOUNT
// ==================================================

export const saveCompanyAccount = ({
  company,
  user,
  session,
}) =>
  runStorageOperation(async () => {
    if (!company?.id) {
      throw new Error(
        'Company information is required.',
      );
    }

    if (!user?.id) {
      throw new Error(
        'User information is required.',
      );
    }

    if (company.user_id !== user.id) {
      throw new Error(
        'Company account ownership is invalid.',
      );
    }

    if (
      session?.user?.id &&
      session.user.id !== user.id
    ) {
      throw new Error(
        'Authentication session does not match the user.',
      );
    }

    if (company.status !== 'active') {
      throw new Error(
        'This company account is inactive.',
      );
    }

    const validSession =
      normalizeSession(session);

    const registry = await readRegistry();

    const existingAccount =
      await readAccount(company.id);

    if (
      existingAccount &&
      existingAccount.userId !== user.id
    ) {
      throw new Error(
        'Saved account belongs to another user.',
      );
    }

    const currentTime =
      new Date().toISOString();

    const account = {
      companyId: company.id,

      userId: user.id,

      companyName: company.company_name,

      companyCode: company.company_code,

      logoUrl: company.logo_url || null,

      email: user.email || null,

      session: validSession,

      savedAt:
        existingAccount?.savedAt ||
        currentTime,

      updatedAt: currentTime,

      lastUsedAt:
        existingAccount?.lastUsedAt ||
        null,
    };

    // Register the account before saving credentials.
    // This allows interrupted writes to be cleaned up.

    if (
      !registry.companyIds.includes(company.id)
    ) {
      registry.companyIds.push(company.id);

      await writeRegistry(registry);
    }

    // Save this company's credentials separately.

    await writeSecureData(
      getAccountService(company.id),
      account,
    );

    return getPublicAccount(account);
  });


// ==================================================
// GET ALL SAVED COMPANY ACCOUNTS
// ==================================================

export const getSavedCompanyAccounts = () =>
  runStorageOperation(async () => {
    const registry = await readRegistry();

    const accounts = [];

    for (const companyId of registry.companyIds) {
      const account =
        await readAccount(companyId);

      if (account) {
        accounts.push({
          ...getPublicAccount(account),

          isActive:
            companyId ===
            registry.activeCompanyId,
        });
      }
    }

    // Active company first.
    // Remaining accounts ordered by recent usage.

    accounts.sort((first, second) => {
      if (first.isActive !== second.isActive) {
        return first.isActive ? -1 : 1;
      }

      const firstTime = new Date(
        first.lastUsedAt || first.savedAt,
      ).getTime();

      const secondTime = new Date(
        second.lastUsedAt || second.savedAt,
      ).getTime();

      return secondTime - firstTime;
    });

    return accounts;
  });


// ==================================================
// GET SINGLE COMPANY ACCOUNT
// ==================================================

export const getSavedCompanyAccount = companyId =>
  runStorageOperation(async () => {
    const registry = await readRegistry();

    if (
      !registry.companyIds.includes(companyId)
    ) {
      return null;
    }

    const account =
      await readAccount(companyId);

    if (!account) {
      return null;
    }

    return {
      ...getPublicAccount(account),

      isActive:
        registry.activeCompanyId === companyId,
    };
  });


// ==================================================
// GET SAVED COMPANY SESSION
// ==================================================

export const getCompanySession = companyId =>
  runStorageOperation(async () => {
    const registry = await readRegistry();

    if (
      !registry.companyIds.includes(companyId)
    ) {
      return null;
    }

    const account =
      await readAccount(companyId);

    if (!account) {
      return null;
    }

    return normalizeSession(account.session);
  });


// ==================================================
// UPDATE SAVED COMPANY SESSION
// ==================================================

export const updateCompanySession = (
  companyId,
  session,
) =>
  runStorageOperation(async () => {
    const registry = await readRegistry();

    if (
      !registry.companyIds.includes(companyId)
    ) {
      throw new Error(
        'Company account is not registered.',
      );
    }

    const account =
      await readAccount(companyId);

    if (!account) {
      throw new Error(
        'Saved company account was not found.',
      );
    }

    if (
      session?.user?.id &&
      session.user.id !== account.userId
    ) {
      throw new Error(
        'Authentication session does not match the saved account.',
      );
    }

    const updatedAccount = {
      ...account,

      session: normalizeSession(session),

      updatedAt: new Date().toISOString(),
    };

    await writeSecureData(
      getAccountService(companyId),
      updatedAccount,
    );

    return getPublicAccount(updatedAccount);
  });


// ==================================================
// SET ACTIVE COMPANY
// ==================================================

export const setActiveCompany = companyId =>
  runStorageOperation(async () => {
    validateCompanyId(companyId);

    const registry = await readRegistry();

    if (
      !registry.companyIds.includes(companyId)
    ) {
      throw new Error(
        'Company account is not registered.',
      );
    }

    const account =
      await readAccount(companyId);

    if (!account) {
      throw new Error(
        'Saved company account was not found.',
      );
    }

    const updatedAccount = {
      ...account,

      lastUsedAt: new Date().toISOString(),
    };

    await writeSecureData(
      getAccountService(companyId),
      updatedAccount,
    );

    registry.activeCompanyId = companyId;

    await writeRegistry(registry);

    return {
      ...getPublicAccount(updatedAccount),
      isActive: true,
    };
  });


// ==================================================
// GET ACTIVE COMPANY ID
// ==================================================

export const getActiveCompanyId = () =>
  runStorageOperation(async () => {
    const registry = await readRegistry();

    const companyId =
      registry.activeCompanyId;

    if (
      !companyId ||
      !registry.companyIds.includes(companyId)
    ) {
      return null;
    }

    const account =
      await readAccount(companyId);

    return account ? companyId : null;
  });


// ==================================================
// GET ACTIVE COMPANY ACCOUNT
// ==================================================

export const getActiveCompanyAccount = () =>
  runStorageOperation(async () => {
    const registry = await readRegistry();

    const companyId =
      registry.activeCompanyId;

    if (
      !companyId ||
      !registry.companyIds.includes(companyId)
    ) {
      return null;
    }

    const account =
      await readAccount(companyId);

    if (!account) {
      return null;
    }

    return {
      ...getPublicAccount(account),
      isActive: true,
    };
  });


// ==================================================
// CLEAR ACTIVE COMPANY
// ==================================================

export const clearActiveCompany = () =>
  runStorageOperation(async () => {
    const registry = await readRegistry();

    registry.activeCompanyId = null;

    await writeRegistry(registry);
  });


// ==================================================
// UPDATE SAVED COMPANY DETAILS
// ==================================================

export const updateSavedCompanyDetails = company =>
  runStorageOperation(async () => {
    if (!company?.id) {
      throw new Error(
        'Company information is required.',
      );
    }

    const registry = await readRegistry();

    if (
      !registry.companyIds.includes(company.id)
    ) {
      return null;
    }

    const account =
      await readAccount(company.id);

    if (!account) {
      return null;
    }

    if (company.user_id !== account.userId) {
      throw new Error(
        'Company account ownership is invalid.',
      );
    }

    const updatedAccount = {
      ...account,

      companyName: company.company_name,

      companyCode: company.company_code,

      logoUrl: company.logo_url || null,

      updatedAt: new Date().toISOString(),
    };

    await writeSecureData(
      getAccountService(company.id),
      updatedAccount,
    );

    return getPublicAccount(updatedAccount);
  });


// ==================================================
// REMOVE SINGLE COMPANY ACCOUNT
// ==================================================

export const removeCompanyAccount = companyId =>
  runStorageOperation(async () => {
    validateCompanyId(companyId);

    const registry = await readRegistry();

    // Remove the company's credentials first.

    await removeSecureData(
      getAccountService(companyId),
    );

    // Remove company ID from the registry.

    registry.companyIds =
      registry.companyIds.filter(
        id => id !== companyId,
      );

    // Clear active company if it was removed.

    if (
      registry.activeCompanyId === companyId
    ) {
      registry.activeCompanyId = null;
    }

    await writeRegistry(registry);

    return {
      remainingCompanyIds:
        registry.companyIds,

      activeCompanyId:
        registry.activeCompanyId,
    };
  });


// ==================================================
// GET NEXT SAVED COMPANY ACCOUNT
// ==================================================

export const getNextCompanyAccount = (
  excludedCompanyId = null,
) =>
  runStorageOperation(async () => {
    const registry = await readRegistry();

    const accounts = [];

    for (const companyId of registry.companyIds) {
      if (companyId === excludedCompanyId) {
        continue;
      }

      const account =
        await readAccount(companyId);

      if (account) {
        accounts.push(account);
      }
    }

    // Prefer the most recently used company.

    accounts.sort((first, second) => {
      const firstTime = new Date(
        first.lastUsedAt || first.savedAt,
      ).getTime();

      const secondTime = new Date(
        second.lastUsedAt || second.savedAt,
      ).getTime();

      return secondTime - firstTime;
    });

    if (accounts.length === 0) {
      return null;
    }

    return getPublicAccount(accounts[0]);
  });


// ==================================================
// GET SAVED COMPANY COUNT
// ==================================================

export const getSavedCompanyCount = async () => {
  const accounts =
    await getSavedCompanyAccounts();

  return accounts.length;
};


// ==================================================
// CHECK WHETHER COMPANY IS ALREADY SAVED
// ==================================================

export const isCompanyAccountSaved = async companyId => {
  const account =
    await getSavedCompanyAccount(companyId);

  return !!account;
};


// ==================================================
// CLEAR ALL SAVED COMPANY ACCOUNTS
// ==================================================

export const clearAllCompanyAccounts = () =>
  runStorageOperation(async () => {
    const registry = await readRegistry();

    const failedCompanyIds = [];

    // Disable the active company before clearing.

    registry.activeCompanyId = null;

    await writeRegistry(registry);

    // Attempt to remove every saved account.

    for (const companyId of registry.companyIds) {
      try {
        await removeSecureData(
          getAccountService(companyId),
        );
      } catch {
        failedCompanyIds.push(companyId);
      }
    }

    // Preserve failed IDs so cleanup can be retried.

    if (failedCompanyIds.length > 0) {
      await writeRegistry({
        activeCompanyId: null,
        companyIds: failedCompanyIds,
      });

      throw new Error(
        'Some saved accounts could not be removed. Please retry.',
      );
    }

    // Remove the company registry.

    await removeSecureData(
      REGISTRY_SERVICE,
    );

    return true;
  });