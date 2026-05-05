import React, { useState, useCallback } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  TextInput, Alert, StatusBar, Modal,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { getLoanPayments, recordLoanPayment } from '../database/db';

const C = {
  primary: '#1A73E8', green: '#34A853', red: '#EA4335',
  bg: '#F0F4FF', card: '#FFFFFF', text: '#202124', sub: '#5F6368', border: '#E8EAED',
};

const fmt = (n) => '৳' + Number(n).toLocaleString('en-BD', { maximumFractionDigits: 2 });
const today = () => new Date().toISOString().split('T')[0];

export default function LoanDetailScreen({ navigation, route }) {
  const { loan } = route.params;
  const [payments, setPayments] = useState([]);
  const [modalVisible, setModalVisible] = useState(false);
  const [payAmount, setPayAmount] = useState('');
  const [payDate, setPayDate] = useState(today());
  const [payNotes, setPayNotes] = useState('');
  const [saving, setSaving] = useState(false);

  const remaining = loan.amount - loan.paid_amount;
  const progress = loan.amount > 0 ? loan.paid_amount / loan.amount : 0;
  const isBorrowed = loan.loan_type === 'borrowed';
  const color = isBorrowed ? C.red : C.green;

  const load = async () => {
    const data = await getLoanPayments(loan.id);
    setPayments(data);
  };

  useFocusEffect(useCallback(() => { load(); }, []));

  const handlePayment = async () => {
    const amt = parseFloat(payAmount);
    if (!amt || amt <= 0) { Alert.alert('Invalid amount'); return; }
    if (amt > remaining) { Alert.alert('Exceeds remaining', `Maximum payable is ${fmt(remaining)}`); return; }
    if (!payDate.match(/^\d{4}-\d{2}-\d{2}$/)) { Alert.alert('Invalid date'); return; }

    setSaving(true);
    try {
      await recordLoanPayment(loan.id, amt, payDate, payNotes);
      loan.paid_amount += amt;
      if (loan.paid_amount >= loan.amount) loan.is_settled = 1;
      setModalVisible(false);
      setPayAmount('');
      setPayNotes('');
      setPayDate(today());
      load();
    } catch (e) {
      Alert.alert('Error', 'Failed to record payment.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={s.container}>
      <StatusBar barStyle="light-content" backgroundColor={C.primary} />
      <View style={s.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={24} color="#fff" />
        </TouchableOpacity>
        <Text style={s.headerTitle}>{loan.person_name}</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView contentContainerStyle={s.scroll}>
        {/* Status card */}
        <View style={[s.statusCard, { borderTopColor: color }]}>
          <View style={[s.badge, { backgroundColor: color + '20' }]}>
            <Ionicons name={isBorrowed ? 'arrow-up-circle' : 'arrow-down-circle'} size={16} color={color} />
            <Text style={[s.badgeText, { color }]}>{isBorrowed ? 'Borrowed' : 'Lent'}</Text>
          </View>
          {loan.is_settled ? (
            <View style={[s.badge, { backgroundColor: C.green + '20' }]}>
              <Ionicons name="checkmark-circle" size={16} color={C.green} />
              <Text style={[s.badgeText, { color: C.green }]}>Settled</Text>
            </View>
          ) : null}

          <View style={s.amountGrid}>
            <View style={s.amountCell}>
              <Text style={s.amtLabel}>Total</Text>
              <Text style={s.amtValue}>{fmt(loan.amount)}</Text>
            </View>
            <View style={s.amountCell}>
              <Text style={s.amtLabel}>Paid</Text>
              <Text style={[s.amtValue, { color: C.green }]}>{fmt(loan.paid_amount)}</Text>
            </View>
            <View style={s.amountCell}>
              <Text style={s.amtLabel}>Remaining</Text>
              <Text style={[s.amtValue, { color: loan.is_settled ? C.green : color }]}>{fmt(remaining)}</Text>
            </View>
          </View>

          <View style={s.progressBg}>
            <View style={[s.progressFill, { width: `${Math.round(progress * 100)}%` }]} />
          </View>
          <Text style={s.progressLabel}>{Math.round(progress * 100)}% cleared  ·  Since {loan.date}</Text>

          {loan.description ? <Text style={s.noteText}>{loan.description}</Text> : null}
        </View>

        {/* Record payment button */}
        {!loan.is_settled && (
          <TouchableOpacity style={[s.payBtn, { backgroundColor: color }]} onPress={() => setModalVisible(true)}>
            <Ionicons name="cash" size={20} color="#fff" />
            <Text style={s.payBtnText}>Record a Payment</Text>
          </TouchableOpacity>
        )}

        {/* Payment history */}
        <Text style={s.sectionTitle}>Payment History</Text>
        {payments.length === 0 ? (
          <View style={s.empty}>
            <Ionicons name="time-outline" size={36} color={C.border} />
            <Text style={s.emptyText}>No payments yet</Text>
          </View>
        ) : (
          payments.map((p) => (
            <View key={p.id} style={s.paymentCard}>
              <View style={[s.payIcon, { backgroundColor: C.green + '20' }]}>
                <Ionicons name="checkmark" size={16} color={C.green} />
              </View>
              <View style={s.payInfo}>
                <Text style={s.payAmt}>{fmt(p.amount)}</Text>
                <Text style={s.payMeta}>{p.date}{p.notes ? `  ·  ${p.notes}` : ''}</Text>
              </View>
            </View>
          ))
        )}

        <View style={{ height: 30 }} />
      </ScrollView>

      {/* Payment Modal */}
      <Modal visible={modalVisible} transparent animationType="slide">
        <View style={s.modalOverlay}>
          <View style={s.modalCard}>
            <View style={s.modalHeader}>
              <Text style={s.modalTitle}>Record Payment</Text>
              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <Ionicons name="close" size={24} color={C.sub} />
              </TouchableOpacity>
            </View>

            <Text style={s.modalLabel}>Amount (max {fmt(remaining)})</Text>
            <View style={s.inputRow}>
              <Text style={s.currency}>৳</Text>
              <TextInput
                style={s.amountInput}
                value={payAmount}
                onChangeText={setPayAmount}
                keyboardType="decimal-pad"
                placeholder="0.00"
                placeholderTextColor="#ccc"
                autoFocus
              />
            </View>

            <TouchableOpacity style={s.quickRow} onPress={() => setPayAmount(String(remaining))}>
              <Text style={[s.quickChip, { color }]}>Pay full {fmt(remaining)}</Text>
            </TouchableOpacity>

            <Text style={s.modalLabel}>Date</Text>
            <TextInput style={s.textInput} value={payDate} onChangeText={setPayDate} placeholder="YYYY-MM-DD" placeholderTextColor="#aaa" />

            <Text style={s.modalLabel}>Notes (optional)</Text>
            <TextInput style={s.textInput} value={payNotes} onChangeText={setPayNotes} placeholder="e.g. partial payment" placeholderTextColor="#aaa" />

            <TouchableOpacity
              style={[s.confirmBtn, { backgroundColor: color }, saving && { opacity: 0.6 }]}
              onPress={handlePayment}
              disabled={saving}
            >
              <Text style={s.confirmBtnText}>{saving ? 'Saving...' : 'Confirm Payment'}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: C.bg },
  header: {
    backgroundColor: C.primary, paddingTop: 50, paddingBottom: 16,
    paddingHorizontal: 20, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
  },
  headerTitle: { color: '#fff', fontSize: 20, fontWeight: '700', flex: 1, textAlign: 'center' },
  scroll: { padding: 16 },
  statusCard: { backgroundColor: C.card, borderRadius: 16, padding: 18, marginBottom: 14, elevation: 2, borderTopWidth: 4 },
  badge: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12, alignSelf: 'flex-start', marginBottom: 8 },
  badgeText: { fontSize: 12, fontWeight: '700' },
  amountGrid: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 12 },
  amountCell: { alignItems: 'center' },
  amtLabel: { fontSize: 11, color: C.sub, textTransform: 'uppercase', marginBottom: 2 },
  amtValue: { fontSize: 16, fontWeight: '700', color: C.text },
  progressBg: { height: 8, backgroundColor: C.bg, borderRadius: 4, marginTop: 16, overflow: 'hidden' },
  progressFill: { height: 8, borderRadius: 4, backgroundColor: C.green },
  progressLabel: { fontSize: 12, color: C.sub, marginTop: 6 },
  noteText: { fontSize: 13, color: C.sub, marginTop: 10, fontStyle: 'italic' },
  payBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderRadius: 16, paddingVertical: 14, marginBottom: 20, elevation: 2 },
  payBtnText: { color: '#fff', fontSize: 16, fontWeight: '700' },
  sectionTitle: { fontSize: 15, fontWeight: '700', color: C.text, marginBottom: 10 },
  paymentCard: { backgroundColor: C.card, borderRadius: 12, padding: 12, flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 8, elevation: 1 },
  payIcon: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  payInfo: { flex: 1 },
  payAmt: { fontSize: 15, fontWeight: '700', color: C.green },
  payMeta: { fontSize: 12, color: C.sub, marginTop: 2 },
  empty: { alignItems: 'center', paddingVertical: 30, gap: 8 },
  emptyText: { color: C.sub },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modalCard: { backgroundColor: '#fff', borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24, paddingBottom: 36 },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  modalTitle: { fontSize: 18, fontWeight: '700', color: C.text },
  modalLabel: { fontSize: 12, fontWeight: '700', color: C.sub, textTransform: 'uppercase', marginTop: 14, marginBottom: 6 },
  inputRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: C.bg, borderRadius: 12, paddingHorizontal: 14, borderWidth: 1, borderColor: C.border },
  currency: { fontSize: 20, fontWeight: '700', color: C.sub, marginRight: 4 },
  amountInput: { flex: 1, fontSize: 24, fontWeight: '700', color: C.text, paddingVertical: 12 },
  quickRow: { alignSelf: 'flex-start', marginTop: 6 },
  quickChip: { fontSize: 13, fontWeight: '600', textDecorationLine: 'underline' },
  textInput: { backgroundColor: C.bg, borderRadius: 12, borderWidth: 1, borderColor: C.border, padding: 12, fontSize: 15, color: C.text },
  confirmBtn: { borderRadius: 14, paddingVertical: 14, alignItems: 'center', marginTop: 20 },
  confirmBtnText: { color: '#fff', fontSize: 16, fontWeight: '700' },
});
