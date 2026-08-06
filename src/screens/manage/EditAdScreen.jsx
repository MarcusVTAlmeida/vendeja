/**
 * Edição de um anúncio existente.
 * Permite alterar textos, preço, status e adicionar/remover fotos.
 * Novas fotos são enviadas ao Storage; removidas são apagadas do bucket.
 */
import React, { useEffect, useState } from 'react';
import { Alert, Image, Pressable, ScrollView, StyleSheet, Text, View, } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { launchCamera, launchImageLibrary, } from 'react-native-image-picker';
import FormInput from '../../components/FormInput';
import PrimaryButton from '../../components/PrimaryButton';
import ChipGroup from '../../components/ChipGroup';
import LoadingOverlay from '../../components/LoadingOverlay';
import ErrorBanner from '../../components/ErrorBanner';
import { getAdById, setAdPhotos, updateAd, updateAdWithPriceHistory, } from '../../services/adsService';
import { deletePhotosByPaths, uploadProductPhoto, } from '../../services/storageService';
import { useAuth } from '../../context/AuthContext';
import { CONDITION_LABELS, CONDITION_OPTIONS, STATUS_LABELS, STATUS_OPTIONS, } from '../../types/domain';
import { parsePriceToNumber } from '../../utils/format';
import { colors, radius, spacing } from '../../theme/colors';
const MAX_PHOTOS = 6;
export default function EditAdScreen({ navigation, route }) {
    const { adId } = route.params;
    const { user } = useAuth();
    const [ad, setAd] = useState(null);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [title, setTitle] = useState('');
    const [description, setDescription] = useState('');
    const [price, setPrice] = useState('');
    const [priceSuggestion, setPriceSuggestion] = useState('');
    const [status, setStatus] = useState('disponivel');
    const [priceInitial, setPriceInitial] = useState('');
    const [priceFinal, setPriceFinal] = useState('');
    const [soldAt, setSoldAt] = useState('');
    const [saleNotes, setSaleNotes] = useState('');
    const [saleChannel, setSaleChannel] = useState('');
    const [name, setName] = useState('');
    const [condition, setCondition] = useState('usado_bom');
    const [usageTime, setUsageTime] = useState('');
    const [city, setCity] = useState('');
    const [accessories, setAccessories] = useState('');
    const [defects, setDefects] = useState('');
    const [existingPhotos, setExistingPhotos] = useState([]);
    const [newPhotos, setNewPhotos] = useState([]);
    const [removedPaths, setRemovedPaths] = useState([]);
    const [error, setError] = useState(null);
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
            setAd(found);
            setTitle(found.title);
            setDescription(found.description);
            setPrice(found.price != null ? String(found.price) : '');
            setPriceSuggestion(found.priceSuggestion);
            setStatus(found.status);
            setName(found.product.name);
            setCondition(found.product.condition);
            setUsageTime(found.product.usageTime);
            setCity(found.product.city);
            setAccessories(found.product.accessories);
            setDefects(found.product.defects);
            setExistingPhotos(found.photos.map((url, index) => ({
                url,
                path: found.photoPaths[index] ?? '',
            })));
            // sale fields
            setPriceInitial(found.priceInitial != null ? String(found.priceInitial) : '');
            setPriceFinal(found.priceFinal != null ? String(found.priceFinal) : '');
            setSoldAt(found.soldAt ? String(found.soldAt) : '');
            setSaleNotes(found.saleNotes || '');
            setSaleChannel(found.saleChannel || '');
        }
        catch {
            setError('Não foi possível carregar o anúncio.');
        }
        finally {
            setLoading(false);
        }
    }
    /** Adiciona novas fotos locais respeitando o limite total. */
    function addAssets(assets) {
        const total = existingPhotos.length + newPhotos.length;
        const remaining = MAX_PHOTOS - total;
        const valid = assets
            .filter((asset) => !!asset.uri)
            .slice(0, Math.max(0, remaining));
        if (remaining <= 0) {
            Alert.alert('Limite atingido', `Máximo de ${MAX_PHOTOS} fotos.`);
            return;
        }
        if (assets.length > remaining) {
            Alert.alert('Atenção', 'O limite de fotos foi alcançado.');
        }
        setNewPhotos(prev => [...prev, ...valid]);
    }
    async function handleCamera() {
        const result = await launchCamera({
            mediaType: 'photo',
            quality: 0.8,
            maxWidth: 1600,
            maxHeight: 1600,
        });
        if (!result.didCancel && result.assets) {
            addAssets(result.assets);
        }
    }
    async function handleGallery() {
        const total = existingPhotos.length + newPhotos.length;
        const result = await launchImageLibrary({
            mediaType: 'photo',
            quality: 0.8,
            maxWidth: 1600,
            maxHeight: 1600,
            selectionLimit: Math.max(0, MAX_PHOTOS - total),
        });
        if (!result.didCancel && result.assets) {
            addAssets(result.assets);
        }
    }
    /** Remove uma foto (remota ou nova) pelo índice combinado. */
    function removePhoto(index) {
        if (index < existingPhotos.length) {
            const removed = existingPhotos[index];
            setExistingPhotos(prev => prev.filter((_, i) => i !== index));
            if (removed.path) {
                setRemovedPaths(prev => [...prev, removed.path]);
            }
        }
        else {
            const newIndex = index - existingPhotos.length;
            setNewPhotos(prev => prev.filter((_, i) => i !== newIndex));
        }
    }
    /** Monta o histórico de preços previsto, incluindo a queda ainda não salva. */
    function buildPreviewHistory() {
        const base = Array.isArray(ad.priceHistory) ? ad.priceHistory : [];
        const newPrice = parsePriceToNumber(price);
        const prevPrice = ad.price == null ? null : Number(ad.price);
        if (prevPrice != null && newPrice != null && prevPrice !== newPrice) {
            return [...base, { oldPrice: prevPrice, newPrice, changedAt: Date.now() }];
        }
        return base;
    }

    /** Abre a regeração da arte com os dados editados (ainda não salvos). */
    function handleRegenerateArt() {
        if (!ad) {
            return;
        }
        navigation.navigate('ArtRegen', {
            adId: ad.id,
            preview: {
                title: title.trim(),
                price: parsePriceToNumber(price),
                priceSuggestion: priceSuggestion.trim(),
                product: {
                    name: name.trim(),
                    condition,
                    usageTime: usageTime.trim(),
                    city: city.trim(),
                    desiredPrice: price.trim(),
                    accessories: accessories.trim(),
                    defects: defects.trim(),
                },
                priceHistory: buildPreviewHistory(),
            },
        });
    }

    /** Salva as edições: textos + novas fotos + exclusões. */
    async function handleSave() {
        if (!user || !ad) {
            return;
        }
        if (!title.trim() || !name.trim()) {
            setError('Título e nome do produto são obrigatórios.');
            return;
        }
        if (existingPhotos.length + newPhotos.length === 0) {
            setError('O anúncio precisa de pelo menos uma foto.');
            return;
        }
        setSaving(true);
        setError(null);
        try {
            // 1. Envia as novas fotos (índice continua após as existentes).
            const newUploads = [];
            for (let i = 0; i < newPhotos.length; i += 1) {
                const photo = newPhotos[i];
                if (!photo.uri) {
                    continue;
                }
                const upload = await uploadProductPhoto(photo.uri, user.uid, ad.id, existingPhotos.length + i);
                newUploads.push(upload);
            }
            const finalUrls = [
                ...existingPhotos.map(p => p.url),
                ...newUploads.map(u => u.url),
            ];
            const finalPaths = [
                ...existingPhotos.map(p => p.path),
                ...newUploads.map(u => u.path),
            ];
            // 2. Atualiza os dados no Firestore.
            const patch = {
                title: title.trim(),
                description: description.trim(),
                price: parsePriceToNumber(price),
                priceSuggestion: priceSuggestion.trim(),
                status,
                priceInitial: parsePriceToNumber(priceInitial),
                priceFinal: parsePriceToNumber(priceFinal),
                soldAt: soldAt ? Number(soldAt) : null,
                saleNotes: saleNotes || null,
                saleChannel: saleChannel || null,
                product: {
                    name: name.trim(),
                    condition,
                    usageTime: usageTime.trim(),
                    city: city.trim(),
                    desiredPrice: price.trim(),
                    accessories: accessories.trim(),
                    defects: defects.trim(),
                },
            };
            const prevPrice = ad.price == null ? null : Number(ad.price);
            const newPriceVal = parsePriceToNumber(price);
            if (prevPrice !== newPriceVal) {
                await updateAdWithPriceHistory(ad.id, patch, prevPrice, newPriceVal);
            }
            else {
                await updateAd(ad.id, patch);
            }
            // 3. Atualiza as fotos e apaga as removidas do Storage.
            await setAdPhotos(ad.id, finalUrls, finalPaths);
            if (removedPaths.length > 0) {
                await deletePhotosByPaths(removedPaths);
            }
            navigation.goBack();
        }
        catch (err) {
            setError(err.message);
        }
        finally {
            setSaving(false);
        }
    }
    if (loading) {
        return <LoadingOverlay visible message="Carregando…"/>;
    }
    const conditionOptions = CONDITION_OPTIONS.map(value => ({
        value,
        label: CONDITION_LABELS[value],
    }));
    const statusOptions = STATUS_OPTIONS.map(value => ({
        value,
        label: STATUS_LABELS[value],
    }));
    return (<View style={styles.root}>
      <ScrollView contentContainerStyle={styles.content}>
        <ErrorBanner message={error}/>

        <Text style={styles.section}>Fotos</Text>
        <View style={styles.grid}>
          {[...existingPhotos, ...newPhotos].map((photo, index) => (<View key={`${'url' in photo ? photo.url : photo.uri}-${index}`} style={styles.photoBox}>
              <Image source={{ uri: 'url' in photo ? photo.url : photo.uri }} style={styles.photo}/>
              <Pressable style={styles.removeBtn} onPress={() => removePhoto(index)} accessibilityLabel="Remover foto">
                <Icon name="close" size={16} color={colors.white}/>
              </Pressable>
            </View>))}
        </View>
        <View style={styles.photoActions}>
          <PrimaryButton title="Tirar foto" variant="secondary" onPress={handleCamera} style={styles.flex}/>
          <PrimaryButton title="Galeria" variant="outline" onPress={handleGallery} style={styles.flex}/>
        </View>

        <Text style={styles.section}>Anúncio</Text>
        <FormInput label="Título" value={title} onChangeText={setTitle}/>
        <FormInput label="Descrição" value={description} onChangeText={setDescription} multiline/>
        <FormInput label="Preço (R$)" value={price} onChangeText={setPrice} placeholder="Ex: 3500" keyboardType="numeric"/>
        <FormInput label="Sugestão de preço (IA)" value={priceSuggestion} onChangeText={setPriceSuggestion}/>
 
        <ChipGroup label="Status" options={statusOptions} selected={status} onSelect={setStatus}/>

        {/* Campos opcionais do ciclo de venda */}
        <Text style={styles.section}>Ciclo de venda (opcional)</Text>
        <FormInput label="Preço inicial" value={priceInitial} onChangeText={setPriceInitial} placeholder="Ex: 2000" keyboardType="numeric" />
        {status === 'vendido' && (
          <>
            <FormInput label="Preço final" value={priceFinal} onChangeText={setPriceFinal} placeholder="Ex: 1800" keyboardType="numeric" />
            <FormInput label="Data da venda (epoch ms)" value={soldAt} onChangeText={setSoldAt} placeholder="Ex: 1660000000000" keyboardType="numeric" />
            <FormInput label="Canal da venda" value={saleChannel} onChangeText={setSaleChannel} placeholder="Ex: WhatsApp / Loja" />
            <FormInput label="Observações" value={saleNotes} onChangeText={setSaleNotes} multiline />
          </>
        )}

        <Text style={styles.section}>Produto</Text>
        <FormInput label="Nome / Modelo" value={name} onChangeText={setName}/>
        <ChipGroup label="Estado de conservação" options={conditionOptions} selected={condition} onSelect={setCondition}/>
        <FormInput label="Tempo de uso" value={usageTime} onChangeText={setUsageTime}/>
        <FormInput label="Cidade / Região" value={city} onChangeText={setCity}/>
        <FormInput label="Acessórios" value={accessories} onChangeText={setAccessories} multiline/>
        <FormInput label="Defeitos" value={defects} onChangeText={setDefects} multiline/>

        <Text style={styles.section}>Arte final</Text>
        <Text style={styles.artHint}>
          A arte usa o nome e o contato do seu perfil automaticamente. Uma promoção "De R$ X por R$ Y" aparece só quando há queda real de preço no histórico.
        </Text>
        <PrimaryButton title="Regerar arte" variant="secondary" onPress={handleRegenerateArt} style={styles.artButton}/>

        <PrimaryButton title="Salvar alterações" onPress={handleSave} loading={saving} style={styles.save}/>
      </ScrollView>

      <LoadingOverlay visible={saving} message="Salvando…"/>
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
    section: {
        fontSize: 16,
        fontWeight: '700',
        color: colors.text,
        marginTop: spacing.md,
        marginBottom: spacing.sm,
    },
    grid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: spacing.sm,
        marginBottom: spacing.sm,
    },
    photoBox: {
        width: '30%',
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
    photoActions: {
        flexDirection: 'row',
        gap: spacing.sm,
        marginBottom: spacing.sm,
    },
    flex: {
        flex: 1,
    },
    artHint: {
        fontSize: 13,
        color: colors.textMuted,
        marginBottom: spacing.sm,
    },
    artButton: {
        marginBottom: spacing.md,
    },
    save: {
        marginTop: spacing.lg,
    },
});
