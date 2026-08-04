import React, { useEffect, useMemo, useState } from 'react';
import { Alert, FlatList, Image, Pressable, StyleSheet, Text, View } from 'react-native';
import PrimaryButton from '../../components/PrimaryButton';
import LoadingOverlay from '../../components/LoadingOverlay';
import EmptyState from '../../components/EmptyState';
import { subscribeToMyAds } from '../../services/adsService';
import { useAuth } from '../../context/AuthContext';
import { copyAdText, shareAdImage } from '../../services/shareService';
import { buildAdText } from '../../services/shareService';
import { colors, spacing, radius } from '../../theme/colors';

export default function BatchShareScreen({ navigation }) {
  const { user } = useAuth();
  const [ads, setAds] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(new Set());
  const [processing, setProcessing] = useState(false);
  const [progress, setProgress] = useState({ done: 0, total: 0, currentId: null });
  const [failures, setFailures] = useState([]);

  useEffect(() => {
    if (!user) return undefined;
    const unsub = subscribeToMyAds(user.uid, nextAds => {
      setAds(nextAds);
      setLoading(false);
    }, () => setLoading(false));
    return unsub;
  }, [user]);

  const hasSelection = selected.size > 0;
  const selectedList = useMemo(() => ads.filter(a => selected.has(a.id)), [ads, selected]);

  function toggleSelect(id) {
    setSelected(prev => {
      const copy = new Set(prev);
      if (copy.has(id)) copy.delete(id); else copy.add(id);
      return copy;
    });
  }

  function selectAll() {
    setSelected(new Set(ads.map(a => a.id)));
  }
  function clearSelection() {
    setSelected(new Set());
  }

  async function handleCopyTexts() {
    if (!hasSelection) return;
    try {
      const texts = selectedList.map(ad => buildAdText({
        title: ad.title,
        description: ad.description,
        price: ad.price,
        priceSuggestion: ad.priceSuggestion,
        condition: ad.product?.condition,
        city: ad.product?.city,
        usageTime: ad.product?.usageTime,
        accessories: ad.product?.accessories,
        defects: ad.product?.defects,
      }));
      await copyAdText(texts.join('\n\n---\n\n'));
      Alert.alert('Copiado', 'Textos dos anúncios copiados para a área de transferência.');
    } catch (err) {
      Alert.alert('Erro', 'Não foi possível copiar os textos.');
    }
  }

  async function handleShareImagesSequential() {
    if (!hasSelection) return;
    setProcessing(true);
    setFailures([]);
    setProgress({ done: 0, total: selectedList.length, currentId: null });
    const fails = [];
    for (let i = 0; i < selectedList.length; i += 1) {
      const ad = selectedList[i];
      setProgress({ done: i, total: selectedList.length, currentId: ad.id });
      try {
        const uri = ad.photos && ad.photos.length > 0 ? ad.photos[0] : null;
        const message = buildAdText({
          title: ad.title,
          description: ad.description,
          price: ad.price,
          priceSuggestion: ad.priceSuggestion,
          condition: ad.product?.condition,
          city: ad.product?.city,
          usageTime: ad.product?.usageTime,
          accessories: ad.product?.accessories,
          defects: ad.product?.defects,
        });
        // shareAdImage handles user cancel as non-error
        await shareAdImage(uri, message);
      } catch (err) {
        // record failure but continue processing
        fails.push({ adId: ad.id, error: err.message || String(err) });
      }
    }
    setProcessing(false);
    setProgress({ done: selectedList.length, total: selectedList.length, currentId: null });
    setFailures(fails);
    if (fails.length > 0) {
      Alert.alert('Concluído com falhas', `${fails.length} anúncio(s) falharam ao compartilhar. Veja a lista abaixo.`);
    } else {
      Alert.alert('Concluído', 'Compartilhamento em lote finalizado com sucesso.');
    }
  }

  function renderItem({ item }) {
    const isSelected = selected.has(item.id);
    return (
      <View style={styles.row}>
        <Pressable onPress={() => toggleSelect(item.id)} style={[styles.checkbox, isSelected && styles.checkboxSelected]}>
          <Text style={{ color: isSelected ? colors.white : colors.textMuted }}>{isSelected ? '✓' : ''}</Text>
        </Pressable>
        <Image source={{ uri: item.photos && item.photos[0] ? item.photos[0] : undefined }} style={styles.thumb} />
        <View style={styles.info}>
          <Text style={styles.title}>{item.title}</Text>
          <Text style={styles.sub}>{item.price != null ? `R$ ${item.price}` : item.priceSuggestion}</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.root}>
      <View style={styles.headerActions}>
        <PrimaryButton title="Selecionar tudo" onPress={selectAll} variant="secondary" style={styles.headerBtn} />
        <PrimaryButton title="Limpar" onPress={clearSelection} variant="outline" style={styles.headerBtn} />
      </View>

      {ads.length === 0 && !loading ? (<EmptyState icon="sell" title="Nenhum anúncio" subtitle="Crie anúncios para compartilhar em lote."/>) : (
        <FlatList data={ads} keyExtractor={a => a.id} renderItem={renderItem} contentContainerStyle={styles.list} />
      )}

      <View style={styles.actionsRow}>
        <PrimaryButton title="Copiar textos" onPress={handleCopyTexts} disabled={!hasSelection || processing} style={styles.actionBtn} />
        <PrimaryButton title={processing ? `Compartilhando (${progress.done}/${progress.total})` : 'Compartilhar imagens'} onPress={handleShareImagesSequential} disabled={!hasSelection || processing} style={styles.actionBtn} />
      </View>

      {failures.length > 0 && (
        <View style={styles.failCard}>
          <Text style={{ fontWeight: '700' }}>{failures.length} anúncio(s) falharam</Text>
          {failures.map(f => (<Text key={f.adId} style={{ color: colors.danger }}>{f.adId}: {f.error}</Text>))}
          <PrimaryButton title="Tentar novamente falhas" onPress={() => {
            // select only failed ids and retry
            setSelected(new Set(failures.map(f => f.adId)));
            setFailures([]);
          }} style={{ marginTop: spacing.sm }} />
        </View>
      )}

      <LoadingOverlay visible={loading || processing} message={processing ? `Compartilhando ${progress.done}/${progress.total}…` : 'Carregando anúncios…'} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background, padding: spacing.lg },
  headerActions: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: spacing.sm },
  headerBtn: { flex: 1, marginHorizontal: 4 },
  list: { paddingBottom: spacing.xl },
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: spacing.sm, borderBottomWidth: 1, borderColor: colors.border },
  checkbox: { width: 32, height: 32, borderRadius: 6, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center', marginRight: spacing.sm },
  checkboxSelected: { backgroundColor: colors.primaryDark, borderColor: colors.primaryDark },
  thumb: { width: 64, height: 64, borderRadius: radius.sm, backgroundColor: colors.border, marginRight: spacing.sm },
  info: { flex: 1 },
  title: { fontWeight: '700', color: colors.text },
  sub: { color: colors.textMuted, marginTop: 4 },
  actionsRow: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md },
  actionBtn: { flex: 1 },
  failCard: { marginTop: spacing.md, padding: spacing.md, borderRadius: 8, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
});