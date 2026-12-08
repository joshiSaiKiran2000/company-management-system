import React, {
  useState,
  useCallback,
  useRef,
} from 'react';

import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Image,
  ActivityIndicator,
  RefreshControl,
  StatusBar,
  Alert,
} from 'react-native';

import Icon from 'react-native-vector-icons/Feather';

import {SafeAreaView} from 'react-native-safe-area-context';

import {useFocusEffect} from '@react-navigation/native';

import {getCompanyProfile} from '../../services/companyService';

import {useAuth} from '../../context/AuthContext';

import SwitchCompanyModal from '../../components/SwitchCompanyModal';

import AddCompanyAccountModal from '../../components/AddCompanyAccountModal';


// ==================================================
// DEFAULT COLORS
// ==================================================

const DEFAULT_PRIMARY_COLOR = '#2563EB';

const DEFAULT_SECONDARY_COLOR = '#0F172A';

const WHITE = '#FFFFFF';


// ==================================================
// COLOR HELPERS
// ==================================================

const getValidColor = (color, fallback) => {
  return /^#[0-9A-Fa-f]{6}$/.test(color || '')
    ? color
    : fallback;
};


const getContrastColor = hex => {

  const rgb = hex
    .slice(1)
    .match(/.{2}/g)
    .map(value => parseInt(value, 16) / 255)
    .map(value =>
      value <= 0.04045
        ? value / 12.92
        : Math.pow(
            (value + 0.055) / 1.055,
            2.4,
          ),
    );

  const luminance =
    0.2126 * rgb[0] +
    0.7152 * rgb[1] +
    0.0722 * rgb[2];

  return luminance > 0.179
    ? '#000000'
    : '#FFFFFF';

};


// ==================================================
// BLEND TWO COLORS
// ==================================================

const blendColors = (first, second, amount) => {

  const ratio = Math.max(
    0,
    Math.min(1, amount),
  );

  const firstRGB = first
    .slice(1)
    .match(/.{2}/g)
    .map(value => parseInt(value, 16));

  const secondRGB = second
    .slice(1)
    .match(/.{2}/g)
    .map(value => parseInt(value, 16));

  const result = firstRGB.map(
    (value, index) =>
      Math.round(
        value +
          (secondRGB[index] - value) *
            ratio,
      )
        .toString(16)
        .padStart(2, '0'),
  );

  return `#${result.join('')}`;

};


// ==================================================
// CREATE COMPANY THEME
// ==================================================

const createTheme = company => {

  const primary = getValidColor(
    company?.primary_color,
    DEFAULT_PRIMARY_COLOR,
  );

  const secondary = getValidColor(
    company?.secondary_color,
    DEFAULT_SECONDARY_COLOR,
  );

  const text =
    getContrastColor(secondary) === WHITE
      ? secondary
      : blendColors(secondary, '#000000', 0.75);

  const accent =
    getContrastColor(primary) === WHITE
      ? primary
      : blendColors(primary, '#000000', 0.5);

  return {
    primary,
    secondary,

    white: WHITE,

    text,

    accent,

    primaryText: getContrastColor(primary),

    secondaryText: getContrastColor(secondary),

    background: blendColors(
      primary,
      WHITE,
      0.97,
    ),

    primaryLight: blendColors(
      primary,
      WHITE,
      0.92,
    ),

    secondaryLight: blendColors(
      secondary,
      WHITE,
      0.94,
    ),

    muted: blendColors(
      text,
      WHITE,
      0.36,
    ),

    border: blendColors(
      secondary,
      WHITE,
      0.88,
    ),

    divider: blendColors(
      secondary,
      WHITE,
      0.94,
    ),

    coverAccent: blendColors(
      secondary,
      primary,
      0.65,
    ),
  };

};


// ==================================================
// HELPER FUNCTIONS
// ==================================================

const getInitials = name => {

  return (name || 'Company')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map(word => word.charAt(0))
    .join('')
    .toUpperCase();

};


const formatDate = date => {

  if (!date) {
    return 'Not available';
  }

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) {
    return 'Not available';
  }

  return parsedDate.toLocaleDateString(
    'en-IN',
    {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
    },
  );

};


const formatDateTime = date => {

  if (!date) {
    return 'Not available';
  }

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) {
    return 'Not available';
  }

  return parsedDate.toLocaleString(
    'en-IN',
    {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    },
  );

};


// ==================================================
// COMPANY PROFILE SCREEN
// ==================================================

const ProfileScreen = () => {

  // ==================================================
  // AUTH CONTEXT
  // ==================================================

  const {
    user,

    company: authenticatedCompany,

    logout,

    logoutLoading,

    logoutAllAccounts,

    logoutAllLoading,

    savedCompanies = [],

    activeCompanyId,

    switchingCompany,

    addingCompany,

    authenticationBusy,
  } = useAuth();


  // ==================================================
  // LOCAL STATES
  // ==================================================

  const [company, setCompany] =
    useState(null);

  const [loading, setLoading] =
    useState(true);

  const [refreshing, setRefreshing] =
    useState(false);

  const [imageError, setImageError] =
    useState(false);

  const [error, setError] =
    useState('');

  const [activeModal, setActiveModal] =
    useState(null);


  // ==================================================
  // REFERENCES
  // ==================================================

  const requestIdRef = useRef(0);

  const focusedRef = useRef(false);

  const logoutInProgressRef = useRef(false);


  // ==================================================
  // CURRENT COMPANY
  // ==================================================

  const currentCompanyId =
    authenticatedCompany?.id;

  const currentCompany =
    company?.id === currentCompanyId
      ? company
      : null;


  // ==================================================
  // DYNAMIC THEME
  // ==================================================

  const theme = createTheme(
    currentCompany || authenticatedCompany,
  );


  // ==================================================
  // ACCOUNT STATUS
  // ==================================================

  const isActive =
    currentCompany?.status === 'active';

  const isBusy = Boolean(
    authenticationBusy ||
      logoutLoading ||
      logoutAllLoading ||
      switchingCompany ||
      addingCompany,
  );


  // ==================================================
  // SAVED COMPANY ACCOUNTS
  // ==================================================

  const savedCompanyCount =
    savedCompanies.length;

  const otherCompanyCount =
    savedCompanies.filter(
      account =>
        account.companyId !==
        (activeCompanyId || currentCompanyId),
    ).length;


  // ==================================================
  // FETCH COMPANY PROFILE
  // ==================================================

  const fetchProfile = useCallback(async () => {

    const requestId =
      ++requestIdRef.current;

    setError('');

    try {

      if (!currentCompanyId) {

        throw new Error(
          'Active company account not found.',
        );

      }

      const data =
        await getCompanyProfile();

      // Ignore outdated requests.

      if (
        !focusedRef.current ||
        requestId !== requestIdRef.current
      ) {
        return;
      }

      // Verify that the profile belongs to
      // the currently authenticated company.

      if (
        !data ||
        data.id !== currentCompanyId
      ) {

        throw new Error(
          'Company profile does not match the active account.',
        );

      }

      setCompany(data);

      setImageError(false);

    } catch (err) {

      if (
        focusedRef.current &&
        requestId === requestIdRef.current
      ) {

        setError(
          err?.message ||
            'Unable to load company profile.',
        );

      }

    } finally {

      if (
        focusedRef.current &&
        requestId === requestIdRef.current
      ) {

        setLoading(false);

        setRefreshing(false);

      }

    }

  }, [currentCompanyId]);


  // ==================================================
  // REFRESH ON SCREEN FOCUS
  // ==================================================

  useFocusEffect(
    useCallback(() => {

      focusedRef.current = true;

      setLoading(true);

      setError('');

      fetchProfile();

      return () => {

        focusedRef.current = false;

        requestIdRef.current += 1;

      };

    }, [fetchProfile]),
  );


  // ==================================================
  // PULL TO REFRESH
  // ==================================================

  const handleRefresh = () => {

    if (
      isBusy ||
      refreshing ||
      loading
    ) {
      return;
    }

    setRefreshing(true);

    fetchProfile();

  };


  // ==================================================
  // RETRY PROFILE
  // ==================================================

  const handleRetry = () => {

    if (isBusy) {
      return;
    }

    setLoading(true);

    fetchProfile();

  };


  // ==================================================
  // OPEN SWITCH COMPANY MODAL
  // ==================================================

  const handleSwitchCompany = () => {

    if (
      isBusy ||
      logoutInProgressRef.current
    ) {
      return;
    }

    setActiveModal('switch');

  };


  // ==================================================
  // CLOSE MODALS
  // ==================================================

  const handleCloseModal = () => {

    setActiveModal(null);

  };


  // ==================================================
  // OPEN ADD COMPANY MODAL
  // ==================================================

  const handleAddCompany = () => {

    if (isBusy) {
      return;
    }

    setActiveModal('add');

  };


  // ==================================================
  // RETURN TO SAVED COMPANIES
  // ==================================================

  const handleBackToSavedCompanies = () => {

    if (isBusy) {
      return;
    }

    setActiveModal('switch');

  };


  // ==================================================
  // LOGOUT CURRENT COMPANY
  // ==================================================

  const performLogout = async () => {

    if (
      isBusy ||
      logoutInProgressRef.current
    ) {
      return;
    }

    logoutInProgressRef.current = true;

    setActiveModal(null);

    try {

      const result =
        await logout();

      if (
        result?.serverRevoked === false ||
        result?.failedRevocations > 0
      ) {

        Alert.alert(
          'Logout Notice',
          'The account was removed from this device, but its remote session could not be revoked.',
        );

      }

    } catch (err) {

      Alert.alert(
        'Logout Failed',
        err?.message ||
          'Unable to logout. Please try again.',
      );

    } finally {

      logoutInProgressRef.current = false;

    }

  };


  // ==================================================
  // CONFIRM CURRENT COMPANY LOGOUT
  // ==================================================

  const handleLogout = () => {

    if (
      isBusy ||
      logoutInProgressRef.current
    ) {
      return;
    }

    const companyName =
      currentCompany?.company_name ||
      authenticatedCompany?.company_name ||
      'your current company';

    const message =
      otherCompanyCount > 0
        ? `Are you sure you want to logout from ${companyName}?\n\nThis account will be removed and another valid saved company will be activated automatically.`
        : `Are you sure you want to logout from ${companyName}?\n\nYou will be returned to the login screen if no other valid account is available.`;

    Alert.alert(
      'Logout Current Company',
      message,
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Logout',
          style: 'destructive',
          onPress: performLogout,
        },
      ],
      {
        cancelable: true,
      },
    );

  };


  // ==================================================
  // LOGOUT ALL ACCOUNTS
  // ==================================================

  const performLogoutAll = async () => {

    if (
      isBusy ||
      logoutInProgressRef.current
    ) {
      return;
    }

    logoutInProgressRef.current = true;

    setActiveModal(null);

    try {

      const result =
        await logoutAllAccounts();

      if (result?.failedRevocations > 0) {

        Alert.alert(
          'Logout Notice',
          'All saved accounts were removed from this device, but some remote sessions could not be revoked.',
        );

      }

    } catch (err) {

      Alert.alert(
        'Logout Failed',
        err?.message ||
          'Unable to logout all accounts.',
      );

    } finally {

      logoutInProgressRef.current = false;

    }

  };


  // ==================================================
  // CONFIRM LOGOUT ALL ACCOUNTS
  // ==================================================

  const handleLogoutAll = () => {

    if (
      isBusy ||
      logoutInProgressRef.current
    ) {
      return;
    }

    Alert.alert(
      'Logout All Accounts',
      'Are you sure you want to logout from all company accounts?\n\nAll saved company sessions on this device will be removed. You will need to login again.',
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Logout All',
          style: 'destructive',
          onPress: performLogoutAll,
        },
      ],
      {
        cancelable: true,
      },
    );

  };


  // ==================================================
  // RENDER LOGOUT BUTTONS
  // ==================================================

  const renderLogoutActions = () => (

    <View style={styles.logoutContainer}>

      <ActionButton
        title="Logout current company"
        icon="log-out"
        backgroundColor={theme.white}
        textColor={theme.accent}
        borderColor={theme.primary}
        onPress={handleLogout}
        disabled={isBusy}
        loading={logoutLoading}
      />

      <ActionButton
        title="Logout all accounts"
        icon="power"
        backgroundColor={theme.secondary}
        textColor={theme.secondaryText}
        borderColor={theme.secondary}
        onPress={handleLogoutAll}
        disabled={isBusy}
        loading={logoutAllLoading}
      />

    </View>

  );


  // ==================================================
  // RENDER SWITCH COMPANY BUTTON
  // ==================================================

  const renderSwitchCompany = () => (

    <TouchableOpacity
      style={[
        styles.switchButton,
        {
          backgroundColor: theme.primary,
        },
        isBusy && styles.disabledButton,
      ]}
      activeOpacity={0.85}
      onPress={handleSwitchCompany}
      disabled={isBusy}
      accessibilityRole="button"
      accessibilityLabel="Switch company">

      <View
        style={[
          styles.switchIcon,
          {
            backgroundColor:
              theme.primaryText + '20',
          },
        ]}>

        <Icon
          name="repeat"
          size={21}
          color={theme.primaryText}
        />

      </View>

      <View style={styles.switchContent}>

        <Text
          style={[
            styles.switchTitle,
            {
              color: theme.primaryText,
            },
          ]}>

          Switch Company

        </Text>

        <Text
          style={[
            styles.switchSubtitle,
            {
              color: theme.primaryText,
            },
          ]}>

          {savedCompanyCount} saved company{' '}

          {savedCompanyCount === 1
            ? 'account'
            : 'accounts'}

        </Text>

      </View>

      {switchingCompany ? (

        <ActivityIndicator
          size="small"
          color={theme.primaryText}
        />

      ) : (

        <Icon
          name="chevron-right"
          size={21}
          color={theme.primaryText}
        />

      )}

    </TouchableOpacity>

  );


  // ==================================================
  // RENDER SCREEN
  // ==================================================

  return (

    <SafeAreaView
      style={[
        styles.container,
        {
          backgroundColor: theme.background,
        },
      ]}
      edges={['top', 'left', 'right']}>

      <StatusBar
        barStyle="dark-content"
        backgroundColor={theme.background}
      />


      {/* ============================================ */}
      {/* SCREEN HEADER */}
      {/* ============================================ */}

      <View style={styles.header}>

        <View style={styles.headerContent}>

          <Text
            style={[
              styles.headerTitle,
              {
                color: theme.text,
              },
            ]}>

            My Profile

          </Text>

          <Text
            style={[
              styles.headerSubtitle,
              {
                color: theme.muted,
              },
            ]}>

            Manage your company workspace

          </Text>

        </View>

        <TouchableOpacity
          style={[
            styles.refreshButton,
            {
              backgroundColor: theme.white,
              borderColor: theme.border,
            },
          ]}
          onPress={handleRefresh}
          disabled={
            isBusy ||
            loading ||
            refreshing
          }
          activeOpacity={0.7}
          accessibilityRole="button"
          accessibilityLabel="Refresh profile">

          {refreshing ? (

            <ActivityIndicator
              size="small"
              color={theme.accent}
            />

          ) : (

            <Icon
              name="refresh-cw"
              size={19}
              color={theme.accent}
            />

          )}

        </TouchableOpacity>

      </View>


      {/* ============================================ */}
      {/* LOADING STATE */}
      {/* ============================================ */}

      {loading ? (

        <View style={styles.centerContainer}>

          <View
            style={[
              styles.stateIcon,
              {
                backgroundColor:
                  theme.primaryLight,
              },
            ]}>

            <ActivityIndicator
              size="large"
              color={theme.accent}
            />

          </View>

          <Text
            style={[
              styles.stateTitle,
              {
                color: theme.text,
              },
            ]}>

            Loading profile

          </Text>

          <Text
            style={[
              styles.stateDescription,
              {
                color: theme.muted,
              },
            ]}>

            Getting your company information...

          </Text>

        </View>

      ) : error || !currentCompany ? (


        /* ========================================== */
        /* ERROR STATE */
        /* ========================================== */

        <ScrollView
          contentContainerStyle={
            styles.errorScrollContent
          }
          showsVerticalScrollIndicator={false}>

          <View style={styles.errorContainer}>

            <View
              style={[
                styles.stateIcon,
                {
                  backgroundColor:
                    theme.primaryLight,
                },
              ]}>

              <Icon
                name="alert-circle"
                size={32}
                color={theme.accent}
              />

            </View>

            <Text
              style={[
                styles.stateTitle,
                {
                  color: theme.text,
                },
              ]}>

              Unable to load profile

            </Text>

            <Text
              style={[
                styles.stateDescription,
                {
                  color: theme.muted,
                },
              ]}>

              {error ||
                'Company profile not found.'}

            </Text>

            <TouchableOpacity
              style={[
                styles.retryButton,
                {
                  backgroundColor:
                    theme.primary,
                },
              ]}
              onPress={handleRetry}
              disabled={isBusy}
              activeOpacity={0.8}>

              <Icon
                name="refresh-cw"
                size={17}
                color={theme.primaryText}
              />

              <Text
                style={[
                  styles.retryButtonText,
                  {
                    color:
                      theme.primaryText,
                  },
                ]}>

                Try again

              </Text>

            </TouchableOpacity>

          </View>

          {renderSwitchCompany()}

          {renderLogoutActions()}

        </ScrollView>

      ) : (


        /* ========================================== */
        /* PROFILE CONTENT */
        /* ========================================== */

        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={
            styles.scrollContent
          }
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={handleRefresh}
              colors={[theme.primary]}
              tintColor={theme.primary}
              enabled={!isBusy}
            />
          }>


          {/* ======================================== */}
          {/* PREMIUM COMPANY PROFILE CARD */}
          {/* ======================================== */}

          <View
            style={[
              styles.profileCard,
              {
                backgroundColor: theme.white,
                borderColor: theme.border,
              },
            ]}>


            {/* ====================================== */}
            {/* COMPANY COVER */}
            {/* ====================================== */}

            <View
              style={[
                styles.profileCover,
                {
                  backgroundColor:
                    theme.primary,
                },
              ]}>


              {/* TWO-TONE DECORATIVE COVER */}

              <View
                pointerEvents="none"
                style={[
                  styles.coverShape,
                  {
                    backgroundColor:
                      theme.coverAccent,
                  },
                ]}
              />


              {/* DECORATIVE CIRCLES */}

              {[90, 140, 190, 240].map(
                (size, index) => (

                  <View
                    key={size}
                    pointerEvents="none"
                    style={[
                      styles.coverCircle,
                      {
                        width: size,
                        height: size,
                        borderRadius: size / 2,
                        top: -(size / 2) + 10,
                        right: -(size / 2) + 20,
                        borderColor:
                          theme.secondaryText +
                          '25',
                      },
                    ]}
                  />

                ),
              )}


              {/* COVER CONTENT */}

              <View style={styles.coverTopRow}>

                <View style={styles.workspaceLabel}>

                  <Icon
                    name="briefcase"
                    size={13}
                    color={theme.secondaryText}
                  />

                  <Text
                    style={[
                      styles.coverLabel,
                      {
                        color:
                          theme.secondaryText,
                      },
                    ]}>

                    COMPANY WORKSPACE

                  </Text>

                </View>


                {/* ACCOUNT STATUS */}

                <View
                  style={[
                    styles.statusBadge,
                    {
                      backgroundColor:
                        theme.secondaryText +
                        '20',
                    },
                  ]}>

                  <View
                    style={[
                      styles.statusDot,
                      {
                        backgroundColor:
                          theme.secondaryText,
                        opacity: isActive
                          ? 1
                          : 0.5,
                      },
                    ]}
                  />

                  <Text
                    style={[
                      styles.statusText,
                      {
                        color:
                          theme.secondaryText,
                      },
                    ]}>

                    {isActive
                      ? 'Active'
                      : 'Inactive'}

                  </Text>

                </View>

              </View>

            </View>


            {/* ====================================== */}
            {/* OVERLAPPING COMPANY LOGO */}
            {/* ====================================== */}

            <View style={styles.logoPosition}>

              <View
                style={[
                  styles.logoOuter,
                  {
                    backgroundColor:
                      theme.white,
                  },
                ]}>

                <View
                  style={[
                    styles.logoInner,
                    {
                      backgroundColor:
                        theme.primaryLight,
                    },
                  ]}>

                  {currentCompany.logo_url &&
                  !imageError ? (

                    <Image
                      source={{
                        uri: currentCompany.logo_url,
                      }}
                      style={styles.logoImage}
                      resizeMode="contain"
                      onError={() =>
                        setImageError(true)
                      }
                    />

                  ) : (

                    <Text
                      style={[
                        styles.companyInitials,
                        {
                          color: theme.accent,
                        },
                      ]}>

                      {getInitials(
                        currentCompany.company_name,
                      )}

                    </Text>

                  )}

                </View>

              </View>

            </View>


            {/* ====================================== */}
            {/* COMPANY IDENTITY */}
            {/* ====================================== */}

            <View style={styles.identityContainer}>

              <Text
                style={[
                  styles.companyName,
                  {
                    color: theme.text,
                  },
                ]}>

                {currentCompany.company_name}

              </Text>

              <Text
                style={[
                  styles.companyCode,
                  {
                    color: theme.muted,
                  },
                ]}>

                {currentCompany.company_code}

              </Text>


              {/* COMPANY ADMIN ROLE */}

              <View
                style={[
                  styles.roleBadge,
                  {
                    backgroundColor:
                      theme.primaryLight,
                  },
                ]}>

                <Icon
                  name="shield"
                  size={13}
                  color={theme.accent}
                />

                <Text
                  style={[
                    styles.roleText,
                    {
                      color: theme.accent,
                    },
                  ]}>

                  Company Administrator

                </Text>

              </View>

            </View>


            {/* ====================================== */}
            {/* SWITCH COMPANY BUTTON */}
            {/* ====================================== */}

            <View style={styles.profileCardBottom}>

              {renderSwitchCompany()}

            </View>

          </View>


          {/* ======================================== */}
          {/* COMPANY INFORMATION */}
          {/* ======================================== */}

          <SectionHeading
            title="Company information"
            theme={theme}
          />

          <View
            style={[
              styles.informationCard,
              {
                backgroundColor: theme.white,
                borderColor: theme.border,
              },
            ]}>

            <InformationRow
              icon="briefcase"
              label="Company name"
              value={
                currentCompany.company_name
              }
              theme={theme}
            />

            <InformationRow
              icon="hash"
              label="Company ID"
              value={
                currentCompany.company_code
              }
              theme={theme}
            />

            <InformationRow
              icon="phone"
              label="Phone number"
              value={
                currentCompany.phone_number
              }
              theme={theme}
            />

            <InformationRow
              icon="map-pin"
              label="Office address"
              value={
                currentCompany.address
              }
              theme={theme}
            />

            <InformationRow
              icon="calendar"
              label="Registered on"
              value={formatDate(
                currentCompany.created_at,
              )}
              theme={theme}
              last
            />

          </View>


          {/* ======================================== */}
          {/* COMPANY BRANDING */}
          {/* ======================================== */}

          <SectionHeading
            title="Company branding"
            theme={theme}
          />

          <View
            style={[
              styles.brandingCard,
              {
                backgroundColor: theme.white,
                borderColor: theme.border,
              },
            ]}>

            <View style={styles.brandingColors}>

              <ColorItem
                title="Primary color"
                color={theme.primary}
                theme={theme}
              />

              <View
                style={[
                  styles.brandingVerticalDivider,
                  {
                    backgroundColor:
                      theme.divider,
                  },
                ]}
              />

              <ColorItem
                title="Secondary color"
                color={theme.secondary}
                theme={theme}
              />

            </View>

            <View
              style={[
                styles.brandingDivider,
                {
                  backgroundColor:
                    theme.divider,
                },
              ]}
            />

            <View style={styles.brandingFooter}>

              <Icon
                name="lock"
                size={14}
                color={theme.accent}
              />

              <Text
                style={[
                  styles.brandingFooterText,
                  {
                    color: theme.muted,
                  },
                ]}>

                Branding managed by Super Admin

              </Text>

            </View>

          </View>


          {/* ======================================== */}
          {/* ACCOUNT AND SECURITY */}
          {/* ======================================== */}

          <SectionHeading
            title="Account & security"
            theme={theme}
          />

          <View
            style={[
              styles.informationCard,
              {
                backgroundColor: theme.white,
                borderColor: theme.border,
              },
            ]}>

            <InformationRow
              icon="mail"
              label="Email address"
              value={user?.email}
              theme={theme}
            />

            <InformationRow
              icon="clock"
              label="Last login"
              value={formatDateTime(
                user?.last_sign_in_at,
              )}
              theme={theme}
            />

            <InformationRow
              icon="shield"
              label="Saved sessions"
              value={
                `${savedCompanyCount} company ${
                  savedCompanyCount === 1
                    ? 'account'
                    : 'accounts'
                }`
              }
              theme={theme}
              last
            />

          </View>


          {/* ======================================== */}
          {/* LOGOUT ACTIONS */}
          {/* ======================================== */}

          {renderLogoutActions()}


          {/* ======================================== */}
          {/* SECURITY FOOTER */}
          {/* ======================================== */}

          <View style={styles.securityFooter}>

            <Icon
              name="shield"
              size={14}
              color={theme.muted}
            />

            <Text
              style={[
                styles.securityFooterText,
                {
                  color: theme.muted,
                },
              ]}>

              Secure company workspace

            </Text>

          </View>

        </ScrollView>

      )}


      {/* ============================================ */}
      {/* SWITCH COMPANY MODAL */}
      {/* ============================================ */}

      <SwitchCompanyModal
        visible={activeModal === 'switch'}
        onClose={handleCloseModal}
        onAddCompany={handleAddCompany}
      />


      {/* ============================================ */}
      {/* ADD COMPANY ACCOUNT MODAL */}
      {/* ============================================ */}

      <AddCompanyAccountModal
        visible={activeModal === 'add'}
        onClose={handleCloseModal}
        onBack={handleBackToSavedCompanies}
      />

    </SafeAreaView>

  );

};


// ==================================================
// SECTION HEADING COMPONENT
// ==================================================

const SectionHeading = ({
  title,
  theme,
}) => (

  <View style={styles.sectionHeading}>

    <Text
      style={[
        styles.sectionTitle,
        {
          color: theme.text,
        },
      ]}>

      {title}

    </Text>

  </View>

);


// ==================================================
// INFORMATION ROW COMPONENT
// ==================================================

const InformationRow = ({
  icon,
  label,
  value,
  theme,
  last = false,
}) => (

  <View>

    <View style={styles.informationRow}>

      <View
        style={[
          styles.informationIcon,
          {
            backgroundColor:
              theme.primaryLight,
          },
        ]}>

        <Icon
          name={icon}
          size={18}
          color={theme.accent}
        />

      </View>

      <View style={styles.informationContent}>

        <Text
          style={[
            styles.informationLabel,
            {
              color: theme.muted,
            },
          ]}>

          {label}

        </Text>

        <Text
          style={[
            styles.informationValue,
            {
              color: theme.text,
            },
          ]}
          selectable>

          {value || 'Not available'}

        </Text>

      </View>

    </View>

    {!last && (

      <View
        style={[
          styles.informationDivider,
          {
            backgroundColor:
              theme.divider,
          },
        ]}
      />

    )}

  </View>

);


// ==================================================
// COLOR ITEM COMPONENT
// ==================================================

const ColorItem = ({
  title,
  color,
  theme,
}) => (

  <View style={styles.colorItem}>

    <View
      style={[
        styles.colorSwatch,
        {
          backgroundColor: color,
          borderColor: theme.border,
        },
      ]}
    />

    <View style={styles.colorContent}>

      <Text
        style={[
          styles.colorTitle,
          {
            color: theme.text,
          },
        ]}>

        {title}

      </Text>

      <Text
        style={[
          styles.colorValue,
          {
            color: theme.muted,
          },
        ]}
        selectable>

        {color.toUpperCase()}

      </Text>

    </View>

  </View>

);


// ==================================================
// ACTION BUTTON COMPONENT
// ==================================================

const ActionButton = ({
  title,
  icon,
  backgroundColor,
  textColor,
  borderColor,
  onPress,
  disabled = false,
  loading = false,
}) => (

  <TouchableOpacity
    style={[
      styles.actionButton,
      {
        backgroundColor,
        borderColor,
      },
      disabled &&
        !loading &&
        styles.disabledButton,
    ]}
    activeOpacity={0.8}
    onPress={onPress}
    disabled={disabled || loading}
    accessibilityRole="button"
    accessibilityLabel={title}>

    {loading ? (

      <ActivityIndicator
        size="small"
        color={textColor}
      />

    ) : (

      <Icon
        name={icon}
        size={19}
        color={textColor}
      />

    )}

    <Text
      style={[
        styles.actionButtonText,
        {
          color: textColor,
        },
      ]}>

      {loading
        ? 'Please wait...'
        : title}

    </Text>

  </TouchableOpacity>

);


// ==================================================
// STYLES
// ==================================================

const styles = StyleSheet.create({

  // ==================================================
  // MAIN CONTAINER
  // ==================================================

  container: {
    flex: 1,
  },

  scrollView: {
    flex: 1,
  },

  scrollContent: {
    paddingHorizontal: 18,
    paddingBottom: 24,
  },


  // ==================================================
  // HEADER
  // ==================================================

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 20,
  },

  headerContent: {
    flex: 1,
  },

  headerTitle: {
    fontSize: 28,
    fontWeight: '800',
    letterSpacing: -0.8,
  },

  headerSubtitle: {
    fontSize: 12,
    marginTop: 5,
    lineHeight: 18,
  },

  refreshButton: {
    width: 43,
    height: 43,
    borderRadius: 13,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 12,
  },


  // ==================================================
  // PROFILE CARD
  // ==================================================

  profileCard: {
    borderWidth: 1,
    borderRadius: 22,
    overflow: 'hidden',
    marginBottom: 25,
  },


  // ==================================================
  // PREMIUM COVER
  // ==================================================

  profileCover: {
    height: 116,
    position: 'relative',
    overflow: 'hidden',
  },

  coverShape: {
    position: 'absolute',
    width: 280,
    height: 240,
    borderRadius: 120,
    right: -75,
    top: -115,
    transform: [
      {
        rotate: '-20deg',
      },
    ],
  },

  coverCircle: {
    position: 'absolute',
    borderWidth: 1,
  },

  coverTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 17,
  },

  workspaceLabel: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 8,
  },

  coverLabel: {
    flexShrink: 1,
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 1.1,
    marginLeft: 6,
  },


  // ==================================================
  // STATUS BADGE
  // ==================================================

  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },

  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginRight: 5,
  },

  statusText: {
    fontSize: 10,
    fontWeight: '600',
  },


  // ==================================================
  // OVERLAPPING LOGO
  // ==================================================

  logoPosition: {
    alignItems: 'center',
    marginTop: -43,
  },

  logoOuter: {
    width: 88,
    height: 88,
    borderRadius: 25,
    padding: 5,
  },

  logoInner: {
    flex: 1,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },

  logoImage: {
    width: '100%',
    height: '100%',
  },

  companyInitials: {
    fontSize: 29,
    fontWeight: '800',
    letterSpacing: -0.8,
  },


  // ==================================================
  // COMPANY IDENTITY
  // ==================================================

  identityContainer: {
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingTop: 9,
    paddingBottom: 19,
  },

  companyName: {
    fontSize: 23,
    fontWeight: '800',
    letterSpacing: -0.5,
    textAlign: 'center',
  },

  companyCode: {
    fontSize: 12,
    fontWeight: '500',
    letterSpacing: 0.6,
    marginTop: 5,
  },

  roleBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 7,
    marginTop: 11,
  },

  roleText: {
    fontSize: 11,
    fontWeight: '600',
    marginLeft: 6,
  },

  profileCardBottom: {
    paddingHorizontal: 14,
    paddingBottom: 14,
  },


  // ==================================================
  // SWITCH COMPANY BUTTON
  // ==================================================

  switchButton: {
    minHeight: 68,
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 13,
    paddingVertical: 12,
  },

  switchIcon: {
    width: 39,
    height: 39,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 11,
  },

  switchContent: {
    flex: 1,
    marginRight: 8,
  },

  switchTitle: {
    fontSize: 14,
    fontWeight: '700',
  },

  switchSubtitle: {
    fontSize: 11,
    fontWeight: '400',
    opacity: 0.85,
    marginTop: 4,
  },


  // ==================================================
  // SECTION HEADINGS
  // ==================================================

  sectionHeading: {
    paddingHorizontal: 2,
    marginBottom: 11,
  },

  sectionTitle: {
    fontSize: 17,
    fontWeight: '700',
    letterSpacing: -0.3,
  },


  // ==================================================
  // INFORMATION CARDS
  // ==================================================

  informationCard: {
    borderWidth: 1,
    borderRadius: 17,
    paddingHorizontal: 14,
    paddingVertical: 3,
    marginBottom: 23,
  },

  informationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 13,
  },

  informationIcon: {
    width: 39,
    height: 39,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },

  informationContent: {
    flex: 1,
    minWidth: 0,
  },

  informationLabel: {
    fontSize: 11,
    fontWeight: '400',
    marginBottom: 4,
  },

  informationValue: {
    fontSize: 14,
    fontWeight: '600',
    lineHeight: 21,
  },

  informationDivider: {
    height: 1,
    marginLeft: 51,
  },


  // ==================================================
  // BRANDING CARD
  // ==================================================

  brandingCard: {
    borderWidth: 1,
    borderRadius: 17,
    padding: 14,
    marginBottom: 23,
  },

  brandingColors: {
    flexDirection: 'row',
    alignItems: 'center',
  },

  colorItem: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
  },

  colorSwatch: {
    width: 36,
    height: 40,
    borderRadius: 9,
    borderWidth: 1,
    marginRight: 8,
  },

  colorContent: {
    flex: 1,
    minWidth: 0,
  },

  colorTitle: {
    fontSize: 11,
    fontWeight: '600',
    lineHeight: 16,
  },

  colorValue: {
    fontSize: 10,
    fontWeight: '500',
    marginTop: 4,
  },

  brandingVerticalDivider: {
    width: 1,
    height: 36,
    marginHorizontal: 10,
  },

  brandingDivider: {
    height: 1,
    marginVertical: 15,
  },

  brandingFooter: {
    flexDirection: 'row',
    alignItems: 'center',
  },

  brandingFooterText: {
    flex: 1,
    fontSize: 11,
    lineHeight: 17,
    marginLeft: 8,
  },


  // ==================================================
  // LOGOUT BUTTONS
  // ==================================================

  logoutContainer: {
    marginTop: 1,
    gap: 11,
  },

  actionButton: {
    minHeight: 53,
    borderRadius: 13,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 15,
    paddingVertical: 13,
  },

  actionButtonText: {
    fontSize: 14,
    fontWeight: '700',
    marginLeft: 9,
    flexShrink: 1,
    textAlign: 'center',
  },

  disabledButton: {
    opacity: 0.55,
  },


  // ==================================================
  // SECURITY FOOTER
  // ==================================================

  securityFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 23,
    paddingBottom: 8,
  },

  securityFooterText: {
    fontSize: 11,
    fontWeight: '400',
    marginLeft: 6,
  },


  // ==================================================
  // LOADING AND ERROR STATES
  // ==================================================

  centerContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 30,
  },

  stateIcon: {
    width: 76,
    height: 76,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 19,
  },

  stateTitle: {
    fontSize: 19,
    fontWeight: '700',
    textAlign: 'center',
  },

  stateDescription: {
    fontSize: 13,
    lineHeight: 20,
    marginTop: 8,
    textAlign: 'center',
  },

  errorScrollContent: {
    flexGrow: 1,
    paddingHorizontal: 18,
    paddingBottom: 24,
  },

  errorContainer: {
    alignItems: 'center',
    paddingVertical: 35,
    paddingHorizontal: 15,
    marginBottom: 15,
  },

  retryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    paddingHorizontal: 22,
    paddingVertical: 13,
    marginTop: 20,
  },

  retryButtonText: {
    fontSize: 13,
    fontWeight: '700',
    marginLeft: 8,
  },

});


// ==================================================
// EXPORT SCREEN
// ==================================================

export default ProfileScreen;