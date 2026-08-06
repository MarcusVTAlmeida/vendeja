/**
 * Etapa 1 do assistente: seleção das fotos do produto.
 *
 * - Tira fotos com a câmera ou seleciona várias da galeria.
 * - Permite definir a capa, reordenar, remover e editar cada foto
 *   (o editor é 100% local; a foto original nunca é alterada).
 * - Trata permissão negada e imagens muito grandes.
 * - NENHUMA foto é enviada para IA: ficam apenas no dispositivo.
 */
import React, { useState } from 'react';
import { Alert, Image, Pressable, StyleSheet, Text, View, } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { launchCamera, launchImageLibrary, } from 'react-native-image-picker';
import ScreenContainer from '../../components/ScreenContainer';
import PrimaryButton from '../../components/PrimaryButton';
import { normalizePhotoAsset, useCreateAd, } from '../../context/CreateAdContext';
import { colors, radius, spacing } from '../../theme/colors';
import QualityScore from '../../components/QualityScore';
import { computeQualityScore, getPhotoGuideForCategory } from '../../utils/qualityScore';
/** Quantidade máxima de fotos por anúncio. */
const MAX_PHOTOS = 6;
/** Configuração comum das capturas (comprime a imagem no dispositivo). */
const PICKER_OPTIONS = {
    mediaType: 'photo',
    quality: 0.8,
    maxWidth: 1600,
    maxHeight: 1600,
    // Base64 já redimensionado/comprimido: usado pela Skia e nos uploads
    // (o Android não lê `file://` via Skia nem via fetch).
    includeBase64: true,
};
/** Mensagens amigáveis para os códigos de erro do image picker. */
const PICKER_ERROR_MESSAGES = {
    permission: 'O acesso a fotos/câmera foi negado. Habilite a permissão nas configurações do dispositivo para continuar.',
    camera_unavailable: 'A câmera não está disponível neste aparelho.',
    library_unavailable: 'A galeria não está disponível neste aparelho.',
};
export default function AddPhotosScreen({ navigation }) {
    const { draft, setPhotos, restored, resetDraft } = useCreateAd();
    const [loading, setLoading] = useState(false);
      const analysis = computeQualityScore(draft || {});
      const { photoIssues = [], category } = analysis || {};
      const photoGuide = getPhotoGuideForCategory(category);
    /** Adiciona novas fotos respeitando o limite máximo. */
    function addAssets(newAssets) {
        const remaining = MAX_PHOTOS - draft.photos.length;
        const accepted = newAssets.slice(0, remaining);
        if (remaining <= 0) {
            Alert.alert('Limite atingido', `Você pode escolher até ${MAX_PHOTOS} fotos.`);
            return;
        }
        if (newAssets.length > remaining) {
            Alert.alert('Atenção', `Você escolheu mais fotos do que o limite. Selecionamos as ${remaining} primeiras.`);
        }
        // Mantém apenas assets com URI válida.
        const valid = accepted
            .filter(asset => !!asset.uri)
            .map(normalizePhotoAsset);
        setPhotos([...draft.photos, ...valid]);
    }
    /** Trata o resultado do picker (erros de permissão/câmera/galeria). */
    function handlePickerResult(result) {
        if (result.didCancel) {
            return;
        }
        if (result.errorCode || result.errorMessage) {
            const friendly = PICKER_ERROR_MESSAGES[result.errorCode];
            Alert.alert('Não foi possível', friendly ?? 'Ocorreu um erro ao acessar suas fotos.');
            return;
        }
        if (result.assets && result.assets.length > 0) {
            addAssets(result.assets);
        }
    }
    /** Abre a câmera para tirar uma foto. */
    async function handleCamera() {
        setLoading(true);
        try {
            const result = await launchCamera(PICKER_OPTIONS);
            handlePickerResult(result);
        }
        catch {
            Alert.alert('Erro', 'Não foi possível acessar a câmera.');
        }
        finally {
            setLoading(false);
        }
    }
    /** Abre a galeria para selecionar várias fotos. */
    async function handleGallery() {
        setLoading(true);
        try {
            const result = await launchImageLibrary({
                ...PICKER_OPTIONS,
                selectionLimit: MAX_PHOTOS - draft.photos.length,
            });
            handlePickerResult(result);
        }
        catch {
            Alert.alert('Erro', 'Não foi possível acessar a galeria.');
        }
        finally {
            setLoading(false);
        }
    }
    /** Remove uma foto da seleção pelo índice. */
    function removePhoto(index) {
        const next = draft.photos.filter((_, i) => i !== index);
        setPhotos(next);
    }
    /** Define uma foto como capa (primeira posição). */
    function setCover(index) {
        if (index === 0) {
            return;
        }
        const next = [...draft.photos];
        const [photo] = next.splice(index, 1);
        next.unshift(photo);
        setPhotos(next);
    }
    /** Move uma foto para a esquerda ou direita na ordem. */
    function movePhoto(index, direction) {
        const target = index + direction;
        if (target < 0 || target >= draft.photos.length) {
            return;
        }
        const next = [...draft.photos];
        const [photo] = next.splice(index, 1);
        next.splice(target, 0, photo);
        setPhotos(next);
    }
    /** Abre o editor local da foto (não destrutivo). */
    function editPhoto(index) {
        navigation.navigate('PhotoEditor', { index });
    }
    return (<ScreenContainer>
      <Text style={styles.title}>Fotos do produto</Text>
      <Text style={styles.subtitle}>
        Tire fotos ou selecione da galeria. Elas ficam no seu dispositivo.
      </Text>

      {restored ? (<View style={styles.restoredBox}>
          <Text style={styles.restoredText}>Rascunho restaurado deste aparelho.</Text>
          <Pressable onPress={() => {
              Alert.alert('Descartar rascunho', 'Tem certeza que deseja apagar este rascunho e começar do zero?', [
                  { text: 'Cancelar', style: 'cancel' },
                  { text: 'Descartar', style: 'destructive', onPress: resetDraft },
              ]);
          }}>
              <Text style={styles.restoredAction}>Descartar</Text>
          </Pressable>
      </View>) : null}

      {/* Quality score e dicas rápidas */}
      <QualityScore draft={draft} />

      <View style={styles.tipsBox}>
        <Text style={styles.tipTitle}>Dicas para boas fotos</Text>
        <Text style={styles.tip}>• Use um local bem iluminado.</Text>
        <Text style={styles.tip}>• Mostre o produto inteiro e detalhes importantes.</Text>
        <Text style={styles.tip}>• Evite reflexos e fundo poluído.</Text>
        <Text style={styles.tip}>• Fotografe acessórios e defeitos com clareza.</Text>
      </View>

      {/* Sugestões específicas por categoria */}
      <View style={styles.tipsBox}>
        <Text style={styles.tipTitle}>Sugestões para {category === 'generic' ? 'produto' : category}</Text>
        {photoGuide.map((g, i) => (<Text key={`${g}-${i}`} style={styles.tip}>• {g}</Text>))}
      </View>

      {/* Grade de fotos selecionadas */}
      <View style={styles.grid}>
        {draft.photos.map((photo, index) => (<View key={`${photo.uri}-${index}`} style={styles.photoBox}>
            <Image source={{ uri: photo.editedUri ?? photo.uri }} style={styles.photo}/>
            {photo.edits ? (<View style={styles.editedBadge}>
                <Icon name="auto-fix-high" size={12} color={colors.white}/>
              </View>) : null}

            {/* Badge de problema na foto (se houver) */}
            {photoIssues[index] && photoIssues[index].length > 0 ? (<Pressable style={styles.issueBadge} onPress={() => {
                const messages = photoIssues[index].join('\n');
                Alert.alert('Problemas na foto', messages);
              }} accessibilityLabel={`Problemas na foto ${index + 1}`}>
                <Icon name="error" size={18} color={colors.white}/>
              </Pressable>) : null}

            <View style={styles.topRow}>
              <Pressable style={styles.iconBtn} onPress={() => setCover(index)} accessibilityLabel="Tornar capa">
                <Icon name={index === 0 ? 'star' : 'star-border'} size={18} color={index === 0 ? colors.warning : colors.white}/>
              </Pressable>
              <Pressable style={styles.iconBtn} onPress={() => removePhoto(index)} accessibilityLabel="Remover foto">
                <Icon name="close" size={18} color={colors.white}/>
              </Pressable>
            </View>
            <Pressable style={styles.editBtn} onPress={() => editPhoto(index)} accessibilityLabel="Editar foto">
              <Icon name="auto-fix-high" size={16} color={colors.white}/>
            </Pressable>
            <View style={styles.bottomRow}>
              <Pressable style={[styles.arrowBtn, index === 0 && styles.arrowBtnDisabled]} onPress={() => movePhoto(index, -1)} disabled={index === 0} accessibilityLabel="Mover para trás">
                <Icon name="chevron-left" size={18} color={colors.white}/>
              </Pressable>
              <Pressable style={[styles.arrowBtn, index === draft.photos.length - 1 && styles.arrowBtnDisabled]} onPress={() => movePhoto(index, 1)} disabled={index === draft.photos.length - 1} accessibilityLabel="Mover para frente">
                <Icon name="chevron-right" size={18} color={colors.white}/>
              </Pressable>
            </View>
            {index === 0 && (<View style={styles.mainBadge}>
                <Text style={styles.mainBadgeText}>Capa</Text>
              </View>)}
          </View>))}
      </View>

      <View style={styles.actions}>
        <PrimaryButton title="Tirar foto" variant="secondary" onPress={handleCamera} loading={loading} style={styles.actionButton}/>
        <PrimaryButton title="Galeria" variant="outline" onPress={handleGallery} disabled={draft.photos.length >= MAX_PHOTOS} style={styles.actionButton}/>
      </View>

      <Text style={styles.counter}>
        {draft.photos.length}/{MAX_PHOTOS} fotos
      </Text>

      <PrimaryButton title="Continuar" onPress={() => navigation.navigate('ProductInfo')} disabled={draft.photos.length === 0} style={styles.nextButton}/>
    </ScreenContainer>);
}
const styles = StyleSheet.create({
    title: {
        fontSize: 24,
        fontWeight: '800',
        color: colors.text,
    },
    subtitle: {
        fontSize: 14,
        color: colors.textMuted,
        marginTop: spacing.xs,
        marginBottom: spacing.lg,
    },
    grid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: spacing.sm,
        marginBottom: spacing.lg,
    },
    photoBox: {
        width: '31%',
        aspectRatio: 1,
        borderRadius: radius.sm,
        overflow: 'hidden',
        backgroundColor: colors.border,
    },
    photo: {
        width: '100%',
        height: '100%',
        resizeMode: 'cover',
    },
    topRow: {
        position: 'absolute',
        top: 4,
        right: 4,
        left: 4,
        flexDirection: 'row',
        justifyContent: 'space-between',
    },
    bottomRow: {
        position: 'absolute',
        bottom: 4,
        left: 4,
        right: 4,
        flexDirection: 'row',
        justifyContent: 'space-between',
    },
    iconBtn: {
        backgroundColor: colors.overlay,
        borderRadius: radius.full,
        padding: 2,
    },
    arrowBtn: {
        backgroundColor: colors.overlay,
        borderRadius: radius.full,
        padding: 2,
    },
    arrowBtnDisabled: {
        opacity: 0.3,
    },
    editBtn: {
        position: 'absolute',
        top: '50%',
        left: '50%',
        marginTop: -14,
        marginLeft: -14,
        width: 28,
        height: 28,
        borderRadius: radius.full,
        backgroundColor: colors.overlay,
        alignItems: 'center',
        justifyContent: 'center',
    },
    editedBadge: {
        position: 'absolute',
        top: 4,
        left: 4,
        backgroundColor: colors.primary,
        borderRadius: radius.full,
        padding: 3,
    },
    issueBadge: {
        position: 'absolute',
        top: 4,
        left: 4,
        backgroundColor: colors.warning,
        borderRadius: radius.full,
        padding: 4,
        alignItems: 'center',
        justifyContent: 'center',
    },
    mainBadge: {
        position: 'absolute',
        bottom: 30,
        alignSelf: 'center',
        backgroundColor: colors.primary,
        paddingHorizontal: spacing.sm,
        paddingVertical: 2,
        borderRadius: radius.full,
    },
    mainBadgeText: {
        color: colors.white,
        fontSize: 10,
        fontWeight: '700',
    },
    actions: {
        flexDirection: 'row',
        gap: spacing.sm,
    },
    actionButton: {
        flex: 1,
    },
    counter: {
        fontSize: 12,
        color: colors.textMuted,
        marginTop: spacing.sm,
    },
    nextButton: {
        marginTop: spacing.lg,
    },
    tipsBox: {
        backgroundColor: colors.surface,
        borderRadius: radius.md,
        borderWidth: 1,
        borderColor: colors.border,
        padding: spacing.sm,
        marginBottom: spacing.md,
    },
    restoredBox: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        backgroundColor: colors.primaryLight,
        borderRadius: radius.md,
        borderWidth: 1,
        borderColor: colors.primary,
        padding: spacing.sm,
        marginBottom: spacing.md,
    },
    restoredText: {
        flex: 1,
        fontSize: 13,
        color: colors.primaryDark,
        fontWeight: '600',
    },
    restoredAction: {
        fontSize: 13,
        fontWeight: '700',
        color: colors.danger,
        marginLeft: spacing.sm,
    },
    tipTitle: {
        fontSize: 13,
        fontWeight: '700',
        color: colors.text,
        marginBottom: spacing.xs,
    },
    tip: {
        fontSize: 13,
        color: colors.textMuted,
        marginTop: 2,
    },
});
