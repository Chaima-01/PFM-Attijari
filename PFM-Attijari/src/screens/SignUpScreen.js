import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, ActivityIndicator,
  ScrollView, KeyboardAvoidingView, Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Ionicons } from '../components/Icon';
import AttijariLogo from '../components/AttijariLogo';
import { api } from '../services/api';
import { ouvrirSession } from '../auth';
import { THEME } from '../constants/theme';
import { styles } from './authStyles';
import { t } from '../i18n';

const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

function Champ({ label, icon, aide, ...props }) {
  return (
    <>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.champ}>
        <Ionicons name={icon} size={18} color={THEME.textMuted} />
        <TextInput style={styles.input} placeholderTextColor={THEME.textMuted} {...props} />
      </View>
      {!!aide && <Text style={styles.aide}>{aide}</Text>}
    </>
  );
}

// Page « Créer un compte » : le client reçoit un nouvel identifiant (C10001…) et est connecté aussitôt.
export default function SignUpScreen({ onRetour }) {
  const [f, setF] = useState({ prenom: '', nom: '', email: '', telephone: '', ville: '', motDePasse: '', confirmation: '' });
  const [visible, setVisible] = useState(false);
  const [erreur, setErreur]   = useState('');
  const [envoi, setEnvoi]     = useState(false);

  const maj = (cle) => (v) => { setF(prev => ({ ...prev, [cle]: v })); setErreur(''); };

  const valider = () => {
    if (!f.prenom.trim() || !f.nom.trim() || !f.email.trim()) return t('Prénom, nom et e-mail sont obligatoires.');
    if (!EMAIL.test(f.email.trim())) return t('Adresse e-mail invalide.');
    if (f.motDePasse.length < 8) return t('Le mot de passe doit contenir au moins 8 caractères.');
    if (f.motDePasse !== f.confirmation) return t('Les deux mots de passe ne correspondent pas.');
    return '';
  };

  const creer = async () => {
    const probleme = valider();
    if (probleme) { setErreur(probleme); return; }
    setEnvoi(true);
    try {
      const { confirmation, ...infos } = f;
      const { token, client } = await api.inscription({ ...infos, email: infos.email.trim() });
      ouvrirSession(token, client);
    } catch (e) {
      setErreur(e.status === 409 ? t('Un compte existe déjà avec cet e-mail.')
        : e.status === 400 ? t('Vérifiez les informations saisies.')
        : t('Création du compte impossible. Vérifiez votre connexion puis réessayez.'));
      setEnvoi(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={styles.contenu} keyboardShouldPersistTaps="handled">

          <View style={styles.barre}>
            <TouchableOpacity style={styles.retour} onPress={onRetour} accessibilityRole="button">
              <Ionicons name="chevron-back" size={20} color={THEME.textBody} />
              <Text style={styles.retourTexte}>{t('Connexion')}</Text>
            </TouchableOpacity>
          </View>

          <View style={[styles.entete, { marginTop: 8, marginBottom: 24 }]}>
            <AttijariLogo taille={48} />
            <Text style={styles.titre}>{t('Créer un compte')}</Text>
            <Text style={styles.sousTitre}>{t('Gérez votre budget avec PFM Attijari en quelques secondes')}</Text>
          </View>

          <View style={{ flexDirection: 'row', gap: 12 }}>
            <View style={{ flex: 1 }}>
              <Champ label={t('Prénom')} icon="person-outline" value={f.prenom} onChangeText={maj('prenom')}
                autoComplete="given-name" placeholder="Amira" />
            </View>
            <View style={{ flex: 1 }}>
              <Champ label={t('Nom')} icon="person-outline" value={f.nom} onChangeText={maj('nom')}
                autoComplete="family-name" placeholder="Ben Salah" />
            </View>
          </View>
          <Champ label={t('E-mail')} icon="mail-outline" value={f.email} onChangeText={maj('email')}
            autoComplete="email" keyboardType="email-address" autoCapitalize="none" placeholder="nom@exemple.tn" />
          <Champ label={t('Téléphone (facultatif)')} icon="call-outline" value={f.telephone} onChangeText={maj('telephone')}
            autoComplete="tel" keyboardType="phone-pad" placeholder="+216 •• ••• •••" />
          <Champ label={t('Ville (facultatif)')} icon="location-outline" value={f.ville} onChangeText={maj('ville')}
            placeholder="Tunis" />

          <Text style={styles.label}>{t('Mot de passe')}</Text>
          <View style={styles.champ}>
            <Ionicons name="lock-closed-outline" size={18} color={THEME.textMuted} />
            <TextInput style={styles.input} value={f.motDePasse} onChangeText={maj('motDePasse')}
              secureTextEntry={!visible} autoCapitalize="none" autoComplete="new-password"
              placeholder="••••••••" placeholderTextColor={THEME.textMuted} />
            <TouchableOpacity onPress={() => setVisible(v => !v)} accessibilityRole="button"
              accessibilityLabel={t(visible ? 'Masquer le mot de passe' : 'Afficher le mot de passe')}>
              <Ionicons name={visible ? 'eye-off-outline' : 'eye-outline'} size={20} color={THEME.textMuted} />
            </TouchableOpacity>
          </View>
          <Text style={styles.aide}>{t('Au moins 8 caractères.')}</Text>
          <Champ label={t('Confirmer le mot de passe')} icon="lock-closed-outline" value={f.confirmation}
            onChangeText={maj('confirmation')} secureTextEntry={!visible} autoCapitalize="none"
            autoComplete="new-password" placeholder="••••••••" returnKeyType="go" onSubmitEditing={creer} />

          {!!erreur && (
            <View style={styles.erreur} accessibilityRole="alert">
              <Ionicons name="alert-circle" size={18} color={THEME.dangerText} />
              <Text style={styles.erreurTexte}>{erreur}</Text>
            </View>
          )}

          <TouchableOpacity style={[styles.bouton, envoi && { opacity: 0.7 }]} onPress={creer}
            disabled={envoi} activeOpacity={0.85} accessibilityRole="button">
            {envoi ? <ActivityIndicator color="#fff" /> : <Text style={styles.boutonTexte}>{t('Créer mon compte')}</Text>}
          </TouchableOpacity>

          <View style={styles.lien}>
            <Text style={styles.lienTexte}>{t('Déjà client ?')}</Text>
            <TouchableOpacity onPress={onRetour} accessibilityRole="button">
              <Text style={styles.lienAction}>{t('Se connecter')}</Text>
            </TouchableOpacity>
          </View>

        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
