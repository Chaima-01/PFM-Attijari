import { getClient } from '../auth';
import { t } from '../i18n';

// Profil affiché : celui du client connecté, sinon le profil de démonstration
// (backend Spring Boot en local, sans connexion).
const DEMO = {
  prenom:      'Client',
  nom:         'Démo',
  email:       'client.demo@exemple.tn',
  telephone:   '+216 •• ••• 418',
  ville:       'Tunis Centre',
  clientDepuis:'2021',
  compte:      '•••• 7518',
  typeCompte:  'Dépôts à vue en dinars',
  clientId:    null,
};

export function getProfil() {
  const c = getClient();
  const p = c ? {
    prenom:       c.prenom || '',
    nom:          c.nom || '',
    email:        c.email || '—',
    telephone:    c.telephone || '—',
    ville:        c.ville || '—',
    clientDepuis: (c.dateInscription || '').slice(0, 4) || '—',
    compte:       `•••• ${String(c.clientId).slice(-4)}`,
    typeCompte:   c.typeCompte || 'Courant',
    clientId:     c.clientId,
  } : DEMO;
  return {
    ...p,
    nomComplet: `${p.prenom} ${p.nom}`.trim(),
    initiales:  `${p.prenom[0] || ''}${p.nom[0] || ''}`.toUpperCase() || '?',
    agence:     t('Agence {v}', { v: p.ville }),
  };
}
