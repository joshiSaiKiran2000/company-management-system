import React, {
  useState,
  useCallback,
  useRef,
} from 'react';

import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  AppState,
  Image,
} from 'react-native';

import { SafeAreaView } from 'react-native-safe-area-context';

import {
  useFocusEffect,
  useNavigation,
} from '@react-navigation/native';

import Feather from 'react-native-vector-icons/Feather';

import { useAuth } from '../../context/AuthContext';

import {
  getTodayAttendance,
  getMonthlyAttendance,
  getAttendanceDate,
  getAttendanceStatus,
  formatAttendanceTime,
  calculateWorkingMinutes,
  formatWorkingDuration,
} from '../../services/attendanceService';


// ==================================================
// CONSTANTS
// ==================================================

const COLORS = {
  primary: '#2563EB',
  primaryLight: '#EFF6FF',

  background: '#F8FAFC',
  white: '#FFFFFF',

  text: '#0F172A',
  muted: '#64748B',
  border: '#E2E8F0',

  success: '#16A34A',
  successLight: '#DCFCE7',

  danger: '#DC2626',
  dangerLight: '#FEE2E2',

  warning: '#D97706',
  warningLight: '#FEF3C7',

  purple: '#7C3AED',
  purpleLight: '#F5F3FF',
};

const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];


// ==================================================
// HELPER FUNCTIONS
// ==================================================

const getCurrentMonth = () => {
  const [year, month] = getAttendanceDate()
    .split('-')
    .map(Number);

  return { year, month };
};

const getInitials = name => {
  if (!name?.trim()) {
    return 'E';
  }

  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map(word => word.charAt(0))
    .join('')
    .toUpperCase();
};

const formatDashboardDate = date => {
  return new Date(`${date}T12:00:00Z`)
    .toLocaleDateString('en-IN', {
      timeZone: 'Asia/Kolkata',
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
};

const getStatusConfig = attendance => {
  const status = getAttendanceStatus(attendance);

  switch (status) {
    case 'completed':
      return {
        label: 'Completed',
        color: COLORS.success,
        background: COLORS.successLight,
        icon: 'check-circle',
      };

    case 'checked_in':
      return {
        label: 'Checked In',
        color: COLORS.primary,
        background: COLORS.primaryLight,
        icon: 'log-in',
      };

    default:
      return {
        label: 'Not Checked In',
        color: COLORS.warning,
        background: COLORS.warningLight,
        icon: 'clock',
      };
  }
};


// ==================================================
// STATUS BADGE COMPONENT
// ==================================================

const StatusBadge = ({ attendance }) => {
  const config = getStatusConfig(attendance);

  return (
    <View
      style={[
        styles.statusBadge,
        {
          backgroundColor: config.background,
        },
      ]}
    >
      <Feather
        name={config.icon}
        size={13}
        color={config.color}
      />

      <Text
        style={[
          styles.statusBadgeText,
          {
            color: config.color,
          },
        ]}
      >
        {config.label}
      </Text>
    </View>
  );
};


// ==================================================
// SUMMARY CARD COMPONENT
// ==================================================

const SummaryCard = ({
  title,
  value,
  icon,
  color,
  background,
}) => {
  return (
    <View style={styles.summaryCard}>

      <View
        style={[
          styles.summaryIcon,
          {
            backgroundColor: background,
          },
        ]}
      >
        <Feather
          name={icon}
          size={20}
          color={color}
        />
      </View>

      <Text
        style={styles.summaryValue}
        numberOfLines={1}
        adjustsFontSizeToFit
      >
        {value}
      </Text>

      <Text style={styles.summaryLabel}>
        {title}
      </Text>

    </View>
  );
};


// ==================================================
// QUICK ACTION COMPONENT
// ==================================================

const QuickAction = ({
  title,
  icon,
  onPress,
}) => {
  return (
    <TouchableOpacity
      style={styles.quickActionCard}
      activeOpacity={0.75}
      onPress={onPress}
    >

      <View style={styles.quickActionIcon}>
        <Feather
          name={icon}
          size={23}
          color={COLORS.primary}
        />
      </View>

      <Text style={styles.quickActionText}>
        {title}
      </Text>

    </TouchableOpacity>
  );
};


// ==================================================
// EMPLOYEE DASHBOARD
// ==================================================

const DashboardScreen = () => {
  const navigation = useNavigation();

  const { employee, company } = useAuth();

  const employeeId = employee?.id;

  const [today, setToday] = useState(
    getAttendanceDate,
  );

  const [selectedMonth, setSelectedMonth] =
    useState(getCurrentMonth);

  const [todayAttendance, setTodayAttendance] =
    useState(null);

  const [monthlySummary, setMonthlySummary] =
    useState(null);

  const [loading, setLoading] = useState(true);

  const [refreshing, setRefreshing] =
    useState(false);

  const [error, setError] = useState('');

  const [logoFailed, setLogoFailed] =
    useState(false);

  const requestId = useRef(0);

  const [currentYear, currentMonth] = today
    .split('-')
    .map(Number);

  const isCurrentMonth =
    selectedMonth.year === currentYear &&
    selectedMonth.month === currentMonth;


  // ==================================================
  // FETCH DASHBOARD DATA
  // ==================================================

  const loadDashboard = useCallback(
    async (showLoader = true) => {
      const currentRequest = ++requestId.current;

      if (!employeeId) {
        setError(
          'Employee information is unavailable',
        );

        setLoading(false);
        setRefreshing(false);

        return;
      }

      try {
        if (showLoader) {
          setLoading(true);
        }

        setError('');

        const attendanceDate = getAttendanceDate();

        setToday(attendanceDate);

        const [todayData, monthlyData] =
          await Promise.all([
            getTodayAttendance(employeeId),

            getMonthlyAttendance(
              employeeId,
              selectedMonth.year,
              selectedMonth.month,
            ),
          ]);

        if (
          currentRequest !== requestId.current
        ) {
          return;
        }

        // Refresh again if the date changed
        // while fetching attendance.

        if (
          attendanceDate !== getAttendanceDate()
        ) {
          setToday(getAttendanceDate());
          return;
        }

        setTodayAttendance(todayData);

        setMonthlySummary(monthlyData);

      } catch (err) {
        if (
          currentRequest !== requestId.current
        ) {
          return;
        }

        setError(
          err?.message ||
            'Unable to load dashboard',
        );

      } finally {
        if (
          currentRequest === requestId.current
        ) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    },
    [
      employeeId,
      selectedMonth.year,
      selectedMonth.month,
    ],
  );


  // ==================================================
  // REFRESH ON SCREEN FOCUS
  // ==================================================

  useFocusEffect(
    useCallback(() => {
      loadDashboard();

      const subscription =
        AppState.addEventListener(
          'change',
          state => {
            if (state === 'active') {
              loadDashboard();
            }
          },
        );

      // Detect attendance date changes while
      // the Dashboard remains open.

      const dateTimer = setInterval(() => {
        const latestDate = getAttendanceDate();

        if (latestDate !== today) {
          setToday(latestDate);
        }
      }, 1000);

      return () => {
        requestId.current += 1;

        subscription.remove();

        clearInterval(dateTimer);
      };
    }, [loadDashboard, today]),
  );


  // ==================================================
  // PULL TO REFRESH
  // ==================================================

  const handleRefresh = () => {
    setRefreshing(true);

    loadDashboard(false);
  };


  // ==================================================
  // MONTH NAVIGATION
  // ==================================================

  const handlePreviousMonth = () => {
    if (loading || refreshing) {
      return;
    }

    setSelectedMonth(previous => {
      if (previous.month === 1) {
        return {
          year: previous.year - 1,
          month: 12,
        };
      }

      return {
        year: previous.year,
        month: previous.month - 1,
      };
    });
  };

  const handleNextMonth = () => {
    if (
      isCurrentMonth ||
      loading ||
      refreshing
    ) {
      return;
    }

    setSelectedMonth(previous => {
      if (previous.month === 12) {
        return {
          year: previous.year + 1,
          month: 1,
        };
      }

      return {
        year: previous.year,
        month: previous.month + 1,
      };
    });
  };


  // ==================================================
  // TODAY'S ATTENDANCE CALCULATIONS
  // ==================================================

  const workingMinutes =
    calculateWorkingMinutes(
      todayAttendance?.check_in,
      todayAttendance?.check_out,
    );

  const workingDuration =
    todayAttendance?.check_out
      ? formatWorkingDuration(workingMinutes)
      : '--';


  // ==================================================
  // MAIN UI
  // ==================================================

  return (
    <SafeAreaView
      style={styles.container}
      edges={['top', 'left', 'right']}
    >

      {/* SCREEN HEADER */}

      <View style={styles.header}>

        <View style={styles.headerTextContainer}>

          <Text style={styles.headerSubtitle}>
            Employee Workspace
          </Text>

          <Text style={styles.headerTitle}>
            Dashboard
          </Text>

        </View>

        <TouchableOpacity
          style={styles.profileAvatar}
          activeOpacity={0.75}
          onPress={() =>
            navigation.navigate('Profile')
          }
          accessibilityLabel="Open profile"
        >
          <Text style={styles.profileInitials}>
            {getInitials(employee?.employee_name)}
          </Text>
        </TouchableOpacity>

      </View>


      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            colors={[COLORS.primary]}
            tintColor={COLORS.primary}
          />
        }
      >

        {/* WELCOME CARD */}

        <View style={styles.welcomeCard}>

          <Text style={styles.welcomeLabel}>
            Welcome back,
          </Text>

          <Text style={styles.employeeName}>
            {employee?.employee_name || 'Employee'}
          </Text>

          <Text style={styles.designation}>
            {employee?.designation ||
              'Team Member'}
          </Text>

          <View style={styles.welcomeDivider} />

          <View style={styles.companyRow}>

            {company?.logo_url && !logoFailed ? (
              <Image
                source={{
                  uri: company.logo_url,
                }}
                style={styles.companyLogo}
                resizeMode="contain"
                onError={() =>
                  setLogoFailed(true)
                }
              />
            ) : (
              <View style={styles.companyIcon}>
                <Feather
                  name="briefcase"
                  size={21}
                  color={COLORS.white}
                />
              </View>
            )}

            <View style={styles.companyTextContainer}>

              <Text style={styles.companyName}>
                {company?.company_name ||
                  'Company'}
              </Text>

              <Text style={styles.employeeCode}>
                {employee?.employee_code || '--'}
              </Text>

            </View>

          </View>

        </View>


        {/* LOADING STATE */}

        {loading ? (
          <View style={styles.stateCard}>

            <ActivityIndicator
              size="large"
              color={COLORS.primary}
            />

            <Text style={styles.stateDescription}>
              Loading attendance summary...
            </Text>

          </View>
        ) : error ? (

          /* ERROR STATE */

          <View style={styles.stateCard}>

            <View style={styles.errorIcon}>
              <Feather
                name="alert-circle"
                size={28}
                color={COLORS.danger}
              />
            </View>

            <Text style={styles.stateTitle}>
              Unable to Load Dashboard
            </Text>

            <Text style={styles.stateDescription}>
              {error}
            </Text>

            <TouchableOpacity
              style={styles.retryButton}
              onPress={() => loadDashboard()}
              activeOpacity={0.75}
            >
              <Feather
                name="refresh-cw"
                size={16}
                color={COLORS.white}
              />

              <Text style={styles.retryButtonText}>
                Try Again
              </Text>
            </TouchableOpacity>

          </View>

        ) : (

          <>

            {/* TODAY'S ATTENDANCE */}

            <View style={styles.sectionHeader}>

              <Text style={styles.sectionTitle}>
                Today's Attendance
              </Text>

              <Text style={styles.sectionDate}>
                {formatDashboardDate(today)}
              </Text>

            </View>


            <View style={styles.attendanceCard}>

              <View style={styles.attendanceStatusRow}>

                <Text style={styles.attendanceStatusLabel}>
                  Attendance Status
                </Text>

                <StatusBadge
                  attendance={todayAttendance}
                />

              </View>

              <View style={styles.divider} />


              {/* CHECK IN AND CHECK OUT */}

              <View style={styles.attendanceTimeRow}>

                <View style={styles.timeColumn}>

                  <View style={styles.timeLabelRow}>
                    <Feather
                      name="log-in"
                      size={16}
                      color={COLORS.success}
                    />

                    <Text style={styles.timeLabel}>
                      Check In
                    </Text>
                  </View>

                  <Text
                    style={[
                      styles.timeValue,
                      {
                        color: todayAttendance?.check_in
                          ? COLORS.success
                          : COLORS.muted,
                      },
                    ]}
                  >
                    {formatAttendanceTime(
                      todayAttendance?.check_in,
                    )}
                  </Text>

                </View>

                <View style={styles.verticalDivider} />

                <View style={styles.timeColumn}>

                  <View style={styles.timeLabelRow}>
                    <Feather
                      name="log-out"
                      size={16}
                      color={COLORS.danger}
                    />

                    <Text style={styles.timeLabel}>
                      Check Out
                    </Text>
                  </View>

                  <Text
                    style={[
                      styles.timeValue,
                      {
                        color: todayAttendance?.check_out
                          ? COLORS.danger
                          : COLORS.muted,
                      },
                    ]}
                  >
                    {formatAttendanceTime(
                      todayAttendance?.check_out,
                    )}
                  </Text>

                </View>

              </View>


              {/* TOTAL DURATION */}

              <View style={styles.durationContainer}>

                <View style={styles.durationLabelRow}>
                  <Feather
                    name="clock"
                    size={17}
                    color={COLORS.muted}
                  />

                  <Text style={styles.durationLabel}>
                    Total Duration
                  </Text>
                </View>

                <Text style={styles.durationValue}>
                  {workingDuration}
                </Text>

              </View>


              {/* VIEW ATTENDANCE */}

              <TouchableOpacity
                style={styles.viewAttendanceButton}
                activeOpacity={0.75}
                onPress={() =>
                  navigation.navigate('Attendance')
                }
              >

                <Text style={styles.viewAttendanceText}>
                  View Attendance
                </Text>

                <Feather
                  name="arrow-right"
                  size={18}
                  color={COLORS.primary}
                />

              </TouchableOpacity>

            </View>


            {/* MONTHLY ATTENDANCE SUMMARY */}

            <View style={styles.sectionHeader}>

              <Text style={styles.sectionTitle}>
                Monthly Attendance
              </Text>

            </View>


            {/* MONTH SELECTOR */}

            <View style={styles.monthSelector}>

              <TouchableOpacity
                style={styles.monthButton}
                activeOpacity={0.75}
                onPress={handlePreviousMonth}
                disabled={loading || refreshing}
                accessibilityLabel="Previous month"
              >
                <Feather
                  name="chevron-left"
                  size={22}
                  color={COLORS.primary}
                />
              </TouchableOpacity>

              <View style={styles.monthLabelRow}>

                <Feather
                  name="calendar"
                  size={17}
                  color={COLORS.primary}
                />

                <Text style={styles.monthLabel}>
                  {MONTHS[selectedMonth.month - 1]}{' '}
                  {selectedMonth.year}
                </Text>

              </View>

              <TouchableOpacity
                style={[
                  styles.monthButton,
                  isCurrentMonth &&
                    styles.disabledMonthButton,
                ]}
                activeOpacity={0.75}
                onPress={handleNextMonth}
                disabled={
                  isCurrentMonth ||
                  loading ||
                  refreshing
                }
                accessibilityLabel="Next month"
              >
                <Feather
                  name="chevron-right"
                  size={22}
                  color={
                    isCurrentMonth
                      ? COLORS.muted
                      : COLORS.primary
                  }
                />
              </TouchableOpacity>

            </View>


            {/* MONTHLY SUMMARY CARDS */}

            <View style={styles.summaryRow}>

              <SummaryCard
                title="Present Days"
                value={
                  monthlySummary?.presentDays ?? 0
                }
                icon="calendar"
                color={COLORS.success}
                background={COLORS.successLight}
              />

              <SummaryCard
                title="Completed Days"
                value={
                  monthlySummary?.completedDays ?? 0
                }
                icon="check-circle"
                color={COLORS.primary}
                background={COLORS.primaryLight}
              />

            </View>

            <View style={styles.summaryRow}>

              <SummaryCard
                title="Incomplete Days"
                value={
                  monthlySummary?.incompleteDays ?? 0
                }
                icon="alert-circle"
                color={COLORS.warning}
                background={COLORS.warningLight}
              />

              <SummaryCard
                title="Total Duration"
                value={
                  monthlySummary?.totalWorkingHours ||
                  '00h 00m'
                }
                icon="clock"
                color={COLORS.purple}
                background={COLORS.purpleLight}
              />

            </View>

            <Text style={styles.summaryNote}>
              Present days include all days with a
              check-in. Incomplete days include records
              without a check-out, including today's
              attendance if you are still checked in.
            </Text>

          </>

        )}


        {/* QUICK ACTIONS */}

        <View style={styles.sectionHeader}>

          <Text style={styles.sectionTitle}>
            Quick Actions
          </Text>

        </View>

        <View style={styles.quickActionsRow}>

          <QuickAction
            title="Attendance"
            icon="clock"
            onPress={() =>
              navigation.navigate('Attendance')
            }
          />

          <QuickAction
            title="Leaves"
            icon="calendar"
            onPress={() =>
              navigation.navigate('Leaves')
            }
          />

          <QuickAction
            title="Profile"
            icon="user"
            onPress={() =>
              navigation.navigate('Profile')
            }
          />

        </View>

      </ScrollView>

    </SafeAreaView>
  );
};


// ==================================================
// STYLES
// ==================================================

const styles = StyleSheet.create({

  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },

  header: {
    backgroundColor: COLORS.white,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },

  headerTextContainer: {
    flex: 1,
    marginRight: 12,
  },

  headerSubtitle: {
    fontSize: 12,
    color: COLORS.muted,
    marginBottom: 4,
  },

  headerTitle: {
    fontSize: 25,
    fontWeight: '700',
    color: COLORS.text,
  },

  profileAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },

  profileInitials: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.primary,
  },

  scrollView: {
    flex: 1,
  },

  content: {
    padding: 16,
    paddingBottom: 32,
  },

  welcomeCard: {
    backgroundColor: COLORS.primary,
    borderRadius: 20,
    padding: 20,
  },

  welcomeLabel: {
    fontSize: 14,
    color: '#DBEAFE',
  },

  employeeName: {
    fontSize: 26,
    fontWeight: '700',
    color: COLORS.white,
    marginTop: 7,
  },

  designation: {
    fontSize: 14,
    color: '#DBEAFE',
    marginTop: 6,
  },

  welcomeDivider: {
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.22)',
    marginVertical: 18,
  },

  companyRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },

  companyLogo: {
    width: 44,
    height: 44,
    borderRadius: 11,
    backgroundColor: COLORS.white,
  },

  companyIcon: {
    width: 44,
    height: 44,
    borderRadius: 11,
    backgroundColor: 'rgba(255,255,255,0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },

  companyTextContainer: {
    flex: 1,
    marginLeft: 12,
  },

  companyName: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.white,
  },

  employeeCode: {
    fontSize: 12,
    color: '#DBEAFE',
    marginTop: 5,
  },

  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 26,
    marginBottom: 14,
    gap: 8,
  },

  sectionTitle: {
    flexShrink: 1,
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.text,
  },

  sectionDate: {
    fontSize: 11,
    color: COLORS.muted,
  },

  attendanceCard: {
    backgroundColor: COLORS.white,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 16,
  },

  attendanceStatusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },

  attendanceStatusLabel: {
    fontSize: 13,
    color: COLORS.muted,
    flexShrink: 1,
  },

  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 9,
    paddingVertical: 6,
    borderRadius: 20,
    gap: 5,
  },

  statusBadgeText: {
    fontSize: 11,
    fontWeight: '600',
  },

  divider: {
    height: 1,
    backgroundColor: COLORS.border,
    marginVertical: 17,
  },

  attendanceTimeRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },

  timeColumn: {
    flex: 1,
    alignItems: 'center',
  },

  timeLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },

  timeLabel: {
    fontSize: 12,
    color: COLORS.muted,
  },

  timeValue: {
    fontSize: 19,
    fontWeight: '700',
    marginTop: 10,
  },

  verticalDivider: {
    width: 1,
    height: 44,
    backgroundColor: COLORS.border,
  },

  durationContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.background,
    borderRadius: 10,
    padding: 13,
    marginTop: 20,
  },

  durationLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },

  durationLabel: {
    fontSize: 13,
    color: COLORS.muted,
  },

  durationValue: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.text,
  },

  viewAttendanceButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.primaryLight,
    borderRadius: 10,
    padding: 13,
    marginTop: 14,
    gap: 8,
  },

  viewAttendanceText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.primary,
  },

  monthSelector: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.white,
    borderRadius: 13,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 10,
    marginBottom: 14,
  },

  monthButton: {
    width: 36,
    height: 36,
    borderRadius: 9,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },

  disabledMonthButton: {
    backgroundColor: COLORS.background,
    opacity: 0.5,
  },

  monthLabelRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },

  monthLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.text,
  },

  summaryRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 12,
  },

  summaryCard: {
    flex: 1,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 15,
    padding: 15,
    minHeight: 130,
  },

  summaryIcon: {
    width: 40,
    height: 40,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },

  summaryValue: {
    fontSize: 24,
    fontWeight: '700',
    color: COLORS.text,
    marginTop: 12,
  },

  summaryLabel: {
    fontSize: 12,
    color: COLORS.muted,
    marginTop: 6,
  },

  summaryNote: {
    fontSize: 11,
    lineHeight: 17,
    color: COLORS.muted,
    marginTop: 2,
  },

  quickActionsRow: {
    flexDirection: 'row',
    gap: 10,
  },

  quickActionCard: {
    flex: 1,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    paddingHorizontal: 6,
  },

  quickActionIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },

  quickActionText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.text,
    marginTop: 10,
  },

  stateCard: {
    backgroundColor: COLORS.white,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 28,
    alignItems: 'center',
    marginTop: 20,
  },

  stateTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.text,
    textAlign: 'center',
    marginTop: 14,
  },

  stateDescription: {
    fontSize: 13,
    color: COLORS.muted,
    textAlign: 'center',
    lineHeight: 20,
    marginTop: 12,
  },

  errorIcon: {
    width: 60,
    height: 60,
    borderRadius: 18,
    backgroundColor: COLORS.dangerLight,
    alignItems: 'center',
    justifyContent: 'center',
  },

  retryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.primary,
    borderRadius: 10,
    paddingHorizontal: 20,
    paddingVertical: 12,
    marginTop: 18,
    gap: 8,
  },

  retryButtonText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.white,
  },

});

export default DashboardScreen;