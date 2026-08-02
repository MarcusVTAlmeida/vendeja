/**
 * Conjunto de opções selecionáveis em formato de pílulas (chips).
 * Usado para estado de conservação e status do anúncio.
 */
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, radius, spacing } from '../theme/colors';
/**
 * Renderiza chips horizontais; o selecionado ganha destaque verde.
 * É genérico para aceitar qualquer enum de opções tipado.
 */
export default function ChipGroup({ label, options, selected, onSelect, }) {
    return (<View style={styles.container}>
      {label ? <Text style={styles.label}>{label}</Text> : null}
      <View style={styles.row}>
        {options.map(option => {
            const isSelected = option.value === selected;
            return (<Pressable key={option.value} onPress={() => onSelect(option.value)} style={[
                    styles.chip,
                    isSelected && styles.chipSelected,
                ]}>
              <Text style={[
                    styles.chipText,
                    isSelected && styles.chipTextSelected,
                ]}>
                {option.label}
              </Text>
            </Pressable>);
        })}
      </View>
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
        marginBottom: spacing.sm,
    },
    row: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: spacing.sm,
    },
    chip: {
        borderWidth: 1,
        borderColor: colors.border,
        backgroundColor: colors.surface,
        paddingHorizontal: spacing.md,
        paddingVertical: spacing.sm,
        borderRadius: radius.full,
    },
    chipSelected: {
        backgroundColor: colors.primary,
        borderColor: colors.primary,
    },
    chipText: {
        fontSize: 14,
        color: colors.text,
    },
    chipTextSelected: {
        color: colors.white,
        fontWeight: '700',
    },
});
