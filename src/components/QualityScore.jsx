import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { computeQualityScore } from '../utils/qualityScore';
import { colors, spacing, radius } from '../theme/colors';

export default function QualityScore({ draft, title }) {
  const { score, recommendations } = computeQualityScore(draft || {});
  return (
    <View style={styles.container}>
      <Text style={styles.header}>{title ?? 'Qualidade do anúncio'}</Text>
      <View style={styles.row}>
        <Text style={styles.scoreText}> {`Qualidade do anúncio: ${score}/100`} </Text>
      </View>
      {recommendations.length > 0 ? (
        <View style={styles.recBox}>
          {recommendations.map((r, i) => (
            <Text key={`${i}-${r}`} style={styles.recommendation}>• {r}</Text>
          ))}
        </View>
      ) : (
        <Text style={styles.okText}>Ótimo — seu anúncio está bem preenchido.</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  header: {
    fontSize: 13,
    color: colors.textMuted,
    fontWeight: '700',
    marginBottom: spacing.xs,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.xs,
  },
  scoreText: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.text,
  },
  recBox: {
    marginTop: spacing.xs,
  },
  recommendation: {
    fontSize: 13,
    color: colors.text,
    marginTop: 4,
  },
  okText: {
    fontSize: 13,
    color: colors.primaryDark,
    fontWeight: '700',
  },
});
