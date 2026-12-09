// Formats d'affichage communs à tous les écrans (montants en dinars, dates), en français ou en anglais.
import { getLangue } from '../settings';

const MOIS_COURTS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
const MOIS_LONGS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
const MOIS_COURTS_EN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MOIS_LONGS_EN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const enAnglais = () => getLangue() === 'en';

// 1250.5 -> "1 250,500" en français (format tunisien), "1,250.500" en anglais.
// Écrit à la main plutôt qu'avec Intl, qui n'est pas complet sur tous les moteurs mobiles.
export function formatNombre(value, decimales = 3) {
  const n = Number(value) || 0;
  const [entier, dec] = Math.abs(n).toFixed(decimales).split('.');
  const en = enAnglais();
  const groupes = entier.replace(/\B(?=(\d{3})+(?!\d))/g, en ? ',' : ' ');
  return (n < 0 ? '-' : '') + groupes + (dec ? (en ? '.' : ',') + dec : '');
}

// Montant avec devise. signe: true ajoute "+" aux revenus et "−" aux dépenses.
export function formatMontant(value, { signe = false, decimales = 3, devise = true } = {}) {
  const n = Number(value) || 0;
  let texte = formatNombre(Math.abs(n), decimales);
  if (signe) texte = (n > 0 ? '+' : n < 0 ? '−' : '') + texte;
  else if (n < 0) texte = '−' + texte;
  return devise ? `${texte} DT` : texte;
}

// "2026-06-12" -> "12 juin" (ou "12 juin 2026" avec annee: true).
export function formatDate(iso, { annee = false } = {}) {
  if (!iso) return '';
  const m = String(iso).match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return String(iso);
  const jour = Number(m[3]);
  if (enAnglais()) {
    const mo = MOIS_COURTS_EN[Number(m[2]) - 1] || '';
    return annee ? `${mo} ${jour}, ${m[1]}` : `${mo} ${jour}`;
  }
  const mois = MOIS_COURTS[Number(m[2]) - 1] || '';
  return annee ? `${jour} ${mois} ${m[1]}` : `${jour} ${mois}`;
}

// "2026-06" -> "juin 2026"
export function formatMois(mois) {
  const m = String(mois || '').match(/^(\d{4})-(\d{2})/);
  if (!m) return String(mois || '');
  return `${(enAnglais() ? MOIS_LONGS_EN : MOIS_LONGS)[Number(m[2]) - 1]} ${m[1]}`;
}
