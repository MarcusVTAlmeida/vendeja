/**
 * Etapa 1 do assistente: seleção das fotos do produto.
 *
 * - Tira fotos com a câmera ou seleciona várias da galeria.
 * - Permite remover fotos da seleção.
 * - NENHUMA foto é enviada para IA: ficam apenas no dispositivo
 *   para a montagem local da arte final.
 */
import React, { useState } from 'react';
import { Alert, Image, Pressable, StyleSheet, Text, View, } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { launchCamera, launchImageLibrary, } from 'react-native-image-picker';
import ScreenContainer from '../../components/ScreenContainer';
import PrimaryButton from '../../components/PrimaryButton';
import { useCreateAd } from '../../context/CreateAdContext';
import { colors, radius, spacing } from '../../theme/colors';
/** Quantidade máxima de fotos por anúncio. */
const MAX_PHOTOS = 6;
/** Configuração comum das capturas (comprime a imagem no dispositivo). */
const PICKER_OPTIONS = {
    mediaType: 'photo',
    quality: 0.8,
    maxWidth: 1600,
    maxHeight: 1600,
};
export default function AddPhotosScreen({ navigation }) {
    const { draft, setPhotos } = useCreateAd();
    const [loading, setLoading] = useState(false);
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
        const valid = accepted.filter((asset) => !!asset.uri);
        setPhotos([...draft.photos, ...valid]);
    }
    /** Abre a câmera para tirar uma foto. */
    async function handleCamera() {
        setLoading(true);
        try {
            const result = await launchCamera({
                ...PICKER_OPTIONS,
                includeBase64: false,
            });
            if (!result.didCancel && result.assets) {
                addAssets(result.assets);
            }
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
                includeBase64: false,
            });
            if (!result.didCancel && result.assets) {
                addAssets(result.assets);
            }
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
    return (<ScreenContainer>
      <Text style={styles.title}>Fotos do produto</Text>
      <Text style={styles.subtitle}>
        Tire fotos ou selecione da galeria. Elas ficam no seu dispositivo.
      </Text>

      {/* Grade de fotos selecionadas */}
      <View style={styles.grid}>
        {draft.photos.map((photo, index) => (<View key={`${photo.uri}-${index}`} style={styles.photoBox}>
            <Image source={{ uri: photo.uri }} style={styles.photo}/>
            <Pressable style={styles.removeBtn} onPress={() => removePhoto(index)} accessibilityLabel="Remover foto">
              <Icon name="close" size={18} color={colors.white}/>
            </Pressable>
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
    removeBtn: {
        position: 'absolute',
        top: 4,
        right: 4,
        backgroundColor: colors.overlay,
        borderRadius: radius.full,
        padding: 2,
    },
    mainBadge: {
        position: 'absolute',
        bottom: 4,
        left: 4,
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
});
