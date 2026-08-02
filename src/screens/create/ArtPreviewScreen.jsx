/**
 * Etapa 4 do assistente: arte final do anúncio + compartilhamento.
 *
 * - Seleciona o template da arte (montada LOCALMENTE com a foto real).
 * - Captura a arte com react-native-view-shot (sem subir a servidor).
 * - Copia o texto, compartilha a imagem e envia ao WhatsApp.
 * - Salva o anúncio (fotos no Storage + documento no Firestore).
 */
import React, { useRef, useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, View, } from 'react-native';
import { captureRef } from 'react-native-view-shot';
import AdArt from '../../templates/AdArt';
import { ART_TEMPLATES } from '../../templates/templates';
import PrimaryButton from '../../components/PrimaryButton';
import ChipGroup from '../../components/ChipGroup';
import LoadingOverlay from '../../components/LoadingOverlay';
import ErrorBanner from '../../components/ErrorBanner';
import { useCreateAd } from '../../context/CreateAdContext';
import { useAuth } from '../../context/AuthContext';
import { CONDITION_LABELS } from '../../types/domain';
import { buildAdText, copyAdText, shareAdImage, shareOnWhatsApp, } from '../../services/shareService';
import { createAdDraft, setAdPhotos, } from '../../services/adsService';
import { uploadProductPhoto } from '../../services/storageService';
import { parsePriceToNumber } from '../../utils/format';
import { colors, radius, spacing } from '../../theme/colors';
export default function ArtPreviewScreen({ navigation }) {
    const { draft, resetDraft } = useCreateAd();
    const { user } = useAuth();
    const [template, setTemplate] = useState('clean');
    const [busy, setBusy] = useState(null);
    const [progress, setProgress] = useState('');
    const [error, setError] = useState(null);
    const [copied, setCopied] = useState(false);
    // Referência da área da arte para captura local.
    const artRef = useRef(null);
    const generated = draft.generated;
    const title = generated?.title ?? '';
    const description = generated?.description ?? '';
    const priceSuggestion = generated?.priceSuggestion ?? '';
    /** Captura a arte final para um arquivo temporário no dispositivo. */
    async function captureArt() {
        if (!artRef.current) {
            throw new Error('Arte ainda não renderizada.');
        }
        // PNG local, nunca enviado a servidores de IA.
        return captureRef(artRef, { format: 'png', quality: 1, result: 'tmpfile' });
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
            await shareAdImage(uri, title);
        }
        catch (err) {
            setError(err.message);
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
            await shareOnWhatsApp(uri, adText());
        }
        catch (err) {
            setError(err.message);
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
            // 1. Cria o documento base do anúncio.
            const adId = await createAdDraft(user.uid, {
                title,
                description,
                price: parsePriceToNumber(draft.productInfo.desiredPrice),
                priceSuggestion,
                status: 'disponivel',
                product: draft.productInfo,
            });
            // 2. Envia as fotos para o Firebase Storage (sequencial).
            const urls = [];
            const paths = [];
            for (let i = 0; i < draft.photos.length; i += 1) {
                const photo = draft.photos[i];
                if (!photo.uri) {
                    continue;
                }
                setProgress(`Enviando foto ${i + 1} de ${draft.photos.length}…`);
                const { path, url } = await uploadProductPhoto(photo.uri, user.uid, adId, i);
                urls.push(url);
                paths.push(path);
            }
            // 3. Associa as URLs ao anúncio.
            await setAdPhotos(adId, urls, paths);
            // 4. Limpa o assistente e volta para "Meus Anúncios".
            resetDraft();
            navigation.reset({ index: 0, routes: [{ name: 'AddPhotos' }] });
            navigation.getParent()?.navigate('MyAds');
            Alert.alert('Anúncio salvo!', 'Seu anúncio foi publicado com sucesso.');
        }
        catch (err) {
            setError(err.message);
        }
        finally {
            setBusy(null);
            setProgress('');
        }
    }
    const templateOptions = ART_TEMPLATES.map(t => ({
        value: t.id,
        label: t.name,
    }));
    return (<View style={styles.root}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={styles.title}>Arte final do anúncio</Text>
        <Text style={styles.subtitle}>
          Escolha o modelo. A foto do produto é usada localmente.
        </Text>

        {/* Área da arte (capturada localmente para compartilhar) */}
        <View ref={artRef} collapsable={false} style={styles.artWrap}>
          <AdArt template={template} photoUri={draft.photos[0]?.uri ?? null} title={title} price={priceSuggestion || 'Preço sob consulta'} condition={CONDITION_LABELS[draft.productInfo.condition]} city={draft.productInfo.city}/>
        </View>

        <ChipGroup label="Modelo da arte" options={templateOptions} selected={template} onSelect={setTemplate}/>

        <ErrorBanner message={error}/>

        {/* Ações de compartilhamento */}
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
    artWrap: {
        backgroundColor: colors.white,
        borderRadius: radius.lg,
        overflow: 'hidden',
        marginBottom: spacing.lg,
        alignSelf: 'center',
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
