import React, {useEffect, useRef, useState} from 'react';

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
  cancelLeave,
  getLeaveTypeLabel,
  getLeaveStatusConfig,
  formatLeaveDate,
  formatLeaveDateTime,
} from '../services/leaveService';

// ==================================================
// LEAVE TYPE ICONS
// ==================================================

const LEAVE_TYPE_ICONS = {
  sick_leave: 'activity',
  emergency_leave: 'alert-circle',
};


// ==================================================
// STATUS MESSAGES
// ==================================================

const STATUS_MESSAGES = {
  pending:
    'Your leave request is waiting for company approval.',

  approved:
    'Your leave request has been approved by your company.',

  rejected:
    'Your leave request has been rejected by your company.',

  cancelled:
    'This leave request has been cancelled.',
};


// ==================================================
// REUSABLE INFORMATION ROW
// ==================================================

const InfoRow = ({
  icon,
  label,
  value,
  last = false,
}) => {

  return (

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
          {value}
        </Text>

      </View>

    </View>

  );

};


// ==================================================
// LEAVE DETAILS MODAL
// ==================================================

const LeaveDetailsModal = ({
  visible,
  leaveRequest,
  onClose,
  onSuccess,
}) => {

  const [cancelling, setCancelling] =
    useState(false);

  const [error, setError] =
    useState('');

  const cancellingRef = useRef(false);

  const confirmationRef = useRef(false);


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
      cancellingRef.current ||
      confirmationRef.current
    ) {
      return;
    }

    setError('');

    onClose?.();

  };


  // ==================================================
  // CANCEL LEAVE REQUEST
  // ==================================================

  const cancelLeaveRequest = async () => {

    if (
      cancellingRef.current ||
      !leaveRequest?.id ||
      leaveRequest.status !== 'pending'
    ) {
      return;
    }


    cancellingRef.current = true;

    setCancelling(true);

    setError('');

    let updatedLeave;


    try {

      // Cancel leave using common service

      updatedLeave = await cancelLeave(
        leaveRequest.id,
      );

    } catch (err) {

      setError(
        err.message ||
        'Unable to cancel leave request. Please try again.',
      );

      return;

    } finally {

      cancellingRef.current = false;

      setCancelling(false);

    }


    // Close modal after successful cancellation

    onClose?.();


    // Refresh employee leave history

    try {

      await onSuccess?.(updatedLeave);

    } catch {

      Alert.alert(
        'Leave Cancelled',
        'Your leave was cancelled successfully. Please refresh your leave history.',
      );

      return;

    }


    Alert.alert(
      'Success',
      'Leave request cancelled successfully.',
    );

  };


  // ==================================================
  // CANCEL CONFIRMATION
  // ==================================================

  const handleCancelLeave = () => {

    if (
      cancellingRef.current ||
      confirmationRef.current ||
      !leaveRequest?.id ||
      leaveRequest.status !== 'pending'
    ) {
      return;
    }


    confirmationRef.current = true;


    Alert.alert(

      'Cancel Leave Request',

      'Are you sure you want to cancel this leave request?',

      [

        {
          text: 'No',

          style: 'cancel',

          onPress: () => {

            confirmationRef.current = false;

          },
        },

        {
          text: 'Yes, Cancel',

          style: 'destructive',

          onPress: () => {

            confirmationRef.current = false;

            cancelLeaveRequest();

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
  // LEAVE INFORMATION
  // ==================================================

  const statusConfig = getLeaveStatusConfig(
    leaveRequest.status,
  );


  const leaveTypeLabel = getLeaveTypeLabel(
    leaveRequest.leave_type,
  );


  const leaveTypeIcon =
    LEAVE_TYPE_ICONS[leaveRequest.leave_type] ||
    'calendar';


  const isPending =
    leaveRequest.status === 'pending';


  const totalDays =
    leaveRequest.total_days ?? 0;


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
                Leave Details
              </Text>

              <Text style={styles.subtitle}>
                View your leave request information
              </Text>

            </View>


            <TouchableOpacity

              style={[
                styles.closeButton,
                cancelling &&
                  styles.disabledButton,
              ]}

              onPress={handleClose}

              disabled={cancelling}

              activeOpacity={0.7}

              accessibilityLabel="Close leave details"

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
            {/* LEAVE TYPE AND STATUS */}
            {/* ====================================== */}

            <View style={styles.leaveTypeCard}>

              <View style={styles.leaveTypeIcon}>

                <Icon

                  name={leaveTypeIcon}

                  size={24}

                  color="#2563EB"

                />

              </View>


              <View style={styles.leaveTypeContent}>

                <Text style={styles.leaveTypeName}>

                  {leaveTypeLabel}

                </Text>

                <Text style={styles.leaveTypeSubtitle}>

                  Leave Request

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

                  size={13}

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


              {/* APPLIED DATE */}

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


            {/* CLOSE BUTTON */}

            <TouchableOpacity

              style={[

                styles.footerCloseButton,

                !isPending &&
                  styles.fullWidthButton,

                cancelling &&
                  styles.disabledButton,

              ]}

              onPress={handleClose}

              disabled={cancelling}

              activeOpacity={0.7}

            >

              <Text style={styles.footerCloseText}>

                Close

              </Text>

            </TouchableOpacity>


            {/* CANCEL LEAVE BUTTON */}

            {isPending && (

              <TouchableOpacity

                style={[

                  styles.cancelLeaveButton,

                  cancelling &&
                    styles.disabledButton,

                ]}

                onPress={handleCancelLeave}

                disabled={cancelling}

                activeOpacity={0.7}

              >

                {cancelling ? (

                  <ActivityIndicator

                    size="small"

                    color="#DC2626"

                  />

                ) : (

                  <Icon

                    name="x-circle"

                    size={17}

                    color="#DC2626"

                  />

                )}


                <Text style={styles.cancelLeaveText}>

                  {cancelling
                    ? 'Cancelling...'
                    : 'Cancel Leave'}

                </Text>

              </TouchableOpacity>

            )}

          </View>

        </View>

      </View>

    </Modal>

  );

};


export default LeaveDetailsModal;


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
  },

  title: {
    fontSize: 21,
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


  // LEAVE TYPE CARD

  leaveTypeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 14,
  },

  leaveTypeIcon: {
    width: 46,
    height: 46,
    borderRadius: 12,
    backgroundColor: '#DBEAFE',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },

  leaveTypeContent: {
    flex: 1,
  },

  leaveTypeName: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0F172A',
  },

  leaveTypeSubtitle: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 5,
  },


  // STATUS BADGE

  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 6,
    borderRadius: 8,
  },

  statusText: {
    fontSize: 10,
    fontWeight: '600',
    marginLeft: 4,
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

  footerCloseButton: {
    flex: 1,
    height: 48,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 10,
  },

  fullWidthButton: {
    marginRight: 0,
  },

  footerCloseText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#475569',
  },

  cancelLeaveButton: {
    flex: 1.5,
    height: 48,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    borderRadius: 10,
  },

  cancelLeaveText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#DC2626',
    marginLeft: 8,
  },

  disabledButton: {
    opacity: 0.6,
  },

});