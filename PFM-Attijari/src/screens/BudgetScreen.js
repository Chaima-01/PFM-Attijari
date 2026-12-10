import React, { useEffect, useMemo, useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  ActivityIndicator, Modal, TextInput, KeyboardAvoidingView,
} from 'react-native';
import { CLAVIER } from '../utils/clavier';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '../components/Icon';
import { COLORS, CATEGORY_CONFIG } from '../constants/categories';
import { api } from '../services/api';
import { Alert } from '../utils/alert';
import { formatMontant, formatDate, formatMois } from '../utils/format';

import { themed, bg, fg } from '../constants/theme';
import { t, tr } from '../i18n';
const MONTH = '2026-06';
const CATEGORIES = ['Alimentation', 'Restaurants', 'Shopping', 'Transport', 'Factures', 'Abonnements', 'Santé', 'Loisirs', 'Éducation'];
const OBJECTIF_ICONES = ['airplane-outline', 'car-outline', 'home-outline', 'shield-outline', 'school-outline', 'heart-outline', 'wallet-outline'];

const formatAmount = (value) => formatMontant(value);

export default function BudgetScreen() {
  const [budgets, setBudgets]     = useState([]);
  const [objectifs, setObjectifs] = useState([]);
  const [loading, setLoading]     = useState(true);
  const [activeTab, setActiveTab] = useState('budgets');

  // Modals
  const [showBudgetModal, setShowBudgetModal]     = useState(false);
  const [showObjectifModal, setShowObjectifModal] = useState(false);
  const [showVersementModal, setShowVersementModal] = useState(false);
  const [selectedObjectif, setSelectedObjectif]   = useState(null);

  // Formulaires
  const [newBudget, setNewBudget]   = useState({ category: 'Alimentation', plafond: '', mois: MONTH });
  const [newObjectif, setNewObjectif] = useState({ nom: '', montantCible: '', montantActuel: '0', dateEcheance: '', icone: 'wallet-outline' });
  const [versementMontant, setVersementMontant] = useState('');

  useEffect(() => { loadData(); }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const [budgetData, objectifData] = await Promise.all([
        api.getBudgetProgression(MONTH), api.getObjectifs(),
      ]);
      setBudgets(Array.isArray(budgetData) ? budgetData : []);
      setObjectifs(Array.isArray(objectifData) ? objectifData : []);
    } catch (err) {
      console.error('Erreur API budget:', err);
    } finally {
      setLoading(false);
    }
  };

  const summary = useMemo(() => {
    const totalPlafond = budgets.reduce((s, b) => s + Number(b.plafond || 0), 0);
    const totalDepense = budgets.reduce((s, b) => s + Number(b.depense || 0), 0);
    const totalRestant = budgets.reduce((s, b) => s + Number(b.restant || 0), 0);
    return {
      totalPlafond, totalDepense, totalRestant,
      depassements: budgets.filter(b => b.depasse).length,
      tauxGlobal: totalPlafond > 0 ? Math.min((totalDepense / totalPlafond) * 100, 100) : 0,
    };
  }, [budgets]);

  const objectifTotal = useMemo(() => {
    const cible  = objectifs.reduce((s, o) => s + Number(o.montantCible || 0), 0);
    const actuel = objectifs.reduce((s, o) => s + Number(o.montantActuel || 0), 0);
    return {
      cible, actuel,
      reste: Math.max(cible - actuel, 0),
      taux:  cible > 0 ? Math.min((actuel / cible) * 100, 100) : 0,
    };
  }, [objectifs]);

  // ── Handlers ──
  const handleCreateBudget = async () => {
    if (!newBudget.plafond) return Alert.alert(t('Erreur'), t('Veuillez entrer un plafond'));
    try {
      await api.createBudget({ ...newBudget, plafond: parseFloat(newBudget.plafond) });
      setShowBudgetModal(false);
      setNewBudget({ category: 'Alimentation', plafond: '', mois: MONTH });
      loadData();
    } catch (err) { console.error(err); Alert.alert(t('Erreur'), t("L'opération n'a pas pu être enregistrée. Vérifiez votre connexion puis réessayez.")); }
  };

  const handleDeleteBudget = (id) => {
    Alert.alert(t('Supprimer'), t('Voulez-vous supprimer ce budget ?'), [
      { text: t('Annuler'), style: 'cancel' },
      { text: t('Supprimer'), style: 'destructive', onPress: async () => {
        try { await api.deleteBudget(id); loadData(); }
        catch (err) { console.error(err); Alert.alert(t('Erreur'), t("L'opération n'a pas pu être enregistrée. Vérifiez votre connexion puis réessayez.")); }
      }},
    ]);
  };

  const handleCreateObjectif = async () => {
    if (!newObjectif.nom || !newObjectif.montantCible) {
      return Alert.alert(t('Erreur'), t('Remplissez tous les champs'));
    }
    try {
      await api.createObjectif({
        ...newObjectif,
        montantCible:  parseFloat(newObjectif.montantCible),
        montantActuel: parseFloat(newObjectif.montantActuel) || 0,
      });
      setShowObjectifModal(false);
      setNewObjectif({ nom: '', montantCible: '', montantActuel: '0', dateEcheance: '', icone: 'wallet-outline' });
      loadData();
    } catch (err) { console.error(err); Alert.alert(t('Erreur'), t("L'opération n'a pas pu être enregistrée. Vérifiez votre connexion puis réessayez.")); }
  };

  const handleDeleteObjectif = (id) => {
    Alert.alert(t('Supprimer'), t('Voulez-vous supprimer cet objectif ?'), [
      { text: t('Annuler'), style: 'cancel' },
      { text: t('Supprimer'), style: 'destructive', onPress: async () => {
        try { await api.deleteObjectif(id); loadData(); }
        catch (err) { console.error(err); Alert.alert(t('Erreur'), t("L'opération n'a pas pu être enregistrée. Vérifiez votre connexion puis réessayez.")); }
      }},
    ]);
  };

  const handleVersement = async () => {
    if (!versementMontant) return Alert.alert(t('Erreur'), t('Entrez un montant'));
    try {
      await api.versementObjectif(selectedObjectif.id, parseFloat(versementMontant));
      setShowVersementModal(false);
      setVersementMontant('');
      setSelectedObjectif(null);
      loadData();
    } catch (err) { console.error(err); Alert.alert(t('Erreur'), t("L'opération n'a pas pu être enregistrée. Vérifiez votre connexion puis réessayez.")); }
  };

  if (loading) return (
    <View style={styles.loadingContainer}>
      <ActivityIndicator size="large" color={COLORS.primary} />
      <Text style={styles.loadingText}>{t("Chargement...")}</Text>
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>

        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.headerTitle}>{t("Budget & Épargne")}</Text>
            <Text style={styles.headerSub}>{t('Suivi de {m}', { m: formatMois(MONTH) })}</Text>
          </View>
          <TouchableOpacity style={styles.refreshBtn} onPress={loadData}>
            <Ionicons name="refresh-outline" size={18} color={COLORS.primary} />
          </TouchableOpacity>
        </View>

        {/* Tabs */}
        <View style={styles.tabsRow}>
          <TouchableOpacity
            style={[styles.tab, activeTab === 'budgets' && styles.tabActive]}
            onPress={() => setActiveTab('budgets')}
          >
            <Ionicons name="pie-chart-outline" size={16} color={activeTab === 'budgets' ? '#fff' : '#888'} />
            <Text style={[styles.tabText, activeTab === 'budgets' && styles.tabTextActive]}>
              {t('Budgets ({n})', { n: budgets.length })}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.tab, activeTab === 'objectifs' && styles.tabActive]}
            onPress={() => setActiveTab('objectifs')}
          >
            <Ionicons name="flag-outline" size={16} color={activeTab === 'objectifs' ? '#fff' : '#888'} />
            <Text style={[styles.tabText, activeTab === 'objectifs' && styles.tabTextActive]}>
              {t('Objectifs ({n})', { n: objectifs.length })}
            </Text>
          </TouchableOpacity>
        </View>

        {/* ── BUDGETS ── */}
        {activeTab === 'budgets' && (
          <>
            {/* Hero card */}
            <View style={styles.heroCard}>
              <View style={styles.heroTopRow}>
                <View style={styles.heroIconWrap}>
                  <Ionicons name="pie-chart-outline" size={20} color={COLORS.primary} />
                </View>
                <View style={styles.heroBadge}>
                  <Text style={styles.heroBadgeText}>{t('{n} dépassement(s)', { n: summary.depassements })}</Text>
                </View>
              </View>
              <Text style={styles.heroTitle}>{t("Aperçu global")}</Text>
              <Text style={styles.heroText}>
                {t('Vous avez consommé {p}% de vos plafonds ce mois.', { p: summary.tauxGlobal.toFixed(0) })}
              </Text>
              <View style={styles.kpiRow}>
                <View style={styles.kpiItem}>
                  <Text style={styles.kpiLabel}>{t("PLAFONDS")}</Text>
                  <Text style={styles.kpiValue}>{formatAmount(summary.totalPlafond)}</Text>
                </View>
                <View style={styles.kpiDivider} />
                <View style={styles.kpiItem}>
                  <Text style={styles.kpiLabel}>{t("DÉPENSÉ")}</Text>
                  <Text style={styles.kpiValue}>{formatAmount(summary.totalDepense)}</Text>
                </View>
                <View style={styles.kpiDivider} />
                <View style={styles.kpiItem}>
                  <Text style={styles.kpiLabel}>{t("RESTANT")}</Text>
                  <Text style={styles.kpiValue}>{formatAmount(summary.totalRestant)}</Text>
                </View>
              </View>
            </View>

            {/* Liste budgets */}
            <View style={styles.section}>
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>{t("Par catégorie")}</Text>
                <Text style={styles.sectionHint}>{t("Mois en cours")}</Text>
              </View>

              {budgets.map(item => {
                const config = CATEGORY_CONFIG[item.category] || CATEGORY_CONFIG.Autres;
                const pct    = Number(item.pct || 0);
                const barColor = pct >= 100 ? '#CC0000' : pct >= 80 ? '#FF9800' : '#2E7D32';
                return (
                  <View key={item.id} style={styles.budgetCard}>
                    <View style={styles.budgetTopRow}>
                      <View style={styles.categoryWrap}>
                        <View style={[styles.categoryIconBg, { backgroundColor: bg(config.bg) }]}>
                          <Ionicons name={config.icon} size={18} color={config.color} />
                        </View>
                        <View>
                          <Text style={styles.categoryName}>{tr(item.category)}</Text>
                          <Text style={styles.categorySub}>{t(item.depasse ? '⚠️ Budget dépassé' : '✅ Sous contrôle')}</Text>
                        </View>
                      </View>
                      <View style={styles.amountCol}>
                        <Text style={[styles.amountValue, { color: barColor }]}>{formatAmount(item.depense)}</Text>
                        <Text style={styles.amountMeta}>/ {formatAmount(item.plafond)}</Text>
                      </View>
                      <TouchableOpacity onPress={() => handleDeleteBudget(item.id)} style={styles.deleteBtn}>
                        <Ionicons name="trash-outline" size={16} color="#6B6B6B" />
                      </TouchableOpacity>
                    </View>
                    <View style={styles.progressTrack}>
                      <View style={[styles.progressFill, { width: `${pct}%`, backgroundColor: barColor }]} />
                    </View>
                    <View style={styles.budgetBottomRow}>
                      <Text style={styles.bottomText}>{t('{p}% utilisé', { p: pct.toFixed(0) })}</Text>
                      <Text style={[styles.bottomText, item.depasse ? styles.overrunText : styles.safeText]}>
                        {item.depasse
                          ? t('+{m} dépassé', { m: formatAmount(Math.abs(item.restant)) })
                          : t('{m} restants', { m: formatAmount(item.restant) })
                        }
                      </Text>
                    </View>
                  </View>
                );
              })}

              {/* Bouton ajouter budget */}
              <TouchableOpacity style={styles.addBtn} onPress={() => setShowBudgetModal(true)}>
                <Ionicons name="add-circle-outline" size={20} color={COLORS.primary} />
                <Text style={styles.addBtnText}>{t("Ajouter un budget")}</Text>
              </TouchableOpacity>
            </View>
          </>
        )}

        {/* ── OBJECTIFS ── */}
        {activeTab === 'objectifs' && (
          <>
            {/* Hero objectifs */}
            <View style={styles.heroCard}>
              <View style={styles.heroTopRow}>
                <View style={styles.heroIconWrap}>
                  <Ionicons name="flag-outline" size={20} color={COLORS.primary} />
                </View>
                <View style={styles.heroBadge}>
                  <Text style={styles.heroBadgeText}>{objectifs.length} objectif(s)</Text>
                </View>
              </View>
              <Text style={styles.heroTitle}>{t("Progression totale")}</Text>
              <View style={[styles.progressTrack, { marginTop: 12 }]}> 
                <View style={[styles.progressFill, { width: `${objectifTotal.taux}%`, backgroundColor: COLORS.primary }]} />
              </View>
              <View style={styles.kpiRow}>
                <View style={styles.kpiItem}>
                  <Text style={styles.kpiLabel}>{t("CIBLE")}</Text>
                  <Text style={styles.kpiValue}>{formatAmount(objectifTotal.cible)}</Text>
                </View>
                <View style={styles.kpiDivider} />
                <View style={styles.kpiItem}>
                  <Text style={styles.kpiLabel}>{t("ÉPARGNÉ")}</Text>
                  <Text style={styles.kpiValue}>{formatAmount(objectifTotal.actuel)}</Text>
                </View>
                <View style={styles.kpiDivider} />
                <View style={styles.kpiItem}>
                  <Text style={styles.kpiLabel}>{t("RESTANT")}</Text>
                  <Text style={styles.kpiValue}>{formatAmount(objectifTotal.reste)}</Text>
                </View>
              </View>
            </View>

            {/* Liste objectifs */}
            <View style={styles.section}>
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>{t("Mes objectifs")}</Text>
                <Text style={styles.sectionHint}>{t('{p}% atteint', { p: objectifTotal.taux.toFixed(0) })}</Text>
              </View>

              {objectifs.map(item => {
                const progress = item.montantCible > 0
                  ? Math.min((item.montantActuel / item.montantCible) * 100, 100)
                  : 0;
                const isComplete = progress >= 100;
                return (
                  <View key={item.id} style={styles.goalCard}>
                    <View style={styles.budgetTopRow}>
                      <View style={styles.categoryWrap}>
                        <View style={styles.goalIconBg}>
                          <Ionicons name={item.icone || 'wallet-outline'} size={18} color={COLORS.primary} />
                        </View>
                        <View>
                          <Text style={styles.categoryName}>{item.nom}</Text>
                          <Text style={styles.categorySub}>{t('Échéance : {d}', { d: formatDate(item.dateEcheance, { annee: true }) })}</Text>
                        </View>
                      </View>
                      <Text style={[styles.goalProgress, { color: isComplete ? fg('#2E7D32') : COLORS.primary }]}>
                        {progress.toFixed(0)}%
                      </Text>
                      <TouchableOpacity onPress={() => handleDeleteObjectif(item.id)} style={styles.deleteBtn}>
                        <Ionicons name="trash-outline" size={16} color="#6B6B6B" />
                      </TouchableOpacity>
                    </View>

                    <View style={styles.progressTrack}>
                      <View style={[styles.progressFill, {
                        width: `${progress}%`,
                        backgroundColor: isComplete ? bg('#2E7D32') : COLORS.primary
                      }]} />
                    </View>

                    <View style={styles.goalBottomRow}>
                      <Text style={styles.goalAmount}>
                        {formatAmount(item.montantActuel)} / {formatAmount(item.montantCible)}
                      </Text>
                      <Text style={styles.goalRemaining}>
                        {t('{m} restants', { m: formatAmount(Math.max(item.montantCible - item.montantActuel, 0)) })}
                      </Text>
                    </View>

                    {isComplete ? (
                      <View style={styles.completedRow}>
                        <Ionicons name="checkmark-circle" size={16} color="#2E7D32" />
                        <Text style={styles.completedText}>{t("Objectif atteint ! 🎉")}</Text>
                      </View>
                    ) : (
                      <TouchableOpacity
                        style={styles.versementBtn}
                        onPress={() => { setSelectedObjectif(item); setShowVersementModal(true); }}
                      >
                        <Ionicons name="add-circle-outline" size={16} color="#fff" />
                        <Text style={styles.versementBtnText}>{t("Faire un versement")}</Text>
                      </TouchableOpacity>
                    )}
                  </View>
                );
              })}

              {/* Bouton ajouter objectif */}
              <TouchableOpacity style={styles.addBtn} onPress={() => setShowObjectifModal(true)}>
                <Ionicons name="add-circle-outline" size={20} color={COLORS.primary} />
                <Text style={styles.addBtnText}>{t("Ajouter un objectif")}</Text>
              </TouchableOpacity>
            </View>
          </>
        )}

      </ScrollView>

      {/* ── Modal Budget ── */}
      <Modal visible={showBudgetModal} transparent animationType="slide">
        <KeyboardAvoidingView behavior={CLAVIER} style={styles.modalOverlay}>
          <View style={styles.modalCard}>
           <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{t("Nouveau budget")}</Text>
              <TouchableOpacity onPress={() => setShowBudgetModal(false)}>
                <Ionicons name="close-circle" size={26} color="#6B6B6B" />
              </TouchableOpacity>
            </View>

            <Text style={styles.modalLabel}>{t("Catégorie")}</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 4 }}>
              {CATEGORIES.map(cat => (
                <TouchableOpacity
                  key={cat}
                  style={[styles.catChip, newBudget.category === cat && styles.catChipActive]}
                  onPress={() => setNewBudget({ ...newBudget, category: cat })}
                >
                  <Text style={[styles.catChipText, newBudget.category === cat && styles.catChipTextActive]}>
                    {tr(cat)}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            <Text style={styles.modalLabel}>{t("Plafond mensuel (DT)")}</Text>
            <TextInput
              style={styles.modalInput}
              placeholder={t("Ex: 200")}
              keyboardType="numeric"
              value={newBudget.plafond}
              onChangeText={v => setNewBudget({ ...newBudget, plafond: v })}
            />

            <View style={styles.modalBtns}>
              <TouchableOpacity style={styles.modalCancelBtn} onPress={() => setShowBudgetModal(false)}>
                <Text style={styles.modalCancelText}>{t("Annuler")}</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.modalConfirmBtn} onPress={handleCreateBudget}>
                <Ionicons name="add-circle-outline" size={16} color="#fff" />
                <Text style={styles.modalConfirmText}>{t("Créer")}</Text>
              </TouchableOpacity>
            </View>
           </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* ── Modal Objectif ── */}
      <Modal visible={showObjectifModal} transparent animationType="slide">
        <KeyboardAvoidingView behavior={CLAVIER} style={styles.modalOverlay}>
          <View style={styles.modalCard}>
           <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{t("Nouvel objectif")}</Text>
              <TouchableOpacity onPress={() => setShowObjectifModal(false)}>
                <Ionicons name="close-circle" size={26} color="#6B6B6B" />
              </TouchableOpacity>
            </View>

            <Text style={styles.modalLabel}>{t("Nom de l'objectif")}</Text>
            <TextInput
              style={styles.modalInput}
              placeholder={t("Ex: Voyage été, Voiture...")}
              value={newObjectif.nom}
              onChangeText={v => setNewObjectif({ ...newObjectif, nom: v })}
            />

            <Text style={styles.modalLabel}>{t("Montant cible (DT)")}</Text>
            <TextInput
              style={styles.modalInput}
              placeholder={t("Ex: 2000")}
              keyboardType="numeric"
              value={newObjectif.montantCible}
              onChangeText={v => setNewObjectif({ ...newObjectif, montantCible: v })}
            />

            <Text style={styles.modalLabel}>{t("Montant déjà épargné (DT)")}</Text>
            <TextInput
              style={styles.modalInput}
              placeholder={t("Ex: 500 (optionnel)")}
              keyboardType="numeric"
              value={newObjectif.montantActuel}
              onChangeText={v => setNewObjectif({ ...newObjectif, montantActuel: v })}
            />

            <Text style={styles.modalLabel}>{t("Date d'échéance")}</Text>
            <TextInput
              style={styles.modalInput}
              placeholder={t("Ex: 2026-12-31")}
              value={newObjectif.dateEcheance}
              onChangeText={v => setNewObjectif({ ...newObjectif, dateEcheance: v })}
            />

            <Text style={styles.modalLabel}>{t("Icône")}</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 4 }}>
              {OBJECTIF_ICONES.map(icon => (
                <TouchableOpacity
                  key={icon}
                  style={[styles.iconChip, newObjectif.icone === icon && styles.iconChipActive]}
                  onPress={() => setNewObjectif({ ...newObjectif, icone: icon })}
                >
                  <Ionicons name={icon} size={20} color={newObjectif.icone === icon ? '#fff' : '#888'} />
                </TouchableOpacity>
              ))}
            </ScrollView>

            <View style={styles.modalBtns}>
              <TouchableOpacity style={styles.modalCancelBtn} onPress={() => setShowObjectifModal(false)}>
                <Text style={styles.modalCancelText}>{t("Annuler")}</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.modalConfirmBtn} onPress={handleCreateObjectif}>
                <Ionicons name="flag-outline" size={16} color="#fff" />
                <Text style={styles.modalConfirmText}>{t("Créer")}</Text>
              </TouchableOpacity>
            </View>
           </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* ── Modal Versement ── */}
      <Modal visible={showVersementModal} transparent animationType="slide">
        <KeyboardAvoidingView behavior={CLAVIER} style={styles.modalOverlay}>
          <View style={styles.modalCard}>
           <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalTitle}>{t("Versement")}</Text>
                <Text style={styles.modalSubTitle}>{selectedObjectif?.nom}</Text>
              </View>
              <TouchableOpacity onPress={() => setShowVersementModal(false)}>
                <Ionicons name="close-circle" size={26} color="#6B6B6B" />
              </TouchableOpacity>
            </View>

            {selectedObjectif && (
              <View style={styles.versementInfo}>
                <Text style={styles.versementInfoLabel}>{t("Progression actuelle")}</Text>
                <Text style={styles.versementInfoValue}>
                  {formatAmount(selectedObjectif.montantActuel)} / {formatAmount(selectedObjectif.montantCible)}
                </Text>
                <View style={styles.progressTrack}>
                  <View style={[styles.progressFill, {
                    width: `${Math.min((selectedObjectif.montantActuel / selectedObjectif.montantCible) * 100, 100)}%`,
                    backgroundColor: COLORS.primary
                  }]} />
                </View>
              </View>
            )}

            <Text style={styles.modalLabel}>{t("Montant à verser (DT)")}</Text>
            <TextInput
              style={styles.modalInput}
              placeholder={t("Ex: 100.000")}
              keyboardType="numeric"
              value={versementMontant}
              onChangeText={setVersementMontant}
            />

            <View style={styles.modalBtns}>
              <TouchableOpacity style={styles.modalCancelBtn} onPress={() => setShowVersementModal(false)}>
                <Text style={styles.modalCancelText}>{t("Annuler")}</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.modalConfirmBtn} onPress={handleVersement}>
                <Ionicons name="wallet-outline" size={16} color="#fff" />
                <Text style={styles.modalConfirmText}>{t("Verser")}</Text>
              </TouchableOpacity>
            </View>
           </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>

    </SafeAreaView>
  );
}

const styles = themed(StyleSheet.create({
  container:          { flex: 1, backgroundColor: '#FFFFFF' },
  content:            { paddingBottom: 24 },
  loadingContainer:   { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#FFFFFF' },
  loadingText:        { marginTop: 12, color: '#6B6B6B', fontSize: 14 },

  header:             { backgroundColor: '#FFFFFF', paddingHorizontal: 20, paddingTop: 20, paddingBottom: 14, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  headerTitle:        { fontSize: 22, fontWeight: '700', color: '#0A0A0A' },
  headerSub:          { fontSize: 13, color: '#6B6B6B', marginTop: 2 },
  refreshBtn:         { width: 38, height: 38, borderRadius: 19, backgroundColor: '#FFF4EE', alignItems: 'center', justifyContent: 'center' },

  tabsRow:            { flexDirection: 'row', marginHorizontal: 16, marginTop: 8, borderRadius: 14, backgroundColor: '#F8F8F8', padding: 4, gap: 4 },
  tab:                { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 10, borderRadius: 10 },
  tabActive:          { backgroundColor: '#FF6B00' },
  tabText:            { fontSize: 13, fontWeight: '600', color: '#6B6B6B' },
  tabTextActive:      { color: '#fff' },

  heroCard:           { backgroundColor: '#0A0A0A', marginHorizontal: 16, marginTop: 14, borderRadius: 20, padding: 20, elevation: 0 },
  heroTopRow:         { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 },
  heroIconWrap:       { width: 34, height: 34, borderRadius: 17, backgroundColor: 'rgba(255,255,255,0.1)', alignItems: 'center', justifyContent: 'center' },
  heroBadge:          { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.1)' },
  heroBadgeText:      { fontSize: 11, fontWeight: '600', color: 'rgba(255,255,255,0.8)' },
  heroTitle:          { fontSize: 15, fontWeight: '700', color: '#fff', marginBottom: 4 },
  heroText:           { fontSize: 13, color: 'rgba(255,255,255,0.6)', marginBottom: 16 },
  kpiRow:             { flexDirection: 'row', alignItems: 'center', paddingTop: 14, borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.08)' },
  kpiItem:            { flex: 1, alignItems: 'center' },
  kpiDivider:         { width: 1, height: 36, backgroundColor: 'rgba(255,255,255,0.08)' },
  kpiLabel:           { fontSize: 10, color: 'rgba(255,255,255,0.4)', marginBottom: 5, letterSpacing: 0.5 },
  kpiValue:           { fontSize: 12, fontWeight: '700', color: '#fff' },

  section:            { paddingHorizontal: 16, marginTop: 16 },
  sectionHeader:      { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 12 },
  sectionTitle:       { fontSize: 16, fontWeight: '700', color: '#0A0A0A' },
  sectionHint:        { fontSize: 12, color: '#6B6B6B', fontWeight: '500' },

  budgetCard:         { backgroundColor: '#FFFFFF', borderRadius: 14, padding: 14, marginBottom: 10, borderWidth: 1, borderColor: '#F0F0F0', elevation: 0 },
  budgetTopRow:       { flexDirection: 'row', alignItems: 'center', marginBottom: 12, gap: 10 },
  categoryWrap:       { flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 },
  categoryIconBg:     { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  categoryName:       { fontSize: 14, fontWeight: '600', color: '#0A0A0A' },
  categorySub:        { fontSize: 11, color: '#6B6B6B', marginTop: 2 },
  amountCol:          { alignItems: 'flex-end' },
  amountValue:        { fontSize: 14, fontWeight: '700' },
  amountMeta:         { fontSize: 11, color: '#6B6B6B', marginTop: 2 },
  deleteBtn:          { padding: 6 },
  progressTrack:      { height: 6, backgroundColor: '#F0F0F0', borderRadius: 999, overflow: 'hidden', marginBottom: 4 },
  progressFill:       { height: '100%', borderRadius: 999 },
  budgetBottomRow:    { flexDirection: 'row', justifyContent: 'space-between', marginTop: 6 },
  bottomText:         { fontSize: 11, fontWeight: '500', color: '#6B6B6B' },
  safeText:           { color: '#00C48C' },
  overrunText:        { color: '#FF4757' },

  goalCard:           { backgroundColor: '#FFFFFF', borderRadius: 14, padding: 14, marginBottom: 10, borderWidth: 1, borderColor: '#F0F0F0', elevation: 0 },
  goalIconBg:         { width: 40, height: 40, borderRadius: 20, backgroundColor: '#FFF4EE', alignItems: 'center', justifyContent: 'center' },
  goalProgress:       { fontSize: 15, fontWeight: '700' },
  goalBottomRow:      { flexDirection: 'row', justifyContent: 'space-between', marginTop: 8 },
  goalAmount:         { fontSize: 12, fontWeight: '600', color: '#0A0A0A' },
  goalRemaining:      { fontSize: 12, color: '#6B6B6B' },
  completedRow:       { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 10, justifyContent: 'center' },
  completedText:      { fontSize: 13, color: '#00C48C', fontWeight: '700' },
  versementBtn:       { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, backgroundColor: '#FF6B00', borderRadius: 10, paddingVertical: 10, marginTop: 10 },
  versementBtnText:   { fontSize: 13, fontWeight: '700', color: '#fff' },

  addBtn:             { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: '#FFFFFF', borderRadius: 14, paddingVertical: 14, marginTop: 4, marginBottom: 8, borderWidth: 1.5, borderColor: '#FF6B00', borderStyle: 'dashed' },
  addBtnText:         { fontSize: 14, fontWeight: '600', color: '#FF6B00' },

  modalOverlay:       { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end' },
  modalCard:          { backgroundColor: '#FFFFFF', borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 24, paddingBottom: 44, maxHeight: '92%' },
  modalHeader:        { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 18 },
  modalTitle:         { fontSize: 18, fontWeight: '700', color: '#0A0A0A' },
  modalSubTitle:      { fontSize: 13, color: '#6B6B6B', marginTop: 3 },
  modalLabel:         { fontSize: 11, fontWeight: '600', color: '#6B6B6B', marginBottom: 8, marginTop: 14, textTransform: 'uppercase', letterSpacing: 0.5 },
  modalInput:         { backgroundColor: '#F8F8F8', borderRadius: 12, paddingHorizontal: 14, paddingVertical: 13, fontSize: 15, color: '#0A0A0A', borderWidth: 1, borderColor: '#F0F0F0' },
  catChip:            { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, backgroundColor: '#F8F8F8', marginRight: 8, borderWidth: 1, borderColor: '#F0F0F0' },
  catChipActive:      { backgroundColor: '#FF6B00', borderColor: '#FF6B00' },
  catChipText:        { fontSize: 13, fontWeight: '500', color: '#6B6B6B' },
  catChipTextActive:  { color: '#fff' },
  iconChip:           { width: 44, height: 44, borderRadius: 22, backgroundColor: '#F8F8F8', alignItems: 'center', justifyContent: 'center', marginRight: 8, borderWidth: 1, borderColor: '#F0F0F0' },
  iconChipActive:     { backgroundColor: '#FF6B00', borderColor: '#FF6B00' },
  versementInfo:      { backgroundColor: '#FFF4EE', borderRadius: 12, padding: 14, marginBottom: 4 },
  versementInfoLabel: { fontSize: 11, color: '#6B6B6B', marginBottom: 4 },
  versementInfoValue: { fontSize: 14, fontWeight: '700', color: '#0A0A0A', marginBottom: 8 },
  modalBtns:          { flexDirection: 'row', gap: 10, marginTop: 22 },
  modalCancelBtn:     { flex: 1, paddingVertical: 14, borderRadius: 14, backgroundColor: '#F8F8F8', alignItems: 'center' },
  modalCancelText:    { fontSize: 15, fontWeight: '600', color: '#6B6B6B' },
  modalConfirmBtn:    { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 14, borderRadius: 14, backgroundColor: '#FF6B00' },
  modalConfirmText:   { fontSize: 15, fontWeight: '700', color: '#fff' },
}));