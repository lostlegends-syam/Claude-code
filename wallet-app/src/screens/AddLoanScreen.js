import React, { useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, TextInput,
  ScrollView, Alert, StatusBar,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { addLoan } from '../database/db';

const C = {
  primary: '#1A73E8', green: '#34A853', red: '#EA4335',
  bg: '#F0F4FF', card: '#FFFFFF', text: '#202124', sub: '#5F6368', border: '#E8EAED',
};

const today = () => new Date().toISOString().split('T')[0];

export default function AddLoanScreen({ navigation }) {
  const [loanType, setLoanType] = useState('borrowed');
  const [personName, setPersonName] = useState('');
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [date, setDate] = useState(today());
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    if (!personName.trim()) {
      Alert.alert('Missing Name', 'Please enter the person\'s name.');
      return;
    }
    if (!amount || isNaN(parseFloat(amount)) || parseFloat(amount) <= 0) {
      Alert.alert('Invalid Amount', 'Please enter a valid amount.');
      return;
    }
    if (!date.match(/^\d{4}-\d{2}-\d{2}$/)) {
      Alert.alert('Invalid Date', 'Use YYYY-MM-DD format.');
      return;
    }
    setSaving(true);
    try {
      await addLoan({ loan_type: loanType, person_name: personName.trim(), amount: parseFloat(amount), description, date });
      navigation.goBack();
    } catch (e) {
      Alert.alert('Error', 'Failed to save loan.');
    } finally {
      setSaving(false);
    }
  };

  const isBorrowed = loanType === 'borrowed';
  const accentColor = isBorrowed ? C.red : C.green;

  return (
    <View style={s.container}>
      <StatusBar barStyle="light-content" backgroundColor={C.primary} />
      <View style={s.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={24} color="#fff" />
        </TouchableOpacity>
        <Text style={s.headerTitle}>Add Loan</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView contentContainerStyle={s.scroll} keyboardShouldPersistTaps="handled">
        {/* Loan Type */}
        <Text style={s.label}>Loan Type</Text>
        <View style={s.typeRow}>
          <TouchableOpacity
            style={[s.typeBtn, loanType === 'borrowed' && { backgroundColor: C.red, borderColor: C.red }]}
            onPress={() => setLoanType('borrowed')}
          >
            <Ionicons name="arrow-up-circle" size={20} color={loanType === 'borrowed' ? '#fff' : C.red} />
            <Text style={[s.typeBtnText, loanType === 'borrowed' && { color: '#fff' }]}>I Borrowed</Text>
            <Text style={[s.typeSubText, loanType === 'borrowed' && { color: 'rgba(255,255,255,0.8)' }]}>
              Money I owe someone
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[s.typeBtn, loanType === 'lent' && { backgroundColor: C.green, borderColor: C.green }]}
            onPress={() => setLoanType('lent')}
          >
            <Ionicons name="arrow-down-circle" size={20} color={loanType === 'lent' ? '#fff' : C.green} />
            <Text style={[s.typeBtnText, loanType === 'lent' && { color: '#fff' }]}>I Lent</Text>
            <Text style={[s.typeSubText, loanType === 'lent' && { color: 'rgba(255,255,255,0.8)' }]}>
              Money someone owes me
            </Text>
          </TouchableOpacity>
        </View>

        {/* Person Name */}
        <Text style={s.label}>{isBorrowed ? 'Lender\'s Name' : 'Borrower\'s Name'}</Text>
        <TextInput
          style={s.textInput}
          value={personName}
          onChangeText={setPersonName}
          placeholder={isBorrowed ? 'Who did you borrow from?' : 'Who did you lend to?'}
          placeholderTextColor="#aaa"
        />

        {/* Amount */}
        <Text style={s.label}>Amount (BDT)</Text>
        <View style={s.inputRow}>
          <Text style={s.currency}>৳</Text>
          <TextInput
            style={s.amountInput}
            value={amount}
            onChangeText={setAmount}
            keyboardType="decimal-pad"
            placeholder="0.00"
            placeholderTextColor="#ccc"
          />
        </View>

        {/* Description */}
        <Text style={s.label}>Notes (optional)</Text>
        <TextInput
          style={[s.textInput, { minHeight: 80 }]}
          value={description}
          onChangeText={setDescription}
          placeholder="What was this loan for?"
          placeholderTextColor="#aaa"
          multiline
        />

        {/* Date */}
        <Text style={s.label}>Date (YYYY-MM-DD)</Text>
        <TextInput
          style={s.textInput}
          value={date}
          onChangeText={setDate}
          placeholder="2025-01-01"
          placeholderTextColor="#aaa"
        />

        <TouchableOpacity
          style={[s.saveBtn, { backgroundColor: accentColor }, saving && { opacity: 0.6 }]}
          onPress={handleSave}
          disabled={saving}
        >
          <Ionicons name="checkmark-circle" size={20} color="#fff" />
          <Text style={s.saveBtnText}>{saving ? 'Saving...' : 'Save Loan'}</Text>
        </TouchableOpacity>

        <View style={{ height: 30 }} />
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: C.bg },
  header: {
    backgroundColor: C.primary, paddingTop: 50, paddingBottom: 16,
    paddingHorizontal: 20, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
  },
  headerTitle: { color: '#fff', fontSize: 20, fontWeight: '700' },
  scroll: { padding: 20 },
  label: { fontSize: 13, fontWeight: '700', color: C.sub, marginBottom: 8, marginTop: 16, textTransform: 'uppercase', letterSpacing: 0.5 },
  typeRow: { flexDirection: 'row', gap: 12 },
  typeBtn: {
    flex: 1, borderRadius: 16, padding: 16, backgroundColor: C.card,
    borderWidth: 1.5, borderColor: C.border, alignItems: 'center', gap: 4,
  },
  typeBtnText: { fontSize: 15, fontWeight: '700', color: C.text },
  typeSubText: { fontSize: 11, color: C.sub, textAlign: 'center' },
  inputRow: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: C.card,
    borderRadius: 14, borderWidth: 1.5, borderColor: C.border, paddingHorizontal: 16,
  },
  currency: { fontSize: 22, fontWeight: '700', color: C.sub, marginRight: 6 },
  amountInput: { flex: 1, fontSize: 28, fontWeight: '700', color: C.text, paddingVertical: 14 },
  textInput: {
    backgroundColor: C.card, borderRadius: 14, borderWidth: 1.5, borderColor: C.border,
    padding: 14, fontSize: 15, color: C.text,
  },
  saveBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 8, borderRadius: 16, paddingVertical: 16, marginTop: 24, elevation: 3,
  },
  saveBtnText: { color: '#fff', fontSize: 17, fontWeight: '700' },
});
