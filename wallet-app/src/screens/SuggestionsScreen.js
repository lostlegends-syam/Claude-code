import React, { useState, useCallback } from 'react';
import {
  View, Text, StyleSheet, ScrollView, StatusBar, RefreshControl,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { getBalance, getAllLoans } from '../database/db';
import { generateSuggestions } from '../utils/suggestions';

const C = {
  primary: '#1A73E8', green: '#34A853', red: '#EA4335', yellow: '#FBBC05',
  bg: '#F0F4FF', card: '#FFFFFF', text: '#202124', sub: '#5F6368', border: '#E8EAED',
};

const fmt = (n) => '৳' + Number(n).toLocaleString('en-BD', { maximumFractionDigits: 2 });

const CARD_STYLES = {
  positive: { border: C.green,  bg: '#F6FEF6' },
  action:   { border: C.primary, bg: '#F0F6FF' },
  info:     { border: C.yellow, bg: '#FFFDF0' },
  warning:  { border: '#FF9800', bg: '#FFF8F0' },
  danger:   { border: C.red,    bg: '#FFF0F0' },
};

export default function SuggestionsScreen() {
  const [suggestions, setSuggestions] = useState([]);
  const [summary, setSummary] = useState({ balance: 0, totalDebt: 0, activeLoans: 0 });
  const [refreshing, setRefreshing] = useState(false);

  const load = async () => {
    const [balData, loans] = await Promise.all([getBalance(), getAllLoans()]);
    const activeOwed = loans.filter((l) => l.loan_type === 'borrowed' && !l.is_settled);
    const totalDebt = activeOwed.reduce((s, l) => s + l.amount - l.paid_amount, 0);
    setSummary({ balance: balData.balance, totalDebt, activeLoans: activeOwed.length });
    setSuggestions(generateSuggestions(balData.balance, loans));
  };

  useFocusEffect(useCallback(() => { load(); }, []));

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  const debtRatio = summary.balance + summary.totalDebt > 0
    ? (summary.totalDebt / (summary.balance + summary.totalDebt)) * 100
    : 0;

  const getRatioColor = () => {
    if (debtRatio >= 75) return C.red;
    if (debtRatio >= 40) return '#FF9800';
    return C.green;
  };

  return (
    <View style={s.container}>
      <StatusBar barStyle="light-content" backgroundColor={C.primary} />
      <View style={s.header}>
        <Text style={s.headerTitle}>Smart Suggestions</Text>
        <Text style={s.headerSub}>Debt payoff recommendations</Text>
      </View>

      <ScrollView
        contentContainerStyle={s.scroll}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={C.primary} />}
      >
        {/* Financial Snapshot */}
        <View style={s.snapshotCard}>
          <Text style={s.snapshotTitle}>Financial Snapshot</Text>
          <View style={s.snapshotRow}>
            <View style={s.snapshotItem}>
              <Text style={s.snapshotLabel}>Balance</Text>
              <Text style={[s.snapshotValue, { color: C.green }]}>{fmt(summary.balance)}</Text>
            </View>
            <View style={s.snapshotItem}>
              <Text style={s.snapshotLabel}>Total Debt</Text>
              <Text style={[s.snapshotValue, { color: C.red }]}>{fmt(summary.totalDebt)}</Text>
            </View>
            <View style={s.snapshotItem}>
              <Text style={s.snapshotLabel}>Active Loans</Text>
              <Text style={s.snapshotValue}>{summary.activeLoans}</Text>
            </View>
          </View>

          {/* Debt ratio gauge */}
          <View style={s.gaugeWrap}>
            <View style={s.gaugeRow}>
              <Text style={s.gaugeLabel}>Debt-to-Asset Ratio</Text>
              <Text style={[s.gaugePct, { color: getRatioColor() }]}>{Math.round(debtRatio)}%</Text>
            </View>
            <View style={s.gaugeBg}>
              <View style={[s.gaugeFill, { width: `${Math.min(debtRatio, 100)}%`, backgroundColor: getRatioColor() }]} />
              {/* Markers */}
              <View style={[s.marker, { left: '40%' }]} />
              <View style={[s.marker, { left: '75%' }]} />
            </View>
            <View style={s.gaugeLabels}>
              <Text style={[s.gaugeRange, { color: C.green }]}>Healthy</Text>
              <Text style={[s.gaugeRange, { color: '#FF9800' }]}>Moderate</Text>
              <Text style={[s.gaugeRange, { color: C.red }]}>High</Text>
            </View>
          </View>
        </View>

        {/* Suggestion Strategy */}
        {summary.activeLoans > 0 && (
          <View style={s.strategyCard}>
            <Ionicons name="trophy" size={18} color={C.yellow} />
            <Text style={s.strategyText}>
              Using <Text style={{ fontWeight: '700' }}>Snowball Method</Text> — clear smallest loans first to eliminate debts quickly and build momentum.
            </Text>
          </View>
        )}

        {/* Suggestion Cards */}
        <Text style={s.sectionTitle}>Recommendations</Text>
        {suggestions.length === 0 ? (
          <View style={s.empty}>
            <Ionicons name="bulb-outline" size={48} color={C.border} />
            <Text style={s.emptyText}>Add loans and transactions to get suggestions</Text>
          </View>
        ) : (
          suggestions.map((sug, i) => {
            const style = CARD_STYLES[sug.type] || CARD_STYLES.info;
            return (
              <View key={i} style={[s.sugCard, { backgroundColor: style.bg, borderLeftColor: style.border }]}>
                <Text style={s.sugIcon}>{sug.icon}</Text>
                <View style={s.sugBody}>
                  <Text style={[s.sugTitle, { color: style.border }]}>{sug.title}</Text>
                  <Text style={s.sugMsg}>{sug.message}</Text>
                </View>
              </View>
            );
          })
        )}

        {/* Tips footer */}
        <View style={s.tipsCard}>
          <Text style={s.tipsTitle}>General Tips</Text>
          {[
            'Pay off smallest loans first — quick wins reduce stress.',
            'Keep at least 30-40% of your balance as emergency buffer.',
            'When you collect owed money, put it straight toward debt.',
            'Record every income/expense to keep suggestions accurate.',
          ].map((tip, i) => (
            <View key={i} style={s.tipRow}>
              <Text style={s.tipBullet}>•</Text>
              <Text style={s.tipText}>{tip}</Text>
            </View>
          ))}
        </View>

        <View style={{ height: 20 }} />
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: C.bg },
  header: { backgroundColor: C.primary, paddingTop: 50, paddingBottom: 20, paddingHorizontal: 20 },
  headerTitle: { color: '#fff', fontSize: 24, fontWeight: '700' },
  headerSub: { color: 'rgba(255,255,255,0.8)', fontSize: 13, marginTop: 2 },
  scroll: { padding: 16 },
  snapshotCard: { backgroundColor: C.card, borderRadius: 18, padding: 18, marginBottom: 12, elevation: 2 },
  snapshotTitle: { fontSize: 15, fontWeight: '700', color: C.text, marginBottom: 14 },
  snapshotRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 16 },
  snapshotItem: { alignItems: 'center' },
  snapshotLabel: { fontSize: 11, color: C.sub, textTransform: 'uppercase', marginBottom: 4 },
  snapshotValue: { fontSize: 17, fontWeight: '700', color: C.text },
  gaugeWrap: {},
  gaugeRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
  gaugeLabel: { fontSize: 12, fontWeight: '600', color: C.sub },
  gaugePct: { fontSize: 16, fontWeight: '700' },
  gaugeBg: { height: 10, backgroundColor: C.bg, borderRadius: 5, overflow: 'hidden', position: 'relative' },
  gaugeFill: { height: 10, borderRadius: 5, position: 'absolute', left: 0, top: 0 },
  marker: { position: 'absolute', width: 2, height: 10, backgroundColor: 'rgba(0,0,0,0.15)', top: 0 },
  gaugeLabels: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 4 },
  gaugeRange: { fontSize: 10, fontWeight: '600' },
  strategyCard: {
    backgroundColor: C.yellow + '15', borderRadius: 14, padding: 14,
    flexDirection: 'row', alignItems: 'flex-start', gap: 10, marginBottom: 12,
    borderWidth: 1, borderColor: C.yellow + '40',
  },
  strategyText: { flex: 1, fontSize: 13, color: C.text, lineHeight: 20 },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: C.text, marginBottom: 10 },
  sugCard: {
    borderRadius: 14, padding: 14, flexDirection: 'row', gap: 12,
    marginBottom: 10, borderLeftWidth: 4, elevation: 1,
  },
  sugIcon: { fontSize: 24 },
  sugBody: { flex: 1 },
  sugTitle: { fontSize: 15, fontWeight: '700', marginBottom: 4 },
  sugMsg: { fontSize: 13, color: C.text, lineHeight: 20 },
  tipsCard: { backgroundColor: C.card, borderRadius: 16, padding: 16, marginTop: 6, elevation: 1 },
  tipsTitle: { fontSize: 14, fontWeight: '700', color: C.text, marginBottom: 10 },
  tipRow: { flexDirection: 'row', gap: 8, marginBottom: 8 },
  tipBullet: { color: C.primary, fontSize: 16, lineHeight: 20 },
  tipText: { flex: 1, fontSize: 13, color: C.sub, lineHeight: 20 },
  empty: { alignItems: 'center', paddingVertical: 40, gap: 10 },
  emptyText: { color: C.sub, fontSize: 14, textAlign: 'center', maxWidth: 220 },
});
