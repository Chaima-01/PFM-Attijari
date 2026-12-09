import { Appearance } from 'react-native';

// Réglages de l'application : langue (fr / en) et apparence (clair / sombre / système).
// Gardés dans le navigateur (localStorage) sur le web ; en mémoire sur mobile.

const CLE = 'pfm-attijari-reglages';
const stockage = typeof window !== 'undefined' && window.localStorage ? window.localStorage : null;

function lire() {
  try { return JSON.parse(stockage?.getItem(CLE) || '{}'); } catch { return {}; }
}

const initial = lire();
let etat = {
  langue:     initial.langue === 'en' ? 'en' : 'fr',
  apparence:  ['clair', 'sombre', 'systeme'].includes(initial.apparence) ? initial.apparence : 'clair',
};
const abonnes = new Set();

export const getReglages = () => etat;
export const getLangue   = () => etat.langue;

// Mode effectivement affiché : « systeme » suit le réglage du téléphone ou de l'ordinateur.
export function getMode() {
  if (etat.apparence === 'systeme') return Appearance.getColorScheme() === 'dark' ? 'sombre' : 'clair';
  return etat.apparence;
}

export function setReglages(modif) {
  etat = { ...etat, ...modif };
  try { stockage?.setItem(CLE, JSON.stringify(etat)); } catch { /* stockage indisponible */ }
  abonnes.forEach(f => f(etat));
}

export function abonner(f) {
  abonnes.add(f);
  return () => abonnes.delete(f);
}

// Si l'apparence suit le système, prévenir l'application quand le système change.
Appearance.addChangeListener?.(() => {
  if (etat.apparence === 'systeme') abonnes.forEach(f => f(etat));
});
