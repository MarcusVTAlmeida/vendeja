/**
 * Faixa fina exibida quando o dispositivo está sem internet.
 * Aparece como sobreposição no topo do app (respeitando a safe area).
 * Retorna `null` quando online, então não desloca o layout.
 */
import React, { useEffect, useState } from 'react';
import { StyleSheet, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import NetInfo from '@react-native-community/netinfo';
import { colors, spacing } from '../theme/colors';

export default function OfflineBanner() {
    const [offline, setOffline] = useState(false);

    useEffect(() => {
        let mounted = true;
        const update = state => {
            if (mounted) setOffline(state.isConnected === false);
        };
        NetInfo.addEventListener(update);
        NetInfo.fetch().then(update);
        return () => {
            mounted = false;
        };
    }, []);

    if (!offline) {
        return null;
    }
    return (
        <SafeAreaView edges={['top']} style={styles.safeArea}>
            <Text style={styles.text}>Você está offline. Seu rascunho fica salvo neste aparelho.</Text>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    safeArea: {
        backgroundColor: colors.warning,
    },
    text: {
        color: colors.white,
        fontSize: 13,
        fontWeight: '700',
        textAlign: 'center',
        paddingVertical: spacing.sm,
        paddingHorizontal: spacing.md,
    },
});
