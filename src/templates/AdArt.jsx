/**
 * Componente de "arte final" do anúncio.
 *
 * PRIVACIDADE:
 * Tudo é montado localmente: a foto do produto (URI local) é combinada
 * com títulos e textos em três estilos de template. A imagem resultante
 * é capturada com `react-native-view-shot` e compartilhada com o
 * `react-native-share` — nada sai do dispositivo para servidores de IA.
 */
import React from 'react';
import { Image, StyleSheet, Text, View, } from 'react-native';
import { useWindowDimensions } from 'react-native';
import { ART_CTA_TEXT } from './templates';
import { colors, radius, spacing } from '../theme/colors';
/** Formato do anúncio: retrato 4:5 (ideal para redes sociais). */
const ASPECT_RATIO = 4 / 5;
/**
 * Renderiza a arte conforme o template escolhido.
 * O wrapper possui largura definida (proporção da tela) e proporção fixa,
 * permitindo que o `captureRef` gere uma imagem nítida.
 */
export default function AdArt({ template, photoUri, title, price, condition, city, }) {
    const { width } = useWindowDimensions();
    const artWidth = width * 0.9;
    return (<View style={[styles.frame, { width: artWidth, aspectRatio: ASPECT_RATIO }]}>
      {template === 'clean' ? (<CleanTemplate {...{ photoUri, title, price, condition, city }}/>) : template === 'vibrant' ? (<VibrantTemplate {...{ photoUri, title, price, condition, city }}/>) : (<BorderedTemplate {...{ photoUri, title, price, condition, city }}/>)}
    </View>);
}
/** Template "Limpo": fundo branco, foto em destaque e textos simples. */
function CleanTemplate({ photoUri, title, price, condition, city }) {
    return (<View style={[styles.base, styles.clean]}>
      <TemplatePhoto photoUri={photoUri}/>
      <View style={styles.cleanBody}>
        <Text style={styles.title} numberOfLines={2}>
          {title}
        </Text>
        <Text style={styles.price}>{price}</Text>
        <View style={styles.metaRow}>
          {condition ? <Text style={styles.metaText}>{condition}</Text> : null}
          {city ? (<Text style={styles.metaText}>
              {condition ? '  •  ' : ''}
              {city}
            </Text>) : null}
        </View>
        <Text style={styles.cta}>{ART_CTA_TEXT}</Text>
      </View>
    </View>);
}
/** Template "Colorido": cabeçalho verde, foto centralizada e preço em pílula. */
function VibrantTemplate({ photoUri, title, price, condition, city }) {
    return (<View style={styles.base}>
      <View style={styles.vibrantHeader}>
        <Text style={styles.vibrantHeaderText} numberOfLines={1}>
          VendeJá
        </Text>
        <Text style={styles.vibrantTitle} numberOfLines={2}>
          {title}
        </Text>
      </View>
      <View style={styles.vibrantPhotoWrap}>
        <TemplatePhoto photoUri={photoUri} rounded/>
      </View>
      <View style={styles.vibrantBody}>
        <View style={styles.pricePill}>
          <Text style={styles.pricePillText}>{price}</Text>
        </View>
        <View style={styles.metaRow}>
          {condition ? <Text style={styles.vibrantMeta}>{condition}</Text> : null}
          {city ? (<Text style={styles.vibrantMeta}>
              {condition ? '  •  ' : ''}
              {city}
            </Text>) : null}
        </View>
        <Text style={styles.cta}>{ART_CTA_TEXT}</Text>
      </View>
    </View>);
}
/** Template "Com Borda": moldura branca sobre fundo verde-claro. */
function BorderedTemplate({ photoUri, title, price, condition, city }) {
    return (<View style={[styles.base, styles.borderedBg]}>
      <View style={styles.borderedCard}>
        <TemplatePhoto photoUri={photoUri} bordered/>
        <View style={styles.borderedBody}>
          <Text style={styles.title} numberOfLines={2}>
            {title}
          </Text>
          <Text style={styles.price}>{price}</Text>
          <View style={styles.metaRow}>
            {condition ? <Text style={styles.metaText}>{condition}</Text> : null}
            {city ? (<Text style={styles.metaText}>
                {condition ? '  •  ' : ''}
                {city}
              </Text>) : null}
          </View>
          <Text style={styles.cta}>{ART_CTA_TEXT}</Text>
        </View>
      </View>
    </View>);
}
/** Foto principal do produto com fallback de placeholder. */
function TemplatePhoto({ photoUri, rounded = false, bordered = false, }) {
    if (!photoUri) {
        return (<View style={[
                styles.photoEmpty,
                rounded && styles.photoEmptyRounded,
            ]}>
        <Text style={styles.photoEmptyText}>Foto do produto</Text>
      </View>);
    }
    return (<Image source={{ uri: photoUri }} style={[
            styles.photo,
            rounded && styles.photoRounded,
            bordered && styles.photoBordered,
        ]} resizeMode="cover"/>);
}
const styles = StyleSheet.create({
    frame: {
        alignSelf: 'center',
        backgroundColor: colors.white,
        borderRadius: radius.lg,
        overflow: 'hidden',
        elevation: 3,
        shadowColor: colors.black,
        shadowOpacity: 0.12,
        shadowRadius: 8,
        shadowOffset: { width: 0, height: 4 },
    },
    base: {
        flex: 1,
        backgroundColor: colors.white,
    },
    clean: {
        backgroundColor: colors.white,
    },
    cleanBody: {
        flex: 1,
        padding: spacing.lg,
        justifyContent: 'center',
    },
    photo: {
        width: '100%',
        height: '48%',
    },
    photoRounded: {
        width: '100%',
        height: '100%',
    },
    photoBordered: {
        height: '52%',
        borderBottomWidth: 1,
        borderColor: colors.border,
    },
    photoEmpty: {
        width: '100%',
        height: '48%',
        backgroundColor: colors.border,
        alignItems: 'center',
        justifyContent: 'center',
    },
    photoEmptyRounded: {
        height: '100%',
        borderRadius: radius.full,
    },
    photoEmptyText: {
        color: colors.textMuted,
    },
    title: {
        fontSize: 26,
        fontWeight: '800',
        color: colors.text,
        marginBottom: spacing.sm,
    },
    price: {
        fontSize: 32,
        fontWeight: '800',
        color: colors.primaryDark,
        marginBottom: spacing.sm,
    },
    metaRow: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        marginBottom: spacing.md,
    },
    metaText: {
        fontSize: 14,
        color: colors.textMuted,
    },
    cta: {
        fontSize: 16,
        fontWeight: '700',
        color: colors.primary,
    },
    vibrantHeader: {
        backgroundColor: colors.primary,
        paddingVertical: spacing.lg,
        paddingHorizontal: spacing.lg,
    },
    vibrantHeaderText: {
        color: 'rgba(255,255,255,0.85)',
        fontSize: 12,
        fontWeight: '700',
        letterSpacing: 1.5,
        marginBottom: spacing.xs,
    },
    vibrantTitle: {
        color: colors.white,
        fontSize: 24,
        fontWeight: '800',
    },
    vibrantPhotoWrap: {
        flex: 1,
        padding: spacing.lg,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: colors.primaryLight,
    },
    vibrantBody: {
        backgroundColor: colors.white,
        padding: spacing.lg,
        alignItems: 'center',
    },
    vibrantMeta: {
        fontSize: 14,
        color: colors.textMuted,
    },
    pricePill: {
        backgroundColor: colors.primary,
        paddingHorizontal: spacing.lg,
        paddingVertical: spacing.sm,
        borderRadius: radius.full,
        marginBottom: spacing.sm,
    },
    pricePillText: {
        color: colors.white,
        fontSize: 24,
        fontWeight: '800',
    },
    borderedBg: {
        backgroundColor: colors.primaryLight,
        padding: spacing.md,
    },
    borderedCard: {
        flex: 1,
        backgroundColor: colors.white,
        borderWidth: 4,
        borderColor: colors.primary,
        borderRadius: radius.md,
        overflow: 'hidden',
    },
    borderedBody: {
        flex: 1,
        padding: spacing.lg,
        justifyContent: 'center',
    },
});
