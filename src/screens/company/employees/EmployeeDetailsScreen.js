import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

const EmployeeDetailsScreen = () => {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>
        Employee Details
      </Text>
    </View>
  );
};

export default EmployeeDetailsScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F8FAFC',
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    color: '#0F172A',
  },
});