import React, {
  useEffect,
  useRef,
  useState,
} from 'react';

import {
  View,
  Text,
  Modal,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  ScrollView,
  Alert,
} from 'react-native';

import Icon from 'react-native-vector-icons/Feather';

import {
  approveLeave,
  rejectLeave,
  getLeaveTypeLabel,
  getLeaveStatusConfig,
  formatLeaveDate,
  formatLeaveDateTime,
} from '../services/leaveService';


// ==================================================
// STATUS MESSAGES
// ==================================================

const STATUS_MESSAGES = {
  pending:
    'This leave request is waiting for your approval.',

  approved:
    'This leave request has been approved.',

  rejected:
    'This leave request has been rejected.',

  cancelled:
    'This leave request was cancelled by the employee.',
};


// ==================================================
// GET EMPLOYEE INITIALS
// ==================================================

const getInitials = name => {

  if (!name?.trim()) {
    return 'EM';
  }

  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map(word => word.charAt(0))
    .join('')
    .toUpperCase();

};


// ==================================================
// REUSABLE INFORMATION ROW
// ==================================================

const InfoRow = ({
  icon,
  label,
  value,
  last = false,
}) => (

  <View
    style={[
      styles.infoRow,
      last && styles.lastInfoRow,
    ]}
  >

    <View style={styles.infoIcon}>

      <Icon
        name={icon}
        size={18}
        color="#64748B"
      />

    </View>

    <View style={styles.infoContent}>

      <Text style={styles.infoLabel}>
        {label}
      </Text>

      <Text style={styles.infoValue}>
        {value ?? '--'}
      </Text>

    </View>

  </View>

);


// ==================================================
// COMPANY LEAVE DETAILS MODAL
// ==================================================

const CompanyLeaveDetailsModal = ({
  visible,
  leaveRequest,
  onClose,
  onSuccess,
}) => {

  const [processingAction, setProcessingAction] =
    useState(null);

  const [error, setError] =
    useState('');

  const processingRef = useRef(false);

  const confirmationRef = useRef(false);

  const processing = processingAction !== null;


  // ==================================================
  // RESET MODAL STATE
  // ==================================================

  useEffect(() => {

    if (visible) {

      setError('');

      confirmationRef.current = false;

    }

  }, [visible, leaveRequest?.id]);


  // ==================================================
  // CLOSE MODAL
  // ==================================================

  const handleClose = () => {

    if (
      processingRef.current ||
      confirmationRef.current
    ) {
      return;
    }

    setError('');

    onClose?.();

  };


  // ==================================================
  // APPROVE OR REJECT LEAVE REQUEST
  // ==================================================

  const processLeaveRequest = async action => {

    if (
      processingRef.current ||
      !leaveRequest?.id ||
      leaveRequest.status !== 'pending' ||
      !['approve', 'reject'].includes(action)
    ) {
      return;
    }


    processingRef.current = true;

    setProcessingAction(action);

    setError('');

    let updatedLeave;


    try {

      if (action === 'approve') {

        updatedLeave = await approveLeave(
          leaveRequest.id,
        );

      } else {

        updatedLeave = await rejectLeave(
          leaveRequest.id,
        );

      }

    } catch (err) {

      setError(

        err.message ||

        `Unable to ${action} leave request. Please try again.`,

      );

      return;

    } finally {

      processingRef.current = false;

      setProcessingAction(null);

    }


    // Close modal after successful operation

    onClose?.();


    const actionLabel =
      action === 'approve'
        ? 'approved'
        : 'rejected';


    // Refresh company leave request list

    try {

      await onSuccess?.(updatedLeave);

    } catch {

      Alert.alert(

        'Leave Updated',

        `The leave request was ${actionLabel} successfully. Please refresh the leave request list.`,

      );

      return;

    }


    Alert.alert(

      'Success',

      `Leave request ${actionLabel} successfully.`,

    );

  };


  // ==================================================
  // APPROVE / REJECT CONFIRMATION
  // ==================================================

  const handleConfirmation = action => {

    if (
      processingRef.current ||
      confirmationRef.current ||
      !leaveRequest?.id ||
      leaveRequest.status !== 'pending'
    ) {
      return;
    }


    if (!['approve', 'reject'].includes(action)) {
      return;
    }


    confirmationRef.current = true;


    const isApprove = action === 'approve';

    const actionLabel =
      isApprove ? 'Approve' : 'Reject';


    Alert.alert(

      `${actionLabel} Leave Request`,

      `Are you sure you want to ${action} this employee's leave request?`,

      [

        {
          text: 'Cancel',

          style: 'cancel',

          onPress: () => {

            confirmationRef.current = false;

          },
        },

        {
          text: `Yes, ${actionLabel}`,

          style: isApprove
            ? 'default'
            : 'destructive',

          onPress: () => {

            confirmationRef.current = false;

            processLeaveRequest(action);

          },
        },

      ],

      {
        cancelable: false,
      },

    );

  };


  // ==================================================
  // VALIDATE SELECTED LEAVE
  // ==================================================

  if (!leaveRequest) {
    return null;
  }


  // ==================================================
  // EMPLOYEE INFORMATION
  // ==================================================

  const employee = leaveRequest.employee;

  const employeeName =
    employee?.employee_name || 'Unknown Employee';

  const employeeCode =
    employee?.employee_code || '--';

  const designation =
    employee?.designation || 'Not specified';

  const initials = getInitials(employeeName);


  // ==================================================
  // LEAVE INFORMATION
  // ==================================================

  const statusConfig = getLeaveStatusConfig(
    leaveRequest.status,
  );

  const leaveTypeLabel = getLeaveTypeLabel(
    leaveRequest.leave_type,
  );

  const totalDays =
    leaveRequest.total_days ?? 0;

  const isPending =
    leaveRequest.status === 'pending';

  const statusMessage =
    STATUS_MESSAGES[leaveRequest.status] ||
    'Leave status is unavailable.';


  // ==================================================
  // RENDER MODAL
  // ==================================================

  return (

    <Modal

      visible={visible}

      transparent

      animationType="fade"

      statusBarTranslucent

      onRequestClose={handleClose}

    >

      <View style={styles.overlay}>

        <View style={styles.modalContainer}>


          {/* ======================================== */}
          {/* HEADER */}
          {/* ======================================== */}

          <View style={styles.header}>

            <View style={styles.headerContent}>

              <Text style={styles.title}>

                Leave Request Details

              </Text>

              <Text style={styles.subtitle}>

                Review employee leave request

              </Text>

            </View>


            <TouchableOpacity

              style={[
                styles.closeButton,

                processing &&
                  styles.disabledButton,
              ]}

              onPress={handleClose}

              disabled={processing}

              activeOpacity={0.7}

              accessibilityLabel="Close leave request details"

            >

              <Icon
                name="x"
                size={22}
                color="#64748B"
              />

            </TouchableOpacity>

          </View>


          {/* ======================================== */}
          {/* MODAL CONTENT */}
          {/* ======================================== */}

          <ScrollView

            style={styles.scrollView}

            contentContainerStyle={styles.content}

            showsVerticalScrollIndicator={false}

          >


            {/* ====================================== */}
            {/* EMPLOYEE INFORMATION CARD */}
            {/* ====================================== */}

            <View style={styles.employeeCard}>

              <View style={styles.employeeAvatar}>

                <Text style={styles.avatarText}>

                  {initials}

                </Text>

              </View>


              <View style={styles.employeeContent}>

                <Text style={styles.employeeName}>

                  {employeeName}

                </Text>

                <Text style={styles.designation}>

                  {designation}

                </Text>

                <Text style={styles.employeeCode}>

                  {employeeCode}

                </Text>


                {employee?.status === 'inactive' && (

                  <View style={styles.inactiveBadge}>

                    <Text style={styles.inactiveText}>

                      Inactive Employee

                    </Text>

                  </View>

                )}

              </View>

            </View>


            {/* ====================================== */}
            {/* LEAVE STATUS */}
            {/* ====================================== */}

            <View style={styles.statusContainer}>

              <Text style={styles.statusLabel}>

                Request Status

              </Text>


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

                  size={15}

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


            {/* ====================================== */}
            {/* LEAVE INFORMATION */}
            {/* ====================================== */}

            <Text style={styles.sectionTitle}>

              Leave Information

            </Text>


            <View style={styles.infoCard}>

              <InfoRow

                icon={
                  leaveRequest.leave_type === 'sick_leave'
                    ? 'activity'
                    : 'alert-circle'
                }

                label="Leave Type"

                value={leaveTypeLabel}

              />


              <InfoRow

                icon="calendar"

                label="Start Date"

                value={formatLeaveDate(
                  leaveRequest.start_date,
                )}

              />


              <InfoRow

                icon="calendar"

                label="End Date"

                value={formatLeaveDate(
                  leaveRequest.end_date,
                )}

              />


              <InfoRow

                icon="clock"

                label="Total Leave Days"

                value={`${totalDays} ${
                  totalDays === 1
                    ? 'Day'
                    : 'Days'
                }`}

                last

              />

            </View>


            {/* ====================================== */}
            {/* REQUEST INFORMATION */}
            {/* ====================================== */}

            <Text style={styles.sectionTitle}>

              Request Information

            </Text>


            <View style={styles.infoCard}>

              <InfoRow

                icon="send"

                label="Applied On"

                value={formatLeaveDateTime(
                  leaveRequest.created_at,
                )}

                last={
                  !leaveRequest.reviewed_at &&
                  leaveRequest.status !== 'cancelled'
                }

              />


              {/* REVIEWED DATE */}

              {!!leaveRequest.reviewed_at && (

                <InfoRow

                  icon="check-square"

                  label="Reviewed On"

                  value={formatLeaveDateTime(
                    leaveRequest.reviewed_at,
                  )}

                  last={
                    leaveRequest.status !== 'cancelled'
                  }

                />

              )}


              {/* CANCELLED DATE */}

              {leaveRequest.status === 'cancelled' && (

                <InfoRow

                  icon="refresh-cw"

                  label="Last Updated"

                  value={formatLeaveDateTime(
                    leaveRequest.updated_at,
                  )}

                  last

                />

              )}

            </View>


            {/* ====================================== */}
            {/* STATUS MESSAGE */}
            {/* ====================================== */}

            <View

              style={[

                styles.statusMessageContainer,

                {
                  backgroundColor:
                    statusConfig.background,
                },

              ]}

            >

              <Icon

                name={statusConfig.icon}

                size={20}

                color={statusConfig.color}

              />


              <Text

                style={[

                  styles.statusMessageText,

                  {
                    color: statusConfig.color,
                  },

                ]}

              >

                {statusMessage}

              </Text>

            </View>


            {/* ====================================== */}
            {/* ERROR MESSAGE */}
            {/* ====================================== */}

            {!!error && (

              <View style={styles.errorContainer}>

                <Icon

                  name="alert-circle"

                  size={18}

                  color="#DC2626"

                />

                <Text style={styles.errorText}>

                  {error}

                </Text>

              </View>

            )}

          </ScrollView>


          {/* ======================================== */}
          {/* FOOTER */}
          {/* ======================================== */}

          <View style={styles.footer}>

            {isPending ? (

              <>


                {/* REJECT BUTTON */}

                <TouchableOpacity

                  style={[

                    styles.rejectButton,

                    processing &&
                      styles.disabledButton,

                  ]}

                  onPress={() =>
                    handleConfirmation('reject')
                  }

                  disabled={processing}

                  activeOpacity={0.7}

                >

                  {processingAction === 'reject' ? (

                    <ActivityIndicator

                      size="small"

                      color="#DC2626"

                    />

                  ) : (

                    <Icon

                      name="x-circle"

                      size={18}

                      color="#DC2626"

                    />

                  )}


                  <Text style={styles.rejectButtonText}>

                    {processingAction === 'reject'
                      ? 'Rejecting...'
                      : 'Reject'}

                  </Text>

                </TouchableOpacity>


                {/* APPROVE BUTTON */}

                <TouchableOpacity

                  style={[

                    styles.approveButton,

                    processing &&
                      styles.disabledButton,

                  ]}

                  onPress={() =>
                    handleConfirmation('approve')
                  }

                  disabled={processing}

                  activeOpacity={0.7}

                >

                  {processingAction === 'approve' ? (

                    <ActivityIndicator

                      size="small"

                      color="#FFFFFF"

                    />

                  ) : (

                    <Icon

                      name="check-circle"

                      size={18}

                      color="#FFFFFF"

                    />

                  )}


                  <Text style={styles.approveButtonText}>

                    {processingAction === 'approve'
                      ? 'Approving...'
                      : 'Approve'}

                  </Text>

                </TouchableOpacity>

              </>

            ) : (


              /* CLOSE BUTTON FOR NON-PENDING REQUESTS */

              <TouchableOpacity

                style={styles.footerCloseButton}

                onPress={handleClose}

                activeOpacity={0.7}

              >

                <Text style={styles.footerCloseText}>

                  Close

                </Text>

              </TouchableOpacity>

            )}

          </View>

        </View>

      </View>

    </Modal>

  );

};


export default CompanyLeaveDetailsModal;


// ==================================================
// STYLES
// ==================================================

const styles = StyleSheet.create({

  overlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },

  modalContainer: {
    width: '100%',
    maxWidth: 440,
    maxHeight: '90%',
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    overflow: 'hidden',
    elevation: 8,
  },


  // HEADER

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 18,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },

  headerContent: {
    flex: 1,
    marginRight: 8,
  },

  title: {
    fontSize: 20,
    fontWeight: '700',
    color: '#0F172A',
  },

  subtitle: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 5,
  },

  closeButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#F1F5F9',
    justifyContent: 'center',
    alignItems: 'center',
  },


  // CONTENT

  scrollView: {
    flexShrink: 1,
  },

  content: {
    padding: 20,
  },


  // EMPLOYEE CARD

  employeeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 14,
  },

  employeeAvatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#DBEAFE',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },

  avatarText: {
    fontSize: 20,
    fontWeight: '700',
    color: '#2563EB',
  },

  employeeContent: {
    flex: 1,
  },

  employeeName: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0F172A',
  },

  designation: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 4,
  },

  employeeCode: {
    fontSize: 11,
    fontWeight: '500',
    color: '#2563EB',
    marginTop: 5,
  },

  inactiveBadge: {
    alignSelf: 'flex-start',
    backgroundColor: '#FEE2E2',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    marginTop: 7,
  },

  inactiveText: {
    fontSize: 10,
    fontWeight: '600',
    color: '#DC2626',
  },


  // REQUEST STATUS

  statusContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 18,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },

  statusLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: '#475569',
  },

  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 8,
  },

  statusText: {
    fontSize: 12,
    fontWeight: '600',
    marginLeft: 5,
  },


  // INFORMATION SECTIONS

  sectionTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#334155',
    marginTop: 22,
    marginBottom: 12,
  },

  infoCard: {
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    paddingHorizontal: 12,
    backgroundColor: '#FFFFFF',
  },

  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 13,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },

  lastInfoRow: {
    borderBottomWidth: 0,
  },

  infoIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: '#F1F5F9',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },

  infoContent: {
    flex: 1,
  },

  infoLabel: {
    fontSize: 11,
    color: '#64748B',
    marginBottom: 4,
  },

  infoValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#0F172A',
  },


  // STATUS MESSAGE

  statusMessageContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderRadius: 12,
    marginTop: 20,
  },

  statusMessageText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '500',
    lineHeight: 18,
    marginLeft: 10,
  },


  // ERROR MESSAGE

  errorContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEF2F2',
    borderRadius: 10,
    padding: 12,
    marginTop: 14,
  },

  errorText: {
    flex: 1,
    fontSize: 12,
    lineHeight: 18,
    color: '#DC2626',
    marginLeft: 8,
  },


  // FOOTER

  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 20,
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
  },


  // REJECT BUTTON

  rejectButton: {
    flex: 1,
    height: 48,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    borderRadius: 10,
    marginRight: 10,
  },

  rejectButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#DC2626',
    marginLeft: 6,
  },


  // APPROVE BUTTON

  approveButton: {
    flex: 1,
    height: 48,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#16A34A',
    borderRadius: 10,
  },

  approveButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#FFFFFF',
    marginLeft: 6,
  },


  // CLOSE BUTTON

  footerCloseButton: {
    flex: 1,
    height: 48,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },

  footerCloseText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#475569',
  },


  // DISABLED BUTTON

  disabledButton: {
    opacity: 0.6,
  },

});