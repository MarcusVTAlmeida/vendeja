/**
 * Detalhe de um anúncio: visualização, status, edição, exclusão
 * e compartilhamento.
 */
import React, { useEffect, useState } from 'react';
import { Alert, Image, ScrollView, StyleSheet, Text, View, } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import PrimaryButton from '../../components/PrimaryButton';
import ChipGroup from '../../components/ChipGroup';
import LoadingOverlay from '../../components/LoadingOverlay';
import ErrorBanner from '../../components/ErrorBanner';
import StatusBadge from '../../components/StatusBadge';
import { deleteAd, getAdById, updateAd, } from '../../services/adsService';
import { buildAdText, copyAdText, shareAdImage, } from '../../services/shareService';
import { CONDITION_LABELS, STATUS_LABELS, STATUS_OPTIONS, } from '../../types/domain';
import { formatDate, formatPrice } from '../../utils/format';
import { colors, radius, spacing } from '../../theme/colors';
import CannedReplies from '../../components/CannedReplies';
import { useAuth } from '../../context/AuthContext';
import { getSellerQuickReplies, setSellerQuickReplies, getSellerProfile } from '../../services/sellerService';
export default function AdDetailScreen({ navigation, route }) {
    const { adId } = route.params;
    const { user } = useAuth();
    const [ad, setAd] = useState(null);
    const [loading, setLoading] = useState(true);
    const [savingStatus, setSavingStatus] = useState(false);
    const [error, setError] = useState(null);
    const [copied, setCopied] = useState(false);
    const [quickReplies, setQuickReplies] = useState(null);
    const [profileSnapshot, setProfileSnapshot] = useState(null);
    useEffect(() => {
        loadAd();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [adId]);

    useEffect(() => {
      let mounted = true;
      async function loadReplies() {
        if (!user) return;
        try {
          const replies = await getSellerQuickReplies(user.uid);
          const profile = await getSellerProfile(user.uid);
          if (mounted) {
            setQuickReplies(replies);
            setProfileSnapshot(profile || {});
          }
        } catch (err) {
          // ignore silently
        }
      }
      loadReplies();
      return () => { mounted = false; };
    }, [user]);

    async function loadAd() {
        setLoading(true);
        try {
            const found = await getAdById(adId);
            if (!found) {
                setError('Anúncio não encontrado.');
            }
            setAd(found);
        }
        catch {
            setError('Não foi possível carregar o anúncio.');
        }
        finally {
            setLoading(false);
        }
    }
    /** Atualiza o status do anúncio (Disponível/Reservado/Vendido). */
    async function handleStatusChange(status) {
        if (!ad || status === ad.status) {
            return;
        }
        setSavingStatus(true);
        try {
            await updateAd(ad.id, { status });
            setAd({ ...ad, status });
        }
        catch {
            Alert.alert('Erro', 'Não foi possível atualizar o status.');
        }
        finally {
            setSavingStatus(false);
        }
    }
    /** Exclui o anúncio após confirmação (remove também as fotos do Storage). */
    function confirmDelete() {
        if (!ad) {
            return;
        }
        Alert.alert('Excluir anúncio', 'Esta ação não pode ser desfeita. Deseja continuar?', [
            { text: 'Cancelar', style: 'cancel' },
            {
                text: 'Excluir',
                style: 'destructive',
                onPress: async () => {
                    try {
                        await deleteAd(ad);
                        navigation.goBack();
                    }
                    catch {
                        Alert.alert('Erro', 'Não foi possível excluir o anúncio.');
                    }
                },
            },
        ]);
    }
    async function handleCopy() {
        if (!ad) {
            return;
        }
        try {
            await copyAdText(buildAdText({
                title: ad.title,
                description: ad.description,
                price: ad.price,
                priceSuggestion: ad.priceSuggestion,
                condition: CONDITION_LABELS[ad.product.condition],
                city: ad.product.city,
                usageTime: ad.product.usageTime,
                accessories: ad.product.accessories,
                defects: ad.product.defects,
            }));
            setCopied(true);
            setTimeout(() => setCopied(false), 2500);
        }
        catch {
            Alert.alert('Erro', 'Não foi possível copiar o anúncio.');
        }
    }
    async function handleShare() {
        if (!ad) {
            return;
        }
        try {
            await shareAdImage(ad.photos[0], ad.title);
        }
        catch {
            // Usuário cancelou o compartilhamento — não é um erro crítico.
        }
    }
    if (loading) {
        return <LoadingOverlay visible message="Carregando…"/>;
    }
    if (!ad) {
        return (<View style={styles.centered}>
        <ErrorBanner message={error}/>
        <PrimaryButton title="Voltar" onPress={() => navigation.goBack()}/>
      </View>);
    }
    const statusOptions = STATUS_OPTIONS.map(value => ({
        value,
        label: STATUS_LABELS[value],
    }));
    const product = ad.product;
    return (<View style={styles.root}>
      <ScrollView contentContainerStyle={styles.content}>
        {/* Fotos em carrossel */}
        <ScrollView horizontal pagingEnabled showsHorizontalScrollIndicator={false} style={styles.photosWrap}>
          {ad.photos.length > 0 ? (ad.photos.map((uri, index) => (<Image key={`${uri}-${index}`} source={{ uri }} style={styles.photo}/>))) : (<View style={[styles.photo, styles.photoEmpty]}>
              <Icon name="photo" size={40} color={colors.textMuted}/>
            </View>)}
        </ScrollView>

        <View style={styles.body}>
          <View style={styles.headerRow}>
            <Text style={styles.title}>{ad.title}</Text>
            <StatusBadge status={ad.status}/>
          </View>

          <Text style={styles.price}>
            {ad.price != null ? formatPrice(ad.price) : ad.priceSuggestion}
          </Text>

          {ad.priceSuggestion ? (<Text style={styles.suggestion}>
              Sugestão de preço: {ad.priceSuggestion}
            </Text>) : null}

          <Text style={styles.section}>Descrição</Text>
          <Text style={styles.description}>{ad.description}</Text>

          <Text style={styles.section}>Detalhes do produto</Text>
          <View style={styles.detailCard}>
            <DetailRow label="Estado" value={CONDITION_LABELS[product.condition]}/>
            {product.usageTime ? (<DetailRow label="Tempo de uso" value={product.usageTime}/>) : null}
            {product.city ? <DetailRow label="Local" value={product.city}/> : null}
            {product.accessories ? (<DetailRow label="Acessórios" value={product.accessories}/>) : null}
            {product.defects ? (<DetailRow label="Defeitos" value={product.defects}/>) : null}
          </View>

          <Text style={styles.section}>Status</Text>
          <ChipGroup options={statusOptions} selected={ad.status} onSelect={handleStatusChange}/>

          {ad.status === 'vendido' ? (
            <View style={{ marginTop: spacing.sm }}>
              {ad.priceFinal != null ? (<DetailRow label="Preço final" value={formatPrice(ad.priceFinal)}/> ) : null}
              {ad.soldAt ? (<DetailRow label="Data da venda" value={formatDate(ad.soldAt)}/> ) : null}
              {ad.saleChannel ? (<DetailRow label="Canal" value={ad.saleChannel}/> ) : null}
              {ad.saleNotes ? (<DetailRow label="Observações" value={ad.saleNotes}/> ) : null}
            </View>
          ) : null}

          <Text style={styles.date}>
            Publicado em {formatDate(ad.createdAt)}
          </Text>

          <View style={styles.actions}>
            <PrimaryButton title="Editar" variant="secondary" onPress={() => navigation.navigate('EditAd', { adId: ad.id })} style={styles.flex}/>
            <PrimaryButton title="Excluir" variant="danger" onPress={confirmDelete} style={styles.flex}/>
          </View>

          <View style={styles.actions}>
            <PrimaryButton title={copied ? 'Copiado!' : 'Copiar anúncio'} variant="outline" onPress={handleCopy} style={styles.flex}/>
            <PrimaryButton title="Compartilhar" variant="outline" onPress={handleShare} style={styles.flex}/>
          </View>

          {quickReplies ? (
            <CannedReplies ad={ad} initialReplies={quickReplies} profile={profileSnapshot || {}} onSaveProfileReplies={async (newReplies) => {
              if (!user) return;
              try {
                await setSellerQuickReplies(user.uid, newReplies);
                setQuickReplies(newReplies);
              } catch (err) {
                Alert.alert('Erro', 'Não foi possível salvar as respostas.');
              }
            }} />
          ) : null}

        </View>
      </ScrollView>

      <LoadingOverlay visible={savingStatus} message="Atualizando status…"/>
    </View>);
}
/** Linha do cartão de detalhes do produto. */
function DetailRow({ label, value }) {
    return (<View style={styles.detailRow}>
      <Text style={styles.detailLabel}>{label}</Text>
      <Text style={styles.detailValue}>{value}</Text>
    </View>);
}
const styles = StyleSheet.create({
    root: {
        flex: 1,
        backgroundColor: colors.background,
    },
    centered: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        padding: spacing.lg,
    },
    content: {
        paddingBottom: spacing.xl,
    },
    photosWrap: {
        height: 280,
        backgroundColor: colors.black,
    },
    photo: {
        width: 360,
        height: 280,
        resizeMode: 'cover',
    },
    photoEmpty: {
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: colors.border,
    },
    body: {
        padding: spacing.lg,
    },
    headerRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        gap: spacing.sm,
    },
    title: {
        flex: 1,
        fontSize: 22,
        fontWeight: '800',
        color: colors.text,
    },
    price: {
        fontSize: 28,
        fontWeight: '800',
        color: colors.primaryDark,
        marginTop: spacing.sm,
    },
    suggestion: {
        fontSize: 13,
        color: colors.textMuted,
        marginTop: spacing.xs,
    },
    section: {
        fontSize: 16,
        fontWeight: '700',
        color: colors.text,
        marginTop: spacing.lg,
        marginBottom: spacing.sm,
    },
    description: {
        fontSize: 15,
        color: colors.text,
        lineHeight: 22,
    },
    detailCard: {
        backgroundColor: colors.surface,
        borderRadius: radius.md,
        borderWidth: 1,
        borderColor: colors.border,
        padding: spacing.md,
    },
    detailRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        paddingVertical: spacing.xs,
    },
    detailLabel: {
        fontSize: 14,
        color: colors.textMuted,
    },
    detailValue: {
        fontSize: 14,
        color: colors.text,
        fontWeight: '600',
        flex: 1,
        textAlign: 'right',
        marginLeft: spacing.md,
    },
    date: {
        fontSize: 12,
        color: colors.textMuted,
        marginTop: spacing.lg,
    },
    actions: {
        flexDirection: 'row',
        gap: spacing.sm,
        marginTop: spacing.md,
    },
    flex: {
        flex: 1,
    },
});
