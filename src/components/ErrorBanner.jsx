/**
 * Banner de erro reutilizável para feedback visual de falhas.
 */
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors, radius, spacing } from '../theme/colors';
export default function ErrorBanner({ message }) {
    if (!message) {
        return null;
    }
    return (<View style={styles.container}>
      <Text style={styles.text}>{message}</Text>
    </View>);
}
const styles = StyleSheet.create({
    container: {
        backgroundColor: colors.dangerLight,
        borderWidth: 1,
        borderColor: colors.danger,
        borderRadius: radius.md,
        padding: spacing.md,
        marginBottom: spacing.md,
    },
    text: {
        color: colors.danger,
        fontSize: 14,
        lineHeight: 20,
    },
});
