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
  FlatList,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';

import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import Icon from 'react-native-vector-icons/Feather';

import { useAuth } from '../../context/AuthContext';

import {
  getAttendanceEmployeeDetails,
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
  primaryLight: '#DBEAFE',

  background: '#F8FAFC',
  white: '#FFFFFF',

  text: '#0F172A',
  secondaryText: '#64748B',
  border: '#E2E8F0',

  success: '#16A34A',
  successLight: '#DCFCE7',

  danger: '#DC2626',
  dangerLight: '#FEE2E2',

  warning: '#D97706',
  warningLight: '#FEF3C7',
};


// ==================================================
// HELPER FUNCTIONS
// ==================================================

const getInitials = name => {
  if (!name?.trim()) {
    return 'E';
  }

  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map(word => word.charAt(0).toUpperCase())
    .join('');
};


const getCurrentMonth = () => {
  const [year, month] = getAttendanceDate()
    .split('-')
    .map(Number);

  return { year, month };
};


const getInitialMonth = selectedDate => {

  if (
    typeof selectedDate === 'string' &&
    /^\d{4}-\d{2}-\d{2}$/.test(selectedDate) &&
    selectedDate <= getAttendanceDate()
  ) {
    const [year, month] = selectedDate
      .split('-')
      .map(Number);

    if (
      year >= 1 &&
      year <= 9998 &&
      month >= 1 &&
      month <= 12
    ) {
      return { year, month };
    }
  }

  return getCurrentMonth();
};


const formatMonth = (year, month) => {

  const date = new Date(
    Date.UTC(year, month - 1, 1)
  );

  return date.toLocaleDateString('en-IN', {
    timeZone: 'UTC',
    month: 'long',
    year: 'numeric',
  });
};


const formatFullDate = date => {

  return new Date(
    `${date}T12:00:00Z`
  ).toLocaleDateString('en-IN', {
    timeZone: 'UTC',
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });
};


const formatWeekday = (date, short = false) => {

  return new Date(
    `${date}T12:00:00Z`
  ).toLocaleDateString('en-IN', {
    timeZone: 'UTC',
    weekday: short ? 'short' : 'long',
  });
};


const getStatusConfig = attendance => {

  const status = getAttendanceStatus(attendance);

  if (status === 'completed') {
    return {
      label: 'Completed',
      color: COLORS.success,
      backgroundColor: COLORS.successLight,
      icon: 'check-circle',
    };
  }

  if (status === 'checked_in') {

    if (
      attendance.attendance_date <
      getAttendanceDate()
    ) {
      return {
        label: 'Missed Check Out',
        color: COLORS.danger,
        backgroundColor: COLORS.dangerLight,
        icon: 'alert-circle',
      };
    }

    return {
      label: 'Checked In',
      color: COLORS.primary,
      backgroundColor: COLORS.primaryLight,
      icon: 'log-in',
    };
  }

  return {
    label: 'Not Checked In',
    color: COLORS.warning,
    backgroundColor: COLORS.warningLight,
    icon: 'clock',
  };
};


// ==================================================
// EMPLOYEE INFORMATION CARD
// ==================================================

const EmployeeInformationCard = ({ employee }) => {

  if (!employee) {
    return null;
  }

  const isActive = employee.status === 'active';

  return (
    <View style={styles.employeeCard}>

      <View style={styles.employeeAvatar}>

        <Text style={styles.employeeAvatarText}>
          {getInitials(employee.employee_name)}
        </Text>

      </View>


      <View style={styles.employeeInformation}>

        <Text style={styles.employeeName}>
          {employee.employee_name}
        </Text>

        <Text style={styles.employeeCode}>
          {employee.employee_code}
        </Text>

        {!!employee.designation && (
          <Text style={styles.employeeDesignation}>
            {employee.designation}
          </Text>
        )}


        <View
          style={[
            styles.employeeStatusBadge,
            {
              backgroundColor: isActive
                ? COLORS.successLight
                : '#F1F5F9',
            },
          ]}
        >

          <View
            style={[
              styles.statusDot,
              {
                backgroundColor: isActive
                  ? COLORS.success
                  : COLORS.secondaryText,
              },
            ]}
          />

          <Text
            style={[
              styles.employeeStatusText,
              {
                color: isActive
                  ? COLORS.success
                  : COLORS.secondaryText,
              },
            ]}
          >
            {isActive
              ? 'Active Employee'
              : 'Inactive Employee'}
          </Text>

        </View>

      </View>

    </View>
  );
};


// ==================================================
// ATTENDANCE STATUS BADGE
// ==================================================

const AttendanceStatusBadge = ({ attendance }) => {

  const config = getStatusConfig(attendance);

  return (
    <View
      style={[
        styles.attendanceStatusBadge,
        {
          backgroundColor: config.backgroundColor,
        },
      ]}
    >

      <Icon
        name={config.icon}
        size={12}
        color={config.color}
      />

      <Text
        style={[
          styles.attendanceStatusText,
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
// ATTENDANCE TIME ITEM
// ==================================================

const AttendanceTimeItem = ({
  icon,
  label,
  value,
  color,
}) => {

  return (
    <View style={styles.timeItem}>

      <Icon
        name={icon}
        size={17}
        color={color}
      />

      <Text style={styles.timeLabel}>
        {label}
      </Text>

      <Text
        style={[
          styles.timeValue,
          { color },
        ]}
        numberOfLines={1}
      >
        {value}
      </Text>

    </View>
  );
};


// ==================================================
// ATTENDANCE HISTORY CARD
// ==================================================

const AttendanceHistoryCard = ({ attendance }) => {

  const attendanceDate =
    attendance.attendance_date;

  const day = attendanceDate.split('-')[2];

  const checkInTime = formatAttendanceTime(
    attendance.check_in
  );

  const checkOutTime = formatAttendanceTime(
    attendance.check_out
  );

  const workingDuration =
    attendance.check_in && attendance.check_out
      ? formatWorkingDuration(
          calculateWorkingMinutes(
            attendance.check_in,
            attendance.check_out
          )
        )
      : '--';

  const isToday =
    attendanceDate === getAttendanceDate();

  return (
    <View style={styles.historyCard}>

      {/* Attendance Date */}

      <View style={styles.historyHeader}>

        <View style={styles.dateBox}>

          <Text style={styles.dateBoxDay}>
            {day}
          </Text>

          <Text style={styles.dateBoxWeekday}>
            {formatWeekday(attendanceDate, true)}
          </Text>

        </View>


        <View style={styles.historyDateInformation}>

          <Text style={styles.historyDate}>
            {formatFullDate(attendanceDate)}
          </Text>

          <Text style={styles.historyWeekday}>
            {isToday
              ? 'Today'
              : formatWeekday(attendanceDate)}
          </Text>

        </View>

      </View>


      {/* Attendance Status */}

      <View style={styles.historyStatusContainer}>

        <AttendanceStatusBadge
          attendance={attendance}
        />

      </View>


      <View style={styles.cardDivider} />


      {/* Attendance Timings */}

      <View style={styles.attendanceTimes}>

        <AttendanceTimeItem
          icon="log-in"
          label="Check In"
          value={checkInTime}
          color={COLORS.success}
        />

        <View style={styles.verticalDivider} />

        <AttendanceTimeItem
          icon="log-out"
          label="Check Out"
          value={checkOutTime}
          color={COLORS.danger}
        />

        <View style={styles.verticalDivider} />

        <AttendanceTimeItem
          icon="clock"
          label="Working Hours"
          value={workingDuration}
          color={COLORS.text}
        />

      </View>

    </View>
  );
};


// ==================================================
// MAIN EMPLOYEE ATTENDANCE SCREEN
// ==================================================

const EmployeeAttendanceScreen = ({
  navigation,
  route,
}) => {

  const { company } = useAuth();

  const companyId = company?.id;

  const {
    employeeId,
    selectedDate,
  } = route.params || {};


  // ==================================================
  // STATE
  // ==================================================

  const [employee, setEmployee] = useState(null);

  const [attendance, setAttendance] = useState([]);

  const [selectedMonth, setSelectedMonth] =
    useState(() => getInitialMonth(selectedDate));

  const [currentMonth, setCurrentMonth] =
    useState(getCurrentMonth);

  const [loading, setLoading] = useState(true);

  const [refreshing, setRefreshing] =
    useState(false);

  const [error, setError] = useState(null);

  const [loadedQueryKey, setLoadedQueryKey] =
    useState(null);


  // ==================================================
  // REFS
  // ==================================================

  const requestIdRef = useRef(0);

  const listRef = useRef(null);


  // ==================================================
  // DERIVED VALUES
  // ==================================================

  const { year, month } = selectedMonth;

  const queryKey = JSON.stringify([
    companyId,
    employeeId,
    year,
    month,
  ]);

  const isCurrentResult =
    loadedQueryKey === queryKey;

  const showLoading =
    loading || !isCurrentResult;

  const isCurrentMonth =
    year === currentMonth.year &&
    month === currentMonth.month;

  const disableNextMonth =
    year > currentMonth.year ||
    (
      year === currentMonth.year &&
      month >= currentMonth.month
    );

  const disablePreviousMonth =
    year === 1 && month === 1;


  // ==================================================
  // FETCH EMPLOYEE ATTENDANCE
  // ==================================================

  const fetchAttendance = useCallback(
    async (isRefresh = false) => {

      const requestId = ++requestIdRef.current;

      setError(null);

      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
        setRefreshing(false);
      }

      try {

        if (!companyId) {
          throw new Error(
            'Company information is unavailable'
          );
        }

        if (!employeeId) {
          throw new Error(
            'Employee information is unavailable'
          );
        }


        // Verify that the selected employee
        // belongs to the logged-in company.

        const employeeDetails =
          await getAttendanceEmployeeDetails(
            employeeId,
            companyId
          );

        if (
          requestId !== requestIdRef.current
        ) {
          return;
        }


        // Fetch the selected employee's
        // attendance for the selected month.

        const attendanceHistory =
          await getEmployeeAttendance(
            employeeId,
            year,
            month
          );

        if (
          requestId !== requestIdRef.current
        ) {
          return;
        }

        setEmployee(employeeDetails);

        setAttendance(attendanceHistory);

        setLoadedQueryKey(queryKey);

      } catch (err) {

        if (
          requestId !== requestIdRef.current
        ) {
          return;
        }

        setEmployee(null);

        setAttendance([]);

        setLoadedQueryKey(queryKey);

        setError(
          err?.message ||
          'Unable to fetch employee attendance'
        );

      } finally {

        if (
          requestId === requestIdRef.current
        ) {
          setLoading(false);
          setRefreshing(false);
        }

      }

    },
    [
      companyId,
      employeeId,
      year,
      month,
      queryKey,
    ]
  );


  // ==================================================
  // FETCH ON SCREEN FOCUS
  // ==================================================

  useFocusEffect(
    useCallback(() => {

      fetchAttendance();

      return () => {
        requestIdRef.current += 1;
      };

    }, [fetchAttendance])
  );


  // ==================================================
  // UPDATE CURRENT MONTH
  // ==================================================

  useFocusEffect(
    useCallback(() => {

      const updateCurrentMonth = () => {
        setCurrentMonth(getCurrentMonth());
      };

      updateCurrentMonth();

      const timer = setInterval(
        updateCurrentMonth,
        30000
      );

      return () => clearInterval(timer);

    }, [])
  );


  // ==================================================
  // PULL TO REFRESH
  // ==================================================

  const handleRefresh = () => {

    if (showLoading || refreshing) {
      return;
    }

    setCurrentMonth(getCurrentMonth());

    fetchAttendance(true);

  };


  // ==================================================
  // PREVIOUS MONTH
  // ==================================================

  const handlePreviousMonth = () => {

    if (disablePreviousMonth) {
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

    listRef.current?.scrollToOffset({
      offset: 0,
      animated: false,
    });

  };


  // ==================================================
  // NEXT MONTH
  // ==================================================

  const handleNextMonth = () => {

    if (disableNextMonth) {
      return;
    }

    setSelectedMonth(previous => {

      const nextMonth =
        previous.month === 12
          ? {
              year: previous.year + 1,
              month: 1,
            }
          : {
              year: previous.year,
              month: previous.month + 1,
            };

      const current = getCurrentMonth();

      if (
        nextMonth.year > current.year ||
        (
          nextMonth.year === current.year &&
          nextMonth.month > current.month
        )
      ) {
        return previous;
      }

      return nextMonth;

    });

    listRef.current?.scrollToOffset({
      offset: 0,
      animated: false,
    });

  };


  // ==================================================
  // GO TO CURRENT MONTH
  // ==================================================

  const handleCurrentMonth = () => {

    const current = getCurrentMonth();

    setCurrentMonth(current);

    setSelectedMonth(current);

    listRef.current?.scrollToOffset({
      offset: 0,
      animated: false,
    });

  };


  // ==================================================
  // RENDER ATTENDANCE RECORD
  // ==================================================

  const renderAttendance = ({ item }) => {

    return (
      <AttendanceHistoryCard
        attendance={item}
      />
    );

  };


  // ==================================================
  // EMPTY STATE
  // ==================================================

  const renderEmpty = () => {

    return (
      <View style={styles.emptyContainer}>

        <View style={styles.emptyIconContainer}>

          <Icon
            name="calendar"
            size={32}
            color={COLORS.secondaryText}
          />

        </View>

        <Text style={styles.emptyTitle}>
          No Attendance Records
        </Text>

        <Text style={styles.emptyDescription}>
          No attendance records are available for
          {' '}
          {formatMonth(year, month)}.
        </Text>

        {!isCurrentMonth && (
          <TouchableOpacity
            style={styles.emptyActionButton}
            onPress={handleCurrentMonth}
          >

            <Text style={styles.emptyActionText}>
              Go to Current Month
            </Text>

          </TouchableOpacity>
        )}

      </View>
    );

  };


  // ==================================================
  // ERROR STATE
  // ==================================================

  const renderError = () => {

    return (
      <View style={styles.errorContainer}>

        <View style={styles.errorIconContainer}>

          <Icon
            name="alert-circle"
            size={32}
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
          onPress={() => fetchAttendance()}
        >

          <Icon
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

  };


  // ==================================================
  // SCREEN UI
  // ==================================================

  return (
    <SafeAreaView
      style={styles.container}
      edges={['top', 'left', 'right']}
    >

      {/* Screen Header */}

      <View style={styles.header}>

        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
          accessibilityLabel="Go back"
        >

          <Icon
            name="arrow-left"
            size={22}
            color={COLORS.text}
          />

        </TouchableOpacity>


        <View style={styles.headerInformation}>

          <Text style={styles.headerTitle}>
            Employee Attendance
          </Text>

          <Text style={styles.headerSubtitle}>
            View attendance history
          </Text>

        </View>


        <TouchableOpacity
          style={styles.refreshButton}
          onPress={handleRefresh}
          disabled={showLoading || refreshing}
          accessibilityLabel="Refresh attendance"
        >

          {refreshing ? (

            <ActivityIndicator
              size="small"
              color={COLORS.primary}
            />

          ) : (

            <Icon
              name="refresh-cw"
              size={19}
              color={
                showLoading
                  ? '#CBD5E1'
                  : COLORS.primary
              }
            />

          )}

        </TouchableOpacity>

      </View>


      {/* Employee Information */}

      {isCurrentResult && employee && (
        <EmployeeInformationCard
          employee={employee}
        />
      )}


      {/* Month Selector */}

      <View style={styles.monthCard}>

        <View style={styles.monthSelector}>

          <TouchableOpacity
            style={[
              styles.monthArrowButton,
              disablePreviousMonth &&
                styles.monthArrowDisabled,
            ]}
            onPress={handlePreviousMonth}
            disabled={disablePreviousMonth}
            accessibilityLabel="Previous month"
          >

            <Icon
              name="chevron-left"
              size={24}
              color={
                disablePreviousMonth
                  ? '#CBD5E1'
                  : COLORS.primary
              }
            />

          </TouchableOpacity>


          <View style={styles.monthInformation}>

            <View style={styles.monthLabelRow}>

              <Icon
                name="calendar"
                size={14}
                color={COLORS.secondaryText}
              />

              <Text style={styles.monthLabel}>
                Selected Month
              </Text>

            </View>

            <Text style={styles.selectedMonth}>
              {formatMonth(year, month)}
            </Text>

          </View>


          <TouchableOpacity
            style={[
              styles.monthArrowButton,
              disableNextMonth &&
                styles.monthArrowDisabled,
            ]}
            onPress={handleNextMonth}
            disabled={disableNextMonth}
            accessibilityLabel="Next month"
          >

            <Icon
              name="chevron-right"
              size={24}
              color={
                disableNextMonth
                  ? '#CBD5E1'
                  : COLORS.primary
              }
            />

          </TouchableOpacity>

        </View>


        <TouchableOpacity
          style={[
            styles.currentMonthButton,
            isCurrentMonth &&
              styles.currentMonthButtonActive,
          ]}
          onPress={handleCurrentMonth}
          disabled={isCurrentMonth}
        >

          <Text style={styles.currentMonthButtonText}>
            {isCurrentMonth
              ? 'Current Month'
              : 'Go to Current Month'}
          </Text>

        </TouchableOpacity>

      </View>


      {/* Loading / Error / Attendance History */}

      {showLoading ? (

        <View style={styles.loadingContainer}>

          <ActivityIndicator
            size="large"
            color={COLORS.primary}
          />

          <Text style={styles.loadingText}>
            Loading attendance history...
          </Text>

        </View>

      ) : error ? (

        renderError()

      ) : (

        <>

          {/* History Information */}

          <View style={styles.historyInformation}>

            <Text style={styles.historyTitle}>
              Attendance History
            </Text>

            <Text style={styles.recordCount}>
              {attendance.length}
              {' '}
              {attendance.length === 1
                ? 'Record'
                : 'Records'}
            </Text>

          </View>


          {/* Attendance History List */}

          <FlatList
            ref={listRef}
            data={attendance}
            renderItem={renderAttendance}
            keyExtractor={item => item.id}
            showsVerticalScrollIndicator={false}

            contentContainerStyle={[
              styles.listContent,
              attendance.length === 0 &&
                styles.emptyListContent,
            ]}

            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={handleRefresh}
                colors={[COLORS.primary]}
                tintColor={COLORS.primary}
              />
            }

            ListEmptyComponent={renderEmpty}

            initialNumToRender={10}
            maxToRenderPerBatch={10}
            windowSize={5}
          />

        </>

      )}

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


  // HEADER

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 18,
    gap: 12,
  },

  backButton: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },

  headerInformation: {
    flex: 1,
  },

  headerTitle: {
    fontSize: 19,
    fontWeight: '700',
    color: COLORS.text,
  },

  headerSubtitle: {
    fontSize: 12,
    color: COLORS.secondaryText,
    marginTop: 4,
  },

  refreshButton: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },


  // EMPLOYEE INFORMATION

  employeeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    marginHorizontal: 16,
    marginBottom: 14,
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
  },

  employeeAvatar: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#EFF6FF',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },

  employeeAvatarText: {
    fontSize: 23,
    fontWeight: '700',
    color: COLORS.primary,
  },

  employeeInformation: {
    flex: 1,
  },

  employeeName: {
    fontSize: 17,
    fontWeight: '700',
    color: COLORS.text,
  },

  employeeCode: {
    fontSize: 11,
    fontWeight: '500',
    color: COLORS.secondaryText,
    marginTop: 5,
  },

  employeeDesignation: {
    fontSize: 13,
    color: COLORS.secondaryText,
    marginTop: 4,
  },

  employeeStatusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 5,
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 6,
    marginTop: 8,
  },

  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },

  employeeStatusText: {
    fontSize: 10,
    fontWeight: '600',
  },


  // MONTH SELECTOR

  monthCard: {
    marginHorizontal: 16,
    marginBottom: 18,
    padding: 12,
    backgroundColor: COLORS.white,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
  },

  monthSelector: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },

  monthArrowButton: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: '#EFF6FF',
    alignItems: 'center',
    justifyContent: 'center',
  },

  monthArrowDisabled: {
    backgroundColor: '#F1F5F9',
  },

  monthInformation: {
    flex: 1,
    alignItems: 'center',
    paddingHorizontal: 8,
  },

  monthLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },

  monthLabel: {
    fontSize: 11,
    fontWeight: '500',
    color: COLORS.secondaryText,
  },

  selectedMonth: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.text,
    marginTop: 5,
    textAlign: 'center',
  },

  currentMonthButton: {
    alignSelf: 'center',
    marginTop: 12,
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: '#EFF6FF',
  },

  currentMonthButtonActive: {
    backgroundColor: COLORS.primaryLight,
  },

  currentMonthButtonText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.primary,
  },


  // HISTORY INFORMATION

  historyInformation: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    marginBottom: 12,
  },

  historyTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.text,
  },

  recordCount: {
    fontSize: 12,
    fontWeight: '500',
    color: COLORS.secondaryText,
  },


  // ATTENDANCE LIST

  listContent: {
    paddingHorizontal: 16,
    paddingBottom: 24,
  },

  emptyListContent: {
    flexGrow: 1,
  },


  // ATTENDANCE HISTORY CARD

  historyCard: {
    backgroundColor: COLORS.white,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 14,
    marginBottom: 12,
  },

  historyHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },

  dateBox: {
    width: 50,
    height: 54,
    borderRadius: 12,
    backgroundColor: '#EFF6FF',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },

  dateBoxDay: {
    fontSize: 22,
    fontWeight: '700',
    color: COLORS.primary,
  },

  dateBoxWeekday: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.primary,
    marginTop: 1,
  },

  historyDateInformation: {
    flex: 1,
  },

  historyDate: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.text,
  },

  historyWeekday: {
    fontSize: 12,
    color: COLORS.secondaryText,
    marginTop: 5,
  },

  historyStatusContainer: {
    flexDirection: 'row',
    marginTop: 12,
  },


  // ATTENDANCE STATUS

  attendanceStatusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 6,
  },

  attendanceStatusText: {
    fontSize: 11,
    fontWeight: '600',
  },


  // DIVIDERS

  cardDivider: {
    height: 1,
    backgroundColor: COLORS.border,
    marginVertical: 14,
  },

  verticalDivider: {
    width: 1,
    backgroundColor: COLORS.border,
    alignSelf: 'stretch',
    marginHorizontal: 6,
  },


  // ATTENDANCE TIMINGS

  attendanceTimes: {
    flexDirection: 'row',
    alignItems: 'center',
  },

  timeItem: {
    flex: 1,
    alignItems: 'center',
  },

  timeLabel: {
    fontSize: 10,
    fontWeight: '500',
    color: COLORS.secondaryText,
    marginTop: 6,
    textAlign: 'center',
  },

  timeValue: {
    fontSize: 12,
    fontWeight: '700',
    marginTop: 5,
    textAlign: 'center',
  },


  // LOADING STATE

  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },

  loadingText: {
    fontSize: 13,
    color: COLORS.secondaryText,
    marginTop: 12,
  },


  // EMPTY STATE

  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    paddingVertical: 40,
  },

  emptyIconContainer: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },

  emptyTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: COLORS.text,
    textAlign: 'center',
  },

  emptyDescription: {
    fontSize: 13,
    color: COLORS.secondaryText,
    textAlign: 'center',
    lineHeight: 21,
    marginTop: 8,
  },

  emptyActionButton: {
    marginTop: 18,
    backgroundColor: '#EFF6FF',
    paddingHorizontal: 18,
    paddingVertical: 11,
    borderRadius: 9,
  },

  emptyActionText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.primary,
  },


  // ERROR STATE

  errorContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },

  errorIconContainer: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: COLORS.dangerLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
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
    marginTop: 20,
  },

  retryButtonText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.white,
  },

});

export default EmployeeAttendanceScreen;