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
import ProfileScreen      from './src/screens/ProfileScreen';
import { THEME }          from './src/constants/theme';

const Tab   = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

// Les URL du site web ouvrent directement le bon écran (ex. /budget, /profil).
const linking = {
  prefixes: [],
  config: {
    screens: {
      Main: {
        screens: {
          Accueil: '',
          Dashboard: 'analyses',
          Transactions: 'transactions',
          Budget: 'budget',
          IA: 'ia',
        },
      },
      Chat: 'assistant',
      Gamification: 'defis',
      Profil: 'profil',
    },
  },
};

const TAB_LABELS = { Dashboard: 'Analyses', Transactions: 'Opérations' };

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
          return <Ionicons name={focused ? icons.active : icons.inactive} size={22} color={color} />;
        },
        tabBarLabel:             TAB_LABELS[route.name] || route.name,
        tabBarActiveTintColor:   THEME.primaryText,
        tabBarInactiveTintColor: THEME.textMuted,
        headerShown:             false,
        tabBarStyle: {
          minHeight:       64,
          paddingTop:      6,
          paddingBottom:   8,
          backgroundColor: THEME.background,
          borderTopColor:  THEME.border,
          borderTopWidth:  1,
          elevation:       0,
        },
        tabBarItemStyle:  { paddingHorizontal: 0, paddingVertical: 2 },
        tabBarIconStyle:  { height: 24 },
        tabBarLabelStyle: { fontSize: 12, fontWeight: '600', lineHeight: 16, flexShrink: 0 },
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
    <NavigationContainer linking={linking} documentTitle={{ formatter: () => 'PFM Attijari' }}>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        <Stack.Screen name="Main"          component={TabNavigator} />
        <Stack.Screen name="Transactions"  component={TransactionsScreen} />
        <Stack.Screen name="Chat"          component={ChatScreen} />
        <Stack.Screen name="Gamification"  component={GamificationScreen} />
        <Stack.Screen name="Profil"        component={ProfileScreen} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}