import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';

import HomeScreen         from './src/screens/HomeScreen';
import DashboardScreen    from './src/screens/DashboardScreen';
import TransactionsScreen from './src/screens/TransactionsScreen';
import BudgetScreen       from './src/screens/BudgetScreen';
import AIScreen           from './src/screens/AIScreen';
import ChatScreen         from './src/screens/ChatScreen';
import GamificationScreen from './src/screens/GamificationScreen';

const Tab   = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

const TAB_ICONS = {
  Accueil:      { active: 'home',              inactive: 'home-outline' },
  Dashboard:    { active: 'bar-chart',         inactive: 'bar-chart-outline' },
  Transactions: { active: 'receipt',           inactive: 'receipt-outline' },
  Budget:       { active: 'wallet',            inactive: 'wallet-outline' },
  IA:           { active: 'sparkles',          inactive: 'sparkles-outline' },
};

function TabNavigator() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        tabBarIcon: ({ focused, size, color }) => {
          const icons = TAB_ICONS[route.name];
          return <Ionicons name={focused ? icons.active : icons.inactive} size={size} color={color} />;
        },
        tabBarActiveTintColor:   '#FF6B00',
        tabBarInactiveTintColor: '#999',
        headerShown:             false,
        tabBarStyle: {
          height:          64,
          paddingBottom:   10,
          paddingTop:      6,
          backgroundColor: '#FFFFFF',
          borderTopColor:  '#F0F0F0',
          borderTopWidth:  1,
          elevation:       0,
        },
        tabBarLabelStyle: { fontSize: 11, fontWeight: '600' },
      })}
    >
      <Tab.Screen name="Accueil"      component={HomeScreen} />
      <Tab.Screen name="Dashboard"    component={DashboardScreen} />
      <Tab.Screen name="Transactions" component={TransactionsScreen} />
      <Tab.Screen name="Budget"       component={BudgetScreen} />
      <Tab.Screen name="IA"           component={AIScreen} />
    </Tab.Navigator>
  );
}

export default function App() {
  return (
    <NavigationContainer>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        <Stack.Screen name="Main"          component={TabNavigator} />
        <Stack.Screen name="Transactions"  component={TransactionsScreen} />
        <Stack.Screen name="Chat"          component={ChatScreen} />
        <Stack.Screen name="Gamification"  component={GamificationScreen} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}