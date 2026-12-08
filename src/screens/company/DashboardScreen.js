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
} from 'react-native';

import Icon from 'react-native-vector-icons/Feather';

import {SafeAreaView} from 'react-native-safe-area-context';

import {useFocusEffect} from '@react-navigation/native';

import {getEmployeeStats} from '../../services/employeeService';

import {getCurrentCompany} from '../../services/companyService';

import {useAuth} from '../../context/AuthContext';


// ==================================================
// DESIGN COLORS
// ==================================================

const COLORS = {
  background: '#F4F6FA',
  white: '#FFFFFF',
  text: '#0F172A',
  secondaryText: '#64748B',
  border: '#E2E8F0',

  primary: '#2563EB',
  secondary: '#0F172A',

  green: '#15803D',
  greenLight: '#F0FDF4',

  orange: '#C2410C',
  orangeLight: '#FFF7ED',

  purple: '#7C3AED',
  purpleLight: '#F5F3FF',

  blueLight: '#EFF6FF',
};


// ==================================================
// INITIAL STATISTICS
// ==================================================

const INITIAL_STATS = {
  totalEmployees: 0,
  activeEmployees: 0,
  inactiveEmployees: 0,
};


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

const formatCount = count => {
  return Number(count || 0).toLocaleString('en-IN');
};

const getGreeting = () => {
  const hour = new Date().getHours();

  if (hour < 12) {
    return 'Good morning';
  }

  if (hour < 17) {
    return 'Good afternoon';
  }

  return 'Good evening';
};

const getFormattedDate = () => {
  return new Date().toLocaleDateString('en-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });
};


// ==================================================
// COMPANY DASHBOARD
// ==================================================

const DashboardScreen = ({navigation}) => {

  // ==================================================
  // AUTH CONTEXT
  // ==================================================

  const {
    company: authenticatedCompany,
  } = useAuth();

  const companyId = authenticatedCompany?.id;


  // ==================================================
  // LOCAL STATE
  // ==================================================

  const [company, setCompany] = useState(null);

  const [stats, setStats] = useState(INITIAL_STATS);

  const [loadedCompanyId, setLoadedCompanyId] =
    useState(null);

  const [loading, setLoading] = useState(true);

  const [refreshing, setRefreshing] = useState(false);

  const [error, setError] = useState('');

  const [imageError, setImageError] = useState(false);


  // ==================================================
  // REFERENCES
  // ==================================================

  const requestIdRef = useRef(0);

  const focusedRef = useRef(false);


  // ==================================================
  // ACTIVE COMPANY VERIFICATION
  // ==================================================

  const currentCompany =
    company?.id === companyId
      ? company
      : null;

  const currentStats =
    loadedCompanyId === companyId
      ? stats
      : INITIAL_STATS;


  // ==================================================
  // DYNAMIC COMPANY COLORS
  // ==================================================

  const primaryColor = getValidColor(
    currentCompany?.primary_color,
    COLORS.primary,
  );

  const secondaryColor = getValidColor(
    currentCompany?.secondary_color,
    COLORS.secondary,
  );

  const primaryTextColor =
    getContrastColor(primaryColor);

  const secondaryTextColor =
    getContrastColor(secondaryColor);

  const isActive =
    currentCompany?.status === 'active';


  // ==================================================
  // FETCH DASHBOARD
  // ==================================================

  const fetchDashboard = useCallback(async () => {

    const requestId = ++requestIdRef.current;

    setError('');

    try {

      if (!companyId) {
        throw new Error(
          'Active company account not found.',
        );
      }

      const [companyData, employeeStats] =
        await Promise.all([
          getCurrentCompany(),
          getEmployeeStats(),
        ]);

      if (
        !focusedRef.current ||
        requestId !== requestIdRef.current
      ) {
        return;
      }

      if (
        !companyData ||
        companyData.id !== companyId
      ) {
        throw new Error(
          'Company data does not match the active account.',
        );
      }

      setCompany(companyData);

      setStats(employeeStats);

      setLoadedCompanyId(companyId);

      setImageError(false);

    } catch (err) {

      if (
        focusedRef.current &&
        requestId === requestIdRef.current
      ) {
        setError(
          err?.message ||
            'Unable to load dashboard.',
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

  }, [companyId]);


  // ==================================================
  // REFRESH ON FOCUS
  // ==================================================

  useFocusEffect(
    useCallback(() => {

      focusedRef.current = true;

      fetchDashboard();

      return () => {

        focusedRef.current = false;

        requestIdRef.current += 1;

      };

    }, [fetchDashboard]),
  );


  // ==================================================
  // PULL TO REFRESH
  // ==================================================

  const handleRefresh = () => {

    if (loading || refreshing) {
      return;
    }

    setRefreshing(true);

    fetchDashboard();

  };


  // ==================================================
  // RETRY
  // ==================================================

  const handleRetry = () => {

    setLoading(true);

    fetchDashboard();

  };


  // ==================================================
  // EMPLOYEE STATISTICS
  // ==================================================

  const totalEmployees =
    Number(currentStats.totalEmployees || 0);

  const activeEmployees =
    Number(currentStats.activeEmployees || 0);

  const inactiveEmployees =
    Number(currentStats.inactiveEmployees || 0);

  const activePercentage =
    totalEmployees > 0
      ? Math.min(
          100,
          Math.max(
            0,
            Math.round(
              (activeEmployees / totalEmployees) * 100,
            ),
          ),
        )
      : 0;

  const inactivePercentage =
    totalEmployees > 0
      ? 100 - activePercentage
      : 0;


  // ==================================================
  // QUICK ACTIONS
  // ==================================================

  const quickActions = [
    {
      id: 'add_employee',
      title: 'Add employee',
      description: 'Register employee',
      icon: 'user-plus',
      color: primaryColor,
      backgroundColor: primaryColor + '12',

      onPress: () =>
        navigation.navigate('Employees', {
          screen: 'AddEmployee',
          initial: false,
        }),
    },
    {
      id: 'employees',
      title: 'Employees',
      description: 'Manage workforce',
      icon: 'users',
      color: COLORS.purple,
      backgroundColor: COLORS.purpleLight,

      onPress: () =>
        navigation.navigate('Employees', {
          screen: 'EmployeesList',
        }),
    },
    {
      id: 'attendance',
      title: 'Attendance',
      description: 'Daily attendance',
      icon: 'clock',
      color: COLORS.green,
      backgroundColor: COLORS.greenLight,

      onPress: () =>
        navigation.navigate('Attendance', {
          screen: 'AttendanceList',
        }),
    },
    {
      id: 'leaves',
      title: 'Leave requests',
      description: 'Review applications',
      icon: 'calendar',
      color: COLORS.orange,
      backgroundColor: COLORS.orangeLight,

      onPress: () =>
        navigation.navigate('Leaves'),
    },
  ];


  // ==================================================
  // RENDER SCREEN
  // ==================================================

  return (

    <SafeAreaView
      style={styles.container}
      edges={['top', 'left', 'right']}>

      <StatusBar
        barStyle="dark-content"
        backgroundColor={COLORS.background}
      />


      {/* ============================================ */}
      {/* HEADER */}
      {/* ============================================ */}

      <View style={styles.header}>

        <View style={styles.headerContent}>

          <Text style={styles.headerEyebrow}>
            COMPANY WORKSPACE
          </Text>

          <Text style={styles.headerTitle}>
            Overview
          </Text>

          <Text style={styles.headerDate}>
            {getFormattedDate()}
          </Text>

        </View>

        <TouchableOpacity
          style={styles.refreshButton}
          onPress={handleRefresh}
          disabled={loading || refreshing}
          activeOpacity={0.7}
          accessibilityRole="button"
          accessibilityLabel="Refresh dashboard">

          {refreshing ? (

            <ActivityIndicator
              size="small"
              color={primaryColor}
            />

          ) : (

            <Icon
              name="refresh-cw"
              size={20}
              color={COLORS.secondaryText}
            />

          )}

        </TouchableOpacity>

      </View>


      {/* ============================================ */}
      {/* LOADING STATE */}
      {/* ============================================ */}

      {loading ? (

        <View style={styles.centerContainer}>

          <View style={styles.loadingIcon}>

            <ActivityIndicator
              size="large"
              color={primaryColor}
            />

          </View>

          <Text style={styles.stateTitle}>
            Loading workspace
          </Text>

          <Text style={styles.stateDescription}>
            Getting your company information...
          </Text>

        </View>

      ) : error ? (


        /* ========================================== */
        /* ERROR STATE */
        /* ========================================== */

        <View style={styles.centerContainer}>

          <View style={styles.errorIcon}>

            <Icon
              name="alert-circle"
              size={30}
              color="#DC2626"
            />

          </View>

          <Text style={styles.stateTitle}>
            Unable to load dashboard
          </Text>

          <Text style={styles.stateDescription}>
            {error}
          </Text>

          <TouchableOpacity
            style={[
              styles.retryButton,
              {
                backgroundColor: primaryColor,
              },
            ]}
            onPress={handleRetry}
            activeOpacity={0.8}>

            <Icon
              name="refresh-cw"
              size={17}
              color={primaryTextColor}
            />

            <Text
              style={[
                styles.retryText,
                {
                  color: primaryTextColor,
                },
              ]}>

              Try again

            </Text>

          </TouchableOpacity>

        </View>

      ) : !currentCompany ||
        loadedCompanyId !== companyId ? (

        <View style={styles.centerContainer}>

          <ActivityIndicator
            size="large"
            color={primaryColor}
          />

          <Text style={styles.stateDescription}>
            Preparing your workspace...
          </Text>

        </View>

      ) : (


        /* ========================================== */
        /* DASHBOARD CONTENT */
        /* ========================================== */

        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={handleRefresh}
              colors={[primaryColor]}
              tintColor={primaryColor}
            />
          }>


          {/* ======================================== */}
          {/* COMPANY BRANDING CARD */}
          {/* ======================================== */}

          <TouchableOpacity
            style={[
              styles.companyCard,
              {
                backgroundColor: secondaryColor,
              },
            ]}
            onPress={() =>
              navigation.navigate('Profile')
            }
            activeOpacity={0.92}
            accessibilityRole="button"
            accessibilityLabel="View company profile">


            {/* DECORATIVE BACKGROUND */}

            <View
              pointerEvents="none"
              style={[
                styles.decorativeCircleLarge,
                {
                  borderColor:
                    secondaryTextColor + '12',
                },
              ]}
            />

            <View
              pointerEvents="none"
              style={[
                styles.decorativeCircleSmall,
                {
                  borderColor:
                    secondaryTextColor + '12',
                },
              ]}
            />


            {/* COMPANY DETAILS */}

            <View style={styles.companyTopRow}>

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
                    style={[
                      styles.companyInitials,
                      {
                        color: secondaryColor,
                      },
                    ]}>

                    {getInitials(
                      currentCompany.company_name,
                    )}

                  </Text>

                )}

              </View>

              <View style={styles.companyDetails}>

                <Text
                  style={[
                    styles.greeting,
                    {
                      color: secondaryTextColor,
                    },
                  ]}>

                  {getGreeting()}

                </Text>

                <Text
                  style={[
                    styles.companyName,
                    {
                      color: secondaryTextColor,
                    },
                  ]}>

                  {currentCompany.company_name}

                </Text>

                <Text
                  style={[
                    styles.companyCode,
                    {
                      color: secondaryTextColor,
                    },
                  ]}>

                  {currentCompany.company_code}

                </Text>

              </View>

              <Icon
                name="chevron-right"
                size={21}
                color={secondaryTextColor}
              />

            </View>


            {/* COMPANY DIVIDER */}

            <View
              style={[
                styles.companyDivider,
                {
                  backgroundColor:
                    secondaryTextColor + '25',
                },
              ]}
            />


            {/* COMPANY FOOTER */}

            <View style={styles.companyFooter}>

              <View style={styles.companyRole}>

                <Icon
                  name="shield"
                  size={15}
                  color={secondaryTextColor}
                />

                <Text
                  style={[
                    styles.companyRoleText,
                    {
                      color: secondaryTextColor,
                    },
                  ]}>

                  Company Admin

                </Text>

              </View>

              <View
                style={[
                  styles.statusPill,
                  {
                    backgroundColor: isActive
                      ? '#DCFCE7'
                      : '#FEE2E2',
                  },
                ]}>

                <View
                  style={[
                    styles.statusDot,
                    {
                      backgroundColor: isActive
                        ? '#16A34A'
                        : '#DC2626',
                    },
                  ]}
                />

                <Text
                  style={[
                    styles.statusText,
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

          </TouchableOpacity>


          {/* ======================================== */}
          {/* WORKFORCE OVERVIEW */}
          {/* ======================================== */}

          <SectionHeading
            title="Workforce overview"
            subtitle="Your employee statistics"
          />


          <View style={styles.workforceCard}>


            {/* TOTAL EMPLOYEES */}

            <View style={styles.totalRow}>

              <View style={styles.totalContent}>

                <Text style={styles.totalLabel}>
                  Total employees
                </Text>

                <Text
                  style={styles.totalCount}
                  adjustsFontSizeToFit
                  numberOfLines={1}>

                  {formatCount(totalEmployees)}

                </Text>

                <Text style={styles.totalDescription}>
                  Registered workforce
                </Text>

              </View>

              <View
                style={[
                  styles.totalIcon,
                  {
                    backgroundColor:
                      primaryColor + '12',
                  },
                ]}>

                <Icon
                  name="users"
                  size={28}
                  color={primaryColor}
                />

              </View>

            </View>


            <View style={styles.divider} />


            {/* ACTIVE AND INACTIVE STATISTICS */}

            <View style={styles.statisticsRow}>

              <MiniStatCard
                title="Active employees"
                count={activeEmployees}
                icon="user-check"
                color={COLORS.green}
                backgroundColor={COLORS.greenLight}
              />

              <View style={styles.statSpacing} />

              <MiniStatCard
                title="Inactive employees"
                count={inactiveEmployees}
                icon="user-x"
                color={COLORS.orange}
                backgroundColor={COLORS.orangeLight}
              />

            </View>

          </View>


          {/* ======================================== */}
          {/* WORKFORCE DISTRIBUTION */}
          {/* ======================================== */}

          <View style={styles.distributionCard}>

            <View style={styles.distributionHeader}>

              <View style={styles.distributionHeading}>

                <Text style={styles.cardTitle}>
                  Workforce distribution
                </Text>

                <Text style={styles.cardSubtitle}>
                  Employee account status
                </Text>

              </View>

              <View style={styles.chartIcon}>

                <Icon
                  name="pie-chart"
                  size={20}
                  color={COLORS.secondaryText}
                />

              </View>

            </View>


            {/* DISTRIBUTION CHART */}

            <View style={styles.distributionBody}>

              <DonutChart
                percentage={activePercentage}
                hasEmployees={totalEmployees > 0}
              />


              {/* CHART LEGEND */}

              <View style={styles.legendContainer}>

                <LegendItem
                  title="Active"
                  count={activeEmployees}
                  percentage={activePercentage}
                  color="#16A34A"
                />

                <View style={styles.legendDivider} />

                <LegendItem
                  title="Inactive"
                  count={inactiveEmployees}
                  percentage={inactivePercentage}
                  color="#EA580C"
                />

              </View>

            </View>


            {/* EMPTY WORKFORCE MESSAGE */}

            {totalEmployees === 0 && (

              <View style={styles.emptyWorkforce}>

                <Icon
                  name="info"
                  size={15}
                  color={COLORS.secondaryText}
                />

                <Text style={styles.emptyWorkforceText}>

                  Add your first employee to view
                  workforce statistics.

                </Text>

              </View>

            )}

          </View>


          {/* ======================================== */}
          {/* QUICK ACTIONS */}
          {/* ======================================== */}

          <SectionHeading
            title="Quick actions"
            subtitle="Manage your daily operations"
          />


          <View style={styles.actionGrid}>

            {quickActions.map(action => (

              <View
                key={action.id}
                style={styles.actionGridItem}>

                <QuickActionCard
                  title={action.title}
                  description={action.description}
                  icon={action.icon}
                  color={action.color}
                  backgroundColor={
                    action.backgroundColor
                  }
                  onPress={action.onPress}
                />

              </View>

            ))}

          </View>


          {/* ======================================== */}
          {/* PRIMARY ACTION */}
          {/* ======================================== */}

          <TouchableOpacity
            style={[
              styles.primaryAction,
              {
                backgroundColor: primaryColor,
              },
            ]}
            activeOpacity={0.85}
            onPress={() =>
              navigation.navigate('Employees', {
                screen: 'AddEmployee',
                initial: false,
              })
            }
            accessibilityRole="button">

            <Icon
              name="plus"
              size={22}
              color={primaryTextColor}
            />

            <Text
              style={[
                styles.primaryActionText,
                {
                  color: primaryTextColor,
                },
              ]}>

              Register new employee

            </Text>

            <Icon
              name="arrow-right"
              size={20}
              color={primaryTextColor}
            />

          </TouchableOpacity>


          {/* ======================================== */}
          {/* FOOTER */}
          {/* ======================================== */}

          <View style={styles.footer}>

            <Icon
              name="shield"
              size={14}
              color="#94A3B8"
            />

            <Text style={styles.footerText}>
              Secure company workspace
            </Text>

          </View>

        </ScrollView>

      )}

    </SafeAreaView>

  );

};


// ==================================================
// SECTION HEADING COMPONENT
// ==================================================

const SectionHeading = ({
  title,
  subtitle,
}) => (

  <View style={styles.sectionHeading}>

    <Text style={styles.sectionTitle}>
      {title}
    </Text>

    <Text style={styles.sectionSubtitle}>
      {subtitle}
    </Text>

  </View>

);


// ==================================================
// MINI STAT CARD
// ==================================================

const MiniStatCard = ({
  title,
  count,
  icon,
  color,
  backgroundColor,
}) => (

  <View
    style={[
      styles.miniStatCard,
      {backgroundColor},
    ]}>

    <View style={styles.miniStatHeader}>

      <Icon
        name={icon}
        size={21}
        color={color}
      />

    </View>

    <Text
      style={[
        styles.miniStatCount,
        {color},
      ]}
      numberOfLines={1}
      adjustsFontSizeToFit>

      {formatCount(count)}

    </Text>

    <Text
      style={[
        styles.miniStatLabel,
        {color},
      ]}>

      {title}

    </Text>

  </View>

);


// ==================================================
// DONUT CHART
// NO EXTERNAL LIBRARY REQUIRED
// ==================================================

const DonutChart = ({
  percentage,
  hasEmployees,
}) => {

  const safePercentage = Math.max(
    0,
    Math.min(100, percentage),
  );

  const angle =
    (safePercentage / 100) * 360;

  const activeColor = '#16A34A';

  const inactiveColor = '#EA580C';

  const trackColor = '#E2E8F0';

  const size = 116;

  const halfSize = size / 2;

  return (

    <View
      style={[
        styles.donutContainer,
        {
          width: size,
          height: size,
          borderRadius: halfSize,
          backgroundColor: hasEmployees
            ? inactiveColor
            : trackColor,
        },
      ]}
      accessible
      accessibilityLabel={
        `${safePercentage} percent active employees`
      }>

      {hasEmployees && (

        <>

          {/* RIGHT HALF */}

          <View
            style={[
              styles.donutHalf,
              {
                width: halfSize,
                height: size,
                left: halfSize,
              },
            ]}>

            <View
              style={{
                width: size,
                height: size,
                borderRadius: halfSize,
                position: 'absolute',
                left: -halfSize,

                transform: [
                  {
                    rotate:
                      `${Math.min(angle, 180)}deg`,
                  },
                ],
              }}>

              <View
                style={{
                  position: 'absolute',
                  left: 0,
                  width: halfSize,
                  height: size,
                  backgroundColor: activeColor,
                }}
              />

            </View>

          </View>


          {/* LEFT HALF */}

          {angle > 180 && (

            <View
              style={[
                styles.donutHalf,
                {
                  width: halfSize,
                  height: size,
                  left: 0,
                },
              ]}>

              <View
                style={{
                  width: size,
                  height: size,
                  position: 'absolute',
                  left: 0,

                  transform: [
                    {
                      rotate:
                        `${angle - 180}deg`,
                    },
                  ],
                }}>

                <View
                  style={{
                    position: 'absolute',
                    right: 0,
                    width: halfSize,
                    height: size,
                    backgroundColor: activeColor,
                  }}
                />

              </View>

            </View>

          )}

        </>

      )}


      {/* DONUT CENTER */}

      <View style={styles.donutCenter}>

        <Text style={styles.donutPercentage}>

          {safePercentage}%

        </Text>

        <Text style={styles.donutLabel}>
          Active
        </Text>

      </View>

    </View>

  );

};


// ==================================================
// CHART LEGEND COMPONENT
// ==================================================

const LegendItem = ({
  title,
  count,
  percentage,
  color,
}) => (

  <View style={styles.legendItem}>

    <View style={styles.legendTopRow}>

      <View
        style={[
          styles.legendDot,
          {
            backgroundColor: color,
          },
        ]}
      />

      <Text style={styles.legendLabel}>
        {title}
      </Text>

    </View>

    <View style={styles.legendValueRow}>

      <Text
        style={styles.legendCount}
        numberOfLines={1}
        adjustsFontSizeToFit>

        {formatCount(count)}

      </Text>

      <Text style={styles.legendPercentage}>

        {percentage}%

      </Text>

    </View>

  </View>

);


// ==================================================
// QUICK ACTION CARD
// ==================================================

const QuickActionCard = ({
  title,
  description,
  icon,
  color,
  backgroundColor,
  onPress,
}) => (

  <TouchableOpacity
    style={styles.actionCard}
    onPress={onPress}
    activeOpacity={0.75}
    accessibilityRole="button"
    accessibilityLabel={title}>

    <View style={styles.actionCardTop}>

      <View
        style={[
          styles.actionIcon,
          {backgroundColor},
        ]}>

        <Icon
          name={icon}
          size={22}
          color={color}
        />

      </View>

      <Icon
        name="arrow-up-right"
        size={17}
        color="#94A3B8"
      />

    </View>

    <Text style={styles.actionTitle}>

      {title}

    </Text>

    <Text style={styles.actionDescription}>

      {description}

    </Text>

  </TouchableOpacity>

);


// ==================================================
// STYLES
// ==================================================

const styles = StyleSheet.create({

  // ==================================================
  // MAIN LAYOUT
  // ==================================================

  container: {
    flex: 1,
    backgroundColor: COLORS.background,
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

  headerEyebrow: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1.6,
    color: COLORS.secondaryText,
    marginBottom: 5,
  },

  headerTitle: {
    fontSize: 30,
    fontWeight: '800',
    color: COLORS.text,
    letterSpacing: -1,
  },

  headerDate: {
    fontSize: 12,
    fontWeight: '400',
    color: COLORS.secondaryText,
    marginTop: 5,
  },

  refreshButton: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 12,
  },


  // ==================================================
  // COMPANY CARD
  // ==================================================

  companyCard: {
    borderRadius: 22,
    padding: 18,
    overflow: 'hidden',
    marginBottom: 24,
  },

  decorativeCircleLarge: {
    position: 'absolute',
    width: 240,
    height: 240,
    borderRadius: 120,
    borderWidth: 30,
    right: -105,
    top: -110,
  },

  decorativeCircleSmall: {
    position: 'absolute',
    width: 150,
    height: 150,
    borderRadius: 75,
    borderWidth: 18,
    right: -70,
    bottom: -100,
  },

  companyTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },

  companyLogo: {
    width: 58,
    height: 58,
    borderRadius: 16,
    backgroundColor: COLORS.white,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    marginRight: 13,
  },

  logoImage: {
    width: '100%',
    height: '100%',
  },

  companyInitials: {
    fontSize: 22,
    fontWeight: '800',
  },

  companyDetails: {
    flex: 1,
    paddingRight: 8,
  },

  greeting: {
    fontSize: 12,
    opacity: 0.8,
    marginBottom: 4,
  },

  companyName: {
    fontSize: 19,
    fontWeight: '700',
    letterSpacing: -0.4,
  },

  companyCode: {
    fontSize: 11,
    fontWeight: '500',
    opacity: 0.8,
    marginTop: 5,
    letterSpacing: 0.5,
  },

  companyDivider: {
    height: 1,
    marginVertical: 16,
  },

  companyFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },

  companyRole: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 8,
  },

  companyRoleText: {
    fontSize: 12,
    fontWeight: '500',
    marginLeft: 7,
    opacity: 0.9,
  },

  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 20,
  },

  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginRight: 6,
  },

  statusText: {
    fontSize: 11,
    fontWeight: '700',
  },


  // ==================================================
  // SECTION HEADINGS
  // ==================================================

  sectionHeading: {
    marginBottom: 13,
  },

  sectionTitle: {
    fontSize: 19,
    fontWeight: '700',
    color: COLORS.text,
    letterSpacing: -0.4,
  },

  sectionSubtitle: {
    fontSize: 12,
    color: COLORS.secondaryText,
    marginTop: 4,
  },


  // ==================================================
  // WORKFORCE CARD
  // ==================================================

  workforceCard: {
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 20,
    padding: 16,
    marginBottom: 16,
  },

  totalRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },

  totalContent: {
    flex: 1,
    paddingRight: 10,
  },

  totalLabel: {
    fontSize: 13,
    fontWeight: '500',
    color: COLORS.secondaryText,
  },

  totalCount: {
    fontSize: 40,
    fontWeight: '800',
    color: COLORS.text,
    letterSpacing: -1.5,
    marginTop: 4,
    fontVariant: ['tabular-nums'],
  },

  totalDescription: {
    fontSize: 11,
    color: COLORS.secondaryText,
    marginTop: 3,
  },

  totalIcon: {
    width: 58,
    height: 58,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },

  divider: {
    height: 1,
    backgroundColor: '#F1F5F9',
    marginVertical: 16,
  },


  // ==================================================
  // MINI STATISTICS
  // ==================================================

  statisticsRow: {
    flexDirection: 'row',
  },

  statSpacing: {
    width: 10,
  },

  miniStatCard: {
    flex: 1,
    minWidth: 0,
    borderRadius: 14,
    padding: 13,
  },

  miniStatHeader: {
    marginBottom: 10,
  },

  miniStatCount: {
    fontSize: 28,
    fontWeight: '800',
    letterSpacing: -0.7,
    fontVariant: ['tabular-nums'],
  },

  miniStatLabel: {
    fontSize: 11,
    fontWeight: '600',
    marginTop: 4,
    lineHeight: 16,
  },


  // ==================================================
  // DISTRIBUTION CARD
  // ==================================================

  distributionCard: {
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 20,
    padding: 17,
    marginBottom: 25,
  },

  distributionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },

  distributionHeading: {
    flex: 1,
  },

  cardTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.text,
    letterSpacing: -0.3,
  },

  cardSubtitle: {
    fontSize: 11,
    color: COLORS.secondaryText,
    marginTop: 4,
  },

  chartIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 8,
  },

  distributionBody: {
    flexDirection: 'row',
    alignItems: 'center',
  },


  // ==================================================
  // DONUT CHART
  // ==================================================

  donutContainer: {
    position: 'relative',
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },

  donutHalf: {
    position: 'absolute',
    top: 0,
    overflow: 'hidden',
  },

  donutCenter: {
    width: 90,
    height: 90,
    borderRadius: 45,
    backgroundColor: COLORS.white,
    alignItems: 'center',
    justifyContent: 'center',
  },

  donutPercentage: {
    fontSize: 24,
    fontWeight: '800',
    letterSpacing: -0.8,
    color: COLORS.text,
  },

  donutLabel: {
    fontSize: 11,
    fontWeight: '500',
    color: COLORS.secondaryText,
    marginTop: 2,
  },


  // ==================================================
  // CHART LEGEND
  // ==================================================

  legendContainer: {
    flex: 1,
    marginLeft: 20,
  },

  legendItem: {
    paddingVertical: 4,
  },

  legendTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },

  legendDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 7,
  },

  legendLabel: {
    fontSize: 12,
    fontWeight: '500',
    color: COLORS.secondaryText,
  },

  legendValueRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
    paddingLeft: 15,
  },

  legendCount: {
    flexShrink: 1,
    fontSize: 20,
    fontWeight: '700',
    color: COLORS.text,
    fontVariant: ['tabular-nums'],
  },

  legendPercentage: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.secondaryText,
    marginLeft: 6,
  },

  legendDivider: {
    height: 1,
    backgroundColor: '#F1F5F9',
    marginVertical: 9,
  },

  emptyWorkforce: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderRadius: 10,
    padding: 10,
    marginTop: 16,
  },

  emptyWorkforceText: {
    flex: 1,
    fontSize: 11,
    color: COLORS.secondaryText,
    lineHeight: 17,
    marginLeft: 8,
  },


  // ==================================================
  // QUICK ACTION GRID
  // ==================================================

  actionGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginHorizontal: -5,
  },

  actionGridItem: {
    width: '50%',
    paddingHorizontal: 5,
    marginBottom: 10,
  },

  actionCard: {
    flex: 1,
    minHeight: 132,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 17,
    padding: 14,
  },

  actionCardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 13,
  },

  actionIcon: {
    width: 43,
    height: 43,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },

  actionTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.text,
    letterSpacing: -0.2,
  },

  actionDescription: {
    fontSize: 11,
    color: COLORS.secondaryText,
    lineHeight: 16,
    marginTop: 5,
  },


  // ==================================================
  // PRIMARY ACTION BUTTON
  // ==================================================

  primaryAction: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 14,
    minHeight: 54,
    paddingHorizontal: 16,
    paddingVertical: 12,
    marginTop: 8,
  },

  primaryActionText: {
    flex: 1,
    fontSize: 14,
    fontWeight: '700',
    marginLeft: 10,
    marginRight: 8,
  },


  // ==================================================
  // FOOTER
  // ==================================================

  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 20,
  },

  footerText: {
    fontSize: 11,
    color: '#94A3B8',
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

  loadingIcon: {
    width: 76,
    height: 76,
    borderRadius: 24,
    backgroundColor: COLORS.white,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },

  errorIcon: {
    width: 76,
    height: 76,
    borderRadius: 24,
    backgroundColor: '#FEF2F2',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },

  stateTitle: {
    fontSize: 19,
    fontWeight: '700',
    color: COLORS.text,
    textAlign: 'center',
  },

  stateDescription: {
    fontSize: 13,
    lineHeight: 20,
    color: COLORS.secondaryText,
    textAlign: 'center',
    marginTop: 9,
  },

  retryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 22,
    paddingVertical: 13,
    borderRadius: 12,
    marginTop: 22,
  },

  retryText: {
    fontSize: 14,
    fontWeight: '700',
    marginLeft: 9,
  },

});


// ==================================================
// EXPORT
// ==================================================

export default DashboardScreen;