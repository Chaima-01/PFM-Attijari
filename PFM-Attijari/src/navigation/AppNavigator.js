// Navigation de l'application : 5 onglets en bas + écrans ouverts par-dessus.
import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import { Ionicons } from '../components/Icon';
import { THEME } from '../constants/theme';
import { t } from '../i18n';

import HomeScreen         from '../screens/HomeScreen';
import DashboardScreen    from '../screens/DashboardScreen';
import TransactionsScreen from '../screens/TransactionsScreen';
import BudgetScreen       from '../screens/BudgetScreen';
import ProfileScreen      from '../screens/ProfileScreen';
import AIScreen           from '../screens/AIScreen';
import ChatScreen         from '../screens/ChatScreen';
import GamificationScreen from '../screens/GamificationScreen';

const Tab   = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

// Les URL du site web ouvrent directement le bon écran (ex. /budget, /profil).
export const linking = {
  prefixes: [],
  config: {
    screens: {
      Main: {
        screens: {
          Accueil:   '',
          Dashboard: 'analyses',
          IA:        'ia',
          Budget:    'budget',
          Profil:    'profil',
        },
      },
      Transactions: 'transactions',
      Chat:         'assistant',
      Gamification: 'defis',
    },
  },
};

const TAB_LABELS = { Dashboard: 'Analyse', IA: 'IA' };

const TAB_ICONS = {
  Accueil:      { active: 'home',          inactive: 'home-outline' },
  Dashboard:    { active: 'bar-chart',     inactive: 'bar-chart-outline' },
  IA:           { active: 'sparkles',      inactive: 'sparkles-outline' },
  Budget:       { active: 'wallet',        inactive: 'wallet-outline' },
  Profil:       { active: 'person-circle', inactive: 'person-circle-outline' },
};

function TabNavigator() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        tabBarIcon: ({ focused, color }) => {
          const icons = TAB_ICONS[route.name];
          return <Ionicons name={focused ? icons.active : icons.inactive} size={22} color={color} />;
        },
        tabBarLabel:             t(TAB_LABELS[route.name] || route.name),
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
      <Tab.Screen name="IA"           component={AIScreen} options={{ tabBarAccessibilityLabel: t('Intelligence Financière') }} />
      <Tab.Screen name="Budget"       component={BudgetScreen} />
      <Tab.Screen name="Profil"       component={ProfileScreen} />
    </Tab.Navigator>
  );
}

export default function AppNavigator() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="Main"         component={TabNavigator} />
      <Stack.Screen name="Transactions" component={TransactionsScreen} />
      <Stack.Screen name="Chat"         component={ChatScreen} />
      <Stack.Screen name="Gamification" component={GamificationScreen} />
    </Stack.Navigator>
  );
}
