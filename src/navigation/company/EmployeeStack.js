import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import EmployeesScreen from '../../screens/company/employees/EmployeesScreen';
import AddEmployeeScreen from '../../screens/company/employees/AddEmployeeScreen';
import EmployeeDetailsScreen from '../../screens/company/employees/EmployeeDetailsScreen';
import EditEmployeeScreen from '../../screens/company/employees/EditEmployeeScreen';

const Stack = createNativeStackNavigator();

const EmployeeStack = () => {
  return (
    <Stack.Navigator
      initialRouteName="EmployeesList"
      screenOptions={{
        headerShown: false,
        animation: 'slide_from_right',

        contentStyle: {
          backgroundColor: '#F8FAFC',
        },
      }}
    >
      <Stack.Screen
        name="EmployeesList"
        component={EmployeesScreen}
      />

      <Stack.Screen
        name="AddEmployee"
        component={AddEmployeeScreen}
      />

      <Stack.Screen
        name="EmployeeDetails"
        component={EmployeeDetailsScreen}
      />

      <Stack.Screen
        name="EditEmployee"
        component={EditEmployeeScreen}
      />
    </Stack.Navigator>
  );
};

export default EmployeeStack;