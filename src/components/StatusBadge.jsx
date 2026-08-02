/**
 * Etiqueta colorida que representa o status de um anúncio.
 */
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { STATUS_LABELS, } from '../types/domain';
import { colors, radius, spacing } from '../theme/colors';
/** Cores de fundo e texto de cada status. */
const STATUS_COLORS = {
    disponivel: { bg: colors.primaryLight, fg: colors.primaryDark },
    reservado: { bg: '#FEF3C7', fg: colors.warning },
    vendido: { bg: colors.dangerLight, fg: colors.danger },
};
export default function StatusBadge({ status }) {
    const palette = STATUS_COLORS[status];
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
