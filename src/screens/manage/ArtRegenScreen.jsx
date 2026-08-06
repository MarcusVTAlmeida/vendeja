/**
 * Regera a arte final de um anúncio existente (fluxo de edição).
 *
 * - Usa a identidade do vendedor (nome/contato) automaticamente.
 * - Mostra a promoção "De R$ X por R$ Y" apenas quando existe queda real
 *   de preço no histórico (nunca permite digitar o preço antigo).
 * - A imagem é montada localmente (Skia) e enviada ao Storage; nada de IA.
 */
import React, { useEffect, useMemo, useRef, useState, } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View, } from 'react-native';
import { useWindowDimensions } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { captureRef } from 'react-native-view-shot';
import ArtCanvas from '../../design/ArtCanvas';
import {
    BG_COLORS, GRADIENTS, buildAdArtData, buildPromoText, formatById,
} from '../../design/model';
import { ART_TEMPLATES, applyTemplate, createDesign, } from '../../design/templates';
import ScaledArt from '../../components/ScaledArt';
import PrimaryButton from '../../components/PrimaryButton';
import LoadingOverlay from '../../components/LoadingOverlay';
import ErrorBanner from '../../components/ErrorBanner';
import { getAdById, updateAd, } from '../../services/adsService';
import { uploadArtImage } from '../../services/storageService';
import { getSellerProfileSnapshot } from '../../services/sellerService';
import { useAuth } from '../../context/AuthContext';
import { colors, radius, spacing } from '../../theme/colors';

const EXPORT_W = 1080;

export default function ArtRegenScreen({ navigation, route }) {
    const { adId } = route.params;
    const preview = route.params?.preview ?? null;
    const { user } = useAuth();
    const window = useWindowDimensions();
    const [ad, setAd] = useState(null);
    const [design, setDesign] = useState(null);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState(null);
    const artRef = useRef(null);

    useEffect(() => {
        loadAd();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [adId]);

    async function loadAd() {
        setLoading(true);
        try {
            const found = await getAdById(adId);
            if (!found) {
                setError('Anúncio não encontrado.');
                return;
            }
            let sellerProfile = found.sellerProfile ?? null;
            if (user?.uid) {
                try {
                    const snapshot = await getSellerProfileSnapshot(user.uid);
                    if (snapshot) {
                        sellerProfile = snapshot;
                    }
                }
                catch (e) {
                    // perfil do vendedor é opcional
                }
            }
            const merged = { ...found, ...(preview ?? {}), sellerProfile };
            setAd(merged);
            setDesign(createDesign('minimal', buildAdArtData(merged)));
        }
        catch {
            setError('Não foi possível carregar o anúncio.');
        }
        finally {
            setLoading(false);
        }
    }

    const data = useMemo(() => (ad ? buildAdArtData(ad) : null), [ad]);
    const promo = ad ? buildPromoText(ad.priceHistory) : '';
    const coverPhoto = ad && ad.photos && ad.photos.length > 0
        ? { uri: ad.photos[0], base64: null, width: 0, height: 0, edits: null, editedUri: null }
        : null;

    const format = design ? formatById(design.format) : formatById('portrait');
    let ratio = format.ratio;
    if (design && design.format === 'original') {
        ratio = 1;
    }
    const exportHeight = Math.round(EXPORT_W / ratio);

    function handleTemplate(id) {
        setDesign(prev => applyTemplate(prev, id, data));
    }

    async function handleSave() {
        if (!user || !ad || !artRef.current) {
            return;
        }
        setSaving(true);
        setError(null);
        try {
            const artUri = await captureRef(artRef, {
                format: 'jpg',
                quality: 0.95,
                result: 'data-uri',
                width: EXPORT_W,
                height: exportHeight,
            });
            const { url: artUrl, path: artPath } = await uploadArtImage(artUri, user.uid, ad.id);
            await updateAd(ad.id, { artUrl, artPath });
            Alert.alert('Arte atualizada!', 'A nova arte do anúncio foi salva.');
            navigation.goBack();
        }
        catch (err) {
            setError(err.message || 'Não foi possível salvar a arte. Tente novamente.');
        }
        finally {
            setSaving(false);
        }
    }

    if (loading) {
        return <LoadingOverlay visible message="Carregando…"/>;
    }
    if (!ad || !design) {
        return (<View style={styles.centered}>
        <ErrorBanner message={error}/>
        <PrimaryButton title="Voltar" onPress={() => navigation.goBack()}/>
      </View>);
    }

    return (<View style={styles.root}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={styles.title}>Regerar arte</Text>
        <Text style={styles.subtitle}>
          A arte usa o nome e o contato do seu perfil de vendedor automaticamente.
        </Text>

        {promo ? (<View style={styles.infoBox}>
            <Icon name="sell" size={18} color={colors.primaryDark}/>
            <Text style={styles.infoBoxText}>
              Promoção exibida: {promo}
            </Text>
          </View>) : (<Text style={styles.noPromoHint}>
          Sem queda de preço no histórico — a promoção não é exibida.
        </Text>)}

        <ErrorBanner message={error}/>

        <View style={styles.canvasWrap}>
          <ScaledArt width={EXPORT_W} height={exportHeight} innerRef={artRef} maxWidth={window.width * 0.94} maxHeight={window.height * 0.55}>
            {({ width, height }) => (
            <ArtCanvas width={width} height={height} photo={coverPhoto} design={design} data={data}/>
            )}
          </ScaledArt>
        </View>

        <Text style={styles.groupLabel}>Modelo</Text>
        <View style={styles.chipRow}>
          {ART_TEMPLATES.map(t => (<Pressable key={t.id} onPress={() => handleTemplate(t.id)} style={[styles.chip, design.template === t.id && styles.chipActive]}>
              <Text style={[styles.chipText, design.template === t.id && styles.chipTextActive]}>{t.name}</Text>
            </Pressable>))}
        </View>

        <Text style={styles.groupLabel}>Formato</Text>
        <View style={styles.chipRow}>
          {[['square', '1:1'], ['portrait', '4:5'], ['vertical', '9:16'], ['original', 'Original']].map(([id, name]) => (<Pressable key={id} onPress={() => setDesign(prev => ({ ...prev, format: id }))} style={[styles.chip, design.format === id && styles.chipActive]}>
              <Text style={[styles.chipText, design.format === id && styles.chipTextActive]}>{name}</Text>
            </Pressable>))}
        </View>

        <Text style={styles.groupLabel}>Fundo</Text>
        <View style={styles.swatchRow}>
          {BG_COLORS.map(color => (<Pressable key={color} onPress={() => setDesign(prev => ({ ...prev, background: { type: 'solid', color } }))} style={[styles.swatch, { backgroundColor: color }, design.background.type === 'solid' && design.background.color === color && styles.swatchActive]} accessibilityLabel={color}>
              {design.background.type === 'solid' && design.background.color === color ? <Icon name="check" size={16} color={color.toLowerCase() === '#FFFFFF' ? colors.black : colors.white}/> : null}
            </Pressable>))}
        </View>
        <View style={styles.chipRow}>
          {GRADIENTS.map(g => (<Pressable key={g.name} onPress={() => setDesign(prev => ({ ...prev, background: { type: 'gradient', colors: g.colors, angle: g.angle } }))} style={[styles.chip, design.background.type === 'gradient' && design.background.colors?.[0] === g.colors[0] && styles.chipActive]}>
              <Text style={[styles.chipText, design.background.type === 'gradient' && design.background.colors?.[0] === g.colors[0] && styles.chipTextActive]}>{g.name}</Text>
            </Pressable>))}
        </View>

        <PrimaryButton title="Salvar arte" onPress={handleSave} loading={saving} style={styles.saveButton}/>
      </ScrollView>

      <LoadingOverlay visible={saving} message="Salvando arte…"/>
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
        padding: spacing.lg,
        paddingBottom: spacing.xl,
    },
    title: {
        fontSize: 24,
        fontWeight: '800',
        color: colors.text,
    },
    subtitle: {
        fontSize: 14,
        color: colors.textMuted,
        marginTop: spacing.xs,
        marginBottom: spacing.md,
    },
    infoBox: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.sm,
        backgroundColor: colors.primaryLight,
        borderRadius: radius.md,
        padding: spacing.md,
        marginBottom: spacing.md,
    },
    infoBoxText: {
        flex: 1,
        fontSize: 14,
        fontWeight: '700',
        color: colors.primaryDark,
    },
    noPromoHint: {
        fontSize: 13,
        color: colors.textMuted,
        marginBottom: spacing.md,
    },
    canvasWrap: {
        alignItems: 'center',
        marginBottom: spacing.md,
        backgroundColor: colors.surface,
        borderRadius: radius.lg,
        borderWidth: 1,
        borderColor: colors.border,
        paddingVertical: spacing.lg,
        shadowColor: colors.text,
        shadowOpacity: 0.06,
        shadowRadius: 12,
        shadowOffset: { width: 0, height: 4 },
        elevation: 2,
    },
    groupLabel: {
        fontSize: 13,
        fontWeight: '700',
        color: colors.text,
        marginTop: spacing.md,
        marginBottom: spacing.sm,
    },
    chipRow: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: spacing.sm,
        marginBottom: spacing.md,
    },
    chip: {
        borderWidth: 1,
        borderColor: colors.border,
        backgroundColor: colors.surface,
        paddingHorizontal: spacing.md,
        paddingVertical: spacing.sm,
        borderRadius: radius.full,
    },
    chipActive: {
        backgroundColor: colors.primary,
        borderColor: colors.primary,
    },
    chipText: {
        fontSize: 13,
        color: colors.text,
    },
    chipTextActive: {
        color: colors.white,
        fontWeight: '700',
    },
    swatchRow: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: spacing.sm,
        marginBottom: spacing.sm,
    },
    swatch: {
        width: 34,
        height: 34,
        borderRadius: radius.full,
        borderWidth: 1,
        borderColor: colors.border,
        alignItems: 'center',
        justifyContent: 'center',
    },
    swatchActive: {
        borderWidth: 2,
        borderColor: colors.primary,
    },
    saveButton: {
        marginTop: spacing.md,
    },
});
