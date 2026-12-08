import React, {
  useState,
  useRef,
  useCallback,
} from 'react';

import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  ScrollView,
  ActivityIndicator,
  RefreshControl,
  Alert,
  Modal,
} from 'react-native';

import {SafeAreaView} from 'react-native-safe-area-context';

import {useFocusEffect} from '@react-navigation/native';

import Icon from 'react-native-vector-icons/Feather';

import {useAuth} from '../../context/AuthContext';

import ApplyLeaveModal from '../../components/ApplyLeaveModal';

import LeaveDetailsModal from '../../components/LeaveDetailsModal';

import {
  LEAVE_STATUSES,
  getEmployeeLeaves,
  getLeaveById,
  getLeaveTypeLabel,
  getLeaveStatusConfig,
  formatLeaveDate,
} from '../../services/leaveService';


// ==================================================
// CONSTANTS
// ==================================================

const PAGE_SIZE = 20;

const LEAVE_TYPE_ICONS = {
  sick_leave: 'activity',
  emergency_leave: 'alert-circle',
};


// ==================================================
// LEAVE REQUEST CARD
// ==================================================

const LeaveCard = ({
  leave,
  onPress,
  disabled,
}) => {

  const statusConfig = getLeaveStatusConfig(
    leave.status,
  );

  const leaveTypeLabel = getLeaveTypeLabel(
    leave.leave_type,
  );

  const leaveTypeIcon =
    LEAVE_TYPE_ICONS[leave.leave_type] ||
    'calendar';

  const totalDays = leave.total_days ?? 0;

  const dateRange =
    leave.start_date === leave.end_date
      ? formatLeaveDate(leave.start_date)
      : `${formatLeaveDate(
          leave.start_date,
        )} - ${formatLeaveDate(
          leave.end_date,
        )}`;

  const appliedDate = leave.created_at
    ? new Date(leave.created_at)
    : null;

  const appliedOn =
    appliedDate &&
    Number.isFinite(appliedDate.getTime())
      ? appliedDate.toLocaleDateString(
          'en-GB',
          {
            timeZone: 'Asia/Kolkata',
            day: '2-digit',
            month: 'short',
            year: 'numeric',
          },
        )
      : '--';

  return (

    <TouchableOpacity
      style={styles.leaveCard}
      activeOpacity={0.7}
      disabled={disabled}
      onPress={() => onPress(leave)}
      accessibilityRole="button"
      accessibilityLabel={`View ${leaveTypeLabel} details`}
    >

      {/* LEAVE TYPE AND STATUS */}

      <View style={styles.cardHeader}>

        <View style={styles.leaveIcon}>

          <Icon
            name={leaveTypeIcon}
            size={23}
            color="#2563EB"
          />

        </View>

        <View style={styles.leaveTypeContent}>

          <Text style={styles.leaveTypeName}>
            {leaveTypeLabel}
          </Text>

          <Text style={styles.leaveDays}>
            {totalDays}{' '}
            {totalDays === 1 ? 'Day' : 'Days'}
          </Text>

        </View>

        <View
          style={[
            styles.statusBadge,
            {
              backgroundColor:
                statusConfig.background,
            },
          ]}
        >

          <Icon
            name={statusConfig.icon}
            size={12}
            color={statusConfig.color}
          />

          <Text
            style={[
              styles.statusText,
              {
                color: statusConfig.color,
              },
            ]}
          >
            {statusConfig.label}
          </Text>

        </View>

      </View>

      {/* LEAVE DATE RANGE */}

      <View style={styles.dateRow}>

        <Icon
          name="calendar"
          size={16}
          color="#64748B"
        />

        <Text style={styles.dateRangeText}>
          {dateRange}
        </Text>

      </View>

      {/* CARD FOOTER */}

      <View style={styles.cardFooter}>

        <Text style={styles.appliedDate}>
          Applied: {appliedOn}
        </Text>

        <View style={styles.viewDetails}>

          <Text style={styles.viewDetailsText}>
            View Details
          </Text>

          <Icon
            name="chevron-right"
            size={17}
            color="#2563EB"
          />

        </View>

      </View>

    </TouchableOpacity>

  );

};


// ==================================================
// EMPLOYEE LEAVES SCREEN
// ==================================================

const LeavesScreen = () => {

  const {employee} = useAuth();

  const employeeId = employee?.id;


  // ==================================================
  // LEAVE HISTORY STATES
  // ==================================================

  const [leaves, setLeaves] = useState([]);

  const [selectedStatus, setSelectedStatus] =
    useState('all');

  const [total, setTotal] = useState(0);

  const [page, setPage] = useState(1);

  const [hasMore, setHasMore] =
    useState(false);


  // ==================================================
  // LOADING STATES
  // ==================================================

  const [loading, setLoading] =
    useState(true);

  const [refreshing, setRefreshing] =
    useState(false);

  const [loadingMore, setLoadingMore] =
    useState(false);

  const [detailsLoading, setDetailsLoading] =
    useState(false);


  // ==================================================
  // ERROR STATES
  // ==================================================

  const [error, setError] =
    useState('');

  const [paginationError, setPaginationError] =
    useState('');


  // ==================================================
  // MODAL STATES
  // ==================================================

  const [applyModalVisible, setApplyModalVisible] =
    useState(false);

  const [detailsModalVisible, setDetailsModalVisible] =
    useState(false);

  const [selectedLeave, setSelectedLeave] =
    useState(null);


  // ==================================================
  // REQUEST CONTROL REFERENCES
  // ==================================================

  const requestIdRef = useRef(0);

  const detailsRequestIdRef = useRef(0);

  const requestInProgressRef = useRef(false);

  const detailsInProgressRef = useRef(false);

  const focusedRef = useRef(false);

  const loadedQueryRef = useRef(null);

  const [loadedQueryKey, setLoadedQueryKey] =
    useState(null);

  const queryKey =
    `${employeeId || ''}:${selectedStatus}`;


  // ==================================================
  // FETCH EMPLOYEE LEAVE REQUESTS
  // ==================================================

  const fetchLeaveRequests = useCallback(

    async ({
      requestedPage = 1,
      mode = 'initial',
      throwOnError = false,
    } = {}) => {

      if (!focusedRef.current) {
        return;
      }

      if (!employeeId) {

        const message =
          'Employee information is unavailable.';

        setLeaves([]);
        setTotal(0);
        setHasMore(false);
        setError(message);
        setLoading(false);
        setRefreshing(false);
        setLoadingMore(false);

        if (throwOnError) {
          throw new Error(message);
        }

        return;

      }

      // Prevent duplicate pagination requests

      if (
        mode === 'more' &&
        requestInProgressRef.current
      ) {
        return;
      }

      const currentRequestId =
        ++requestIdRef.current;

      requestInProgressRef.current = true;

      // Reset errors

      setError('');
      setPaginationError('');

      // Configure loading states

      setLoading(mode === 'initial');
      setRefreshing(mode === 'refresh');
      setLoadingMore(mode === 'more');

      if (mode === 'initial') {

        setLeaves([]);
        setTotal(0);
        setPage(1);
        setHasMore(false);

        loadedQueryRef.current = null;

        setLoadedQueryKey(null);

      }

      try {

        const result = await getEmployeeLeaves(
          employeeId,
          selectedStatus,
          requestedPage,
          PAGE_SIZE,
        );

        // Ignore outdated requests

        if (
          currentRequestId !== requestIdRef.current ||
          !focusedRef.current
        ) {
          return;
        }

        // Append or replace records

        if (mode === 'more') {

          setLeaves(previousLeaves => {

            const existingIds = new Set(
              previousLeaves.map(
                item => item.id,
              ),
            );

            const newLeaves = result.leaves.filter(
              item => !existingIds.has(item.id),
            );

            return [
              ...previousLeaves,
              ...newLeaves,
            ];

          });

        } else {

          setLeaves(result.leaves);

        }

        setTotal(result.total);
        setPage(result.page);
        setHasMore(result.hasMore);

        loadedQueryRef.current = queryKey;

        setLoadedQueryKey(queryKey);

      } catch (err) {

        if (
          currentRequestId !== requestIdRef.current ||
          !focusedRef.current
        ) {
          return;
        }

        const message =
          err.message ||
          'Unable to fetch leave requests.';

        if (mode === 'more') {

          setPaginationError(message);

        } else {

          setError(message);

        }

        if (throwOnError) {
          throw err;
        }

      } finally {

        if (
          currentRequestId === requestIdRef.current &&
          focusedRef.current
        ) {

          requestInProgressRef.current = false;

          setLoading(false);
          setRefreshing(false);
          setLoadingMore(false);

        }

      }

    },

    [
      employeeId,
      selectedStatus,
      queryKey,
    ],

  );


  // ==================================================
  // FETCH DATA WHEN SCREEN IS FOCUSED
  // ==================================================

  useFocusEffect(

    useCallback(() => {

      focusedRef.current = true;

      // Reset previous details loading state

      setDetailsLoading(false);

      const sameQuery =
        loadedQueryRef.current === queryKey;

      fetchLeaveRequests({
        requestedPage: 1,
        mode: sameQuery
          ? 'refresh'
          : 'initial',
      });

      return () => {

        focusedRef.current = false;

        requestIdRef.current += 1;

        detailsRequestIdRef.current += 1;

        requestInProgressRef.current = false;

        detailsInProgressRef.current = false;

      };

    }, [
      fetchLeaveRequests,
      queryKey,
    ]),

  );


  // ==================================================
  // HANDLE STATUS FILTER
  // ==================================================

  const handleStatusChange = status => {

    if (
      status === selectedStatus ||
      detailsInProgressRef.current
    ) {
      return;
    }

    // Invalidate previous requests immediately

    requestIdRef.current += 1;

    requestInProgressRef.current = false;

    loadedQueryRef.current = null;

    setLoadedQueryKey(null);
    setSelectedStatus(status);
    setLeaves([]);
    setTotal(0);
    setPage(1);
    setHasMore(false);
    setError('');
    setPaginationError('');
    setLoading(true);

  };


  // ==================================================
  // PULL TO REFRESH
  // ==================================================

  const handleRefresh = () => {

    return fetchLeaveRequests({
      requestedPage: 1,
      mode: 'refresh',
    });

  };


  // ==================================================
  // LOAD MORE LEAVE REQUESTS
  // ==================================================

  const handleLoadMore = () => {

    if (
      loading ||
      refreshing ||
      loadingMore ||
      !hasMore ||
      requestInProgressRef.current ||
      loadedQueryRef.current !== queryKey
    ) {
      return;
    }

    fetchLeaveRequests({
      requestedPage: page + 1,
      mode: 'more',
    });

  };


  // ==================================================
  // OPEN APPLY LEAVE MODAL
  // ==================================================

  const handleApplyLeave = () => {

    if (
      !employeeId ||
      detailsInProgressRef.current ||
      detailsModalVisible ||
      !focusedRef.current
    ) {
      return;
    }

    setApplyModalVisible(true);

  };


  // ==================================================
  // CLOSE APPLY LEAVE MODAL
  // ==================================================

  const handleCloseApplyModal = () => {

    setApplyModalVisible(false);

  };


  // ==================================================
  // OPEN LEAVE DETAILS MODAL
  // ==================================================

  const handleLeavePress = async leave => {

    if (
      !leave?.id ||
      !employeeId ||
      applyModalVisible ||
      detailsModalVisible ||
      detailsInProgressRef.current ||
      !focusedRef.current
    ) {
      return;
    }

    const currentRequestId =
      ++detailsRequestIdRef.current;

    detailsInProgressRef.current = true;

    setDetailsLoading(true);

    try {

      // Fetch latest details before opening modal

      const latestLeave = await getLeaveById(
        leave.id,
      );

      if (
        currentRequestId !== detailsRequestIdRef.current ||
        !focusedRef.current
      ) {
        return;
      }

      // Verify employee ownership

      if (latestLeave.employee_id !== employeeId) {

        throw new Error(
          'Unable to access this leave request.',
        );

      }

      setSelectedLeave(latestLeave);

      // Close loading popup

      setDetailsLoading(false);

      // Open actual leave details modal

      setDetailsModalVisible(true);

    } catch (err) {

      if (
        currentRequestId !== detailsRequestIdRef.current ||
        !focusedRef.current
      ) {
        return;
      }

      setDetailsLoading(false);

      Alert.alert(
        'Error',
        err.message ||
          'Unable to fetch leave details.',
      );

    } finally {

      if (
        currentRequestId === detailsRequestIdRef.current &&
        focusedRef.current
      ) {

        detailsInProgressRef.current = false;

        setDetailsLoading(false);

      }

    }

  };


  // ==================================================
  // CLOSE LEAVE DETAILS MODAL
  // ==================================================

  const handleCloseDetailsModal = () => {

    setDetailsModalVisible(false);

    setSelectedLeave(null);

  };


  // ==================================================
  // AFTER APPLYING OR CANCELLING LEAVE
  // ==================================================

  const handleLeaveSuccess = async () => {

    setApplyModalVisible(false);

    setDetailsModalVisible(false);

    setSelectedLeave(null);

    // Refresh current status filter

    await fetchLeaveRequests({
      requestedPage: 1,
      mode: 'refresh',
      throwOnError: true,
    });

  };


  // ==================================================
  // VISIBLE LEAVE REQUESTS
  // ==================================================

  const isCurrentQuery =
    loadedQueryKey === queryKey;

  const visibleLeaves =
    isCurrentQuery
      ? leaves
      : [];

  const visibleTotal =
    isCurrentQuery
      ? total
      : 0;


  // ==================================================
  // RENDER LEAVE CARD
  // ==================================================

  const renderLeaveCard = ({item}) => (

    <LeaveCard
      leave={item}
      onPress={handleLeavePress}
      disabled={
        detailsLoading ||
        applyModalVisible ||
        detailsModalVisible
      }
    />

  );


  // ==================================================
  // RENDER EMPTY STATE
  // ==================================================

  const renderEmptyState = () => {

    if (
      loading ||
      refreshing ||
      error
    ) {
      return null;
    }

    const statusLabel = LEAVE_STATUSES.find(
      item => item.value === selectedStatus,
    )?.label;

    return (

      <View style={styles.emptyContainer}>

        <View style={styles.emptyIcon}>

          <Icon
            name="calendar"
            size={36}
            color="#94A3B8"
          />

        </View>

        <Text style={styles.emptyTitle}>

          {selectedStatus === 'all'
            ? 'No Leave Requests'
            : `No ${statusLabel} Requests`}

        </Text>

        <Text style={styles.emptyDescription}>

          {selectedStatus === 'all'
            ? 'Your leave requests will appear here once you apply for leave.'
            : `You do not have any ${statusLabel?.toLowerCase()} leave requests.`}

        </Text>

        {selectedStatus === 'all' && !!employeeId && (

          <TouchableOpacity
            style={styles.emptyApplyButton}
            activeOpacity={0.7}
            onPress={handleApplyLeave}
            disabled={detailsLoading}
          >

            <Icon
              name="plus"
              size={18}
              color="#2563EB"
            />

            <Text style={styles.emptyApplyText}>
              Apply Leave
            </Text>

          </TouchableOpacity>

        )}

      </View>

    );

  };


  // ==================================================
  // RENDER LIST FOOTER
  // ==================================================

  const renderListFooter = () => {

    if (loadingMore) {

      return (

        <View style={styles.listFooter}>

          <ActivityIndicator
            size="small"
            color="#2563EB"
          />

          <Text style={styles.footerText}>
            Loading more requests...
          </Text>

        </View>

      );

    }

    if (paginationError) {

      return (

        <View style={styles.listFooter}>

          <Text style={styles.paginationErrorText}>
            {paginationError}
          </Text>

          <TouchableOpacity
            style={styles.retryButton}
            onPress={handleLoadMore}
            activeOpacity={0.7}
          >

            <Text style={styles.retryButtonText}>
              Retry
            </Text>

          </TouchableOpacity>

        </View>

      );

    }

    if (hasMore && isCurrentQuery) {

      return (

        <TouchableOpacity
          style={styles.loadMoreButton}
          activeOpacity={0.7}
          onPress={handleLoadMore}
          disabled={refreshing}
        >

          <Text style={styles.loadMoreText}>
            Load More
          </Text>

          <Icon
            name="chevron-down"
            size={17}
            color="#2563EB"
          />

        </TouchableOpacity>

      );

    }

    if (visibleLeaves.length > 0) {

      return (

        <View style={styles.listFooter}>

          <Text style={styles.footerText}>
            Showing {visibleLeaves.length} of {visibleTotal} requests
          </Text>

        </View>

      );

    }

    return null;

  };


  // ==================================================
  // RENDER SCREEN
  // ==================================================

  return (

    <SafeAreaView
      style={styles.container}
      edges={['top', 'left', 'right']}
    >

      {/* ======================================== */}
      {/* SCREEN HEADER */}
      {/* ======================================== */}

      <View style={styles.header}>

        <View style={styles.headerContent}>

          <Text style={styles.title}>
            My Leaves
          </Text>

          <Text style={styles.subtitle}>
            Manage your leave requests
          </Text>

        </View>

        <TouchableOpacity
          style={[
            styles.applyButton,
            (!employeeId || detailsLoading) &&
              styles.disabledButton,
          ]}
          activeOpacity={0.7}
          onPress={handleApplyLeave}
          disabled={!employeeId || detailsLoading}
        >

          <Icon
            name="plus"
            size={19}
            color="#FFFFFF"
          />

          <Text style={styles.applyButtonText}>
            Apply Leave
          </Text>

        </TouchableOpacity>

      </View>


      {/* ======================================== */}
      {/* STATUS FILTERS */}
      {/* ======================================== */}

      <View style={styles.filterContainer}>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={
            styles.filterContent
          }
        >

          {LEAVE_STATUSES.map(item => {

            const selected =
              selectedStatus === item.value;

            return (

              <TouchableOpacity
                key={item.value}
                style={[
                  styles.filterButton,
                  selected &&
                    styles.selectedFilterButton,
                ]}
                activeOpacity={0.7}
                disabled={detailsLoading}
                onPress={() =>
                  handleStatusChange(item.value)
                }
                accessibilityRole="button"
                accessibilityState={{
                  selected,
                }}
              >

                <Text
                  style={[
                    styles.filterText,
                    selected &&
                      styles.selectedFilterText,
                  ]}
                >
                  {item.label}
                </Text>

              </TouchableOpacity>

            );

          })}

        </ScrollView>

      </View>


      {/* ======================================== */}
      {/* LEAVE HISTORY HEADER */}
      {/* ======================================== */}

      <View style={styles.historyHeader}>

        <Text style={styles.historyTitle}>
          Leave History
        </Text>

        <Text style={styles.requestCount}>

          {visibleTotal}{' '}

          {visibleTotal === 1
            ? 'Request'
            : 'Requests'}

        </Text>

      </View>


      {/* ======================================== */}
      {/* LOADING STATE */}
      {/* ======================================== */}

      {loading ? (

        <View style={styles.centerContainer}>

          <ActivityIndicator
            size="large"
            color="#2563EB"
          />

          <Text style={styles.loadingText}>
            Loading leave requests...
          </Text>

        </View>

      ) : error && visibleLeaves.length === 0 ? (

        /* ERROR STATE */

        <View style={styles.centerContainer}>

          <View style={styles.errorIcon}>

            <Icon
              name="alert-circle"
              size={34}
              color="#DC2626"
            />

          </View>

          <Text style={styles.errorTitle}>
            Unable to Load Leaves
          </Text>

          <Text style={styles.errorDescription}>
            {error}
          </Text>

          <TouchableOpacity
            style={styles.retryButton}
            activeOpacity={0.7}
            onPress={() =>
              fetchLeaveRequests({
                requestedPage: 1,
                mode: 'initial',
              })
            }
          >

            <Icon
              name="refresh-cw"
              size={16}
              color="#FFFFFF"
            />

            <Text style={styles.retryButtonText}>
              Try Again
            </Text>

          </TouchableOpacity>

        </View>

      ) : (

        /* LEAVE HISTORY LIST */

        <FlatList
          data={visibleLeaves}
          keyExtractor={item => item.id}
          renderItem={renderLeaveCard}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[
            styles.listContent,
            visibleLeaves.length === 0 &&
              styles.emptyListContent,
          ]}
          ListHeaderComponent={

            error ? (

              <View style={styles.inlineError}>

                <Icon
                  name="alert-circle"
                  size={18}
                  color="#DC2626"
                />

                <Text style={styles.inlineErrorText}>
                  {error}
                </Text>

                <TouchableOpacity
                  onPress={handleRefresh}
                >

                  <Text style={styles.inlineRetryText}>
                    Retry
                  </Text>

                </TouchableOpacity>

              </View>

            ) : null

          }
          ListEmptyComponent={renderEmptyState}
          ListFooterComponent={renderListFooter}
          refreshControl={

            <RefreshControl
              refreshing={refreshing}
              onRefresh={handleRefresh}
              colors={['#2563EB']}
              tintColor="#2563EB"
            />

          }
        />

      )}


      {/* ======================================== */}
      {/* FULL SCREEN DETAILS LOADING MODAL */}
      {/* ======================================== */}

      <Modal
        visible={
          detailsLoading &&
          !detailsModalVisible &&
          !applyModalVisible
        }
        transparent
        animationType="none"
        statusBarTranslucent
        onRequestClose={() => {}}
      >

        <View style={styles.detailsLoadingOverlay}>

          <View style={styles.detailsLoadingCard}>

            <ActivityIndicator
              size="large"
              color="#2563EB"
            />

            <Text style={styles.detailsLoadingText}>
              Loading leave details...
            </Text>

          </View>

        </View>

      </Modal>


      {/* ======================================== */}
      {/* APPLY LEAVE MODAL */}
      {/* ======================================== */}

      <ApplyLeaveModal
        visible={
          applyModalVisible &&
          !detailsLoading &&
          !detailsModalVisible
        }
        onClose={handleCloseApplyModal}
        onSuccess={handleLeaveSuccess}
      />


      {/* ======================================== */}
      {/* LEAVE DETAILS MODAL */}
      {/* ======================================== */}

      <LeaveDetailsModal
        visible={
          detailsModalVisible &&
          !detailsLoading &&
          !applyModalVisible
        }
        leaveRequest={selectedLeave}
        onClose={handleCloseDetailsModal}
        onSuccess={handleLeaveSuccess}
      />

    </SafeAreaView>

  );

};


export default LeavesScreen;


// ==================================================
// STYLES
// ==================================================

const styles = StyleSheet.create({

  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },


  // SCREEN HEADER

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 20,
    backgroundColor: '#FFFFFF',
  },

  headerContent: {
    flex: 1,
    marginRight: 10,
  },

  title: {
    fontSize: 25,
    fontWeight: '700',
    color: '#0F172A',
  },

  subtitle: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 5,
  },

  applyButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#2563EB',
    paddingHorizontal: 13,
    height: 44,
    borderRadius: 10,
  },

  applyButtonText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#FFFFFF',
    marginLeft: 5,
  },

  disabledButton: {
    opacity: 0.6,
  },


  // STATUS FILTERS

  filterContainer: {
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
    paddingBottom: 14,
  },

  filterContent: {
    paddingHorizontal: 20,
    alignItems: 'center',
  },

  filterButton: {
    paddingHorizontal: 15,
    paddingVertical: 9,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    backgroundColor: '#FFFFFF',
    marginRight: 8,
  },

  selectedFilterButton: {
    backgroundColor: '#2563EB',
    borderColor: '#2563EB',
  },

  filterText: {
    fontSize: 12,
    fontWeight: '500',
    color: '#64748B',
  },

  selectedFilterText: {
    color: '#FFFFFF',
    fontWeight: '600',
  },


  // LEAVE HISTORY HEADER

  historyHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 14,
  },

  historyTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#0F172A',
  },

  requestCount: {
    fontSize: 12,
    color: '#64748B',
    fontWeight: '500',
  },


  // LEAVE LIST

  listContent: {
    paddingHorizontal: 20,
    paddingBottom: 20,
  },

  emptyListContent: {
    flexGrow: 1,
  },


  // LEAVE CARD

  leaveCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 15,
    marginBottom: 12,
  },

  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },

  leaveIcon: {
    width: 46,
    height: 46,
    borderRadius: 12,
    backgroundColor: '#EFF6FF',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },

  leaveTypeContent: {
    flex: 1,
  },

  leaveTypeName: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0F172A',
  },

  leaveDays: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 5,
  },


  // STATUS BADGE

  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 6,
    borderRadius: 7,
    marginLeft: 5,
  },

  statusText: {
    fontSize: 10,
    fontWeight: '600',
    marginLeft: 4,
  },


  // LEAVE DATE RANGE

  dateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 16,
  },

  dateRangeText: {
    flex: 1,
    fontSize: 13,
    color: '#334155',
    fontWeight: '500',
    marginLeft: 8,
  },


  // CARD FOOTER

  cardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
    marginTop: 15,
    paddingTop: 13,
  },

  appliedDate: {
    flex: 1,
    fontSize: 11,
    color: '#64748B',
  },

  viewDetails: {
    flexDirection: 'row',
    alignItems: 'center',
    marginLeft: 8,
  },

  viewDetailsText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#2563EB',
  },


  // LOADING STATE

  centerContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 30,
    paddingBottom: 40,
  },

  loadingText: {
    fontSize: 13,
    color: '#64748B',
    marginTop: 15,
  },


  // EMPTY STATE

  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingBottom: 50,
  },

  emptyIcon: {
    width: 86,
    height: 86,
    borderRadius: 43,
    backgroundColor: '#E2E8F0',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
  },

  emptyTitle: {
    fontSize: 19,
    fontWeight: '700',
    color: '#0F172A',
    textAlign: 'center',
  },

  emptyDescription: {
    fontSize: 13,
    lineHeight: 21,
    color: '#64748B',
    textAlign: 'center',
    marginTop: 10,
  },

  emptyApplyButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#EFF6FF',
    borderRadius: 10,
    paddingHorizontal: 20,
    paddingVertical: 12,
    marginTop: 20,
  },

  emptyApplyText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#2563EB',
    marginLeft: 6,
  },


  // ERROR STATE

  errorIcon: {
    width: 78,
    height: 78,
    borderRadius: 39,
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
    lineHeight: 21,
    marginTop: 10,
  },

  retryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#2563EB',
    borderRadius: 10,
    paddingHorizontal: 20,
    paddingVertical: 12,
    marginTop: 16,
  },

  retryButtonText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#FFFFFF',
    marginHorizontal: 4,
  },

  inlineError: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEF2F2',
    borderRadius: 10,
    padding: 12,
    marginBottom: 12,
  },

  inlineErrorText: {
    flex: 1,
    fontSize: 12,
    color: '#DC2626',
    marginHorizontal: 8,
  },

  inlineRetryText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#DC2626',
  },


  // PAGINATION

  listFooter: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 20,
  },

  footerText: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 8,
  },

  paginationErrorText: {
    fontSize: 12,
    color: '#DC2626',
    textAlign: 'center',
  },

  loadMoreButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 13,
    backgroundColor: '#EFF6FF',
    borderRadius: 10,
    marginTop: 4,
    marginBottom: 10,
  },

  loadMoreText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#2563EB',
    marginRight: 6,
  },


  // FULL SCREEN DETAILS LOADING MODAL

  detailsLoadingOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.35)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },

  detailsLoadingCard: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 28,
    paddingVertical: 25,
    borderRadius: 16,
    alignItems: 'center',
    elevation: 8,
  },

  detailsLoadingText: {
    fontSize: 13,
    fontWeight: '500',
    color: '#475569',
    marginTop: 14,
  },

});