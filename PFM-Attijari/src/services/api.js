import Constants from 'expo-constants';
import { Platform } from 'react-native';

const DEFAULT_PORT = process.env.EXPO_PUBLIC_API_PORT || '8080';

const getApiBaseUrl = () => {
  const envOverride = process.env.EXPO_PUBLIC_API_BASE_URL;
  if (envOverride) {
    return `${envOverride.replace(/\/$/, '')}/api`;
  }

  if (Platform.OS === 'web') {
    return `http://localhost:${DEFAULT_PORT}/api`;
  }

  const hostUri = Constants.expoConfig?.hostUri || Constants.manifest?.debuggerHost;
  if (hostUri) {
    const host = hostUri.split(':')[0];
    return `http://${host}:${DEFAULT_PORT}/api`;
  }

  if (Platform.OS === 'android') {
    return `http://10.0.2.2:${DEFAULT_PORT}/api`;
  }

  return `http://localhost:${DEFAULT_PORT}/api`;
};

const BASE_URL = getApiBaseUrl();

export const api = {

  // ── Transactions ──
  getTransactions: async () => {
    const res = await fetch(`${BASE_URL}/transactions`);
    return res.json();
  },
  createTransaction: async (transaction) => {
    const res = await fetch(`${BASE_URL}/transactions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(transaction),
    });
    return res.json();
  },
  getStats: async () => {
    const res = await fetch(`${BASE_URL}/transactions/stats`);
    return res.json();
  },
  getByCategory: async (category) => {
    const res = await fetch(`${BASE_URL}/transactions/category/${category}`);
    return res.json();
  },
  search: async (merchant) => {
    const res = await fetch(`${BASE_URL}/transactions/search?merchant=${merchant}`);
    return res.json();
  },

  // ── Insights ──
  getInsights: async () => {
    const res = await fetch(`${BASE_URL}/insights`);
    return res.json();
  },

  // ── Budgets ──
  getBudgets: async () => {
    const res = await fetch(`${BASE_URL}/budgets/progression/2026-06`);
    return res.json();
  },
  createBudget: async (budget) => {
    const res = await fetch(`${BASE_URL}/budgets`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(budget),
    });
    return res.json();
  },
  deleteBudget: async (id) => {
    await fetch(`${BASE_URL}/budgets/${id}`, { method: 'DELETE' });
  },

  // ── Objectifs ──
  getObjectifs: async () => {
    const res = await fetch(`${BASE_URL}/objectifs`);
    return res.json();
  },
  createObjectif: async (objectif) => {
    const res = await fetch(`${BASE_URL}/objectifs`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(objectif),
    });
    return res.json();
  },
  versementObjectif: async (id, montant) => {
    const res = await fetch(`${BASE_URL}/objectifs/${id}/versement`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ montant }),
    });
    return res.json();
  },
  deleteObjectif: async (id) => {
    await fetch(`${BASE_URL}/objectifs/${id}`, { method: 'DELETE' });
  },

  // ── Gamification ──
  getGamification: async () => {
    const res = await fetch(`${BASE_URL}/gamification`);
    return res.json();
  },
  getDefis: async () => {
    const res = await fetch(`${BASE_URL}/gamification/defis`);
    return res.json();
  },
  getBadges: async () => {
    const res = await fetch(`${BASE_URL}/gamification/badges`);
    return res.json();
  },
  completerDefi: async (id) => {
    const res = await fetch(`${BASE_URL}/gamification/defis/${id}/completer`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
    });
    return res.json();
  },
  obtenirBadge: async (id) => {
    const res = await fetch(`${BASE_URL}/gamification/badges/${id}/obtenir`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
    });
    return res.json();
  },

  // ── AI ──
  predictCategory: async (description) => {
    const res = await fetch(`${BASE_URL}/ai/category`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ description }),
    });
    return res.json();
  },

  getScore: async () => {
    const res = await fetch(`${BASE_URL}/ai/score`);
    return res.json();
  },

  getSolde: async (jours = 30) => {
    const res = await fetch(`${BASE_URL}/ai/solde?jours=${jours}`);
    return res.json();
  },

  getRecommandations: async () => {
    const res = await fetch(`${BASE_URL}/ai/recommandations`);
    return res.json();
  },

  chat: async (message, history = []) => {
    const res = await fetch(`${BASE_URL}/ai/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message, history }),
    });
    return res.json();
  },
};

export default api;