import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Modal,
  FlatList,
  Dimensions,
  RefreshControl,
} from 'react-native';
import { Ionicons } from '../components/Icon';
import CategoryIcon from '../components/CategoryIcon';
import AttijariLogo from '../components/AttijariLogo';
import { api } from '../services/api';
import { SafeAreaView } from 'react-native-safe-area-context';
import ErrorState from '../components/ErrorState';
import { formatMontant, formatDate } from '../utils/format';
import { getProfil } from '../constants/profile';
import { themed, bg, fg } from '../constants/theme';
import { t, tr } from '../i18n';
const { width: SCREEN_WIDTH } = Dimensions.get('window');


const QUICK_ACTIONS = [
  { icon: 'swap-horizontal-outline', label: 'Virement', go: nav => nav.navigate('Main', { screen: 'Transactions', params: { filtre: 'Tous' } }) },
  { icon: 'flash-outline',           label: 'Factures', go: nav => nav.navigate('Main', { screen: 'Transactions', params: { filtre: 'Factures' } }) },
  { icon: 'wallet-outline',          label: 'Budget',   go: nav => nav.navigate('Main', { screen: 'Budget' }) },
  { icon: 'sparkles-outline',        label: 'Mon IA',   go: nav => nav.navigate('IA') },
];

const NOTIFICATIONS = [
  { id: '1', icon: 'alert-circle-outline', color: '#FF4757', title: 'Budget Alimentation', message: 'Vous avez atteint 80% de votre budget alimentation.', time: 'Il y a 2h' },
  { id: '2', icon: 'trending-up-outline',  color: '#00C48C', title: 'Objectif épargne',    message: 'Vous avez progressé de 15% sur votre objectif Voyage.', time: 'Il y a 1j' },
  { id: '3', icon: 'trophy-outline',       color: '#FF6B00', title: 'Défi complété !',     message: 'Félicitations ! Vous avez complété le défi Streak 7 jours.', time: 'Il y a 2j' },
];

export default function HomeScreen({ navigation }) {
  const [transactions, setTransactions] = useState([]);
  const [stats, setStats]               = useState(null);
  const [loading, setLoading]           = useState(true);
  const [error, setError]               = useState(false);
  const [refreshing, setRefreshing]     = useState(false);
  const [soldeVisible, setSoldeVisible] = useState(false);
  const [showNotifs, setShowNotifs]     = useState(false);
  const [activeCard, setActiveCard]     = useState(0);

  const carouselRef                     = useRef(null);


  useEffect(() => { loadData(); }, []);

  const loadData = async () => {
    try {
      setError(false);
      const [txData, statsData] = await Promise.all([
        api.getTransactions(), api.getStats(),
      ]);
      setTransactions(txData);
      setStats(statsData);
    } catch (err) { console.error(err); setError(true); }
    finally { setLoading(false); setRefreshing(false); }
  };

  const onRefresh = () => { setRefreshing(true); loadData(); };

  const solde  = stats ? stats.totalRevenus - stats.totalDepenses : 0;
  const recent = transactions.slice(0, 4);
  const tauxDepense = stats && stats.totalRevenus > 0
    ? ((stats.totalDepenses / stats.totalRevenus) * 100).toFixed(0) : 0;

  // Données des cartes carousel
  const CARDS = [
    {
      key: 'compte',
      type: getProfil().clientId ? t(`Compte ${getProfil().typeCompte}`).toUpperCase() : 'DÉPÔTS À VUE EN DINARS',
      num: `${t('Compte')} ${getProfil().compte}`,
      soldeLabel: 'SOLDE DISPONIBLE',
      soldeValue: solde,
      depLabel: 'TOTAL DÉPENSES',
      depValue: stats?.totalDepenses || 0,
    },
    {
      key: 'epargne',
      type: 'COMPTE ÉPARGNE',
      num: `${t('Compte')} •••• 4521`,
      soldeLabel: 'SOLDE ÉPARGNE',
      soldeValue: (stats?.totalRevenus || 0) - (stats?.totalDepenses || 0) * 0.8,
      depLabel: 'TAUX RENDEMENT',
      depValue: 3.5,
      isEpargne: true,
    },
  ];

  if (loading) return (
    <View style={styles.loadingContainer}>
      <ActivityIndicator size="large" color="#FF6B00" />
    </View>
  );

  if (error) return <ErrorState onRetry={() => { setLoading(true); loadData(); }} />;

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#FF6B00" />}
      >

        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.profileBtn}
            onPress={() => navigation.navigate('Main', { screen: 'Profil' })}
            accessibilityRole="button"
            accessibilityLabel={t("Ouvrir mon profil")}
            activeOpacity={0.7}
          >
            <View style={styles.avatar}><Text style={styles.avatarText}>{getProfil().initiales}</Text></View>
            <View>
              <Text style={styles.greeting}>{t("Bonjour 👋")}</Text>
              <Text style={styles.name}>{getProfil().nomComplet}</Text>
            </View>
          </TouchableOpacity>
          <View style={styles.headerRight}>
            <AttijariLogo taille={30} />
            <TouchableOpacity style={styles.notifBtn} onPress={() => setShowNotifs(true)}>
              <Ionicons name="notifications-outline" size={22} color="#0A0A0A" />
              <View style={styles.notifDot} />
            </TouchableOpacity>
          </View>
        </View>

        {/* Carousel cartes */}
        <FlatList
          ref={carouselRef}
          data={CARDS}
          keyExtractor={c => c.key}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          onMomentumScrollEnd={e => {
            const idx = Math.round(e.nativeEvent.contentOffset.x / SCREEN_WIDTH);
            setActiveCard(idx);
          }}
          renderItem={({ item }) => (
            <View style={[styles.accountCard, { width: SCREEN_WIDTH - 32, marginHorizontal: 16 }]}>
              <View style={styles.accountTop}>
                <View style={styles.accountId}>
                  <AttijariLogo taille={24} />
                  <View>
                    <Text style={styles.accountType}>{t(item.type)}</Text>
                    <Text style={styles.accountNum}>{item.num}</Text>
                  </View>
                </View>
                <TouchableOpacity onPress={() => setSoldeVisible(!soldeVisible)}>
                  <Ionicons
                    name={soldeVisible ? 'eye-outline' : 'eye-off-outline'}
                    size={20} color="rgba(255,255,255,0.6)"
                  />
                </TouchableOpacity>
              </View>
              <View style={styles.divider} />
              <View style={styles.balancesRow}>
                <View style={styles.balanceItem}>
                  <Text style={styles.balanceLabel}>{t(item.soldeLabel)}</Text>
                  {soldeVisible
                    ? <Text style={styles.balanceValue}>
                        {formatMontant(item.soldeValue, { devise: false })} <Text style={styles.balanceTND}>{t("DT")}</Text>
                      </Text>
                    : <Text style={styles.balanceDots}>• • • • • •</Text>
                  }
                </View>
                <View style={styles.balanceSep} />
                <View style={styles.balanceItem}>
                  <Text style={styles.balanceLabel}>{t(item.depLabel)}</Text>
                  {soldeVisible
                    ? <Text style={styles.balanceValue}>
                        {item.isEpargne ? `${item.depValue}%` : formatMontant(item.depValue)}
                      </Text>
                    : <Text style={styles.balanceDots}>• • • • • •</Text>
                  }
                </View>
              </View>
            </View>
          )}
          snapToInterval={SCREEN_WIDTH - 32 + 32}
          decelerationRate="fast"
          contentContainerStyle={{ paddingRight: 16 }}
        />

        {/* Dots carousel */}
        <View style={styles.dotsRow}>
          {CARDS.map((_, i) => (
            <TouchableOpacity
              key={i}
              onPress={() => {
                carouselRef.current?.scrollToIndex({ index: i, animated: true });
                setActiveCard(i);
              }}
            >
              <View style={[styles.dot, i === activeCard ? styles.dotActive : styles.dotInactive]} />
            </TouchableOpacity>
          ))}
        </View>

        {/* Taux dépense */}
        <View style={styles.spendingCard}>
          <View style={styles.spendingHeader}>
            <Text style={styles.spendingTitle}>{t("Taux de dépense ce mois")}</Text>
            <Text style={[styles.spendingPct, {
              color: tauxDepense > 80 ? fg('#C62828') : tauxDepense > 60 ? fg('#9A5B00') : fg('#047857')
            }]}>{tauxDepense}%</Text>
          </View>
          <View style={styles.spendingTrack}>
            <View style={[styles.spendingFill, {
              width: `${Math.min(tauxDepense, 100)}%`,
              backgroundColor: tauxDepense > 80 ? bg('#FF4757') : tauxDepense > 60 ? bg('#FFA502') : bg('#00C48C')
            }]} />
          </View>
          <Text style={styles.spendingHint}>
            {t(tauxDepense > 80 ? '⚠️ Budget serré' : tauxDepense > 60 ? '📊 À surveiller' : '✅ Bien maîtrisé')}
          </Text>
        </View>

        {/* Actions rapides */}
        <View style={styles.actionsCard}>
          {QUICK_ACTIONS.map((a, i) => (
            <TouchableOpacity
              key={i}
              style={styles.actionItem}
              activeOpacity={0.7}
              onPress={() => a.go(navigation)}
              accessibilityRole="button"
            >
              <View style={styles.actionIcon}>
                <Ionicons name={a.icon} size={22} color="#FF6B00" />
              </View>
              <Text style={styles.actionLabel}>{t(a.label)}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Transactions récentes */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>{t("Récentes")}</Text>
            <TouchableOpacity onPress={() => navigation.navigate('Main', { screen: 'Transactions', params: { filtre: 'Tous' } })}>
              <Text style={styles.seeAll}>{t("Voir tout")}</Text>
            </TouchableOpacity>
          </View>
          {!loading && recent.length === 0 && (
            <Text style={[styles.txMeta, { paddingVertical: 16, textAlign: 'center' }]}>
              {t("Aucune opération pour l'instant. Ajoutez votre première opération depuis l'onglet Opérations.")}
            </Text>
          )}
          {recent.map(item => (
            <TouchableOpacity key={item.id} style={styles.txRow} activeOpacity={0.7}>
              <CategoryIcon category={item.category} size={16} />
              <View style={styles.txInfo}>
                <Text style={styles.txMerchant}>{item.merchant}</Text>
                <Text style={styles.txMeta}>{tr(item.category)} • {formatDate(item.date)}</Text>
              </View>
              <Text style={[styles.txAmount, item.amount < 0 ? styles.txExpense : styles.txIncome]}>
                {formatMontant(item.amount, { signe: true })}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

      </ScrollView>

      {/* Bouton flottant : assistant Attijari AI */}
      <TouchableOpacity
        style={styles.aiFab}
        onPress={() => navigation.navigate('Chat')}
        activeOpacity={0.9}
        accessibilityRole="button"
        accessibilityLabel={t("Ouvrir l'assistant Attijari AI")}
      >
        <Ionicons name="sparkles" size={24} color="#fff" />
        <View style={styles.aiFabBadge}><Text style={styles.aiFabBadgeText}>{t("AI")}</Text></View>
      </TouchableOpacity>

      {/* Modal Notifications */}
      <Modal visible={showNotifs} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHandle} />
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{t("Notifications")}</Text>
              <TouchableOpacity onPress={() => setShowNotifs(false)}>
                <Ionicons name="close" size={24} color="#6B6B6B" />
              </TouchableOpacity>
            </View>
            {NOTIFICATIONS.map(n => (
              <View key={n.id} style={styles.notifCard}>
                <View style={[styles.notifIcon, { backgroundColor: n.color + '20' }]}>
                  <Ionicons name={n.icon} size={20} color={n.color} />
                </View>
                <View style={styles.notifContent}>
                  <Text style={styles.notifTitle}>{t(n.title)}</Text>
                  <Text style={styles.notifMsg}>{t(n.message)}</Text>
                  <Text style={styles.notifTime}>{t(n.time)}</Text>
                </View>
              </View>
            ))}
          </View>
        </View>
      </Modal>


    </SafeAreaView>
  );
}

const styles = themed(StyleSheet.create({
  container:          { flex: 1, backgroundColor: '#FFFFFF' },
  loadingContainer:   { flex: 1, alignItems: 'center', justifyContent: 'center' },

  header:             { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingTop: 16, paddingBottom: 16 },
  headerRight:        { flexDirection: 'row', alignItems: 'center', gap: 12 },
  accountId:          { flexDirection: 'row', alignItems: 'center', gap: 10 },
  profileBtn:         { flexDirection: 'row', alignItems: 'center', gap: 12 },
  avatar:             { width: 44, height: 44, borderRadius: 22, backgroundColor: '#FF6B00', alignItems: 'center', justifyContent: 'center' },
  avatarText:         { color: '#fff', fontSize: 16, fontWeight: '700' },
  greeting:           { fontSize: 13, color: '#6B6B6B' },
  name:               { fontSize: 20, fontWeight: '700', color: '#0A0A0A', marginTop: 2 },
  notifBtn:           { width: 40, height: 40, borderRadius: 20, backgroundColor: '#F8F8F8', alignItems: 'center', justifyContent: 'center' },
  notifDot:           { position: 'absolute', top: 9, right: 9, width: 7, height: 7, borderRadius: 4, backgroundColor: '#FF4757', borderWidth: 1.5, borderColor: '#fff' },

  accountCard:        { backgroundColor: '#0A0A0A', borderRadius: 20, padding: 20, elevation: 0 },
  accountTop:         { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 16 },
  accountType:        { fontSize: 10, fontWeight: '600', color: 'rgba(255,255,255,0.45)', letterSpacing: 1.2 },
  accountNum:         { fontSize: 13, color: 'rgba(255,255,255,0.6)', marginTop: 5 },
  divider:            { height: 1, backgroundColor: 'rgba(255,255,255,0.08)', marginBottom: 16 },
  balancesRow:        { flexDirection: 'row', alignItems: 'center' },
  balanceItem:        { flex: 1 },
  balanceLabel:       { fontSize: 10, color: 'rgba(255,255,255,0.45)', fontWeight: '600', letterSpacing: 0.8, marginBottom: 7 },
  balanceValue:       { fontSize: 20, fontWeight: '700', color: '#FFFFFF' },
  balanceTND:         { fontSize: 13, fontWeight: '400', color: 'rgba(255,255,255,0.5)' },
  balanceDots:        { fontSize: 20, fontWeight: '700', color: 'rgba(255,255,255,0.4)', letterSpacing: 5 },
  balanceSep:         { width: 1, height: 40, backgroundColor: 'rgba(255,255,255,0.1)', marginHorizontal: 16 },

  dotsRow:            { flexDirection: 'row', justifyContent: 'center', gap: 6, marginTop: 12, marginBottom: 4 },
  dot:                { height: 6, borderRadius: 3 },
  dotInactive:        { width: 6, backgroundColor: '#E0E0E0' },
  dotActive:          { width: 18, backgroundColor: '#FF6B00' },

  spendingCard:       { marginHorizontal: 16, backgroundColor: '#F8F8F8', borderRadius: 16, padding: 14, marginTop: 12, marginBottom: 4 },
  spendingHeader:     { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  spendingTitle:      { fontSize: 13, fontWeight: '600', color: '#0A0A0A' },
  spendingPct:        { fontSize: 16, fontWeight: '700' },
  spendingTrack:      { height: 5, backgroundColor: '#E0E0E0', borderRadius: 3, marginBottom: 6, overflow: 'hidden' },
  spendingFill:       { height: '100%', borderRadius: 3 },
  spendingHint:       { fontSize: 12, color: '#6B6B6B' },

  actionsCard:        { flexDirection: 'row', backgroundColor: '#FFFFFF', marginHorizontal: 16, marginTop: 12, borderRadius: 16, paddingVertical: 16, borderWidth: 1, borderColor: '#F0F0F0', justifyContent: 'space-around' },
  actionItem:         { alignItems: 'center', flex: 1 },
  actionIcon:         { width: 46, height: 46, borderRadius: 23, backgroundColor: '#FFF4EE', alignItems: 'center', justifyContent: 'center', marginBottom: 7 },
  actionLabel:        { fontSize: 12, color: '#3D3D3D', fontWeight: '500' },

  section:            { paddingHorizontal: 16, paddingTop: 16, paddingBottom: 96 },

  aiFab:              { position: 'absolute', bottom: 24, right: 20, width: 58, height: 58, borderRadius: 29, backgroundColor: '#FF6B00', alignItems: 'center', justifyContent: 'center', elevation: 6, shadowColor: '#FF6B00', shadowOpacity: 0.35, shadowRadius: 10, shadowOffset: { width: 0, height: 4 } },
  aiFabBadge:         { position: 'absolute', top: -2, right: -2, backgroundColor: '#0A0A0A', borderRadius: 9, paddingHorizontal: 5, paddingVertical: 1, borderWidth: 2, borderColor: '#fff' },
  aiFabBadgeText:     { color: '#fff', fontSize: 9, fontWeight: '800', letterSpacing: 0.3 },
  sectionHeader:      { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  sectionTitle:       { fontSize: 16, fontWeight: '700', color: '#0A0A0A' },
  seeAll:             { fontSize: 13, color: '#B84A00', fontWeight: '600' },

  txRow:              { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#F5F5F5', gap: 12 },
  txInfo:             { flex: 1 },
  txMerchant:         { fontSize: 14, fontWeight: '600', color: '#0A0A0A', marginBottom: 2 },
  txMeta:             { fontSize: 12, color: '#6B6B6B' },
  txAmount:           { fontSize: 14, fontWeight: '700' },
  txExpense:          { color: '#C62828' },
  txIncome:           { color: '#047857' },


  modalOverlay:       { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end' },
  modalSheet:         { backgroundColor: '#fff', borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 24, paddingBottom: 44, maxHeight: '90%' },
  modalHandle:        { width: 36, height: 4, backgroundColor: '#F0F0F0', borderRadius: 2, alignSelf: 'center', marginBottom: 20 },
  modalHeader:        { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  modalTitle:         { fontSize: 18, fontWeight: '700', color: '#0A0A0A' },

  // Notifications
  notifCard:          { flexDirection: 'row', gap: 12, paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: '#F5F5F5' },
  notifIcon:          { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center' },
  notifContent:       { flex: 1 },
  notifTitle:         { fontSize: 13, fontWeight: '700', color: '#0A0A0A', marginBottom: 3 },
  notifMsg:           { fontSize: 12, color: '#666', lineHeight: 17, marginBottom: 4 },
  notifTime:          { fontSize: 11, color: '#6B6B6B' },
}));