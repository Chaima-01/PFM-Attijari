import { useEffect, useState } from 'react';
import { abonner, getSession, getMode, definirMode, mettreAJourClient, getToken } from '../auth';
import { api } from '../services/api';

// Au démarrage, demande à l'API si une connexion est nécessaire :
//   • 401 sur /auth/me sans jeton → API Python (Vercel) : écran de connexion ;
//   • 404                       → backend Spring Boot (Docker) : mode démo sans connexion.
// Avec une session enregistrée, vérifie le jeton et rafraîchit les infos du client.
export function useSession() {
  const [, forcer] = useState(0);
  useEffect(() => abonner(() => forcer(n => n + 1)), []);

  useEffect(() => {
    if (getToken()) {
      api.moi().then(mettreAJourClient).catch(() => {}); // 401 → fermerSession() dans api.js
      definirMode('connecte');
      return;
    }
    api.moi(null)
      .then(() => definirMode('connecte'))
      .catch(e => definirMode(e.status === 404 ? 'demo' : 'connecte'));
  }, []);

  return { session: getSession(), mode: getMode() };
}
