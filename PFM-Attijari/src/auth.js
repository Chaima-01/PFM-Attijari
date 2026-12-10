// Session du client connecté : jeton + informations du client.
// Gardée dans le navigateur (localStorage) pour rester connecté après un rechargement.
// `mode` : 'connecte' (API avec connexion) ou 'demo' (backend Spring Boot sans connexion).
const CLE = 'pfm-attijari-session';
const stockage = typeof window !== 'undefined' && window.localStorage ? window.localStorage : null;

function lire() {
  try { return JSON.parse(stockage?.getItem(CLE) || 'null'); } catch { return null; }
}

let session = lire();          // { token, client } ou null
let mode = null;               // null tant qu'on n'a pas interrogé l'API
const abonnes = new Set();

const prevenir = () => abonnes.forEach(f => f());

export const getSession = () => session;
export const getToken   = () => session?.token || null;
export const getClient  = () => session?.client || null;
export const getMode    = () => mode;

export function ouvrirSession(token, client) {
  session = { token, client };
  try { stockage?.setItem(CLE, JSON.stringify(session)); } catch {}
  mode = 'connecte';
  prevenir();
}

export function mettreAJourClient(client) {
  if (!session) return;
  session = { ...session, client };
  try { stockage?.setItem(CLE, JSON.stringify(session)); } catch {}
  prevenir();
}

export function fermerSession() {
  session = null;
  try { stockage?.removeItem(CLE); } catch {}
  // Sur le web, la prochaine connexion repart de l'accueil (et non de la dernière page ouverte).
  try { if (typeof window !== 'undefined' && window.history) window.history.replaceState(null, '', '/'); } catch {}
  prevenir();
}

export function definirMode(m) { mode = m; prevenir(); }

export function abonner(f) { abonnes.add(f); return () => abonnes.delete(f); }
