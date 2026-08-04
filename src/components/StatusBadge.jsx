/**
 * Etiqueta colorida que representa o status de um anúncio.
 */
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { STATUS_LABELS, } from '../types/domain';
import { colors, radius, spacing } from '../theme/colors';
/** Cores de fundo e texto de cada status. */
const STATUS_COLORS = {
    rascunho: { bg: colors.border, fg: colors.textMuted },
    disponivel: { bg: colors.primaryLight, fg: colors.primaryDark },
    em_negociacao: { bg: '#EFF6FF', fg: '#1E40AF' },
    reservado: { bg: '#FEF3C7', fg: colors.warning },
    vendido: { bg: colors.dangerLight, fg: colors.danger },
    arquivado: { bg: colors.surface, fg: colors.textMuted },
};
export default function StatusBadge({ status }) {
    const palette = STATUS_COLORS[status] || { bg: colors.border, fg: colors.text };
    return (<View style={[styles.badge, { backgroundColor: palette.bg }]}>
      <Text style={[styles.text, { color: palette.fg }]}>
        {STATUS_LABELS[status]}
      </Text>
    </View>);
}
const styles = StyleSheet.create({
    badge: {
        paddingHorizontal: spacing.sm,
        paddingVertical: spacing.xs / 2,
        borderRadius: radius.full,
        alignSelf: 'flex-start',
    },
    text: {
        fontSize: 12,
        fontWeight: '700',
    },
});
