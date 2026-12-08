import React, {
  useState,
  useEffect,
  useCallback,
  useRef,
} from 'react';

import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  ActivityIndicator,
  RefreshControl,
  Alert,
  AppState,
} from 'react-native';

import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import Feather from 'react-native-vector-icons/Feather';

import { useAuth } from '../../context/AuthContext';

import {
  checkIn,
  checkOut,
  getTodayAttendance,
  getEmployeeAttendance,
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
  primaryLight: '#EFF6FF',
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

const TIMEZONE = 'Asia/Kolkata';


// ==================================================
// HELPERS
// ==================================================

const getCurrentMonth = () => {
  const [year, month] = getAttendanceDate()
    .split('-')
    .map(Number);

  return { year, month };
};

const formatFullDate = date => {
  return date.toLocaleDateString('en-IN', {
    timeZone: TIMEZONE,
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
};

const formatClock = date => {
  return date.toLocaleTimeString('en-IN', {
    timeZone: TIMEZONE,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
  });
};

const formatHistoryDate = date => {
  return new Date(`${date}T12:00:00Z`)
    .toLocaleDateString('en-IN', {
      timeZone: TIMEZONE,
      weekday: 'long',
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
};

const getStatusConfig = (attendance, today) => {
  const status = getAttendanceStatus(attendance);

  if (status === 'completed') {
    return {
      label: 'Completed',
      color: COLORS.primary,
      background: COLORS.primaryLight,
      icon: 'check-circle',
    };
  }

  if (status === 'checked_in') {
    const missedCheckout =
      attendance.attendance_date < today;

    return {
      label: missedCheckout
        ? 'Incomplete'
        : 'Checked In',
      color: missedCheckout
        ? COLORS.warning
        : COLORS.success,
      background: missedCheckout
        ? COLORS.warningLight
        : COLORS.successLight,
      icon: missedCheckout
        ? 'alert-circle'
        : 'check-circle',
    };
  }

  return {
    label: 'Not Checked In',
    color: COLORS.muted,
    background: COLORS.background,
    icon: 'clock',
  };
};


// ==================================================
// STATUS BADGE
// ==================================================

const StatusBadge = ({ attendance, today }) => {
  const config = getStatusConfig(attendance, today);

  return (
    <View
      style={[
        styles.statusBadge,
        { backgroundColor: config.background },
      ]}
    >
      <Feather
        name={config.icon}
        size={12}
        color={config.color}
      />

      <Text
        style={[
          styles.statusBadgeText,
          { color: config.color },
        ]}
      >
        {config.label}
      </Text>
    </View>
  );
};


// ==================================================
// ATTENDANCE HISTORY CARD
// ==================================================

const AttendanceCard = ({ item, today }) => {
  const completed = Boolean(item.check_out);

  const workingMinutes = calculateWorkingMinutes(
    item.check_in,
    item.check_out,
  );

  return (
    <View style={styles.historyCard}>

      <View style={styles.historyCardHeader}>

        <View style={styles.historyDateContainer}>

          <View style={styles.calendarIcon}>
            <Feather
              name="calendar"
              size={18}
              color={COLORS.primary}
            />
          </View>

          <View style={styles.historyDateTextContainer}>
            <Text style={styles.historyDate}>
              {formatHistoryDate(item.attendance_date)}
            </Text>

            <Text style={styles.historySubtitle}>
              Attendance record
            </Text>
          </View>

        </View>

        <StatusBadge
          attendance={item}
          today={today}
        />

      </View>

      <View style={styles.divider} />

      <View style={styles.timeRow}>

        <View style={styles.timeColumn}>
          <View style={styles.timeLabelRow}>
            <Feather
              name="log-in"
              size={14}
              color={COLORS.success}
            />

            <Text style={styles.timeLabel}>
              Check In
            </Text>
          </View>

          <Text
            style={[
              styles.historyTime,
              { color: COLORS.success },
            ]}
          >
            {formatAttendanceTime(item.check_in)}
          </Text>
        </View>

        <View style={styles.verticalDivider} />

        <View style={styles.timeColumn}>
          <View style={styles.timeLabelRow}>
            <Feather
              name="log-out"
              size={14}
              color={COLORS.danger}
            />

            <Text style={styles.timeLabel}>
              Check Out
            </Text>
          </View>

          <Text
            style={[
              styles.historyTime,
              {
                color: completed
                  ? COLORS.danger
                  : COLORS.muted,
              },
            ]}
          >
            {formatAttendanceTime(item.check_out)}
          </Text>
        </View>

      </View>

      <View style={styles.historyFooter}>

        <View style={styles.durationLabel}>
          <Feather
            name="clock"
            size={15}
            color={COLORS.muted}
          />

          <Text style={styles.durationLabelText}>
            Total Duration
          </Text>
        </View>

        <Text style={styles.durationValue}>
          {completed
            ? formatWorkingDuration(workingMinutes)
            : '--'}
        </Text>

      </View>

    </View>
  );
};


// ==================================================
// ATTENDANCE SCREEN
// ==================================================

const AttendanceScreen = () => {
  const { employee } = useAuth();

  const employeeId = employee?.id;

  const [currentTime, setCurrentTime] = useState(
    new Date(),
  );

  const [todayAttendance, setTodayAttendance] =
    useState(null);

  const [attendanceHistory, setAttendanceHistory] =
    useState([]);

  const [selectedMonth, setSelectedMonth] =
    useState(getCurrentMonth);

  const [loading, setLoading] = useState(true);

  const [refreshing, setRefreshing] = useState(false);

  const [actionLoading, setActionLoading] =
    useState(false);

  const [error, setError] = useState('');

  const requestId = useRef(0);

  const actionInProgress = useRef(false);

  const mounted = useRef(true);

  const today = getAttendanceDate(currentTime);

  const [currentYear, currentMonth] = today
    .split('-')
    .map(Number);

  const isCurrentMonth =
    selectedMonth.year === currentYear &&
    selectedMonth.month === currentMonth;

  const attendanceStatus = getAttendanceStatus(
    todayAttendance,
  );


  // ==================================================
  // COMPONENT LIFECYCLE
  // ==================================================

  useEffect(() => {
    mounted.current = true;

    return () => {
      mounted.current = false;
      requestId.current += 1;
    };
  }, []);


  // ==================================================
  // LIVE CLOCK
  // ==================================================

  useFocusEffect(
    useCallback(() => {
      setCurrentTime(new Date());

      const timer = setInterval(() => {
        setCurrentTime(new Date());
      }, 1000);

      return () => clearInterval(timer);
    }, []),
  );


  // ==================================================
  // FETCH ATTENDANCE
  // ==================================================

  const loadAttendance = useCallback(
    async (showLoader = true) => {
      const currentRequest = ++requestId.current;

      if (!employeeId) {
        setError('Employee information is unavailable');
        setLoading(false);
        setRefreshing(false);
        return;
      }

      try {
        if (showLoader) {
          setLoading(true);
        }

        setError('');

        const [todayData, historyData] =
          await Promise.all([
            getTodayAttendance(employeeId),

            getEmployeeAttendance(
              employeeId,
              selectedMonth.year,
              selectedMonth.month,
            ),
          ]);

        if (
          !mounted.current ||
          currentRequest !== requestId.current
        ) {
          return;
        }

        setTodayAttendance(todayData);
        setAttendanceHistory(historyData);

      } catch (err) {
        if (
          !mounted.current ||
          currentRequest !== requestId.current
        ) {
          return;
        }

        setError(
          err?.message || 'Unable to load attendance',
        );

      } finally {
        if (
          mounted.current &&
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
  // REFRESH ON SCREEN FOCUS OR DATE CHANGE
  // ==================================================

  useFocusEffect(
    useCallback(() => {
      loadAttendance();

      return () => {
        requestId.current += 1;
      };
    }, [loadAttendance, today]),
  );


  // ==================================================
  // REFRESH WHEN APP RETURNS TO FOREGROUND
  // ==================================================

  useFocusEffect(
    useCallback(() => {
      const subscription = AppState.addEventListener(
        'change',
        state => {
          if (state === 'active') {
            setCurrentTime(new Date());
            loadAttendance(false);
          }
        },
      );

      return () => subscription.remove();
    }, [loadAttendance]),
  );


  // ==================================================
  // PULL TO REFRESH
  // ==================================================

  const handleRefresh = () => {
    if (actionInProgress.current) {
      return;
    }

    setRefreshing(true);
    loadAttendance(false);
  };


  // ==================================================
  // MONTH NAVIGATION
  // ==================================================

  const handlePreviousMonth = () => {
    if (actionInProgress.current || loading) {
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
      actionInProgress.current ||
      loading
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
  // PERFORM CHECK IN / CHECK OUT
  // ==================================================

  const performAttendanceAction = async action => {
    if (actionInProgress.current) {
      return;
    }

    actionInProgress.current = true;

    setActionLoading(true);

    // Invalidate older attendance fetch requests.
    requestId.current += 1;

    try {
      if (action === 'check_in') {
        await checkIn();
      } else {
        await checkOut();
      }

      if (!mounted.current) {
        return;
      }

      setCurrentTime(new Date());

      await loadAttendance(false);

      if (mounted.current) {
        Alert.alert(
          'Success',
          action === 'check_in'
            ? 'You have successfully checked in.'
            : 'You have successfully checked out.',
        );
      }

    } catch (err) {
      if (mounted.current) {
        Alert.alert(
          'Attendance Failed',
          err?.message || 'Something went wrong',
        );

        // Refresh in case the server already recorded
        // the action before a network interruption.
        await loadAttendance(false);
      }

    } finally {
      actionInProgress.current = false;

      if (mounted.current) {
        setActionLoading(false);
      }
    }
  };


  // ==================================================
  // CONFIRM ATTENDANCE ACTION
  // ==================================================

  const handleAttendanceAction = () => {
    if (
      loading ||
      refreshing ||
      actionInProgress.current ||
      error ||
      !employeeId ||
      attendanceStatus === 'completed'
    ) {
      return;
    }

    // Prevent actions based on yesterday's record.
    if (getAttendanceDate() !== today) {
      setCurrentTime(new Date());
      loadAttendance();
      return;
    }

    const isCheckIn =
      attendanceStatus === 'not_checked_in';

    Alert.alert(
      isCheckIn ? 'Confirm Check In' : 'Confirm Check Out',

      isCheckIn
        ? 'Are you sure you want to check in?'
        : 'Are you sure you want to check out for today? You cannot check in again today.',

      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: isCheckIn ? 'Check In' : 'Check Out',

          onPress: () => {
            performAttendanceAction(
              isCheckIn ? 'check_in' : 'check_out',
            );
          },
        },
      ],
    );
  };


  // ==================================================
  // ATTENDANCE BUTTON CONFIGURATION
  // ==================================================

  const isCompleted =
    attendanceStatus === 'completed';

  const isCheckedIn =
    attendanceStatus === 'checked_in';

  const buttonDisabled =
    loading ||
    refreshing ||
    actionLoading ||
    isCompleted ||
    Boolean(error) ||
    !employeeId;

  const buttonColor = isCompleted
    ? COLORS.primary
    : isCheckedIn
      ? COLORS.danger
      : COLORS.success;

  const buttonText = isCompleted
    ? 'Attendance Completed'
    : isCheckedIn
      ? 'Check Out'
      : 'Check In';

  const buttonIcon = isCompleted
    ? 'check-circle'
    : isCheckedIn
      ? 'log-out'
      : 'log-in';


  // ==================================================
  // LIST HEADER
  // ==================================================

  const renderListHeader = () => (
    <View>

      {/* Current Date and Clock */}

      <View style={styles.clockCard}>

        <View style={styles.clockIconContainer}>
          <Feather
            name="clock"
            size={26}
            color={COLORS.primary}
          />
        </View>

        <Text style={styles.currentDate}>
          {formatFullDate(currentTime)}
        </Text>

        <Text style={styles.currentTime}>
          {formatClock(currentTime)}
        </Text>

        <Text style={styles.timezoneText}>
          Indian Standard Time (IST)
        </Text>

        <View style={styles.clockDivider} />

        <Text style={styles.currentStatusLabel}>
          Current Attendance Status
        </Text>

        {loading || error ? (
          <Text style={styles.timezoneText}>
            {loading
              ? 'Loading attendance...'
              : 'Attendance unavailable'}
          </Text>
        ) : (
          <StatusBadge
            attendance={todayAttendance}
            today={today}
          />
        )}

        {/* Attendance Action */}

        <TouchableOpacity
          style={[
            styles.attendanceButton,
            { backgroundColor: buttonColor },
            buttonDisabled && styles.disabledButton,
          ]}
          activeOpacity={0.8}
          disabled={buttonDisabled}
          onPress={handleAttendanceAction}
        >

          {actionLoading ? (
            <ActivityIndicator
              size="small"
              color={COLORS.white}
            />
          ) : (
            <Feather
              name={buttonIcon}
              size={21}
              color={COLORS.white}
            />
          )}

          <Text style={styles.attendanceButtonText}>
            {actionLoading
              ? 'Please wait...'
              : buttonText}
          </Text>

        </TouchableOpacity>

        <Text style={styles.attendanceNote}>
          {isCompleted
            ? 'You have completed your attendance for today.'
            : isCheckedIn
              ? 'Check out when you finish your work.'
              : 'Mark your attendance to start your workday.'}
        </Text>

      </View>


      {/* Attendance History Header */}

      <View style={styles.historySectionHeader}>
        <View>
          <Text style={styles.sectionTitle}>
            Attendance History
          </Text>

          <Text style={styles.sectionSubtitle}>
            View your previous attendance records
          </Text>
        </View>
      </View>


      {/* Month Selector */}

      <View style={styles.monthSelector}>

        <TouchableOpacity
          style={styles.monthButton}
          onPress={handlePreviousMonth}
          disabled={loading || actionLoading}
          activeOpacity={0.7}
        >
          <Feather
            name="chevron-left"
            size={23}
            color={COLORS.primary}
          />
        </TouchableOpacity>

        <View style={styles.monthLabelContainer}>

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
            isCurrentMonth && styles.monthButtonDisabled,
          ]}
          onPress={handleNextMonth}
          disabled={
            isCurrentMonth ||
            loading ||
            actionLoading
          }
          activeOpacity={0.7}
        >
          <Feather
            name="chevron-right"
            size={23}
            color={
              isCurrentMonth
                ? COLORS.muted
                : COLORS.primary
            }
          />
        </TouchableOpacity>

      </View>

    </View>
  );


  // ==================================================
  // EMPTY, LOADING AND ERROR STATES
  // ==================================================

  const renderEmptyComponent = () => {
    if (loading) {
      return (
        <View style={styles.emptyContainer}>

          <ActivityIndicator
            size="large"
            color={COLORS.primary}
          />

          <Text style={styles.emptyDescription}>
            Loading attendance records...
          </Text>

        </View>
      );
    }

    if (error) {
      return (
        <View style={styles.emptyContainer}>

          <View
            style={[
              styles.emptyIcon,
              { backgroundColor: COLORS.dangerLight },
            ]}
          >
            <Feather
              name="alert-circle"
              size={30}
              color={COLORS.danger}
            />
          </View>

          <Text style={styles.emptyTitle}>
            Unable to Load Attendance
          </Text>

          <Text style={styles.emptyDescription}>
            {error}
          </Text>

          <TouchableOpacity
            style={styles.retryButton}
            onPress={() => loadAttendance()}
            disabled={actionLoading}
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
      );
    }

    return (
      <View style={styles.emptyContainer}>

        <View style={styles.emptyIcon}>
          <Feather
            name="calendar"
            size={30}
            color={COLORS.primary}
          />
        </View>

        <Text style={styles.emptyTitle}>
          No Attendance Records
        </Text>

        <Text style={styles.emptyDescription}>
          No attendance records are available for
          the selected month.
        </Text>

      </View>
    );
  };


  // ==================================================
  // MAIN UI
  // ==================================================

  return (
    <SafeAreaView
      style={styles.container}
      edges={['top', 'left', 'right']}
    >

      {/* Screen Header */}

      <View style={styles.header}>

        <View style={styles.headerTextContainer}>

          <Text style={styles.headerTitle}>
            Attendance
          </Text>

          <Text style={styles.headerSubtitle}>
            Manage your daily attendance
          </Text>

        </View>

        <TouchableOpacity
          style={styles.refreshButton}
          onPress={handleRefresh}
          disabled={
            loading ||
            refreshing ||
            actionLoading
          }
          activeOpacity={0.7}
          accessibilityLabel="Refresh attendance"
        >
          {refreshing ? (
            <ActivityIndicator
              size="small"
              color={COLORS.primary}
            />
          ) : (
            <Feather
              name="refresh-cw"
              size={20}
              color={COLORS.primary}
            />
          )}
        </TouchableOpacity>

      </View>


      {/* Attendance Content */}

      <FlatList
        data={
          loading || error
            ? []
            : attendanceHistory
        }
        keyExtractor={item => item.id}
        renderItem={({ item }) => (
          <AttendanceCard
            item={item}
            today={today}
          />
        )}
        ListHeaderComponent={renderListHeader()}
        ListEmptyComponent={renderEmptyComponent}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            colors={[COLORS.primary]}
            tintColor={COLORS.primary}
            enabled={!actionLoading}
          />
        }
      />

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
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.white,
    paddingHorizontal: 20,
    paddingVertical: 17,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },

  headerTextContainer: {
    flex: 1,
    marginRight: 12,
  },

  headerTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: COLORS.text,
  },

  headerSubtitle: {
    fontSize: 13,
    color: COLORS.muted,
    marginTop: 4,
  },

  refreshButton: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },

  listContent: {
    padding: 16,
    paddingBottom: 30,
    flexGrow: 1,
  },

  clockCard: {
    backgroundColor: COLORS.white,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 20,
    alignItems: 'center',
  },

  clockIconContainer: {
    width: 58,
    height: 58,
    borderRadius: 18,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },

  currentDate: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.muted,
    textAlign: 'center',
  },

  currentTime: {
    fontSize: 32,
    fontWeight: '700',
    color: COLORS.text,
    marginTop: 10,
    fontVariant: ['tabular-nums'],
  },

  timezoneText: {
    fontSize: 12,
    color: COLORS.muted,
    marginTop: 7,
  },

  clockDivider: {
    width: '100%',
    height: 1,
    backgroundColor: COLORS.border,
    marginVertical: 20,
  },

  currentStatusLabel: {
    fontSize: 13,
    color: COLORS.muted,
    marginBottom: 10,
  },

  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 20,
    gap: 5,
    alignSelf: 'flex-start',
  },

  statusBadgeText: {
    fontSize: 11,
    fontWeight: '600',
  },

  attendanceButton: {
    width: '100%',
    minHeight: 54,
    borderRadius: 13,
    marginTop: 24,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
    gap: 10,
  },

  attendanceButtonText: {
    color: COLORS.white,
    fontSize: 16,
    fontWeight: '700',
  },

  disabledButton: {
    opacity: 0.65,
  },

  attendanceNote: {
    fontSize: 12,
    lineHeight: 18,
    color: COLORS.muted,
    textAlign: 'center',
    marginTop: 14,
  },

  historySectionHeader: {
    marginTop: 26,
    marginBottom: 14,
  },

  sectionTitle: {
    fontSize: 19,
    fontWeight: '700',
    color: COLORS.text,
  },

  sectionSubtitle: {
    fontSize: 13,
    color: COLORS.muted,
    marginTop: 5,
  },

  monthSelector: {
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 13,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 10,
    marginBottom: 16,
  },

  monthButton: {
    width: 36,
    height: 36,
    borderRadius: 9,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },

  monthButtonDisabled: {
    backgroundColor: COLORS.background,
    opacity: 0.5,
  },

  monthLabelContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    flex: 1,
  },

  monthLabel: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.text,
  },

  historyCard: {
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 15,
    padding: 14,
    marginBottom: 12,
  },

  historyCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },

  historyDateContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },

  calendarIcon: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },

  historyDateTextContainer: {
    flex: 1,
  },

  historyDate: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.text,
  },

  historySubtitle: {
    fontSize: 11,
    color: COLORS.muted,
    marginTop: 4,
  },

  divider: {
    height: 1,
    backgroundColor: COLORS.border,
    marginVertical: 15,
  },

  timeRow: {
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

  historyTime: {
    fontSize: 17,
    fontWeight: '700',
    marginTop: 8,
  },

  verticalDivider: {
    width: 1,
    height: 42,
    backgroundColor: COLORS.border,
  },

  historyFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.background,
    borderRadius: 9,
    padding: 11,
    marginTop: 16,
  },

  durationLabel: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },

  durationLabelText: {
    fontSize: 12,
    color: COLORS.muted,
    fontWeight: '500',
  },

  durationValue: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.text,
  },

  emptyContainer: {
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 15,
    padding: 28,
    alignItems: 'center',
  },

  emptyIcon: {
    width: 64,
    height: 64,
    borderRadius: 20,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },

  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.text,
    textAlign: 'center',
  },

  emptyDescription: {
    fontSize: 13,
    color: COLORS.muted,
    textAlign: 'center',
    lineHeight: 20,
    marginTop: 9,
  },

  retryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: COLORS.primary,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 10,
    marginTop: 18,
  },

  retryButtonText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.white,
  },

});

export default AttendanceScreen;