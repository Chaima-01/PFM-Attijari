import { getLangue } from '../settings';
import EN from './en';

// Traduction : le texte français sert de clé. t('Bonjour') -> 'Hello' en anglais.
// Les variables s'écrivent {nom} : t('{n} opération(s)', { n: 3 }).
// Un texte absent du dictionnaire reste en français (jamais de clé vide à l'écran).
export function t(fr, vars) {
  let texte = getLangue() === 'en' ? (EN[fr] ?? fr) : fr;
  if (vars) for (const [k, v] of Object.entries(vars)) texte = texte.split(`{${k}}`).join(String(v));
  return texte;
}

// Noms de catégories, niveaux, etc. venant de l'API (en français dans la base).
export const tr = valeur => (valeur == null ? valeur : t(String(valeur)));
