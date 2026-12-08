import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

const EmployeesScreen = () => {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>
        Employees
      </Text>
    </View>
  );
};

export default EmployeesScreen;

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