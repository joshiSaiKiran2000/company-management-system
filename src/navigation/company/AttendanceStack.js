import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import AttendanceScreen from '../../screens/company/AttendanceScreen';
import EmployeeAttendanceScreen from '../../screens/company/EmployeeAttendanceScreen';

const Stack = createNativeStackNavigator();

const AttendanceStack = () => {
  return (
    <Stack.Navigator
      initialRouteName="AttendanceList"
      screenOptions={{
        headerShown: false,
        animation: 'slide_from_right',
        contentStyle: {
          backgroundColor: '#F8FAFC',
        },
      }}
    >
      <Stack.Screen
        name="AttendanceList"
        component={AttendanceScreen}
      />

      <Stack.Screen
        name="EmployeeAttendance"
        component={EmployeeAttendanceScreen}
      />
    </Stack.Navigator>
  );
};

export default AttendanceStack;