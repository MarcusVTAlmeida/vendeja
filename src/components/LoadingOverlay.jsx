/**
 * Sobreposição de carregamento que cobre a tela inteira.
 * Usada durante uploads, chamadas à IA e autenticação.
 */
import React from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { colors, spacing } from '../theme/colors';
export default function LoadingOverlay({ visible, message, }) {
    if (!visible) {
        return null;
    }
    return (<View style={styles.overlay}>
      <View style={styles.card}>
        <ActivityIndicator size="large" color={colors.primary}/>
        {message ? <Text style={styles.message}>{message}</Text> : null}
      </View>
    </View>);
}
const styles = StyleSheet.create({
    overlay: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: colors.overlay,
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 10,
    },
    card: {
        backgroundColor: colors.surface,
        paddingVertical: spacing.lg,
        paddingHorizontal: spacing.xl,
        borderRadius: 12,
        alignItems: 'center',
    },
    message: {
        marginTop: spacing.md,
        fontSize: 14,
        color: colors.text,
        textAlign: 'center',
    },
});
