import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import CompaniesScreen from '../../screens/admin/companies/CompaniesScreen';
import AddCompanyScreen from '../../screens/admin/companies/AddCompanyScreen';
import CompanyDetailsScreen from '../../screens/admin/companies/CompanyDetailsScreen';
import EditCompanyScreen from '../../screens/admin/companies/EditCompanyScreen';

const Stack = createNativeStackNavigator();

const CompanyStack = () => {
  return (
    <Stack.Navigator
      initialRouteName="CompaniesList"
      screenOptions={{
        headerShown: false,
        animation: 'slide_from_right',
        contentStyle: {
          backgroundColor: '#F8FAFC',
        },
      }}
    >
      <Stack.Screen
        name="CompaniesList"
        component={CompaniesScreen}
      />

      <Stack.Screen
        name="AddCompany"
        component={AddCompanyScreen}
      />

      <Stack.Screen
        name="CompanyDetails"
        component={CompanyDetailsScreen}
      />

      <Stack.Screen
        name="EditCompany"
        component={EditCompanyScreen}
      />
    </Stack.Navigator>
  );
};

export default CompanyStack;