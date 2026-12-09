import React, { useState } from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { Ionicons } from './Icon';
import CategoryIcon from './CategoryIcon';
import { THEME, themed } from '../constants/theme';
import { formatMontant, formatNombre } from '../utils/format';

import { t, tr } from '../i18n';
// Graphiques de l'écran Analyses, dessinés avec de simples View :
// ils s'affichent de la même façon sur le web, Android et iOS.

/* ─── Carte commune ─────────────────────────────────────────── */
export function ChartCard({ titre, sousTitre, children, droite }) {
  return (
    <View style={styles.card}>
      <View style={styles.cardHead}>
        <View style={{ flex: 1 }}>
          <Text style={styles.cardTitre}>{titre}</Text>
          {sousTitre ? <Text style={styles.cardSous}>{sousTitre}</Text> : null}
        </View>
        {droite}
      </View>
      {children}
    </View>
  );
}

/* ─── Chiffres clés (pas un graphique : un chiffre suffit) ─── */
export function StatTiles({ items }) {
  return (
    <View style={styles.tiles}>
      {items.map(it => (
        <View key={it.label} style={styles.tile}>
          <View style={styles.tileIcon}>
            <Ionicons name={it.icon} size={16} color={THEME.primaryText} />
          </View>
          <Text style={styles.tileLabel}>{it.label}</Text>
          <Text style={styles.tileValeur} numberOfLines={1} adjustsFontSizeToFit>{it.valeur}</Text>
          {it.detail ? <Text style={styles.tileDetail} numberOfLines={1}>{it.detail}</Text> : null}
        </View>
      ))}
    </View>
  );
}

/* ─── Barres verticales : dépenses par jour ou par mois ──────── */
// data : [{ key, label, value, titre }] — `label` sous la barre, `titre` dans l'info-bulle.
export function SpendingBars({ data, hauteur = 150, labelEvery = 1 }) {
  const [actif, setActif] = useState(null);
  const max = Math.max(...data.map(d => d.value), 0);
  if (max === 0) {
    return <Text style={styles.vide}>{t("Aucune dépense sur cette période")}</Text>;
  }
  const echelle = arrondiEchelle(max);
  const sel = data.find(d => d.key === actif);
  const moyenne = data.reduce((s, d) => s + d.value, 0) / data.length;

  return (
    <View>
      {/* Info-bulle : valeur de la barre touchée / survolée */}
      <View style={styles.tooltipRow}>
        {sel ? (
          <Text style={styles.tooltip}>
            <Text style={styles.tooltipTitre}>{sel.titre} · </Text>
            {sel.value > 0 ? formatMontant(sel.value) : t('aucune dépense')}
          </Text>
        ) : (
          <Text style={styles.tooltipAide}>{t("Touchez une barre pour voir le montant")}</Text>
        )}
      </View>

      <View style={{ flexDirection: 'row' }}>
        {/* Axe vertical : 2 repères seulement, discrets */}
        <View style={[styles.yAxis, { height: hauteur }]}>
          <Text style={styles.yLabel}>{formatNombre(echelle, 0)}</Text>
          <Text style={styles.yLabel}>{formatNombre(echelle / 2, 0)}</Text>
          <Text style={styles.yLabel}>0</Text>
        </View>

        <View style={{ flex: 1 }}>
          <View style={[styles.plot, { height: hauteur }]}>
            <View style={[styles.grid, { top: 0 }]} />
            <View style={[styles.grid, { top: hauteur / 2 }]} />
            {/* Ligne de moyenne */}
            <View style={[styles.moyenne, { bottom: (moyenne / echelle) * hauteur }]} />
            <View style={styles.bars}>
              {data.map(d => {
                const h = d.value > 0 ? Math.max(3, (d.value / echelle) * hauteur) : 0;
                const estActif = d.key === actif;
                return (
                  <Pressable
                    key={d.key}
                    style={styles.barHit}
                    onPress={() => setActif(estActif ? null : d.key)}
                    onHoverIn={() => setActif(d.key)}
                    onHoverOut={() => setActif(null)}
                    accessibilityRole="button"
                    accessibilityLabel={`${d.titre} : ${formatMontant(d.value)}`}
                  >
                    <View style={[
                      styles.bar,
                      { height: h, backgroundColor: estActif ? THEME.primaryDark : THEME.primary },
                      actif && !estActif && { opacity: 0.45 },
                    ]} />
                  </Pressable>
                );
              })}
            </View>
          </View>
          <View style={styles.xAxis}>
            {data.map((d, i) => (
              <Text key={d.key} style={styles.xLabel} numberOfLines={1}>
                {i % labelEvery === 0 ? d.label : ''}
              </Text>
            ))}
          </View>
        </View>
      </View>

      <View style={styles.legende}>
        <View style={styles.legendeTrait} />
        <Text style={styles.legendeTexte}>{t('Moyenne : {m}', { m: formatMontant(moyenne) })}</Text>
      </View>
    </View>
  );
}

// 342 -> 400, 78 -> 80, 2 500 -> 3 000 : une graduation ronde au-dessus du maximum.
function arrondiEchelle(max) {
  const p = Math.pow(10, Math.floor(Math.log10(max)));
  const n = max / p;
  const pas = n <= 1 ? 1 : n <= 2 ? 2 : n <= 4 ? 4 : n <= 5 ? 5 : n <= 8 ? 8 : 10;
  return pas * p;
}

/* ─── Barres horizontales : principaux marchands ─────────────── */
// rows : [{ nom, categorie, total, nb }], triées du plus grand au plus petit.
export function TopMerchants({ rows }) {
  if (!rows.length) return <Text style={styles.vide}>{t("Aucune dépense sur cette période")}</Text>;
  const max = rows[0].total;
  return (
    <View>
      {rows.map((r, i) => (
        <View key={r.nom} style={[styles.hRow, i === rows.length - 1 && { marginBottom: 0 }]}>
          <CategoryIcon category={r.categorie} size={14} />
          <View style={{ flex: 1 }}>
            <View style={styles.hTop}>
              <Text style={styles.hNom} numberOfLines={1}>{r.nom}</Text>
              <Text style={styles.hValeur}>{formatMontant(r.total)}</Text>
            </View>
            <View style={styles.hTrack}>
              <View style={[styles.hFill, { width: `${(r.total / max) * 100}%` }]} />
            </View>
            <Text style={styles.hDetail}>{tr(r.categorie)} · {t(r.nb > 1 ? '{n} opérations' : '{n} opération', { n: r.nb })}</Text>
          </View>
        </View>
      ))}
    </View>
  );
}

/* ─── Budgets : dépensé par rapport au plafond ──────────────── */
const ETATS = {
  ok:      { label: 'Sous contrôle', icon: 'checkmark-circle', color: THEME.successText, bar: THEME.success },
  alerte:  { label: 'Bientôt atteint', icon: 'alert-circle',   color: THEME.warningText, bar: THEME.warning },
  depasse: { label: 'Dépassé',       icon: 'close-circle',     color: THEME.dangerText,  bar: THEME.danger },
};

export function BudgetUsage({ budgets }) {
  if (!budgets.length) return <Text style={styles.vide}>{t("Aucun budget défini pour ce mois")}</Text>;
  const tries = [...budgets].sort((a, b) => (b.pct || 0) - (a.pct || 0));
  return (
    <View>
      {tries.map((b, i) => {
        const pct = Math.round(b.pct || 0);
        const etat = pct > 100 ? ETATS.depasse : pct >= 80 ? ETATS.alerte : ETATS.ok;
        return (
          <View key={b.id ?? b.category} style={[styles.bRow, i === tries.length - 1 && { marginBottom: 0 }]}>
            <View style={styles.hTop}>
              <Text style={styles.hNom}>{tr(b.category)}</Text>
              <Text style={styles.bPct}>{pct} %</Text>
            </View>
            <View style={styles.bTrack}>
              <View style={[styles.bFill, { width: `${Math.min(pct, 100)}%`, backgroundColor: etat.bar }]} />
            </View>
            <View style={styles.bBas}>
              <Text style={styles.hDetail}>{t('{a} sur {b}', { a: formatMontant(b.depense), b: formatMontant(b.plafond) })}</Text>
              <View style={styles.bEtat}>
                <Ionicons name={etat.icon} size={13} color={etat.color} />
                <Text style={[styles.bEtatTexte, { color: etat.color }]}>{t(etat.label)}</Text>
              </View>
            </View>
          </View>
        );
      })}
    </View>
  );
}

const styles = themed(StyleSheet.create({
  card:        { backgroundColor: THEME.background, marginHorizontal: 16, marginBottom: 12, borderRadius: 16, padding: 16, borderWidth: 1, borderColor: THEME.border },
  cardHead:    { flexDirection: 'row', alignItems: 'flex-start', marginBottom: 14 },
  cardTitre:   { fontSize: 16, fontWeight: '700', color: THEME.textH1 },
  cardSous:    { fontSize: 13, color: THEME.textMuted, marginTop: 2 },
  vide:        { fontSize: 14, color: THEME.textMuted, textAlign: 'center', paddingVertical: 20 },

  tiles:       { flexDirection: 'row', gap: 10, marginHorizontal: 16, marginBottom: 12 },
  tile:        { flex: 1, backgroundColor: THEME.background, borderRadius: 16, padding: 12, borderWidth: 1, borderColor: THEME.border },
  tileIcon:    { width: 28, height: 28, borderRadius: 8, backgroundColor: THEME.primaryLight, alignItems: 'center', justifyContent: 'center', marginBottom: 8 },
  tileLabel:   { fontSize: 12, color: THEME.textMuted },
  tileValeur:  { fontSize: 16, fontWeight: '700', color: THEME.textH1, marginTop: 2 },
  tileDetail:  { fontSize: 11, color: THEME.textMuted, marginTop: 2 },

  tooltipRow:  { minHeight: 22, marginBottom: 6 },
  tooltip:     { fontSize: 14, fontWeight: '700', color: THEME.textH1 },
  tooltipTitre:{ fontWeight: '500', color: THEME.textMuted },
  tooltipAide: { fontSize: 13, color: THEME.textMuted },

  yAxis:       { width: 34, justifyContent: 'space-between', alignItems: 'flex-end', paddingRight: 6, marginTop: -6, marginBottom: -6 },
  yLabel:      { fontSize: 11, color: THEME.textMuted },
  plot:        { position: 'relative', borderBottomWidth: 1, borderBottomColor: '#D9D9D9' },
  grid:        { position: 'absolute', left: 0, right: 0, height: 1, backgroundColor: '#F0F0F0' },
  moyenne:     { position: 'absolute', left: 0, right: 0, borderTopWidth: 1, borderStyle: 'dashed', borderTopColor: THEME.textMuted },
  bars:        { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, flexDirection: 'row', alignItems: 'flex-end' },
  barHit:      { flex: 1, height: '100%', justifyContent: 'flex-end', alignItems: 'center', paddingHorizontal: 1 },
  bar:         { width: '100%', maxWidth: 22, borderTopLeftRadius: 4, borderTopRightRadius: 4 },
  xAxis:       { flexDirection: 'row', marginTop: 6 },
  xLabel:      { flex: 1, fontSize: 11, color: THEME.textMuted, textAlign: 'center' },
  legende:     { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 12 },
  legendeTrait:{ width: 18, borderTopWidth: 1, borderStyle: 'dashed', borderTopColor: THEME.textMuted },
  legendeTexte:{ fontSize: 12, color: THEME.textMuted },

  hRow:        { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 14 },
  hTop:        { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 6, gap: 8 },
  hNom:        { flex: 1, fontSize: 14, fontWeight: '600', color: THEME.textH1 },
  hValeur:     { fontSize: 14, fontWeight: '700', color: THEME.textH1 },
  hTrack:      { height: 8, backgroundColor: '#F0F0F0', borderRadius: 4, overflow: 'hidden' },
  hFill:       { height: 8, backgroundColor: THEME.primary, borderRadius: 4 },
  hDetail:     { fontSize: 12, color: THEME.textMuted, marginTop: 4 },

  bRow:        { marginBottom: 16 },
  bPct:        { fontSize: 14, fontWeight: '700', color: THEME.textH1 },
  bTrack:      { height: 8, backgroundColor: '#F0F0F0', borderRadius: 4, overflow: 'hidden' },
  bFill:       { height: 8, borderRadius: 4 },
  bBas:        { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  bEtat:       { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 4 },
  bEtatTexte:  { fontSize: 12, fontWeight: '600' },
}));
