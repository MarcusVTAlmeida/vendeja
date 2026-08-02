/**
 * Card de anúncio exibido na lista "Meus Anúncios".
 * Mostra a foto principal, título, preço e status.
 */
import React from 'react';
import { Image, Pressable, StyleSheet, Text, View, } from 'react-native';
import { colors, radius, spacing } from '../theme/colors';
import { formatPrice } from '../utils/format';
import StatusBadge from './StatusBadge';
export default function AdCard({ ad, onPress }) {
    const hasPhoto = ad.photos.length > 0;
    return (<Pressable onPress={onPress} style={({ pressed }) => [styles.card, pressed && styles.pressed]} accessibilityRole="button">
      <View style={styles.photoWrap}>
        {hasPhoto ? (<Image source={{ uri: ad.photos[0] }} style={styles.photo}/>) : (<View style={[styles.photo, styles.photoPlaceholder]}>
            <Text style={styles.placeholderText}>Sem foto</Text>
          </View>)}
      </View>

      <View style={styles.info}>
        <View style={styles.titleRow}>
          <Text style={styles.title} numberOfLines={2}>
            {ad.title}
          </Text>
        </View>
        <Text style={styles.price}>{formatPrice(ad.price)}</Text>
        <View style={styles.badgeRow}>
          <StatusBadge status={ad.status}/>
        </View>
      </View>
    </Pressable>);
}
const styles = StyleSheet.create({
    card: {
        flexDirection: 'row',
        backgroundColor: colors.surface,
        borderRadius: radius.md,
        padding: spacing.sm,
        marginBottom: spacing.md,
        borderWidth: 1,
        borderColor: colors.border,
    },
    pressed: {
        opacity: 0.85,
    },
    photoWrap: {
        width: 96,
        height: 96,
        borderRadius: radius.sm,
        overflow: 'hidden',
        backgroundColor: colors.border,
    },
    photo: {
        width: '100%',
        height: '100%',
        resizeMode: 'cover',
    },
    photoPlaceholder: {
        alignItems: 'center',
        justifyContent: 'center',
    },
    placeholderText: {
        color: colors.textMuted,
        fontSize: 12,
    },
    info: {
        flex: 1,
        marginLeft: spacing.md,
        justifyContent: 'space-between',
    },
    titleRow: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    title: {
        fontSize: 15,
        fontWeight: '600',
        color: colors.text,
        flex: 1,
    },
    price: {
        fontSize: 18,
        fontWeight: '700',
        color: colors.primaryDark,
        marginTop: spacing.xs,
    },
    badgeRow: {
        marginTop: spacing.xs,
    },
});
