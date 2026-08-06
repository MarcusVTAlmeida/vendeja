/**
 * Tela "Meus Anúncios": lista em tempo real dos anúncios do usuário.
 * Inclui filtro por data (mais recentes / mais antigos).
 */
import React, { useEffect, useMemo, useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import AdCard from '../../components/AdCard';
import ChipGroup from '../../components/ChipGroup';
import EmptyState from '../../components/EmptyState';
import LoadingOverlay from '../../components/LoadingOverlay';
import ErrorBanner from '../../components/ErrorBanner';
import PrimaryButton from '../../components/PrimaryButton';
import { subscribeToMyAds } from '../../services/adsService';
import { useAuth } from '../../context/AuthContext';
import { colors, spacing } from '../../theme/colors';
const ORDER_OPTIONS = [
    { value: 'recentes', label: 'Mais recentes' },
    { value: 'antigos', label: 'Mais antigos' },
];
export default function MyAdsScreen({ navigation }) {
    const { user } = useAuth();
    const [ads, setAds] = useState([]);
    const [order, setOrder] = useState('recentes');
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    useEffect(() => {
        if (!user) {
            return;
        }
        // Assinatura em tempo real da coleção de anúncios do usuário.
        const unsubscribe = subscribeToMyAds(user.uid, nextAds => {
            setAds(nextAds);
            setError(null);
            setLoading(false);
        }, _err => {
            setError('Não foi possível carregar seus anúncios.');
            setLoading(false);
        });
        return unsubscribe;
    }, [user]);
    // Aplica o filtro de ordenação por data.
    const sortedAds = useMemo(() => {
        if (order === 'recentes') {
            return ads;
        }
        return [...ads].reverse();
    }, [ads, order]);
    return (<View style={styles.root}>
      <ChipGroup label="Ordenar por" options={ORDER_OPTIONS} selected={order} onSelect={setOrder}/>

      <ErrorBanner message={error}/>

        <View style={{ marginBottom: spacing.sm, flexDirection: 'row', gap: spacing.sm }}>
          <PrimaryButton title="Compartilhar em lote" onPress={() => navigation.navigate('BatchShare')} style={{ flex: 1 }} />
          <PrimaryButton title="Catálogo" variant="secondary" onPress={() => navigation.navigate('Catalog')} style={{ flex: 1 }} />
        </View>

        <FlatList data={sortedAds} keyExtractor={ad => ad.id} renderItem={({ item }) => (<AdCard ad={item} onPress={() => navigation.navigate('AdDetail', { adId: item.id })}/>)} contentContainerStyle={styles.listContent} ListEmptyComponent={loading ? (<EmptyState icon="hourglass-empty" title="Carregando seus anúncios…"/>) : (<EmptyState icon="sell" title="Nenhum anúncio ainda" subtitle="Toque na aba Criar para anunciar seu primeiro produto."/>)}/>

        <LoadingOverlay visible={loading}/>
      </View>);
}
const styles = StyleSheet.create({
    root: {
        flex: 1,
        backgroundColor: colors.background,
        paddingHorizontal: spacing.lg,
        paddingTop: spacing.md,
    },
    listContent: {
        flexGrow: 1,
        paddingTop: spacing.sm,
        paddingBottom: spacing.xl,
    },
});
