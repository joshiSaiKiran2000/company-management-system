import React from 'react';
import {View, Text, StyleSheet} from 'react-native';

const LeavesScreen = () => {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>
        Leave Management
      </Text>
    </View>
  );
};

export default LeavesScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
    justifyContent: 'center',
    alignItems: 'center',
  },
  title: {
    fontSize: 22,
    fontWeight: '700',
    color: '#0F172A',
  },
});