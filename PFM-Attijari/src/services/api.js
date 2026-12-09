import Constants from 'expo-constants';
import { Platform } from 'react-native';

const DEFAULT_PORT = process.env.EXPO_PUBLIC_API_PORT || '8080';

// Adresse de l'API : variable d'environnement en production (Vercel),
// sinon le backend local sur le port 8080.
const getApiBaseUrl = () => {
  const envOverride = process.env.EXPO_PUBLIC_API_BASE_URL;
  if (envOverride) return `${envOverride.replace(/\/$/, '')}/api`;

  if (Platform.OS === 'web') return `http://localhost:${DEFAULT_PORT}/api`;

  const hostUri = Constants.expoConfig?.hostUri || Constants.manifest?.debuggerHost;
  if (hostUri) return `http://${hostUri.split(':')[0]}:${DEFAULT_PORT}/api`;

  if (Platform.OS === 'android') return `http://10.0.2.2:${DEFAULT_PORT}/api`;
  return `http://localhost:${DEFAULT_PORT}/api`;
};

const BASE_URL = getApiBaseUrl();

// Une seule fonction pour tous les appels : lève une erreur si le serveur refuse
// (l'écran peut alors prévenir l'utilisateur au lieu d'échouer en silence).
async function requete(chemin, { method = 'GET', body } = {}) {
  const res = await fetch(`${BASE_URL}${chemin}`, {
    method,
    headers: body !== undefined ? { 'Content-Type': 'application/json' } : undefined,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) throw new Error(`Erreur ${res.status} sur ${method} ${chemin}`);
  const texte = await res.text();
  return texte ? JSON.parse(texte) : null;
}

export const api = {
  // ── Transactions ── (les plus récentes d'abord : l'API les renvoie dans l'ordre de création)
  getTransactions: async () => {
    const liste = await requete('/transactions');
    return liste.sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id);
  },
  createTransaction: transaction => requete('/transactions', { method: 'POST', body: transaction }),
  getStats:          ()          => requete('/transactions/stats'),

  // ── Budgets ──
  getBudgetProgression: mois   => requete(`/budgets/progression/${mois}`),
  createBudget:         budget => requete('/budgets', { method: 'POST', body: budget }),
  deleteBudget:         id     => requete(`/budgets/${id}`, { method: 'DELETE' }),

  // ── Objectifs ──
  getObjectifs:      ()            => requete('/objectifs'),
  createObjectif:    objectif      => requete('/objectifs', { method: 'POST', body: objectif }),
  versementObjectif: (id, montant) => requete(`/objectifs/${id}/versement`, { method: 'PUT', body: { montant } }),
  deleteObjectif:    id            => requete(`/objectifs/${id}`, { method: 'DELETE' }),

  // ── Défis et badges ──
  getGamification: () => requete('/gamification'),
  getDefis:        () => requete('/gamification/defis'),
  getBadges:       () => requete('/gamification/badges'),
  completerDefi:   id => requete(`/gamification/defis/${id}/completer`, { method: 'PUT' }),

  // ── Intelligence artificielle ──
  predictCategory:    description        => requete('/ai/category', { method: 'POST', body: { description } }),
  getScore:           ()                 => requete('/ai/score'),
  getSolde:           (jours = 30)       => requete(`/ai/solde?jours=${jours}`),
  getRecommandations: ()                 => requete('/ai/recommandations'),
  chat:               (message, history = []) => requete('/ai/chat', { method: 'POST', body: { message, history } }),
};

export default api;
