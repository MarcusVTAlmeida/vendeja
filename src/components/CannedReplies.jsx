import React, { useMemo, useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';
import PrimaryButton from './PrimaryButton';
import FormInput from './FormInput';
import { copyAdText, shareOnWhatsApp } from '../services/shareService';
import { colors, spacing } from '../theme/colors';

function interpolate(template, ad = {}, profile = {}) {
  if (!template) return '';
  const replacements = {
    title: ad.title || ad.product?.name || '',
    price: ad.price != null ? `R$ ${ad.price}` : (ad.priceSuggestion || ''),
    city: ad.product?.city || profile.city || '',
    whatsapp: profile.whatsapp || '',
    accessories: ad.product?.accessories || '',
    defects: ad.product?.defects || '',
    has_invoice: ad.hasInvoice ? 'vem com nota fiscal' : 'não possui nota fiscal',
    reason: ad.reasonForSale || '',
  };
  return template.replace(/\{(\w+)\}/g, (_, key) => replacements[key] ?? '');
}

export default function CannedReplies({ ad, initialReplies = {}, profile = {}, onSaveProfileReplies }) {
  const [editingKey, setEditingKey] = useState(null);
  const [localEdits, setLocalEdits] = useState(initialReplies || {});
  const keys = useMemo(() => Object.keys(initialReplies || {}), [initialReplies]);

  function handleEdit(key) {
    setEditingKey(key);
  }
  function handleChange(key, text) {
    setLocalEdits(prev => ({ ...prev, [key]: text }));
  }
  async function handleCopy(key) {
    const text = interpolate(localEdits[key], ad, profile);
    try {
      await copyAdText(text);
      Alert.alert('Copiado', 'Resposta copiada para a área de transferência.');
    } catch (err) {
      Alert.alert('Erro', 'Não foi possível copiar.');
    }
  }
  async function handleShareWhatsApp(key) {
    const text = interpolate(localEdits[key], ad, profile);
    try {
      await shareOnWhatsApp(null, text);
    } catch (err) {
      // user cancel or error
      Alert.alert('Erro', 'Não foi possível abrir o WhatsApp.');
    }
  }
  async function handleSaveAsDefault() {
    if (!onSaveProfileReplies) {
      Alert.alert('Não disponível', 'Salvar como padrão não está habilitado.');
      return;
    }
    try {
      await onSaveProfileReplies(localEdits);
      Alert.alert('Salvo', 'Respostas salvas como padrão.');
    } catch (err) {
      Alert.alert('Erro', 'Não foi possível salvar as respostas.');
    }
  }

  return (
    <View style={styles.root}>
      <Text style={styles.title}>Respostas rápidas</Text>
      <Text style={styles.subtitle}>Respostas prontas para perguntas frequentes. Toque em "Editar" para alterar antes de copiar/compartilhar.</Text>

      {keys.map(key => (
        <View key={key} style={styles.card}>
          <Text style={styles.cardTitle}>{key.replace(/_/g, ' ')}</Text>
          {editingKey === key ? (
            <FormInput label="Editar resposta" value={localEdits[key]} onChangeText={t => handleChange(key, t)} multiline />
          ) : (
            <Text style={styles.preview}>{interpolate(localEdits[key] || initialReplies[key], ad, profile)}</Text>
          )}

          <View style={styles.actionsRow}>
            <PrimaryButton title={editingKey === key ? 'Feito' : 'Editar'} onPress={() => setEditingKey(editingKey === key ? null : key)} variant="secondary" style={styles.actionBtn} />
            <PrimaryButton title="Copiar" onPress={() => handleCopy(key)} variant="outline" style={styles.actionBtn} />
            <PrimaryButton title="WhatsApp" onPress={() => handleShareWhatsApp(key)} variant="outline" style={styles.actionBtn} />
          </View>
        </View>
      ))}

      <View style={{ marginTop: spacing.md }}>
        <PrimaryButton title="Salvar como padrão" onPress={handleSaveAsDefault} variant="primary" />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { padding: spacing.lg },
  title: { fontSize: 18, fontWeight: '800', color: colors.text, marginBottom: 6 },
  subtitle: { fontSize: 13, color: colors.textMuted, marginBottom: spacing.md },
  card: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, padding: spacing.md, borderRadius: 8, marginBottom: spacing.sm },
  cardTitle: { fontWeight: '700', marginBottom: 6 },
  preview: { color: colors.text, marginBottom: spacing.sm },
  actionsRow: { flexDirection: 'row', gap: spacing.sm },
  actionBtn: { marginRight: spacing.xs },
});