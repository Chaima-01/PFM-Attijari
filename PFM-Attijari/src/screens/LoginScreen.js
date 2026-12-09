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
import { getReglages, setReglages } from '../settings';
import { THEME } from '../constants/theme';
import { styles } from './authStyles';
import SignUpScreen from './SignUpScreen';
import { t } from '../i18n';

// Comptes du dataset proposés pour la démonstration (mot de passe commun des comptes importés).
const MOT_DE_PASSE_DEMO = 'Attijari2026';
const COMPTES_DEMO = [
  { identifiant: 'C04254', nom: 'Youssef Gharbi', detail: '58 opérations' },
  { identifiant: 'C00000', nom: 'Client Démo',    detail: 'Budgets, objectifs et défis' },
];

export default function LoginScreen() {
  const [identifiant, setIdentifiant] = useState('');
  const [motDePasse, setMotDePasse]   = useState('');
  const [visible, setVisible]         = useState(false);
  const [erreur, setErreur]           = useState('');
  const [envoi, setEnvoi]             = useState(false);
  const [inscription, setInscription] = useState(false);
  const langue = getReglages().langue;

  const seConnecter = async () => {
    if (!identifiant.trim() || !motDePasse) {
      setErreur(t('Saisissez votre identifiant et votre mot de passe.'));
      return;
    }
    setEnvoi(true);
    setErreur('');
    try {
      const { token, client } = await api.login(identifiant.trim(), motDePasse);
      ouvrirSession(token, client);
    } catch (e) {
      setErreur(
        e.status === 401 ? t('Identifiant ou mot de passe incorrect.')
        : e.status === 409 ? t('Plusieurs comptes utilisent cet e-mail : connectez-vous avec votre identifiant client.')
        : t('Connexion impossible. Vérifiez votre connexion puis réessayez.')
      );
    } finally {
      setEnvoi(false);
    }
  };

  const remplir = (compte) => {
    setIdentifiant(compte.identifiant);
    setMotDePasse(MOT_DE_PASSE_DEMO);
    setErreur('');
  };

  if (inscription) return <SignUpScreen onRetour={() => setInscription(false)} />;

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={styles.contenu} keyboardShouldPersistTaps="handled">

          <View style={styles.langues}>
            {['fr', 'en'].map(l => (
              <TouchableOpacity key={l} onPress={() => setReglages({ langue: l })}
                accessibilityRole="button" accessibilityState={{ selected: langue === l }}
                style={[styles.langue, langue === l && styles.langueActive]}>
                <Text style={[styles.langueTexte, langue === l && styles.langueTexteActive]}>{l.toUpperCase()}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <View style={styles.entete}>
            <AttijariLogo taille={56} />
            <Text style={styles.titre}>{t('Bienvenue')}</Text>
            <Text style={styles.sousTitre}>{t('Connectez-vous à votre espace PFM Attijari')}</Text>
          </View>

          <Text style={styles.label}>{t('Identifiant client ou e-mail')}</Text>
          <View style={styles.champ}>
            <Ionicons name="person-outline" size={18} color={THEME.textMuted} />
            <TextInput
              style={styles.input}
              value={identifiant}
              onChangeText={v => { setIdentifiant(v); setErreur(''); }}
              placeholder={t('Ex : C00001')}
              placeholderTextColor={THEME.textMuted}
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="username"
              returnKeyType="next"
            />
          </View>

          <Text style={styles.label}>{t('Mot de passe')}</Text>
          <View style={styles.champ}>
            <Ionicons name="lock-closed-outline" size={18} color={THEME.textMuted} />
            <TextInput
              style={styles.input}
              value={motDePasse}
              onChangeText={v => { setMotDePasse(v); setErreur(''); }}
              placeholder="••••••••"
              placeholderTextColor={THEME.textMuted}
              secureTextEntry={!visible}
              autoCapitalize="none"
              autoComplete="current-password"
              returnKeyType="go"
              onSubmitEditing={seConnecter}
            />
            <TouchableOpacity onPress={() => setVisible(v => !v)} accessibilityRole="button"
              accessibilityLabel={t(visible ? 'Masquer le mot de passe' : 'Afficher le mot de passe')}>
              <Ionicons name={visible ? 'eye-off-outline' : 'eye-outline'} size={20} color={THEME.textMuted} />
            </TouchableOpacity>
          </View>

          {!!erreur && (
            <View style={styles.erreur} accessibilityRole="alert">
              <Ionicons name="alert-circle" size={18} color={THEME.dangerText} />
              <Text style={styles.erreurTexte}>{erreur}</Text>
            </View>
          )}

          <TouchableOpacity style={[styles.bouton, envoi && { opacity: 0.7 }]} onPress={seConnecter}
            disabled={envoi} activeOpacity={0.85} accessibilityRole="button">
            {envoi
              ? <ActivityIndicator color="#fff" />
              : <Text style={styles.boutonTexte}>{t('Se connecter')}</Text>}
          </TouchableOpacity>

          <View style={styles.lien}>
            <Text style={styles.lienTexte}>{t('Pas encore de compte ?')}</Text>
            <TouchableOpacity onPress={() => setInscription(true)} accessibilityRole="button">
              <Text style={styles.lienAction}>{t('Créer un compte')}</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.demo}>
            <View style={styles.demoHaut}>
              <Ionicons name="information-circle-outline" size={18} color={THEME.primaryText} />
              <Text style={styles.demoTitre}>{t('Comptes de démonstration')}</Text>
            </View>
            <Text style={styles.demoTexte}>
              {t('Les 10 000 clients du dataset peuvent se connecter avec leur identifiant (ex. C00001) et le mot de passe {m}.', { m: MOT_DE_PASSE_DEMO })}
            </Text>
            {COMPTES_DEMO.map(c => (
              <TouchableOpacity key={c.identifiant} style={styles.demoCompte} onPress={() => remplir(c)}
                accessibilityRole="button" accessibilityLabel={t('Utiliser le compte {n}', { n: c.nom })}>
                <View style={styles.demoAvatar}><Text style={styles.demoAvatarTexte}>{c.nom.split(' ').map(m => m[0]).join('')}</Text></View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.demoNom}>{c.nom} · {c.identifiant}</Text>
                  <Text style={styles.demoDetail}>{t(c.detail)}</Text>
                </View>
                <Ionicons name="arrow-forward" size={16} color={THEME.primaryText} />
              </TouchableOpacity>
            ))}
          </View>

        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
