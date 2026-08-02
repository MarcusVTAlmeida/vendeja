/**
 * Estado vazio com ícone, título e descrição.
 * Usado em listas sem conteúdo e em telas de feedback.
 */
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { colors, spacing } from '../theme/colors';
export default function EmptyState({ icon = 'inbox', title, subtitle, }) {
    return (<View style={styles.container}>
      <Icon name={icon} size={56} color={colors.border}/>
      <Text style={styles.title}>{title}</Text>
      {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
    </View>);
}
const styles = StyleSheet.create({
    container: {
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: spacing.xl,
        paddingHorizontal: spacing.lg,
    },
    title: {
        fontSize: 16,
        fontWeight: '700',
        color: colors.text,
        marginTop: spacing.md,
        textAlign: 'center',
    },
    subtitle: {
        fontSize: 14,
        color: colors.textMuted,
        marginTop: spacing.xs,
        textAlign: 'center',
        lineHeight: 20,
    },
});
