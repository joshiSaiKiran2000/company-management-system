import React, {useEffect, useRef, useState} from 'react';

import {
  View,
  Text,
  Modal,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  ScrollView,
  Platform,
  Alert,
} from 'react-native';

import Icon from 'react-native-vector-icons/Feather';

import DateTimePicker from '@react-native-community/datetimepicker';

import {
  applyLeave,
  LEAVE_TYPES,
  getLeaveTodayDate,
  formatLeaveDate,
  formatLeaveDateForAPI,
  calculateLeaveDays,
} from '../services/leaveService';


// ==================================================
// LEAVE TYPE ICONS
// ==================================================

const LEAVE_TYPE_ICONS = {
  sick_leave: 'activity',
  emergency_leave: 'alert-circle',
};


// ==================================================
// GET TODAY'S DATE
// ==================================================

const getToday = () => {

  const today = getLeaveTodayDate();

  const [year, month, day] = today
    .split('-')
    .map(Number);

  return new Date(
    year,
    month - 1,
    day,
    12,
    0,
    0,
    0,
  );

};


// ==================================================
// APPLY LEAVE MODAL
// ==================================================

const ApplyLeaveModal = ({
  visible,
  onClose,
  onSuccess,
}) => {

  const [leaveType, setLeaveType] =
    useState('');

  const [startDate, setStartDate] =
    useState(getToday);

  const [endDate, setEndDate] =
    useState(getToday);

  const [datePicker, setDatePicker] =
    useState(null);

  const [submitting, setSubmitting] =
    useState(false);

  const [error, setError] =
    useState('');

  const submittingRef = useRef(false);


  // ==================================================
  // RESET FORM WHEN MODAL OPENS
  // ==================================================

  useEffect(() => {

    if (visible) {

      const today = getToday();

      setLeaveType('');

      setStartDate(today);

      setEndDate(today);

      setDatePicker(null);

      setError('');

    }

  }, [visible]);


  // ==================================================
  // CALCULATE TOTAL LEAVE DAYS
  // ==================================================

  const totalDays = calculateLeaveDays(

    formatLeaveDateForAPI(startDate),

    formatLeaveDateForAPI(endDate),

  );


  // ==================================================
  // CLOSE MODAL
  // ==================================================

  const handleClose = () => {

    if (submittingRef.current) {
      return;
    }

    setDatePicker(null);

    setError('');

    onClose?.();

  };


  // ==================================================
  // HANDLE LEAVE TYPE SELECTION
  // ==================================================

  const handleLeaveTypeChange = value => {

    if (submittingRef.current) {
      return;
    }

    setLeaveType(value);

    setError('');

  };


  // ==================================================
  // HANDLE DATE SELECTION
  // ==================================================

  const handleDateChange = (
    event,
    selectedDate,
  ) => {

    const selectedField = datePicker;


    if (Platform.OS === 'android') {

      setDatePicker(null);

    }


    if (
      event.type === 'dismissed' ||
      !selectedDate
    ) {
      return;
    }


    const normalizedDate = new Date(

      selectedDate.getFullYear(),

      selectedDate.getMonth(),

      selectedDate.getDate(),

      12,

      0,

      0,

      0,

    );


    setError('');


    // Update start date

    if (selectedField === 'start') {

      setStartDate(normalizedDate);


      // Automatically adjust end date

      if (normalizedDate > endDate) {

        setEndDate(normalizedDate);

      }

    }


    // Update end date

    if (selectedField === 'end') {

      if (normalizedDate < startDate) {

        setError(
          'End date cannot be before start date',
        );

        return;

      }

      setEndDate(normalizedDate);

    }

  };


  // ==================================================
  // SUBMIT LEAVE REQUEST
  // ==================================================

  const handleSubmit = async () => {

    if (submittingRef.current) {
      return;
    }


    setError('');


    // Validate leave type

    const validLeaveType = LEAVE_TYPES.some(

      item => item.value === leaveType,

    );


    if (!validLeaveType) {

      setError(
        'Please select a leave type',
      );

      return;

    }


    // Validate dates

    if (endDate < startDate) {

      setError(
        'End date cannot be before start date',
      );

      return;

    }


    if (totalDays < 1) {

      setError(
        'Please select valid leave dates',
      );

      return;

    }


    submittingRef.current = true;

    setSubmitting(true);

    setDatePicker(null);


    let createdLeave;


    try {

      // Submit leave using common service

      createdLeave = await applyLeave(

        leaveType,

        formatLeaveDateForAPI(startDate),

        formatLeaveDateForAPI(endDate),

      );

    } catch (err) {

      setError(

        err.message ||

        'Unable to submit leave request. Please try again.',

      );

      return;

    } finally {

      submittingRef.current = false;

      setSubmitting(false);

    }


    // Close modal after successful submission

    onClose?.();


    // Refresh employee leave history

    try {

      await onSuccess?.(createdLeave);

    } catch {

      Alert.alert(

        'Leave Submitted',

        'Your leave was submitted successfully. Please refresh your leave history.',

      );

      return;

    }


    Alert.alert(

      'Success',

      'Leave request submitted successfully.',

    );

  };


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

                Apply Leave

              </Text>

              <Text style={styles.subtitle}>

                Submit a new leave request

              </Text>

            </View>


            <TouchableOpacity

              style={[
                styles.closeButton,

                submitting &&
                  styles.disabledButton,
              ]}

              onPress={handleClose}

              disabled={submitting}

              accessibilityLabel="Close apply leave"

              activeOpacity={0.7}

            >

              <Icon

                name="x"

                size={22}

                color="#64748B"

              />

            </TouchableOpacity>

          </View>


          {/* ======================================== */}
          {/* FORM CONTENT */}
          {/* ======================================== */}

          <ScrollView

            style={styles.scrollView}

            contentContainerStyle={styles.form}

            showsVerticalScrollIndicator={false}

            keyboardShouldPersistTaps="handled"

          >


            {/* ====================================== */}
            {/* LEAVE TYPE */}
            {/* ====================================== */}

            <Text style={styles.label}>

              Leave Type

              <Text style={styles.required}>

                {' *'}

              </Text>

            </Text>


            {LEAVE_TYPES.map(item => {

              const selected =
                leaveType === item.value;


              return (

                <TouchableOpacity

                  key={item.value}

                  activeOpacity={0.7}

                  disabled={submitting}

                  style={[

                    styles.leaveTypeCard,

                    selected &&
                      styles.selectedLeaveTypeCard,

                  ]}

                  onPress={() =>
                    handleLeaveTypeChange(
                      item.value,
                    )
                  }

                  accessibilityRole="radio"

                  accessibilityState={{
                    checked: selected,
                    disabled: submitting,
                  }}

                >


                  {/* LEAVE TYPE ICON */}

                  <View

                    style={[

                      styles.leaveTypeIcon,

                      selected &&
                        styles.selectedLeaveTypeIcon,

                    ]}

                  >

                    <Icon

                      name={
                        LEAVE_TYPE_ICONS[
                          item.value
                        ] || 'calendar'
                      }

                      size={20}

                      color={
                        selected
                          ? '#2563EB'
                          : '#64748B'
                      }

                    />

                  </View>


                  {/* LEAVE TYPE NAME */}

                  <Text

                    style={[

                      styles.leaveTypeText,

                      selected &&
                        styles.selectedLeaveTypeText,

                    ]}

                  >

                    {item.label}

                  </Text>


                  {/* RADIO BUTTON */}

                  <View

                    style={[

                      styles.radioOuter,

                      selected &&
                        styles.radioOuterSelected,

                    ]}

                  >

                    {selected && (

                      <View
                        style={styles.radioInner}
                      />

                    )}

                  </View>

                </TouchableOpacity>

              );

            })}


            {/* ====================================== */}
            {/* START DATE */}
            {/* ====================================== */}

            <Text style={styles.dateLabel}>

              Start Date

              <Text style={styles.required}>

                {' *'}

              </Text>

            </Text>


            <TouchableOpacity

              style={styles.dateInput}

              disabled={submitting}

              activeOpacity={0.7}

              onPress={() =>
                setDatePicker('start')
              }

              accessibilityRole="button"

              accessibilityLabel="Select start date"

            >

              <Icon

                name="calendar"

                size={19}

                color="#64748B"

              />


              <Text style={styles.dateText}>

                {formatLeaveDate(
                  formatLeaveDateForAPI(startDate),
                )}

              </Text>


              <Icon

                name="chevron-down"

                size={18}

                color="#94A3B8"

              />

            </TouchableOpacity>


            {/* ====================================== */}
            {/* END DATE */}
            {/* ====================================== */}

            <Text style={styles.dateLabel}>

              End Date

              <Text style={styles.required}>

                {' *'}

              </Text>

            </Text>


            <TouchableOpacity

              style={styles.dateInput}

              disabled={submitting}

              activeOpacity={0.7}

              onPress={() =>
                setDatePicker('end')
              }

              accessibilityRole="button"

              accessibilityLabel="Select end date"

            >

              <Icon

                name="calendar"

                size={19}

                color="#64748B"

              />


              <Text style={styles.dateText}>

                {formatLeaveDate(
                  formatLeaveDateForAPI(endDate),
                )}

              </Text>


              <Icon

                name="chevron-down"

                size={18}

                color="#94A3B8"

              />

            </TouchableOpacity>


            {/* ====================================== */}
            {/* DATE PICKER */}
            {/* ====================================== */}

            {datePicker && (

              <View style={styles.datePickerContainer}>

                <DateTimePicker

                  key={datePicker}

                  value={
                    datePicker === 'start'
                      ? startDate
                      : endDate
                  }

                  mode="date"

                  display={
                    Platform.OS === 'ios'
                      ? 'spinner'
                      : 'default'
                  }

                  minimumDate={
                    datePicker === 'end'
                      ? startDate
                      : undefined
                  }

                  onChange={handleDateChange}

                />


                {Platform.OS === 'ios' && (

                  <TouchableOpacity

                    style={styles.dateDoneButton}

                    onPress={() =>
                      setDatePicker(null)
                    }

                  >

                    <Text
                      style={styles.dateDoneText}
                    >

                      Done

                    </Text>

                  </TouchableOpacity>

                )}

              </View>

            )}


            {/* ====================================== */}
            {/* TOTAL LEAVE DAYS */}
            {/* ====================================== */}

            <View style={styles.totalDaysContainer}>

              <View style={styles.totalDaysIcon}>

                <Icon

                  name="clock"

                  size={21}

                  color="#2563EB"

                />

              </View>


              <View style={styles.totalDaysContent}>

                <Text style={styles.totalDaysLabel}>

                  Total Leave Days

                </Text>


                <Text style={styles.totalDaysHint}>

                  Including start and end date

                </Text>

              </View>


              <Text style={styles.totalDaysValue}>

                {totalDays}{' '}

                {totalDays === 1
                  ? 'Day'
                  : 'Days'}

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


            {/* CANCEL BUTTON */}

            <TouchableOpacity

              style={[

                styles.cancelButton,

                submitting &&
                  styles.disabledButton,

              ]}

              onPress={handleClose}

              disabled={submitting}

              activeOpacity={0.7}

            >

              <Text style={styles.cancelButtonText}>

                Cancel

              </Text>

            </TouchableOpacity>


            {/* SUBMIT BUTTON */}

            <TouchableOpacity

              style={[

                styles.submitButton,

                submitting &&
                  styles.disabledButton,

              ]}

              onPress={handleSubmit}

              disabled={submitting}

              activeOpacity={0.7}

            >

              {submitting ? (

                <ActivityIndicator

                  size="small"

                  color="#FFFFFF"

                />

              ) : (

                <Icon

                  name="send"

                  size={17}

                  color="#FFFFFF"

                />

              )}


              <Text style={styles.submitButtonText}>

                {submitting
                  ? 'Submitting...'
                  : 'Submit Leave'}

              </Text>

            </TouchableOpacity>

          </View>

        </View>

      </View>

    </Modal>

  );

};


export default ApplyLeaveModal;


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


  // FORM

  scrollView: {
    flexShrink: 1,
  },

  form: {
    padding: 20,
  },

  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#334155',
    marginBottom: 12,
  },

  required: {
    color: '#DC2626',
  },


  // LEAVE TYPE

  leaveTypeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    marginBottom: 10,
    backgroundColor: '#FFFFFF',
  },

  selectedLeaveTypeCard: {
    borderColor: '#2563EB',
    backgroundColor: '#EFF6FF',
  },

  leaveTypeIcon: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: '#F1F5F9',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },

  selectedLeaveTypeIcon: {
    backgroundColor: '#DBEAFE',
  },

  leaveTypeText: {
    flex: 1,
    fontSize: 14,
    fontWeight: '500',
    color: '#334155',
  },

  selectedLeaveTypeText: {
    color: '#2563EB',
    fontWeight: '600',
  },


  // RADIO BUTTON

  radioOuter: {
    width: 21,
    height: 21,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: '#CBD5E1',
    alignItems: 'center',
    justifyContent: 'center',
  },

  radioOuterSelected: {
    borderColor: '#2563EB',
  },

  radioInner: {
    width: 11,
    height: 11,
    borderRadius: 6,
    backgroundColor: '#2563EB',
  },


  // DATE INPUT

  dateLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#334155',
    marginTop: 14,
    marginBottom: 10,
  },

  dateInput: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 52,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 10,
    backgroundColor: '#FFFFFF',
  },

  dateText: {
    flex: 1,
    fontSize: 14,
    color: '#0F172A',
    fontWeight: '500',
    marginLeft: 12,
  },

  datePickerContainer: {
    marginTop: 10,
  },

  dateDoneButton: {
    alignSelf: 'flex-end',
    paddingVertical: 10,
    paddingHorizontal: 16,
  },

  dateDoneText: {
    color: '#2563EB',
    fontWeight: '600',
    fontSize: 14,
  },


  // TOTAL LEAVE DAYS

  totalDaysContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#EFF6FF',
    borderRadius: 12,
    padding: 12,
    marginTop: 22,
  },

  totalDaysIcon: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: '#DBEAFE',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },

  totalDaysContent: {
    flex: 1,
  },

  totalDaysLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: '#1E40AF',
  },

  totalDaysHint: {
    fontSize: 10,
    color: '#64748B',
    marginTop: 4,
  },

  totalDaysValue: {
    fontSize: 16,
    fontWeight: '700',
    color: '#2563EB',
  },


  // ERROR MESSAGE

  errorContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 10,
    backgroundColor: '#FEF2F2',
    marginTop: 16,
  },

  errorText: {
    flex: 1,
    color: '#DC2626',
    fontSize: 12,
    lineHeight: 18,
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

  cancelButton: {
    flex: 1,
    height: 48,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },

  cancelButtonText: {
    color: '#475569',
    fontSize: 14,
    fontWeight: '600',
  },

  submitButton: {
    flex: 1.5,
    height: 48,
    backgroundColor: '#2563EB',
    borderRadius: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },

  submitButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
    marginLeft: 8,
  },

  disabledButton: {
    opacity: 0.6,
  },

});