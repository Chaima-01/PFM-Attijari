import { getMode } from '../settings';

// Source unique des couleurs. Deux palettes : claire et sombre.
// Les couleurs « vives » servent aux fonds, barres et icônes ;
// les couleurs « Text » sont assez contrastées (WCAG AA) pour écrire du texte sur le fond.
const CLAIR = {
  primary:      '#FF6B00',
  primaryDark:  '#E55A00',
  primaryLight: '#FFF0E6',
  primaryText:  '#B84A00',

  background:   '#FFFFFF',
  surface:      '#F7F7F7',
  border:       '#EEEEEE',
  dark:         '#0A0A0A',

  textH1:       '#0A0A0A',
  textH2:       '#1A1A1A',
  textBody:     '#3D3D3D',
  textMuted:    '#6B6B6B',

  success:      '#00C48C',
  successLight: '#E6F8F1',
  successText:  '#047857',
  danger:       '#FF4757',
  dangerLight:  '#FFEBEE',
  dangerText:   '#C62828',
  warning:      '#FFA502',
  warningLight: '#FFF6E5',
  warningText:  '#9A5B00',
};

const SOMBRE = {
  primary:      '#FF7A1A',
  primaryDark:  '#FF9447',
  primaryLight: '#3A2314',
  primaryText:  '#FF9A52',

  background:   '#121212',
  surface:      '#1E1E1E',
  border:       '#2C2C2C',
  dark:         '#1F1F1F',

  textH1:       '#F2F2F2',
  textH2:       '#E6E6E6',
  textBody:     '#CFCFCF',
  textMuted:    '#A3A3A3',

  success:      '#2ED3A0',
  successLight: '#12322A',
  successText:  '#4ADE9B',
  danger:       '#FF6B78',
  dangerLight:  '#3A1C20',
  dangerText:   '#FF8A8A',
  warning:      '#FFB52E',
  warningLight: '#3A2C12',
  warningText:  '#F5B544',
};

const PALETTES = { clair: CLAIR, sombre: SOMBRE };

// THEME.xxx renvoie toujours la couleur du mode affiché.
// Pendant le chargement des modules, THEME donne toujours la palette claire : les feuilles de styles
// créées à ce moment servent de version claire, et themed() en dérive la version sombre.
let modulesCharges = false;
export const finChargementTheme = () => { modulesCharges = true; };
export const THEME = new Proxy({}, { get: (_, cle) => PALETTES[modulesCharges ? getMode() : 'clair'][cle] });

/* ── Mode sombre pour les styles existants ─────────────────────────────
   Les écrans ont été écrits avec des couleurs claires. Plutôt que de tout réécrire,
   `themed()` convertit chaque couleur selon son rôle (fond, texte, bordure) quand
   le mode sombre est actif. Les couleurs vives (orange, catégories) sont gardées. */

function hexVersRgb(hex) {
  let h = String(hex).trim().replace('#', '');
  if (h.length === 3) h = h.split('').map(c => c + c).join('');
  if (!/^[0-9a-fA-F]{6}$/.test(h)) return null;
  return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16));
}
const rgbVersHex = rgb => '#' + rgb.map(v => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('');
const luminance = ([r, g, b]) => (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
const saturation = ([r, g, b]) => (Math.max(r, g, b) - Math.min(r, g, b)) / 255;
const melange = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t);

// Couleurs de texte foncées ou atténuées choisies pour le fond clair -> versions lisibles sur fond sombre.
const TEXTE_SOMBRE = {
  '#b84a00': SOMBRE.primaryText, '#e55a00': SOMBRE.primaryText,
  '#047857': SOMBRE.successText, '#2e7d32': SOMBRE.successText,
  '#c62828': SOMBRE.dangerText,  '#cc0000': SOMBRE.dangerText,
  '#9a5b00': SOMBRE.warningText,
};

const cache = new Map();
export function couleurSombre(propriete, valeur) {
  if (typeof valeur !== 'string' || !valeur.startsWith('#')) return valeur;
  const cle = propriete + valeur;
  if (cache.has(cle)) return cache.get(cle);
  const rgb = hexVersRgb(valeur);
  let res = valeur;
  if (rgb) {
    const L = luminance(rgb), S = saturation(rgb);
    const bas = valeur.toLowerCase();
    if (propriete === 'backgroundColor') {
      if (L > 0.9 && S < 0.04) res = L > 0.985 ? SOMBRE.background : SOMBRE.surface;      // blancs et gris très clairs
      else if (L > 0.8) res = rgbVersHex(melange(rgb, [18, 18, 18], 0.82));               // fonds teintés clairs
      else if (L < 0.06) res = SOMBRE.dark;                                                // cartes noires
      else if (S < 0.06 && L > 0.6) res = '#3A3A3A';                                       // gris moyens (rails, pistes)
    } else if (propriete.endsWith('Color') && propriete.startsWith('border')) {
      if (L > 0.75 && S < 0.08) res = SOMBRE.border;
    } else if (propriete === 'color' || propriete === 'tintColor' || propriete === 'placeholderTextColor') {
      if (TEXTE_SOMBRE[bas]) res = TEXTE_SOMBRE[bas];
      else if (S < 0.08 && L < 0.2) res = SOMBRE.textH1;                                   // texte noir
      else if (S < 0.08 && L < 0.45) res = SOMBRE.textBody;
      else if (S < 0.08 && L < 0.8) res = SOMBRE.textMuted;                                // gris secondaires
      else if (S < 0.08 && L <= 0.9) res = '#5A5A5A';                                      // gris très clairs (icônes vides)
    }
  }
  cache.set(cle, res);
  return res;
}

function convertirStyle(style) {
  const out = {};
  for (const [k, v] of Object.entries(style)) {
    out[k] = (v && typeof v === 'object' && !Array.isArray(v)) ? convertirStyle(v)
      : ((k === 'color' || k.endsWith('Color')) ? couleurSombre(k, v) : v);
  }
  return out;
}

// Enveloppe une feuille de styles : renvoie la version claire ou sombre selon le mode affiché.
export function themed(styles) {
  const sombre = {};
  for (const [nom, style] of Object.entries(styles)) sombre[nom] = convertirStyle(style);
  return new Proxy(styles, { get: (cible, nom) => (getMode() === 'sombre' ? sombre[nom] : cible[nom]) });
}

// Pour les couleurs écrites directement dans le JSX (hors feuille de styles).
const enSombre = () => getMode() === 'sombre';
export const bg = c => (enSombre() ? couleurSombre('backgroundColor', c) : c);
export const fg = c => (enSombre() ? couleurSombre('color', c) : c);
export const bd = c => (enSombre() ? couleurSombre('borderColor', c) : c);
