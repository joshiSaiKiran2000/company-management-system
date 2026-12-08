import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
} from 'react-native';

import {useAuth} from '../../context/AuthContext';

const ProfileScreen = () => {
  const {
    employee,
    company,
    logout,
    logoutLoading,
  } = useAuth();

  const handleLogout = () => {
    if (logoutLoading) {
      return;
    }

    Alert.alert(
      'Logout',
      'Are you sure you want to logout?',
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Logout',
          style: 'destructive',
          onPress: async () => {
            try {
              await logout();
            } catch (error) {
              Alert.alert(
                'Logout Failed',
                error?.message || 'Unable to logout',
              );
            }
          },
        },
      ],
    );
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>
        Employee Profile
      </Text>

      <Text style={styles.name}>
        {employee?.employee_name || 'Employee'}
      </Text>

      <Text style={styles.subtitle}>
        {employee?.employee_code || ''}
      </Text>

      <Text style={styles.subtitle}>
        {company?.company_name || ''}
      </Text>

      <TouchableOpacity
        style={[
          styles.logoutButton,
          logoutLoading && styles.disabledButton,
        ]}
        onPress={handleLogout}
        disabled={logoutLoading}
        activeOpacity={0.8}>
        {logoutLoading ? (
          <ActivityIndicator color="#FFFFFF" />
        ) : (
          <Text style={styles.logoutText}>
            Logout
          </Text>
        )}
      </TouchableOpacity>
    </View>
  );
};

export default ProfileScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  title: {
    fontSize: 22,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 24,
  },
  name: {
    fontSize: 20,
    fontWeight: '600',
    color: '#0F172A',
    marginBottom: 6,
  },
  subtitle: {
    fontSize: 14,
    color: '#64748B',
    marginBottom: 6,
  },
  logoutButton: {
    backgroundColor: '#DC2626',
    paddingHorizontal: 32,
    paddingVertical: 14,
    borderRadius: 10,
    marginTop: 24,
    minWidth: 160,
    alignItems: 'center',
  },
  disabledButton: {
    opacity: 0.6,
  },
  logoutText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#FFFFFF',
  },
});