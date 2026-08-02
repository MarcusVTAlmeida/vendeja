/**
 * Campo de texto padrão com rótulo, erro e estilo consistente.
 */
import React from 'react';
import { StyleSheet, Text, TextInput, View, } from 'react-native';
import { colors, radius, spacing } from '../theme/colors';
/**
 * Input com rótulo. Exibe mensagem de erro em vermelho abaixo do campo
 * quando a validação falha.
 */
export default function FormInput({ label, error, multiline = false, style, ...rest }) {
    return (<View style={styles.container}>
      <Text style={styles.label}>{label}</Text>
      <TextInput style={[
            styles.input,
            multiline && styles.multiline,
            error ? styles.inputError : null,
            style,
        ]} placeholderTextColor={colors.placeholder} multiline={multiline} {...rest}/>
      {error ? <Text style={styles.errorText}>{error}</Text> : null}
    </View>);
}
const styles = StyleSheet.create({
    container: {
        marginBottom: spacing.md,
    },
    label: {
        fontSize: 14,
        fontWeight: '600',
        color: colors.text,
        marginBottom: spacing.xs,
    },
    input: {
        borderWidth: 1,
        borderColor: colors.border,
        borderRadius: radius.md,
        paddingHorizontal: spacing.md,
        paddingVertical: spacing.sm,
        fontSize: 16,
        color: colors.text,
        backgroundColor: colors.surface,
        minHeight: 48,
    },
    multiline: {
        minHeight: 96,
        textAlignVertical: 'top',
        paddingTop: spacing.sm,
    },
    inputError: {
        borderColor: colors.danger,
    },
    errorText: {
        marginTop: spacing.xs,
        fontSize: 12,
        color: colors.danger,
    },
});
