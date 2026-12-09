import { useEffect, useState } from 'react';
import { abonner, getMode, getReglages } from '../settings';

// Suit les réglages (langue, apparence) et redessine le composant quand ils changent.
// `version` augmente à chaque changement : on l'utilise comme clé pour tout redessiner.
export function useReglages() {
  const [version, setVersion] = useState(0);
  useEffect(() => abonner(() => setVersion(v => v + 1)), []);
  return { version, langue: getReglages().langue, mode: getMode() };
}
