/**
 * Etapa 6 do assistente: prévia e publicação do anúncio.
 *
 * - Pré-visualiza a arte final (montada 100% localmente, sem IA de imagem).
 * - Copia o texto, compartilha a imagem e envia ao WhatsApp.
 * - Trata cancelamentos do compartilhamento e ausência de internet.
 * - Salva o anúncio (fotos editadas/originais + arte no Storage + Firestore).
 */
import React, { useMemo, useRef, useState, } from 'react';
import { Alert, ScrollView, StyleSheet, Text, View, } from 'react-native';
import { useWindowDimensions } from 'react-native';
import { captureRef } from 'react-native-view-shot';
import NetInfo from '@react-native-community/netinfo';
import ArtCanvas from '../../design/ArtCanvas';
import { buildArtData, formatById } from '../../design/model';
import { createDesign } from '../../design/templates';
import ScaledArt from '../../components/ScaledArt';
import PrimaryButton from '../../components/PrimaryButton';
import LoadingOverlay from '../../components/LoadingOverlay';
import ErrorBanner from '../../components/ErrorBanner';
import { useCreateAd } from '../../context/CreateAdContext';
import { useAuth } from '../../context/AuthContext';
import { CONDITION_LABELS } from '../../types/domain';
import { buildAdText, copyAdText, shareAdImage, shareOnWhatsApp, } from '../../services/shareService';
import { createAdDraft, setAdPhotos, updateAd, } from '../../services/adsService';
import { uploadArtImage, uploadProductPhoto, } from '../../services/storageService';
import { parsePriceToNumber } from '../../utils/format';
import { colors, radius, spacing } from '../../theme/colors';

const EXPORT_W = 1080;

export default function ArtPreviewScreen({ navigation }) {
    const { draft, resetDraft } = useCreateAd();
    const { user } = useAuth();
    const window = useWindowDimensions();
    const data = useMemo(() => buildArtData(draft), [draft]);
    const design = useMemo(() => draft.design ?? createDesign('minimal', data), [draft.design, data]);
    const coverPhoto = draft.photos[0] ?? null;

    const [busy, setBusy] = useState(null);
    const [progress, setProgress] = useState('');
    const [error, setError] = useState(null);
    const [copied, setCopied] = useState(false);
    const artRef = useRef(null);

    const format = formatById(design.format);
    let ratio = format.ratio;
    if (design.format === 'original') {
        const src = coverPhoto && coverPhoto.width > 0 ? coverPhoto.width / coverPhoto.height : 1;
        ratio = Number.isFinite(src) && src > 0 ? src : 1;
    }
    const exportHeight = Math.round(EXPORT_W / ratio);

    const generated = draft.generated ?? {};
    const title = generated.title ?? '';
    const description = generated.description ?? '';
    const priceSuggestion = generated.priceSuggestion ?? '';

    /** Captura a arte final. `tmpfile` para compartilhar, `data-uri` para upload. */
    async function captureArt(result = 'tmpfile') {
        if (!artRef.current) {
            throw new Error('A arte ainda não foi renderizada.');
        }
        // JPG local, nunca enviado a servidores de IA.
        const cap = await captureRef(artRef, {
            format: 'jpg',
            quality: 0.95,
            result,
            width: EXPORT_W,
            height: exportHeight,
        });
        if (__DEV__) {
            console.log(`[VendeJa] captureArt ${result}: ${cap}`);
        }
        return cap;
    }

    /** Monta o texto do anúncio para copiar/compartilhar. */
    function adText() {
        return buildAdText({
            title,
            description,
            price: parsePriceToNumber(draft.productInfo.desiredPrice),
            priceSuggestion,
            condition: CONDITION_LABELS[draft.productInfo.condition],
            city: draft.productInfo.city,
            usageTime: draft.productInfo.usageTime,
            accessories: draft.productInfo.accessories,
            defects: draft.productInfo.defects,
        });
    }

    async function handleCopy() {
        setCopied(false);
        try {
            await copyAdText(adText());
            setCopied(true);
            setTimeout(() => setCopied(false), 2500);
        }
        catch {
            Alert.alert('Erro', 'Não foi possível copiar o anúncio.');
        }
    }

    async function handleShareImage() {
        setBusy('capturing');
        setError(null);
        try {
            const uri = await captureArt();
            const result = await shareAdImage(uri, title, 'image/jpeg');
            if (result?.canceled) {
                return;
            }
        }
        catch (err) {
            setError('Não foi possível compartilhar a imagem. Tente novamente.');
        }
        finally {
            setBusy(null);
        }
    }

    async function handleShareWhatsApp() {
        setBusy('capturing');
        setError(null);
        try {
            const uri = await captureArt();
            const result = await shareOnWhatsApp(uri, adText());
            if (result?.canceled) {
                return;
            }
        }
        catch (err) {
            setError('Não foi possível abrir o WhatsApp. Verifique se ele está instalado.');
        }
        finally {
            setBusy(null);
        }
    }

    /** Salva fotos no Storage e o anúncio no Firestore. */
    async function handleSave() {
        if (!user) {
            setError('Você precisa estar logado para salvar o anúncio.');
            return;
        }
        if (draft.photos.length === 0) {
            setError('Adicione pelo menos uma foto do produto.');
            return;
        }
        setBusy('saving');
        setError(null);
        try {
            // Ausência de internet: avisa antes de tentar o upload.
            const netState = await NetInfo.fetch();
            if (!netState.isConnected) {
                setError('Você está offline. Conecte-se à internet para salvar o anúncio.');
                setBusy(null);
                return;
            }
            // 1. Cria o documento base do anúncio.
            // Fetch seller profile and include a snapshot in the ad document so
            // arts and listings can show seller identity without extra reads.
            let sellerProfile = null;
            try {
                const { getSellerProfile } = await import('../../services/sellerService');
                sellerProfile = await getSellerProfile(user.uid);
            }
            catch (e) {
                // ignore — seller profile is optional
            }
            const adId = await createAdDraft(user.uid, {
                title,
                description,
                price: parsePriceToNumber(draft.productInfo.desiredPrice),
                priceSuggestion,
                status: 'disponivel',
                product: draft.productInfo,
                sellerProfile: sellerProfile ? {
                    displayName: sellerProfile.displayName ?? null,
                    logoUrl: sellerProfile.logoUrl ?? null,
                    whatsapp: sellerProfile.whatsapp ?? null,
                    instagram: sellerProfile.instagram ?? null,
                    city: sellerProfile.city ?? null,
                    primaryColor: sellerProfile.primaryColor ?? null,
                    tagline: sellerProfile.tagline ?? null,
                    paymentMethods: sellerProfile.paymentMethods ?? null,
                    deliveryInfo: sellerProfile.deliveryInfo ?? null,
                } : null,
            });
            // 2. Envia as fotos para o Firebase Storage (sequencial).
            // Usa a versão editada quando existir; o original nunca é tocado.
            // Upload via data URI (o Android não lê `file://` via fetch).
            const urls = [];
            const paths = [];
            for (let i = 0; i < draft.photos.length; i += 1) {
                const photo = draft.photos[i];
                const source = photo.editedUri ?? (photo.base64 ? `data:image/jpeg;base64,${photo.base64}` : photo.uri);
                if (!source) {
                    continue;
                }
                setProgress(`Enviando foto ${i + 1} de ${draft.photos.length}…`);
                const { path, url } = await uploadProductPhoto(source, user.uid, adId, i);
                urls.push(url);
                paths.push(path);
            }
            await setAdPhotos(adId, urls, paths);
            // 3. Envia a imagem da arte final e associa ao anúncio.
            const artUri = await captureArt('data-uri');
            const { url: artUrl, path: artPath } = await uploadArtImage(artUri, user.uid, adId);
            await updateAd(adId, { artUrl, artPath });
            // 4. Limpa o assistente e volta para "Meus Anúncios".
            resetDraft();
            navigation.reset({ index: 0, routes: [{ name: 'AddPhotos' }] });
            navigation.getParent()?.navigate('MyAds');
            Alert.alert('Anúncio salvo!', 'Seu anúncio foi publicado com sucesso.');
        }
        catch (err) {
            setError(err.message || 'Não foi possível salvar o anúncio. Tente novamente.');
        }
        finally {
            setBusy(null);
            setProgress('');
        }
    }

    return (<View style={styles.root}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={styles.title}>Arte final do anúncio</Text>
        <Text style={styles.subtitle}>
          A prévia é gerada localmente. Nenhuma foto sai do seu aparelho para IA.
        </Text>

        {/* Área da arte (capturada localmente para compartilhar/salvar) */}
        <View style={styles.canvasWrap}>
          <ScaledArt width={EXPORT_W} height={exportHeight} innerRef={artRef} maxWidth={window.width * 0.94} maxHeight={window.height * 0.6}>
            {({ width, height }) => (
            <ArtCanvas width={width} height={height} photo={coverPhoto} design={design} data={data}/>
            )}
          </ScaledArt>
        </View>

        <PrimaryButton title="Editar design" variant="secondary" onPress={() => navigation.navigate('Design')} style={styles.editButton}/>

        <ErrorBanner message={error}/>

        <View style={styles.actions}>
          <PrimaryButton title={copied ? 'Copiado!' : 'Copiar anúncio'} variant="secondary" onPress={handleCopy} style={styles.actionButton}/>
          <PrimaryButton title="Compartilhar imagem" variant="outline" onPress={handleShareImage} disabled={busy !== null} style={styles.actionButton}/>
        </View>

        <PrimaryButton title="Compartilhar no WhatsApp" onPress={handleShareWhatsApp} disabled={busy !== null} style={styles.whatsappButton}/>

        <PrimaryButton title="Salvar anúncio" onPress={handleSave} loading={busy === 'saving'} disabled={busy !== null && busy !== 'saving'} style={styles.saveButton}/>
      </ScrollView>

      <LoadingOverlay visible={busy !== null} message={busy === 'saving' ? progress || 'Salvando anúncio…' : 'Gerando imagem…'}/>
    </View>);
}
const styles = StyleSheet.create({
    root: {
        flex: 1,
        backgroundColor: colors.background,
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
    canvasWrap: {
        alignItems: 'center',
        marginBottom: spacing.md,
        backgroundColor: colors.border,
        borderRadius: radius.md,
        paddingVertical: spacing.md,
    },
    editButton: {
        marginBottom: spacing.md,
    },
    actions: {
        flexDirection: 'row',
        gap: spacing.sm,
        marginTop: spacing.md,
    },
    actionButton: {
        flex: 1,
    },
    whatsappButton: {
        marginTop: spacing.md,
        backgroundColor: colors.whatsapp,
    },
    saveButton: {
        marginTop: spacing.md,
    },
});
