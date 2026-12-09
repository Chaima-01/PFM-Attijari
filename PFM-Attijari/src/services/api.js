import Constants from 'expo-constants';
import { Platform } from 'react-native';
import { getToken, fermerSession } from '../auth';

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

// Erreur HTTP avec le code (401, 404…) et le message renvoyé par l'API.
export class ErreurApi extends Error {
  constructor(status, message) { super(message); this.status = status; }
}

// Une seule fonction pour tous les appels : ajoute le jeton du client connecté et lève une
// erreur si le serveur refuse (l'écran peut alors prévenir au lieu d'échouer en silence).
async function requete(chemin, { method = 'GET', body, jeton = getToken() } = {}) {
  const headers = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (jeton) headers.Authorization = `Bearer ${jeton}`;
  const res = await fetch(`${BASE_URL}${chemin}`, {
    method, headers, body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) {
    let detail = '';
    try { detail = (await res.json()).detail || ''; } catch {}
    // Jeton expiré ou invalide pendant l'utilisation : retour à l'écran de connexion.
    if (res.status === 401 && jeton) fermerSession();
    throw new ErreurApi(res.status, detail || `Erreur ${res.status} sur ${method} ${chemin}`);
  }
  const texte = await res.text();
  return texte ? JSON.parse(texte) : null;
}

export const api = {
  // ── Connexion ──
  login: (identifiant, motDePasse) => requete('/auth/login', { method: 'POST', body: { identifiant, motDePasse }, jeton: null }),
  moi:   (jeton = getToken())     => requete('/auth/me', { jeton }),
  inscription: (infos)            => requete('/auth/register', { method: 'POST', body: infos, jeton: null }),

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
  getAnomalies:    ()   => requete('/ai/anomalies'),
  completerDefi:   id => requete(`/gamification/defis/${id}/completer`, { method: 'PUT' }),
  createDefi:      defi => requete('/gamification/defis', { method: 'POST', body: defi }),
  updateDefi:      (id, defi) => requete(`/gamification/defis/${id}`, { method: 'PUT', body: defi }),
  deleteDefi:      id => requete(`/gamification/defis/${id}`, { method: 'DELETE' }),

  // ── Intelligence artificielle ──
  predictCategory:    description        => requete('/ai/category', { method: 'POST', body: { description } }),
  getScore:           ()                 => requete('/ai/score'),
  getSolde:           (jours = 30)       => requete(`/ai/solde?jours=${jours}`),
  getRecommandations: ()                 => requete('/ai/recommandations'),
  chat:               (message, history = []) => requete('/ai/chat', { method: 'POST', body: { message, history } }),
};

export default api;
