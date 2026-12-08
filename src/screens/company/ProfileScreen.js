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
// DEFAULT COMPANY COLORS
// ==================================================

const DEFAULT_PRIMARY_COLOR = '#2563EB';

const DEFAULT_SECONDARY_COLOR = '#0F172A';


// ==================================================
// VALIDATE HEX COLOR
// ==================================================

const getValidColor = (color, fallback) => {
  return /^#[0-9A-Fa-f]{6}$/.test(color || '')
    ? color
    : fallback;
};


// ==================================================
// GET CONTRAST COLOR
// ==================================================

const getContrastColor = hex => {
  const rgb = hex
    .slice(1)
    .match(/.{2}/g)
    .map(value => parseInt(value, 16) / 255)
    .map(value =>
      value <= 0.04045
        ? value / 12.92
        : Math.pow((value + 0.055) / 1.055, 2.4),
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
    logoutLoading: loggingOut,

    logoutAllAccounts,
    logoutAllLoading,

    savedCompanies = [],
    activeCompanyId,

    switchingCompany,
    addingCompany,

    authenticationBusy,
  } = useAuth();


  // ==================================================
  // LOCAL STATE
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


  // ==================================================
  // MODAL STATES
  // ==================================================

  const [activeModal, setActiveModal] =
    useState(null);


  // ==================================================
  // REFERENCES
  // ==================================================

  const requestIdRef = useRef(0);

  const focusedRef = useRef(false);

  const logoutInProgressRef = useRef(false);


  // ==================================================
  // CURRENT COMPANY ID
  // ==================================================

  const currentCompanyId =
    authenticatedCompany?.id;


  // ==================================================
  // PREVENT DISPLAYING PREVIOUS COMPANY DATA
  // ==================================================

  const currentCompany =
    company?.id === currentCompanyId
      ? company
      : null;


  // ==================================================
  // BUSY STATUS
  // ==================================================

  const isBusy = Boolean(
    authenticationBusy ||
    loggingOut ||
    logoutAllLoading ||
    switchingCompany ||
    addingCompany
  );


  // ==================================================
  // SAVED COMPANY COUNT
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
  // DYNAMIC COMPANY COLORS
  // ==================================================

  const primaryColor = getValidColor(
    currentCompany?.primary_color,
    DEFAULT_PRIMARY_COLOR,
  );

  const secondaryColor = getValidColor(
    currentCompany?.secondary_color,
    DEFAULT_SECONDARY_COLOR,
  );

  const secondaryTextColor =
    getContrastColor(secondaryColor);

  const primaryTextColor =
    getContrastColor(primaryColor);

  const isActive =
    currentCompany?.status === 'active';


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

      // Prevent another company's data from
      // being displayed in the current session.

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

        // Invalidate outstanding profile requests.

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
      refreshing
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
  // GET COMPANY INITIALS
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


  // ==================================================
  // FORMAT DATE
  // ==================================================

  const formatDate = date => {

    if (!date) {
      return 'Not available';
    }

    const parsedDate =
      new Date(date);

    if (
      Number.isNaN(
        parsedDate.getTime(),
      )
    ) {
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


  // ==================================================
  // FORMAT DATE AND TIME
  // ==================================================

  const formatDateTime = date => {

    if (!date) {
      return 'Not available';
    }

    const parsedDate =
      new Date(date);

    if (
      Number.isNaN(
        parsedDate.getTime(),
      )
    ) {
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
  // CLOSE ACCOUNT MODALS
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
  // BACK TO SWITCH COMPANY MODAL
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

      // AuthContext handles:
      //
      // 1. Logout current company.
      // 2. Remove its saved session.
      // 3. Activate another valid saved company.
      // 4. Reset navigation.
      // 5. Return to login if no account remains.

      const result =
        await logout();

      if (result?.failedRevocations > 0) {

        Alert.alert(
          'Logout Notice',
          'The account was removed locally, but its remote session could not be revoked.',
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

        ? `Are you sure you want to logout from ${companyName}?\n\nThis account will be removed from your saved companies. Another valid saved company will be activated automatically.`

        : `Are you sure you want to logout from ${companyName}?\n\nYou will be returned to the login screen if no other valid saved account is available.`;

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
  // LOGOUT ALL COMPANY ACCOUNTS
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

      // AuthContext handles:
      //
      // 1. Attempt to revoke saved sessions.
      // 2. Clear all locally saved credentials.
      // 3. Clear active company information.
      // 4. Reset authentication state.
      // 5. Return to LoginScreen.

      const result =
        await logoutAllAccounts();

      if (result?.failedRevocations > 0) {

        Alert.alert(
          'Logout Notice',
          'Saved accounts were removed from this device, but some remote sessions could not be revoked. This may happen when the network is unavailable.',
        );

      }

    } catch (err) {

      Alert.alert(
        'Logout Failed',
        err?.message ||
          'Unable to logout all accounts. Please try again.',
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
      'Are you sure you want to logout from all company accounts?\n\nAll saved company sessions on this device will be removed. You will need to login again to access your companies.',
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
  // RENDER ACCOUNT MANAGEMENT
  // ==================================================

  const renderAccountManagement = () => (

    <View style={styles.section}>

      <SectionHeader
        icon="settings"
        title="Account Management"
        subtitle="Manage your saved company accounts"
        primaryColor={primaryColor}
        primaryTextColor={primaryTextColor}
      />


      {/* SWITCH COMPANY */}

      <AccountActionRow
        icon="repeat"
        title="Switch Company"
        subtitle={
          `${savedCompanyCount} saved company ${
            savedCompanyCount === 1
              ? 'account'
              : 'accounts'
          }`
        }
        color={primaryColor}
        iconBackground="#EFF6FF"
        onPress={handleSwitchCompany}
        disabled={isBusy}
        loading={switchingCompany}
      />


      {/* LOGOUT CURRENT COMPANY */}

      <AccountActionRow
        icon="log-out"
        title="Logout"
        subtitle={
          otherCompanyCount > 0
            ? 'Sign out and activate another saved company'
            : 'Sign out of the current company'
        }
        color="#DC2626"
        iconBackground="#FEF2F2"
        onPress={handleLogout}
        disabled={isBusy}
        loading={loggingOut}
      />


      {/* LOGOUT ALL ACCOUNTS */}

      <AccountActionRow
        icon="power"
        title="Logout All Accounts"
        subtitle="Remove all saved company sessions"
        color="#DC2626"
        iconBackground="#FEF2F2"
        onPress={handleLogoutAll}
        disabled={isBusy}
        loading={logoutAllLoading}
        last
      />

    </View>

  );


  // ==================================================
  // RENDER SCREEN
  // ==================================================

  return (

    <SafeAreaView
      style={styles.container}
      edges={['top', 'left', 'right']}>

      <StatusBar
        barStyle="dark-content"
        backgroundColor="#F8FAFC"
      />


      {/* ============================================ */}
      {/* HEADER */}
      {/* ============================================ */}

      <View style={styles.header}>

        <View style={styles.headerContent}>

          <Text style={styles.headerTitle}>
            Profile
          </Text>

          <Text style={styles.headerSubtitle}>
            Manage your company account
          </Text>

        </View>

        <TouchableOpacity
          style={[
            styles.headerLogoutButton,
            isBusy && styles.disabledButton,
          ]}
          onPress={handleLogout}
          disabled={isBusy}
          activeOpacity={0.7}
          accessibilityRole="button"
          accessibilityLabel="Logout current company">

          {loggingOut ? (

            <ActivityIndicator
              size="small"
              color="#DC2626"
            />

          ) : (

            <Icon
              name="log-out"
              size={21}
              color="#DC2626"
            />

          )}

        </TouchableOpacity>

      </View>


      {/* ============================================ */}
      {/* LOADING STATE */}
      {/* ============================================ */}

      {loading ? (

        <View style={styles.centerContainer}>

          <ActivityIndicator
            size="large"
            color={primaryColor}
          />

          <Text style={styles.loadingText}>
            Loading company profile...
          </Text>

        </View>

      ) : error || !currentCompany ? (


        /* ========================================== */
        /* ERROR STATE */
        /* ========================================== */

        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={
            styles.errorScrollContent
          }>

          <View style={styles.errorContainer}>

            <View style={styles.errorIcon}>

              <Icon
                name="alert-circle"
                size={32}
                color="#DC2626"
              />

            </View>

            <Text style={styles.errorTitle}>
              Unable to load profile
            </Text>

            <Text style={styles.errorDescription}>

              {error ||
                'Company profile not found'}

            </Text>

            <TouchableOpacity
              style={[
                styles.retryButton,
                {
                  backgroundColor:
                    primaryColor,
                },
                isBusy &&
                  styles.disabledButton,
              ]}
              onPress={handleRetry}
              disabled={isBusy}
              activeOpacity={0.8}>

              <Icon
                name="refresh-cw"
                size={17}
                color={primaryTextColor}
              />

              <Text
                style={[
                  styles.retryButtonText,
                  {
                    color:
                      primaryTextColor,
                  },
                ]}>

                Try Again

              </Text>

            </TouchableOpacity>

          </View>

          {/* Keep account management accessible
              even when profile loading fails. */}

          {renderAccountManagement()}

        </ScrollView>

      ) : (

        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={
            styles.scrollContent
          }
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={handleRefresh}
              colors={[primaryColor]}
              tintColor={primaryColor}
              enabled={!isBusy}
            />
          }>


          {/* ======================================== */}
          {/* COMPANY PROFILE CARD */}
          {/* ======================================== */}

          <View
            style={[
              styles.profileCard,
              {
                backgroundColor:
                  secondaryColor,
              },
            ]}>

            <View style={styles.companyLogo}>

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
                  style={
                    styles.companyInitials
                  }>

                  {getInitials(
                    currentCompany.company_name,
                  )}

                </Text>

              )}

            </View>


            {/* COMPANY NAME */}

            <Text
              style={[
                styles.companyName,
                {
                  color:
                    secondaryTextColor,
                },
              ]}>

              {currentCompany.company_name}

            </Text>


            {/* COMPANY CODE */}

            <Text
              style={[
                styles.companyCode,
                {
                  color:
                    secondaryTextColor,
                },
              ]}>

              {currentCompany.company_code}

            </Text>


            {/* ACCOUNT ROLE */}

            <View style={styles.roleContainer}>

              <Icon
                name="shield"
                size={15}
                color={secondaryTextColor}
              />

              <Text
                style={[
                  styles.roleText,
                  {
                    color:
                      secondaryTextColor,
                  },
                ]}>

                Company Admin

              </Text>

            </View>


            {/* COMPANY STATUS */}

            <View
              style={[
                styles.statusBadge,

                isActive
                  ? styles.activeBadge
                  : styles.inactiveBadge,
              ]}>

              <View
                style={[
                  styles.statusDot,
                  {
                    backgroundColor:
                      isActive
                        ? '#16A34A'
                        : '#DC2626',
                  },
                ]}
              />

              <Text
                style={[
                  styles.statusBadgeText,
                  {
                    color: isActive
                      ? '#15803D'
                      : '#DC2626',
                  },
                ]}>

                {isActive
                  ? 'Active'
                  : 'Inactive'}

              </Text>

            </View>

          </View>


          {/* ======================================== */}
          {/* COMPANY INFORMATION */}
          {/* ======================================== */}

          <View style={styles.section}>

            <SectionHeader
              icon="briefcase"
              title="Company Information"
              subtitle="Registered company details"
              primaryColor={primaryColor}
              primaryTextColor={primaryTextColor}
            />

            <DetailRow
              icon="hash"
              label="Company ID"
              value={
                currentCompany.company_code
              }
            />

            <DetailRow
              icon="briefcase"
              label="Company Name"
              value={
                currentCompany.company_name
              }
            />

            <DetailRow
              icon="phone"
              label="Phone Number"
              value={
                currentCompany.phone_number
              }
            />

            <DetailRow
              icon="map-pin"
              label="Address"
              value={
                currentCompany.address
              }
            />

            <DetailRow
              icon="calendar"
              label="Registered On"
              value={formatDate(
                currentCompany.created_at,
              )}
              last
            />

          </View>


          {/* ======================================== */}
          {/* COMPANY BRANDING */}
          {/* ======================================== */}

          <View style={styles.section}>

            <SectionHeader
              icon="droplet"
              title="Company Branding"
              subtitle="Your company theme colors"
              primaryColor={primaryColor}
              primaryTextColor={primaryTextColor}
            />

            <View style={styles.colorsRow}>

              <ColorCard
                title="Primary Color"
                color={primaryColor}
              />

              <View style={styles.colorSpacing} />

              <ColorCard
                title="Secondary Color"
                color={secondaryColor}
              />

            </View>


            {/* ====================================== */}
            {/* THEME PREVIEW */}
            {/* ====================================== */}

            <Text style={styles.previewTitle}>
              Theme Preview
            </Text>

            <View style={styles.themePreview}>

              <View
                style={[
                  styles.previewHeader,
                  {
                    backgroundColor:
                      secondaryColor,
                  },
                ]}>

                <Icon
                  name="briefcase"
                  size={18}
                  color={secondaryTextColor}
                />

                <Text
                  style={[
                    styles.previewHeaderText,
                    {
                      color:
                        secondaryTextColor,
                    },
                  ]}
                  numberOfLines={1}>

                  {currentCompany.company_name}

                </Text>

              </View>

              <View style={styles.previewBody}>

                <Text
                  style={styles.previewBodyText}>

                  Your company workspace

                </Text>

                <View
                  style={[
                    styles.previewButton,
                    {
                      backgroundColor:
                        primaryColor,
                    },
                  ]}>

                  <Text
                    style={[
                      styles.previewButtonText,
                      {
                        color:
                          primaryTextColor,
                      },
                    ]}>

                    Primary Button

                  </Text>

                </View>

              </View>

            </View>

          </View>


          {/* ======================================== */}
          {/* ACCOUNT INFORMATION */}
          {/* ======================================== */}

          <View style={styles.section}>

            <SectionHeader
              icon="shield"
              title="Account Information"
              subtitle="Login and account details"
              primaryColor={primaryColor}
              primaryTextColor={primaryTextColor}
            />

            <DetailRow
              icon="mail"
              label="Email Address"
              value={
                user?.email ||
                currentCompany.email
              }
            />

            <DetailRow
              icon="user"
              label="Account Role"
              value="Company Admin"
            />

            <DetailRow
              icon="activity"
              label="Company Status"
              value={
                isActive
                  ? 'Active'
                  : 'Inactive'
              }
              valueColor={
                isActive
                  ? '#15803D'
                  : '#DC2626'
              }
            />

            <DetailRow
              icon="clock"
              label="Last Login"
              value={formatDateTime(
                user?.last_sign_in_at ||
                  currentCompany.last_sign_in_at,
              )}
              last
            />

          </View>


          {/* ======================================== */}
          {/* ACCOUNT MANAGEMENT */}
          {/* ======================================== */}

          {renderAccountManagement()}


          {/* ======================================== */}
          {/* PROFILE MANAGEMENT INFORMATION */}
          {/* ======================================== */}

          <View style={styles.infoCard}>

            <View
              style={[
                styles.infoIcon,
                {
                  backgroundColor:
                    primaryColor,
                },
              ]}>

              <Icon
                name="info"
                size={21}
                color={primaryTextColor}
              />

            </View>

            <View style={styles.infoContent}>

              <Text style={styles.infoTitle}>
                Profile Management
              </Text>

              <Text
                style={styles.infoDescription}>

                Company information and branding
                are managed by the Super Admin.
                Contact your administrator to
                update company details.

              </Text>

            </View>

          </View>


          {/* ======================================== */}
          {/* ACCOUNT SECURITY INFORMATION */}
          {/* ======================================== */}

          <View style={styles.securityContainer}>

            <Icon
              name="shield"
              size={15}
              color="#64748B"
            />

            <Text style={styles.securityText}>

              Your company sessions are securely
              stored on this device.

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
// REUSABLE SECTION HEADER
// ==================================================

const SectionHeader = ({
  icon,
  title,
  subtitle,
  primaryColor,
  primaryTextColor,
}) => (

  <View style={styles.sectionHeader}>

    <View
      style={[
        styles.sectionIcon,
        {
          backgroundColor:
            primaryColor,
        },
      ]}>

      <Icon
        name={icon}
        size={20}
        color={primaryTextColor}
      />

    </View>

    <View style={styles.sectionHeaderContent}>

      <Text style={styles.sectionTitle}>
        {title}
      </Text>

      <Text style={styles.sectionSubtitle}>
        {subtitle}
      </Text>

    </View>

  </View>

);


// ==================================================
// REUSABLE DETAIL ROW
// ==================================================

const DetailRow = ({
  icon,
  label,
  value,
  valueColor = '#0F172A',
  last = false,
}) => (

  <View
    style={[
      styles.detailRow,
      !last && styles.detailRowBorder,
    ]}>

    <View style={styles.detailIcon}>

      <Icon
        name={icon}
        size={18}
        color="#64748B"
      />

    </View>

    <View style={styles.detailContent}>

      <Text style={styles.detailLabel}>
        {label}
      </Text>

      <Text
        style={[
          styles.detailValue,
          {color: valueColor},
        ]}
        selectable>

        {value || 'Not available'}

      </Text>

    </View>

  </View>

);


// ==================================================
// REUSABLE COLOR CARD
// ==================================================

const ColorCard = ({
  title,
  color,
}) => (

  <View style={styles.colorCard}>

    <View
      style={[
        styles.colorSwatch,
        {
          backgroundColor: color,
        },
      ]}
    />

    <Text style={styles.colorLabel}>
      {title}
    </Text>

    <Text
      style={styles.colorValue}
      selectable>

      {color.toUpperCase()}

    </Text>

  </View>

);


// ==================================================
// REUSABLE ACCOUNT ACTION ROW
// ==================================================

const AccountActionRow = ({
  icon,
  title,
  subtitle,
  color = '#2563EB',
  iconBackground = '#EFF6FF',
  onPress,
  disabled = false,
  loading = false,
  last = false,
}) => (

  <TouchableOpacity
    style={[
      styles.accountActionRow,

      !last &&
        styles.accountActionBorder,

      disabled &&
        !loading &&
        styles.disabledButton,
    ]}
    activeOpacity={0.7}
    disabled={disabled || loading}
    onPress={onPress}
    accessibilityRole="button"
    accessibilityLabel={title}>

    <View
      style={[
        styles.accountActionIcon,
        {
          backgroundColor:
            iconBackground,
        },
      ]}>

      <Icon
        name={icon}
        size={21}
        color={color}
      />

    </View>

    <View style={styles.accountActionContent}>

      <Text
        style={[
          styles.accountActionTitle,
          {color},
        ]}>

        {title}

      </Text>

      <Text style={styles.accountActionSubtitle}>

        {loading
          ? 'Please wait...'
          : subtitle}

      </Text>

    </View>

    {loading ? (

      <ActivityIndicator
        size="small"
        color={color}
      />

    ) : (

      <Icon
        name="chevron-right"
        size={20}
        color="#94A3B8"
      />

    )}

  </TouchableOpacity>

);


// ==================================================
// STYLES
// ==================================================

const styles = StyleSheet.create({

  // ==================================================
  // CONTAINER
  // ==================================================

  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },


  // ==================================================
  // HEADER
  // ==================================================

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 14,
    paddingBottom: 20,
  },

  headerContent: {
    flex: 1,
  },

  headerTitle: {
    fontSize: 28,
    fontWeight: '700',
    color: '#0F172A',
  },

  headerSubtitle: {
    fontSize: 13,
    color: '#64748B',
    marginTop: 5,
  },

  headerLogoutButton: {
    width: 46,
    height: 46,
    borderRadius: 13,
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 10,
  },

  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 30,
  },


  // ==================================================
  // COMPANY PROFILE CARD
  // ==================================================

  profileCard: {
    borderRadius: 20,
    padding: 26,
    alignItems: 'center',
    marginBottom: 22,
  },

  companyLogo: {
    width: 90,
    height: 90,
    borderRadius: 24,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
    marginBottom: 16,
  },

  logoImage: {
    width: '100%',
    height: '100%',
  },

  companyInitials: {
    fontSize: 30,
    fontWeight: '700',
    color: '#0F172A',
  },

  companyName: {
    fontSize: 23,
    fontWeight: '700',
    textAlign: 'center',
  },

  companyCode: {
    fontSize: 13,
    fontWeight: '500',
    marginTop: 7,
  },

  roleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 12,
  },

  roleText: {
    fontSize: 13,
    fontWeight: '500',
    marginLeft: 6,
  },


  // ==================================================
  // STATUS BADGE
  // ==================================================

  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 20,
    marginTop: 16,
  },

  activeBadge: {
    backgroundColor: '#DCFCE7',
  },

  inactiveBadge: {
    backgroundColor: '#FEE2E2',
  },

  statusDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    marginRight: 7,
  },

  statusBadgeText: {
    fontSize: 12,
    fontWeight: '600',
  },


  // ==================================================
  // SECTION CARDS
  // ==================================================

  section: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 16,
    padding: 18,
    marginBottom: 20,
  },

  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
    marginBottom: 4,
  },

  sectionIcon: {
    width: 42,
    height: 42,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },

  sectionHeaderContent: {
    flex: 1,
  },

  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0F172A',
  },

  sectionSubtitle: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 4,
    lineHeight: 18,
  },


  // ==================================================
  // DETAIL ROWS
  // ==================================================

  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 15,
  },

  detailRowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },

  detailIcon: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: '#F8FAFC',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },

  detailContent: {
    flex: 1,
  },

  detailLabel: {
    fontSize: 12,
    color: '#64748B',
    marginBottom: 5,
  },

  detailValue: {
    fontSize: 14,
    fontWeight: '600',
    lineHeight: 21,
  },


  // ==================================================
  // COMPANY BRANDING
  // ==================================================

  colorsRow: {
    flexDirection: 'row',
    marginTop: 16,
    marginBottom: 20,
  },

  colorSpacing: {
    width: 14,
  },

  colorCard: {
    flex: 1,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    padding: 12,
  },

  colorSwatch: {
    height: 65,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginBottom: 12,
  },

  colorLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#334155',
  },

  colorValue: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 6,
  },


  // ==================================================
  // THEME PREVIEW
  // ==================================================

  previewTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: '#334155',
    marginBottom: 12,
  },

  themePreview: {
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    overflow: 'hidden',
  },

  previewHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
  },

  previewHeaderText: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
    marginLeft: 8,
  },

  previewBody: {
    padding: 16,
    backgroundColor: '#F8FAFC',
  },

  previewBodyText: {
    fontSize: 12,
    color: '#64748B',
    marginBottom: 12,
  },

  previewButton: {
    borderRadius: 8,
    paddingVertical: 12,
    alignItems: 'center',
  },

  previewButtonText: {
    fontSize: 12,
    fontWeight: '600',
  },


  // ==================================================
  // ACCOUNT MANAGEMENT
  // ==================================================

  accountActionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
  },

  accountActionBorder: {
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },

  accountActionIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },

  accountActionContent: {
    flex: 1,
    marginRight: 10,
  },

  accountActionTitle: {
    fontSize: 14,
    fontWeight: '600',
  },

  accountActionSubtitle: {
    fontSize: 12,
    color: '#64748B',
    lineHeight: 18,
    marginTop: 5,
  },


  // ==================================================
  // PROFILE MANAGEMENT INFORMATION
  // ==================================================

  infoCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 14,
    padding: 16,
    marginBottom: 24,
  },

  infoIcon: {
    width: 42,
    height: 42,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },

  infoContent: {
    flex: 1,
  },

  infoTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 6,
  },

  infoDescription: {
    fontSize: 12,
    color: '#64748B',
    lineHeight: 19,
  },


  // ==================================================
  // SECURITY INFORMATION
  // ==================================================

  securityContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 10,
    marginBottom: 10,
  },

  securityText: {
    flexShrink: 1,
    fontSize: 11,
    color: '#64748B',
    lineHeight: 17,
    marginLeft: 7,
  },


  // ==================================================
  // DISABLED BUTTON
  // ==================================================

  disabledButton: {
    opacity: 0.6,
  },


  // ==================================================
  // LOADING STATE
  // ==================================================

  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 30,
  },

  loadingText: {
    fontSize: 14,
    color: '#64748B',
    marginTop: 14,
  },


  // ==================================================
  // ERROR STATE
  // ==================================================

  errorScrollContent: {
    flexGrow: 1,
    paddingHorizontal: 20,
    paddingBottom: 30,
  },

  errorContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 15,
    paddingVertical: 35,
    marginBottom: 20,
  },

  errorIcon: {
    width: 72,
    height: 72,
    borderRadius: 22,
    backgroundColor: '#FEE2E2',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 18,
  },

  errorTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#0F172A',
    textAlign: 'center',
  },

  errorDescription: {
    fontSize: 13,
    color: '#64748B',
    textAlign: 'center',
    lineHeight: 20,
    marginTop: 8,
  },

  retryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 12,
    marginTop: 20,
  },

  retryButtonText: {
    fontSize: 14,
    fontWeight: '600',
    marginLeft: 8,
  },

});


// ==================================================
// EXPORT SCREEN
// ==================================================

export default ProfileScreen;