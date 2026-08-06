/**
 * Catálogo pessoal: cria uma imagem de catálogo simples com os
 * anúncios selecionados (reordenáveis) + identidade do vendedor.
 * A imagem é montada localmente e pode ser compartilhada no WhatsApp
 * ou no compartilhamento do sistema. Nenhuma foto sai para IA.
 */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useWindowDimensions } from 'react-native';
import { captureRef } from 'react-native-view-shot';
import CatalogPreview, { catalogHeight } from '../../components/CatalogPreview';
import ScaledArt from '../../components/ScaledArt';
import PrimaryButton from '../../components/PrimaryButton';
import LoadingOverlay from '../../components/LoadingOverlay';
import EmptyState from '../../components/EmptyState';
import ErrorBanner from '../../components/ErrorBanner';
import { subscribeToMyAds } from '../../services/adsService';
import { getSellerProfile } from '../../services/sellerService';
import { useAuth } from '../../context/AuthContext';
import { shareAdImage, shareOnWhatsApp } from '../../services/shareService';
import { colors, radius, spacing } from '../../theme/colors';

const EXPORT_W = 1080;
const MAX_ADS = 8;

export default function CatalogScreen({ navigation }) {
    const { user } = useAuth();
    const window = useWindowDimensions();
    const [ads, setAds] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [seller, setSeller] = useState(null);
    const [order, setOrder] = useState([]);
    const [busy, setBusy] = useState(false);
    const artRef = useRef(null);

    useEffect(() => {
        if (!user) return undefined;
        const unsub = subscribeToMyAds(user.uid, nextAds => {
            setAds(nextAds);
            setLoading(false);
        }, () => setLoading(false));
        getSellerProfile(user.uid).then(setSeller).catch(() => {});
        return unsub;
    }, [user]);

    const selectedAds = useMemo(() => {
        const byId = new Map(ads.map(a => [a.id, a]));
        return order.map(id => byId.get(id)).filter(Boolean);
    }, [ads, order]);

    const canvasHeight = catalogHeight(selectedAds.length);
    const scale = Math.min((window.width * 0.94) / EXPORT_W, (window.height * 0.55) / canvasHeight, 1);
    const displayW = EXPORT_W * scale;
    const displayH = canvasHeight * scale;

    function toggleSelect(ad) {
        setOrder(prev => {
            if (prev.includes(ad.id)) {
                return prev.filter(id => id !== ad.id);
            }
            if (prev.length >= MAX_ADS) {
                Alert.alert('Limite', `Selecione no máximo ${MAX_ADS} anúncios para o catálogo.`);
                return prev;
            }
            return [...prev, ad.id];
        });
    }

    function moveUp(id) {
        setOrder(prev => {
            const i = prev.indexOf(id);
            if (i <= 0) return prev;
            const next = [...prev];
            [next[i - 1], next[i]] = [next[i], next[i - 1]];
            return next;
        });
    }
    function moveDown(id) {
        setOrder(prev => {
            const i = prev.indexOf(id);
            if (i < 0 || i >= prev.length - 1) return prev;
            const next = [...prev];
            [next[i], next[i + 1]] = [next[i + 1], next[i]];
            return next;
        });
    }

    function selectAll() {
        setOrder(prev => {
            const missing = ads.map(a => a.id).filter(id => !prev.includes(id));
            const room = Math.max(0, MAX_ADS - prev.length);
            return [...prev, ...missing.slice(0, room)];
        });
    }
    function clearSelection() {
        setOrder([]);
    }

    async function captureCatalog(result = 'tmpfile') {
        if (!artRef.current) {
            throw new Error('A prévia ainda não foi renderizada.');
        }
        return captureRef(artRef, {
            format: 'jpg',
            quality: 0.95,
            result,
            width: EXPORT_W,
            height: canvasHeight,
        });
    }

    async function handleShare(variant) {
        if (selectedAds.length === 0) return;
        setBusy(true);
        setError(null);
        try {
            const uri = await captureCatalog();
            const title = `${seller?.displayName || 'Meu catálogo'} — VendeJá`;
            const result = variant === 'whatsapp'
                ? await shareOnWhatsApp(uri, title)
                : await shareAdImage(uri, title, 'image/jpeg');
            if (result?.canceled) return;
        } catch (err) {
            setError(variant === 'whatsapp'
                ? 'Não foi possível abrir o WhatsApp. Verifique se ele está instalado.'
                : 'Não foi possível compartilhar a imagem. Tente novamente.');
        } finally {
            setBusy(false);
        }
    }

    function renderRow(ad) {
        const isSelected = order.includes(ad.id);
        const index = order.indexOf(ad.id);
        return (
            <View key={ad.id} style={styles.row}>
                <Pressable onPress={() => toggleSelect(ad)} style={[styles.checkbox, isSelected && styles.checkboxSelected]}>
                    <Text style={{ color: isSelected ? colors.white : colors.textMuted }}>{isSelected ? '✓' : ''}</Text>
                </Pressable>
                <Image source={{ uri: ad.photos && ad.photos[0] ? ad.photos[0] : undefined }} style={styles.thumb} />
                <View style={styles.info}>
                    <Text style={styles.title}>{ad.title}</Text>
                    <Text style={styles.sub}>{ad.price != null ? `R$ ${ad.price}` : ad.priceSuggestion}</Text>
                </View>
                {isSelected && (
                    <View style={styles.reorder}>
                        <Pressable onPress={() => moveUp(ad.id)} disabled={index === 0} style={[styles.arrow, index === 0 && styles.arrowDisabled]}>
                            <Text style={styles.arrowText}>▲</Text>
                        </Pressable>
                        <Pressable onPress={() => moveDown(ad.id)} disabled={index === order.length - 1} style={[styles.arrow, index === order.length - 1 && styles.arrowDisabled]}>
                            <Text style={styles.arrowText}>▼</Text>
                        </Pressable>
                    </View>
                )}
            </View>
        );
    }

    return (
        <View style={styles.root}>
            <ErrorBanner message={error} />

            <View style={styles.headerActions}>
                <PrimaryButton title="Selecionar tudo" onPress={selectAll} variant="secondary" style={styles.headerBtn} />
                <PrimaryButton title="Limpar" onPress={clearSelection} variant="outline" style={styles.headerBtn} />
            </View>

            {ads.length === 0 && !loading ? (
                <EmptyState icon="sell" title="Nenhum anúncio" subtitle="Crie anúncios para montar seu catálogo." />
            ) : (
                <ScrollView style={styles.list} contentContainerStyle={styles.listContent}>
                    {ads.map(renderRow)}
                </ScrollView>
            )}

            {selectedAds.length > 0 ? (
                <View style={styles.previewWrap}>
                    <ScaledArt width={EXPORT_W} height={canvasHeight} innerRef={artRef} maxWidth={displayW} maxHeight={displayH}>
                        {({ width, height }) => (
                            <CatalogPreview ads={selectedAds} seller={seller} width={width} height={height} />
                        )}
                    </ScaledArt>
                </View>
            ) : (
                <View style={styles.previewEmpty}>
                    <Text style={styles.previewEmptyText}>Selecione anúncios para gerar a prévia do catálogo.</Text>
                </View>
            )}

            <View style={styles.actionsRow}>
                <PrimaryButton title="Compartilhar no WhatsApp" onPress={() => handleShare('whatsapp')} disabled={selectedAds.length === 0 || busy} style={styles.actionBtn} />
                <PrimaryButton title="Compartilhar imagem" onPress={() => handleShare('system')} variant="secondary" disabled={selectedAds.length === 0 || busy} style={styles.actionBtn} />
            </View>

            <LoadingOverlay visible={loading || busy} message={busy ? 'Gerando imagem…' : 'Carregando anúncios…'} />
        </View>
    );
}

const styles = StyleSheet.create({
    root: {
        flex: 1,
        backgroundColor: colors.background,
        padding: spacing.lg,
    },
    headerActions: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: spacing.sm,
    },
    headerBtn: { flex: 1, marginHorizontal: 4 },
    list: {
        maxHeight: 260,
        borderWidth: 1,
        borderColor: colors.border,
        borderRadius: radius.sm,
        backgroundColor: colors.surface,
        paddingHorizontal: spacing.sm,
    },
    listContent: { paddingVertical: spacing.xs },
    row: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: spacing.sm,
        borderBottomWidth: 1,
        borderColor: colors.border,
    },
    checkbox: {
        width: 32,
        height: 32,
        borderRadius: 6,
        borderWidth: 1,
        borderColor: colors.border,
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: spacing.sm,
    },
    checkboxSelected: { backgroundColor: colors.primaryDark, borderColor: colors.primaryDark },
    thumb: { width: 48, height: 48, borderRadius: radius.sm, backgroundColor: colors.border, marginRight: spacing.sm },
    info: { flex: 1 },
    title: { fontWeight: '700', color: colors.text },
    sub: { color: colors.textMuted, marginTop: 2 },
    reorder: { flexDirection: 'row', marginLeft: spacing.xs },
    arrow: { paddingHorizontal: 6, paddingVertical: 2 },
    arrowDisabled: { opacity: 0.3 },
    arrowText: { color: colors.primaryDark, fontSize: 12 },
    previewWrap: {
        marginTop: spacing.md,
        alignItems: 'center',
        backgroundColor: colors.border,
        borderRadius: radius.md,
        paddingVertical: spacing.md,
    },
    previewEmpty: {
        marginTop: spacing.md,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: colors.surface,
        borderWidth: 1,
        borderColor: colors.border,
        borderRadius: radius.md,
        padding: spacing.lg,
        minHeight: 120,
    },
    previewEmptyText: { color: colors.textMuted, textAlign: 'center' },
    actionsRow: {
        flexDirection: 'row',
        gap: spacing.sm,
        marginTop: spacing.md,
    },
    actionBtn: { flex: 1 },
});
