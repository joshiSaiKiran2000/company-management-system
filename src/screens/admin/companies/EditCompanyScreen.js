
import React, { useState, useEffect, useCallback } from 'react';

import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Image,
  Alert,
  ActivityIndicator,
  StatusBar,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';

import Icon from 'react-native-vector-icons/Feather';
import { SafeAreaView } from 'react-native-safe-area-context';
import { launchImageLibrary } from 'react-native-image-picker';

import {
  getCompanyById,
  updateCompany,
} from '../../../services/companyService';

// ==================================================
// CONSTANTS
// ==================================================

const INITIAL_FORM = {
  companyName: '',
  phoneNumber: '',
  address: '',
  primaryColor: '#2563EB',
  secondaryColor: '#0F172A',
  status: 'active',
};

const PRESET_COLORS = [
  '#2563EB',
  '#0F172A',
  '#16A34A',
  '#DC2626',
  '#9333EA',
  '#EA580C',
  '#0891B2',
  '#DB2777',
];

const HEX_REGEX = /^#[0-9A-Fa-f]{6}$/;

const getValidColor = (color, fallback) => {
  return HEX_REGEX.test(color || '')
    ? color
    : fallback;
};

// ==================================================
// EDIT COMPANY SCREEN
// ==================================================

const EditCompanyScreen = ({ navigation, route }) => {
  const companyId = route.params?.companyId;

  const [company, setCompany] = useState(null);
  const [form, setForm] = useState(INITIAL_FORM);

  const [existingLogo, setExistingLogo] = useState(null);
  const [newLogo, setNewLogo] = useState(null);
  const [removeLogo, setRemoveLogo] = useState(false);
  const [imageError, setImageError] = useState(false);

  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [fetchError, setFetchError] = useState('');

  // ==================================================
  // FETCH EXISTING COMPANY
  // ==================================================

  const fetchCompanyDetails = useCallback(async () => {
    setLoading(true);
    setFetchError('');

    try {
      const data = await getCompanyById(companyId);

      setCompany(data);

      setForm({
        companyName: data.company_name || '',
        phoneNumber: data.phone_number || '',
        address: data.address || '',

        primaryColor: getValidColor(
          data.primary_color,
          '#2563EB',
        ),

        secondaryColor: getValidColor(
          data.secondary_color,
          '#0F172A',
        ),

        status: data.status || 'active',
      });

      setExistingLogo(data.logo_url || null);
      setNewLogo(null);
      setRemoveLogo(false);
      setImageError(false);
      setErrors({});

    } catch (error) {
      setFetchError(
        error.message || 'Unable to fetch company details',
      );
    } finally {
      setLoading(false);
    }
  }, [companyId]);

  useEffect(() => {
    fetchCompanyDetails();
  }, [fetchCompanyDetails]);

  // ==================================================
  // HANDLE FORM CHANGES
  // ==================================================

  const handleChange = (field, value) => {
    setForm(previous => ({
      ...previous,
      [field]: value,
    }));

    setErrors(previous => ({
      ...previous,
      [field]: '',
    }));
  };

  // ==================================================
  // SELECT COMPANY LOGO
  // ==================================================

  const handleSelectLogo = async () => {
    if (saving) {
      return;
    }

    try {
      const result = await launchImageLibrary({
        mediaType: 'photo',
        selectionLimit: 1,
        quality: 0.8,
        maxWidth: 1024,
        maxHeight: 1024,
        includeBase64: false,
      });

      if (result.didCancel) {
        return;
      }

      if (result.errorCode) {
        throw new Error(
          result.errorMessage || 'Unable to select image',
        );
      }

      const selectedImage = result.assets?.[0];

      if (!selectedImage?.uri) {
        throw new Error('Invalid image selected');
      }

      const allowedTypes = [
        'image/jpeg',
        'image/png',
      ];

      if (!allowedTypes.includes(selectedImage.type)) {
        throw new Error(
          'Only JPG and PNG images are allowed',
        );
      }

      const maxFileSize = 5 * 1024 * 1024;

      if (selectedImage.fileSize > maxFileSize) {
        throw new Error(
          'Logo size must not exceed 5 MB',
        );
      }

      setNewLogo(selectedImage);
      setRemoveLogo(false);
      setImageError(false);

    } catch (error) {
      Alert.alert(
        'Image Error',
        error.message || 'Unable to select company logo',
      );
    }
  };

  // ==================================================
  // REMOVE COMPANY LOGO
  // ==================================================

  const handleRemoveLogo = () => {
    if (saving) {
      return;
    }

    Alert.alert(
      'Remove Logo',
      'Are you sure you want to remove the company logo?',
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: () => {
            setNewLogo(null);
            setRemoveLogo(Boolean(existingLogo));
            setImageError(false);
          },
        },
      ],
    );
  };

  // ==================================================
  // RESTORE ORIGINAL LOGO
  // ==================================================

  const handleRestoreLogo = () => {
    setNewLogo(null);
    setRemoveLogo(false);
    setImageError(false);
  };

  // ==================================================
  // GET LOGO PREVIEW
  // ==================================================

  const logoPreview = newLogo?.uri
    || (!removeLogo ? existingLogo : null);

  const getInitials = name => {
    return (name.trim() || 'Company')
      .split(/\s+/)
      .slice(0, 2)
      .map(word => word.charAt(0))
      .join('')
      .toUpperCase();
  };

  // ==================================================
  // FORM VALIDATION
  // ==================================================

  const validateForm = () => {
    const validationErrors = {};

    if (!form.companyName.trim()) {
      validationErrors.companyName =
        'Company name is required';
    }

    const phoneNumber = form.phoneNumber
      .trim()
      .replace(/[\s()-]/g, '');

    if (!phoneNumber) {
      validationErrors.phoneNumber =
        'Phone number is required';
    } else if (!/^\+?\d{7,15}$/.test(phoneNumber)) {
      validationErrors.phoneNumber =
        'Enter a valid phone number';
    }

    if (!form.address.trim()) {
      validationErrors.address =
        'Company address is required';
    }

    if (!HEX_REGEX.test(form.primaryColor.trim())) {
      validationErrors.primaryColor =
        'Enter a valid HEX color';
    }

    if (!HEX_REGEX.test(form.secondaryColor.trim())) {
      validationErrors.secondaryColor =
        'Enter a valid HEX color';
    }

    if (!['active', 'inactive'].includes(form.status)) {
      validationErrors.status =
        'Select a valid company status';
    }

    setErrors(validationErrors);

    return Object.keys(validationErrors).length === 0;
  };

  // ==================================================
  // CHECK UNSAVED CHANGES
  // ==================================================

  const hasUnsavedChanges = () => {
    if (!company) {
      return false;
    }

    return (
      form.companyName !== (company.company_name || '') ||
      form.phoneNumber !== (company.phone_number || '') ||
      form.address !== (company.address || '') ||

      form.primaryColor !== getValidColor(
        company.primary_color,
        '#2563EB',
      ) ||

      form.secondaryColor !== getValidColor(
        company.secondary_color,
        '#0F172A',
      ) ||

      form.status !== company.status ||
      Boolean(newLogo) ||
      removeLogo
    );
  };

  // ==================================================
  // HANDLE BACK / CANCEL
  // ==================================================

  const handleBack = () => {
    if (saving) {
      return;
    }

    if (!hasUnsavedChanges()) {
      navigation.goBack();
      return;
    }

    Alert.alert(
      'Discard Changes?',
      'You have unsaved changes. Do you want to discard them?',
      [
        {
          text: 'Keep Editing',
          style: 'cancel',
        },
        {
          text: 'Discard',
          style: 'destructive',
          onPress: () => navigation.goBack(),
        },
      ],
    );
  };

  // ==================================================
  // UPDATE COMPANY
  // ==================================================

  const saveCompany = async () => {
    if (saving) {
      return;
    }

    setSaving(true);

    try {
      const companyData = {
        company_name: form.companyName.trim(),

        phone_number: form.phoneNumber
          .trim()
          .replace(/[\s()-]/g, ''),

        address: form.address.trim(),

        primary_color: form.primaryColor
          .trim()
          .toUpperCase(),

        secondary_color: form.secondaryColor
          .trim()
          .toUpperCase(),

        status: form.status,
      };

      const updatedCompany = await updateCompany(
        companyId,
        companyData,
        newLogo,
        removeLogo,
      );

      // Update local state after successful save
      setCompany(updatedCompany);

      setForm({
        companyName: updatedCompany.company_name || '',
        phoneNumber: updatedCompany.phone_number || '',
        address: updatedCompany.address || '',
        primaryColor: updatedCompany.primary_color,
        secondaryColor: updatedCompany.secondary_color,
        status: updatedCompany.status,
      });

      setExistingLogo(updatedCompany.logo_url || null);
      setNewLogo(null);
      setRemoveLogo(false);
      setImageError(false);
      setErrors({});

      Alert.alert(
        'Success',
        updatedCompany.warning
          ? `Company updated successfully.\n\n${updatedCompany.warning}`
          : 'Company updated successfully.',
        [
          {
            text: 'OK',
            onPress: () => navigation.goBack(),
          },
        ],
        {
          cancelable: false,
        },
      );

    } catch (error) {
      Alert.alert(
        'Update Failed',
        error.message || 'Unable to update company',
      );
    } finally {
      setSaving(false);
    }
  };

  // ==================================================
  // HANDLE SAVE BUTTON
  // ==================================================

  const handleUpdateCompany = () => {
    if (saving) {
      return;
    }

    if (!validateForm()) {
      Alert.alert(
        'Validation Error',
        'Please check the required fields.',
      );
      return;
    }

    // Confirm company deactivation
    if (
      company?.status === 'active' &&
      form.status === 'inactive'
    ) {
      Alert.alert(
        'Deactivate Company?',
        'This company and its employees will lose access to protected company data until the company is reactivated.',
        [
          {
            text: 'Cancel',
            style: 'cancel',
          },
          {
            text: 'Deactivate & Save',
            style: 'destructive',
            onPress: saveCompany,
          },
        ],
      );

      return;
    }

    saveCompany();
  };

  // ==================================================
  // SCREEN UI
  // ==================================================

  return (
    <SafeAreaView
      style={styles.container}
      edges={['top', 'left', 'right']}
    >
      <StatusBar
        barStyle="dark-content"
        backgroundColor="#F8FAFC"
      />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={handleBack}
          disabled={saving}
          activeOpacity={0.7}
        >
          <Icon
            name="arrow-left"
            size={23}
            color="#0F172A"
          />
        </TouchableOpacity>

        <View style={styles.headerContent}>
          <Text style={styles.headerTitle}>
            Edit Company
          </Text>

          <Text style={styles.headerSubtitle}>
            Update company information
          </Text>
        </View>
      </View>

      {/* Loading State */}
      {loading ? (
        <View style={styles.centerContainer}>
          <ActivityIndicator
            size="large"
            color="#2563EB"
          />

          <Text style={styles.loadingText}>
            Loading company details...
          </Text>
        </View>

      ) : fetchError || !company ? (

        /* Error State */
        <View style={styles.centerContainer}>
          <Icon
            name="alert-circle"
            size={48}
            color="#DC2626"
          />

          <Text style={styles.errorTitle}>
            Unable to load company
          </Text>

          <Text style={styles.fetchErrorText}>
            {fetchError || 'Company not found'}
          </Text>

          <TouchableOpacity
            style={styles.retryButton}
            onPress={fetchCompanyDetails}
          >
            <Text style={styles.retryButtonText}>
              Try Again
            </Text>
          </TouchableOpacity>
        </View>

      ) : (
        <KeyboardAvoidingView
          style={styles.keyboardContainer}
          behavior={
            Platform.OS === 'ios'
              ? 'padding'
              : undefined
          }
        >
          <ScrollView
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >

            {/* ========================================
                COMPANY INFORMATION
            ======================================== */}

            <View style={styles.sectionCard}>
              <SectionHeader
                icon="briefcase"
                title="Company Information"
                subtitle="Update basic company details"
              />

              {/* Company Logo */}
              <View style={styles.logoSection}>
                <TouchableOpacity
                  style={styles.logoWrapper}
                  onPress={handleSelectLogo}
                  disabled={saving}
                  activeOpacity={0.8}
                >
                  <View style={styles.logoContainer}>
                    {logoPreview && !imageError ? (
                      <Image
                        source={{ uri: logoPreview }}
                        style={styles.logoImage}
                        resizeMode="contain"
                        onError={() => setImageError(true)}
                      />
                    ) : (
                      <Text style={styles.logoInitials}>
                        {getInitials(form.companyName)}
                      </Text>
                    )}
                  </View>

                  <View style={styles.cameraButton}>
                    <Icon
                      name="camera"
                      size={16}
                      color="#FFFFFF"
                    />
                  </View>
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={handleSelectLogo}
                  disabled={saving}
                >
                  <Text style={styles.changeLogoText}>
                    {logoPreview
                      ? 'Change Company Logo'
                      : 'Upload Company Logo'}
                  </Text>
                </TouchableOpacity>

                <Text style={styles.logoHint}>
                  JPG or PNG • Maximum 5 MB
                </Text>

                {logoPreview && (
                  <TouchableOpacity
                    style={styles.removeLogoButton}
                    onPress={handleRemoveLogo}
                    disabled={saving}
                  >
                    <Icon
                      name="trash-2"
                      size={14}
                      color="#DC2626"
                    />

                    <Text style={styles.removeLogoText}>
                      Remove Logo
                    </Text>
                  </TouchableOpacity>
                )}

                {existingLogo && (newLogo || removeLogo) && (
                  <TouchableOpacity
                    style={styles.restoreLogoButton}
                    onPress={handleRestoreLogo}
                    disabled={saving}
                  >
                    <Icon
                      name="rotate-ccw"
                      size={14}
                      color="#2563EB"
                    />

                    <Text style={styles.restoreLogoText}>
                      Restore Original Logo
                    </Text>
                  </TouchableOpacity>
                )}

                {newLogo && (
                  <Text style={styles.logoChangeHint}>
                    New logo will be uploaded when saved
                  </Text>
                )}

                {removeLogo && (
                  <Text style={styles.logoChangeHint}>
                    Existing logo will be removed when saved
                  </Text>
                )}
              </View>

              {/* Company ID - Read Only */}
              <FormInput
                label="Company ID"
                icon="hash"
                value={company.company_code || ''}
                editable={false}
                readOnly
              />

              {/* Company Name */}
              <FormInput
                label="Company Name"
                icon="briefcase"
                placeholder="Enter company name"
                value={form.companyName}
                onChangeText={value =>
                  handleChange('companyName', value)
                }
                error={errors.companyName}
                editable={!saving}
                required
              />

              {/* Phone Number */}
              <FormInput
                label="Phone Number"
                icon="phone"
                placeholder="Enter phone number"
                value={form.phoneNumber}
                onChangeText={value =>
                  handleChange('phoneNumber', value)
                }
                keyboardType="phone-pad"
                error={errors.phoneNumber}
                editable={!saving}
                required
              />

              {/* Address */}
              <FormInput
                label="Company Address"
                icon="map-pin"
                placeholder="Enter company address"
                value={form.address}
                onChangeText={value =>
                  handleChange('address', value)
                }
                error={errors.address}
                editable={!saving}
                multiline
                required
                last
              />
            </View>

            {/* ========================================
                COMPANY BRANDING
            ======================================== */}

            <View style={styles.sectionCard}>
              <SectionHeader
                icon="droplet"
                title="Company Branding"
                subtitle="Customize company theme colors"
              />

              <ColorInput
                label="Primary Color"
                value={form.primaryColor}
                fallback="#2563EB"
                onChange={value =>
                  handleChange('primaryColor', value)
                }
                error={errors.primaryColor}
                disabled={saving}
              />

              <ColorInput
                label="Secondary Color"
                value={form.secondaryColor}
                fallback="#0F172A"
                onChange={value =>
                  handleChange('secondaryColor', value)
                }
                error={errors.secondaryColor}
                disabled={saving}
              />

              {/* Live Theme Preview */}
              <View style={styles.themePreview}>
                <Text style={styles.previewTitle}>
                  Theme Preview
                </Text>

                <View style={styles.previewHeader}>
                  <View
                    style={[
                      styles.previewLogo,
                      {
                        backgroundColor: getValidColor(
                          form.primaryColor,
                          '#2563EB',
                        ),
                      },
                    ]}
                  >
                    <Icon
                      name="briefcase"
                      size={18}
                      color="#FFFFFF"
                    />
                  </View>

                  <View style={styles.previewCompanyInfo}>
                    <Text
                      style={[
                        styles.previewCompanyName,
                        {
                          color: getValidColor(
                            form.secondaryColor,
                            '#0F172A',
                          ),
                        },
                      ]}
                      numberOfLines={1}
                    >
                      {form.companyName || 'Company Name'}
                    </Text>

                    <Text style={styles.previewSubtitle}>
                      Company Workspace
                    </Text>
                  </View>
                </View>

                <View style={styles.previewButtonsRow}>
                  <View
                    style={[
                      styles.previewButton,
                      {
                        backgroundColor: getValidColor(
                          form.primaryColor,
                          '#2563EB',
                        ),
                      },
                    ]}
                  >
                    <Text style={styles.previewButtonText}>
                      Primary
                    </Text>
                  </View>

                  <View
                    style={[
                      styles.previewButton,
                      {
                        backgroundColor: getValidColor(
                          form.secondaryColor,
                          '#0F172A',
                        ),
                      },
                    ]}
                  >
                    <Text style={styles.previewButtonText}>
                      Secondary
                    </Text>
                  </View>
                </View>
              </View>
            </View>

            {/* ========================================
                COMPANY STATUS
            ======================================== */}

            <View style={styles.sectionCard}>
              <SectionHeader
                icon="shield"
                title="Company Status"
                subtitle="Manage company account access"
              />

              <StatusOption
                title="Active"
                description="Company account is enabled"
                icon="check-circle"
                color="#16A34A"
                backgroundColor="#F0FDF4"
                selected={form.status === 'active'}
                onPress={() =>
                  handleChange('status', 'active')
                }
                disabled={saving}
              />

              <StatusOption
                title="Inactive"
                description="Company account access is disabled"
                icon="x-circle"
                color="#DC2626"
                backgroundColor="#FEF2F2"
                selected={form.status === 'inactive'}
                onPress={() =>
                  handleChange('status', 'inactive')
                }
                disabled={saving}
              />

              {errors.status ? (
                <Text style={styles.errorText}>
                  {errors.status}
                </Text>
              ) : null}

              {form.status === 'inactive' && (
                <View style={styles.warningContainer}>
                  <Icon
                    name="alert-triangle"
                    size={20}
                    color="#D97706"
                  />

                  <Text style={styles.warningText}>
                    Deactivating this company will restrict
                    access to protected data for the company
                    and its employees.
                  </Text>
                </View>
              )}
            </View>

            {/* ========================================
                SAVE AND CANCEL BUTTONS
            ======================================== */}

            <TouchableOpacity
              style={[
                styles.saveButton,
                saving && styles.disabledButton,
              ]}
              onPress={handleUpdateCompany}
              disabled={saving}
              activeOpacity={0.85}
            >
              {saving ? (
                <>
                  <ActivityIndicator
                    size="small"
                    color="#FFFFFF"
                  />

                  <Text style={styles.saveButtonText}>
                    Saving Changes...
                  </Text>
                </>
              ) : (
                <>
                  <Icon
                    name="save"
                    size={20}
                    color="#FFFFFF"
                  />

                  <Text style={styles.saveButtonText}>
                    Save Changes
                  </Text>
                </>
              )}
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.cancelButton,
                saving && styles.disabledButton,
              ]}
              onPress={handleBack}
              disabled={saving}
              activeOpacity={0.8}
            >
              <Text style={styles.cancelButtonText}>
                Cancel
              </Text>
            </TouchableOpacity>

          </ScrollView>
        </KeyboardAvoidingView>
      )}
    </SafeAreaView>
  );
};

// ==================================================
// SECTION HEADER COMPONENT
// ==================================================

const SectionHeader = ({
  icon,
  title,
  subtitle,
}) => (
  <View style={styles.sectionHeader}>
    <View style={styles.sectionIcon}>
      <Icon
        name={icon}
        size={21}
        color="#2563EB"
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
// REUSABLE FORM INPUT
// ==================================================

const FormInput = ({
  label,
  icon,
  value,
  placeholder,
  onChangeText,
  keyboardType = 'default',
  editable = true,
  multiline = false,
  required = false,
  readOnly = false,
  error,
  last = false,
}) => (
  <View
    style={[
      styles.inputGroup,
      last && styles.lastInputGroup,
    ]}
  >
    <Text style={styles.label}>
      {label}

      {required && (
        <Text style={styles.requiredText}> *</Text>
      )}
    </Text>

    <View
      style={[
        styles.inputContainer,
        multiline && styles.multilineContainer,
        readOnly && styles.readOnlyContainer,
        error && styles.inputError,
      ]}
    >
      <Icon
        name={icon}
        size={19}
        color="#94A3B8"
        style={
          multiline
            ? styles.multilineIcon
            : undefined
        }
      />

      <TextInput
        style={[
          styles.input,
          multiline && styles.multilineInput,
          readOnly && styles.readOnlyInput,
        ]}
        value={value}
        placeholder={placeholder}
        placeholderTextColor="#94A3B8"
        onChangeText={onChangeText}
        keyboardType={keyboardType}
        editable={editable}
        multiline={multiline}
        textAlignVertical={
          multiline ? 'top' : 'center'
        }
        autoCapitalize={
          keyboardType === 'phone-pad'
            ? 'none'
            : 'sentences'
        }
      />

      {readOnly && (
        <Icon
          name="lock"
          size={16}
          color="#94A3B8"
        />
      )}
    </View>

    {error ? (
      <Text style={styles.errorText}>
        {error}
      </Text>
    ) : null}

    {readOnly && (
      <Text style={styles.inputHint}>
        Company ID is automatically generated
      </Text>
    )}
  </View>
);

// ==================================================
// REUSABLE COLOR INPUT
// ==================================================

const ColorInput = ({
  label,
  value,
  fallback,
  onChange,
  error,
  disabled,
}) => {
  const validColor = getValidColor(
    value,
    fallback,
  );

  return (
    <View style={styles.colorInputGroup}>
      <Text style={styles.label}>
        {label}
        <Text style={styles.requiredText}> *</Text>
      </Text>

      <View
        style={[
          styles.colorInputContainer,
          error && styles.inputError,
        ]}
      >
        <View
          style={[
            styles.selectedColorPreview,
            {
              backgroundColor: validColor,
            },
          ]}
        />

        <TextInput
          style={styles.colorInput}
          value={value}
          onChangeText={text =>
            onChange(text.toUpperCase())
          }
          placeholder="#2563EB"
          placeholderTextColor="#94A3B8"
          autoCapitalize="characters"
          autoCorrect={false}
          maxLength={7}
          editable={!disabled}
        />

        <Icon
          name="droplet"
          size={19}
          color="#94A3B8"
        />
      </View>

      {error ? (
        <Text style={styles.errorText}>
          {error}
        </Text>
      ) : null}

      <View style={styles.presetColors}>
        {PRESET_COLORS.map(color => {
          const selected =
            value.toUpperCase() === color;

          return (
            <TouchableOpacity
              key={color}
              style={[
                styles.presetColor,
                selected && styles.selectedPresetColor,
              ]}
              onPress={() => onChange(color)}
              disabled={disabled}
              activeOpacity={0.8}
              accessibilityLabel={`Select color ${color}`}
              accessibilityRole="button"
              accessibilityState={{ selected }}
            >
              <View
                style={[
                  styles.presetColorInner,
                  {
                    backgroundColor: color,
                  },
                ]}
              >
                {selected && (
                  <Icon
                    name="check"
                    size={16}
                    color="#FFFFFF"
                  />
                )}
              </View>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
};

// ==================================================
// STATUS OPTION COMPONENT
// ==================================================

const StatusOption = ({
  title,
  description,
  icon,
  color,
  backgroundColor,
  selected,
  onPress,
  disabled,
}) => (
  <TouchableOpacity
    style={[
      styles.statusOption,
      selected && {
        borderColor: color,
        backgroundColor,
      },
    ]}
    onPress={onPress}
    disabled={disabled}
    activeOpacity={0.8}
    accessibilityRole="radio"
    accessibilityState={{ checked: selected }}
  >
    <View
      style={[
        styles.statusIcon,
        { backgroundColor },
      ]}
    >
      <Icon
        name={icon}
        size={22}
        color={color}
      />
    </View>

    <View style={styles.statusContent}>
      <Text
        style={[
          styles.statusTitle,
          { color },
        ]}
      >
        {title}
      </Text>

      <Text style={styles.statusDescription}>
        {description}
      </Text>
    </View>

    <View
      style={[
        styles.radioOuter,
        selected && {
          borderColor: color,
        },
      ]}
    >
      {selected && (
        <View
          style={[
            styles.radioInner,
            {
              backgroundColor: color,
            },
          ]}
        />
      )}
    </View>
  </TouchableOpacity>
);

export default EditCompanyScreen;

// ==================================================
// STYLES
// ==================================================

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },

  keyboardContainer: {
    flex: 1,
  },

  // Header

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 20,
    gap: 12,
  },

  backButton: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
  },

  headerContent: {
    flex: 1,
  },

  headerTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#0F172A',
    letterSpacing: -0.5,
  },

  headerSubtitle: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 4,
  },

  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 30,
  },

  // Section Cards

  sectionCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 18,
    padding: 16,
    marginBottom: 18,
  },

  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    paddingBottom: 16,
    marginBottom: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },

  sectionIcon: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: '#EFF6FF',
    alignItems: 'center',
    justifyContent: 'center',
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
  },

  // Company Logo

  logoSection: {
    alignItems: 'center',
    paddingTop: 4,
    paddingBottom: 24,
  },

  logoWrapper: {
    position: 'relative',
    marginBottom: 14,
  },

  logoContainer: {
    width: 100,
    height: 100,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: '#DBEAFE',
    backgroundColor: '#EFF6FF',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },

  logoImage: {
    width: '100%',
    height: '100%',
  },

  logoInitials: {
    fontSize: 32,
    fontWeight: '700',
    color: '#2563EB',
  },

  cameraButton: {
    position: 'absolute',
    bottom: -4,
    right: -5,
    width: 34,
    height: 34,
    borderRadius: 11,
    backgroundColor: '#2563EB',
    borderWidth: 3,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },

  changeLogoText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#2563EB',
  },

  logoHint: {
    fontSize: 11,
    color: '#94A3B8',
    marginTop: 6,
  },

  removeLogoButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 12,
    paddingHorizontal: 12,
    paddingVertical: 7,
    backgroundColor: '#FEF2F2',
    borderRadius: 8,
  },

  removeLogoText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#DC2626',
  },

  restoreLogoButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 12,
    paddingHorizontal: 12,
    paddingVertical: 7,
    backgroundColor: '#EFF6FF',
    borderRadius: 8,
  },

  restoreLogoText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#2563EB',
  },

  logoChangeHint: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 10,
    textAlign: 'center',
  },

  // Form Inputs

  inputGroup: {
    marginBottom: 18,
  },

  lastInputGroup: {
    marginBottom: 0,
  },

  label: {
    fontSize: 13,
    fontWeight: '600',
    color: '#334155',
    marginBottom: 9,
  },

  requiredText: {
    color: '#DC2626',
  },

  inputContainer: {
    minHeight: 53,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 13,
    gap: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
  },

  input: {
    flex: 1,
    minHeight: 51,
    fontSize: 14,
    color: '#0F172A',
    paddingVertical: 12,
  },

  multilineContainer: {
    minHeight: 105,
    alignItems: 'flex-start',
  },

  multilineIcon: {
    marginTop: 15,
  },

  multilineInput: {
    minHeight: 103,
    textAlignVertical: 'top',
    paddingTop: 14,
  },

  readOnlyContainer: {
    backgroundColor: '#F1F5F9',
  },

  readOnlyInput: {
    color: '#64748B',
    fontWeight: '600',
  },

  inputHint: {
    fontSize: 11,
    color: '#94A3B8',
    marginTop: 6,
  },

  inputError: {
    borderColor: '#DC2626',
    backgroundColor: '#FFFBFB',
  },

  errorText: {
    fontSize: 11,
    color: '#DC2626',
    marginTop: 6,
  },

  // Color Inputs

  colorInputGroup: {
    marginBottom: 22,
  },

  colorInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 55,
    gap: 12,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
  },

  selectedColorPreview: {
    width: 34,
    height: 34,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },

  colorInput: {
    flex: 1,
    minHeight: 53,
    fontSize: 14,
    fontWeight: '600',
    color: '#0F172A',
  },

  presetColors: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 12,
  },

  presetColor: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 2,
    borderColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
  },

  selectedPresetColor: {
    borderColor: '#2563EB',
  },

  presetColorInner: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },

  // Theme Preview

  themePreview: {
    padding: 14,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 13,
  },

  previewTitle: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748B',
    marginBottom: 14,
  },

  previewHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 16,
  },

  previewLogo: {
    width: 40,
    height: 40,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },

  previewCompanyInfo: {
    flex: 1,
  },

  previewCompanyName: {
    fontSize: 14,
    fontWeight: '700',
  },

  previewSubtitle: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 3,
  },

  previewButtonsRow: {
    flexDirection: 'row',
    gap: 10,
  },

  previewButton: {
    flex: 1,
    minHeight: 42,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },

  previewButtonText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#FFFFFF',
  },

  // Company Status

  statusOption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 13,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    marginBottom: 12,
    backgroundColor: '#FFFFFF',
  },

  statusIcon: {
    width: 40,
    height: 40,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },

  statusContent: {
    flex: 1,
  },

  statusTitle: {
    fontSize: 14,
    fontWeight: '700',
  },

  statusDescription: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 4,
    lineHeight: 16,
  },

  radioOuter: {
    width: 21,
    height: 21,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: '#CBD5E1',
    alignItems: 'center',
    justifyContent: 'center',
  },

  radioInner: {
    width: 11,
    height: 11,
    borderRadius: 6,
  },

  warningContainer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    backgroundColor: '#FFFBEB',
    borderWidth: 1,
    borderColor: '#FDE68A',
    borderRadius: 11,
    padding: 12,
    marginTop: 3,
  },

  warningText: {
    flex: 1,
    fontSize: 12,
    lineHeight: 19,
    color: '#92400E',
  },

  // Action Buttons

  saveButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    minHeight: 55,
    backgroundColor: '#2563EB',
    borderRadius: 13,
    marginBottom: 12,
  },

  saveButtonText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#FFFFFF',
  },

  cancelButton: {
    minHeight: 53,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },

  cancelButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#475569',
  },

  disabledButton: {
    opacity: 0.6,
  },

  // Loading and Error States

  centerContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 25,
  },

  loadingText: {
    fontSize: 14,
    color: '#64748B',
    marginTop: 14,
  },

  errorTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#0F172A',
    marginTop: 16,
    textAlign: 'center',
  },

  fetchErrorText: {
    fontSize: 13,
    color: '#64748B',
    marginTop: 8,
    textAlign: 'center',
    lineHeight: 20,
  },

  retryButton: {
    backgroundColor: '#2563EB',
    paddingHorizontal: 24,
    paddingVertical: 13,
    borderRadius: 10,
    marginTop: 20,
  },

  retryButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#FFFFFF',
  },
});
