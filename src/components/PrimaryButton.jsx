/**
 * Botão padrão do app com estados de variante e carregamento.
 */
import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, } from 'react-native';
import { colors, radius, spacing } from '../theme/colors';
/** Paleta de cores de cada variante. */
const VARIANT_STYLES = {
    primary: { background: colors.primary, text: colors.white },
    secondary: { background: colors.primaryLight, text: colors.primaryDark },
    outline: {
        background: 'transparent',
        text: colors.primary,
        border: colors.primary,
    },
    danger: { background: colors.danger, text: colors.white },
};
/**
 * Botão reutilizável. Quando `loading` é true exibe um spinner
 * e desabilita o toque, evitando ações duplicadas.
 */
export default function PrimaryButton({ title, onPress, variant = 'primary', loading = false, disabled = false, style, }) {
    const palette = VARIANT_STYLES[variant];
    const isDisabled = disabled || loading;
    return (<Pressable accessibilityRole="button" onPress={onPress} disabled={isDisabled} style={({ pressed }) => [
            styles.base,
            {
                backgroundColor: palette.background,
                borderColor: palette.border,
                borderWidth: palette.border ? 1 : 0,
                opacity: isDisabled ? 0.6 : pressed ? 0.85 : 1,
            },
            style,
        ]}>
      {loading ? (<ActivityIndicator color={palette.text}/>) : (<Text style={[styles.label, { color: palette.text }]}>{title}</Text>)}
    </Pressable>);
}
const styles = StyleSheet.create({
    base: {
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: spacing.md,
        paddingHorizontal: spacing.lg,
        borderRadius: radius.md,
        minHeight: 52,
    },
    label: {
        fontSize: 16,
        fontWeight: '700',
    },
});
