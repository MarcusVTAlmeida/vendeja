/**
 * Prévia da imagem de catálogo do vendedor (gerada 100% localmente).
 *
 * Monta uma grade com os anúncios selecionados, o perfil do vendedor
 * no cabeçalho e um rodapé. Usada junto com `ScaledArt` + captureRef
 * para exportar a imagem em alta resolução sem enviar nada à IA.
 */
import React from 'react';
import { Image, Text, View } from 'react-native';
import { colors } from '../theme/colors';
import { formatPrice } from '../utils/format';

const BASE_W = 1080;
const PAD = 48;
const HEADER_H = 240;
const SECTION_GAP = 24;
const SECTION_TITLE_H = 40;
const GRID_GAP = 20;
const CARD_H = 470;
const FOOTER_H = 70;
const COLS = 3;

/** Retorna a altura do canvas em px (base 1080) para `count` anúncios. */
export function catalogHeight(count) {
    const rows = Math.max(1, Math.ceil(count / COLS));
    return PAD * 2 + HEADER_H + SECTION_GAP + SECTION_TITLE_H + GRID_GAP + rows * (CARD_H + GRID_GAP) + FOOTER_H;
}

function AdCell({ ad, unit }) {
    const cardW = (BASE_W - PAD * 2 - (COLS - 1) * GRID_GAP) / COLS;
    const uri = ad.photos && ad.photos[0] ? ad.photos[0] : null;
    const price = ad.price != null
        ? formatPrice(ad.price)
        : ad.priceSuggestion
            ? `Sob consulta: ${ad.priceSuggestion}`
            : '';
    return (
        <View style={{
            width: cardW * unit,
            height: CARD_H * unit,
            borderRadius: 20 * unit,
            borderWidth: 2 * unit,
            borderColor: colors.border,
            overflow: 'hidden',
            backgroundColor: colors.surface,
        }}>
            <Image
                source={uri ? { uri } : undefined}
                style={{ width: cardW * unit, height: 300 * unit, backgroundColor: colors.border }}
                resizeMode="cover"
            />
            <View style={{ padding: 16 * unit }}>
                <Text numberOfLines={2} style={{ fontSize: 32 * unit, fontWeight: '700', color: colors.text }}>{ad.title}</Text>
                {price ? (
                    <Text style={{ fontSize: 36 * unit, fontWeight: '800', color: colors.primaryDark, marginTop: 6 * unit }}>{price}</Text>
                ) : null}
            </View>
        </View>
    );
}

export default function CatalogPreview({ ads, seller, width, height }) {
    const unit = width / BASE_W;
    const rows = [];
    for (let i = 0; i < ads.length; i += COLS) {
        rows.push(ads.slice(i, i + COLS));
    }
    const initials = (seller?.displayName || 'V').trim().charAt(0).toUpperCase();
    const contact = [seller?.whatsapp, seller?.instagram, seller?.city].filter(Boolean).join(' • ');
    const headerColor = seller?.primaryColor || colors.primary;
    const title = seller?.displayName || 'Meu catálogo';

    return (
        <View style={{ width, height, backgroundColor: colors.background }}>
            <View style={{ paddingHorizontal: PAD * unit, paddingTop: PAD * unit }}>
                <View style={{
                    height: HEADER_H * unit,
                    borderRadius: 24 * unit,
                    backgroundColor: headerColor,
                    padding: 32 * unit,
                    justifyContent: 'center',
                }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                        {seller?.logoUrl ? (
                            <Image
                                source={{ uri: seller.logoUrl }}
                                style={{ width: 112 * unit, height: 112 * unit, borderRadius: 56 * unit, backgroundColor: 'rgba(255,255,255,0.35)' }}
                            />
                        ) : (
                            <View style={{
                                width: 112 * unit,
                                height: 112 * unit,
                                borderRadius: 56 * unit,
                                backgroundColor: 'rgba(255,255,255,0.35)',
                                alignItems: 'center',
                                justifyContent: 'center',
                            }}>
                                <Text style={{ fontSize: 52 * unit, fontWeight: '800', color: colors.white }}>{initials}</Text>
                            </View>
                        )}
                        <View style={{ marginLeft: 28 * unit, flex: 1 }}>
                            <Text numberOfLines={1} style={{ fontSize: 52 * unit, fontWeight: '800', color: colors.white }}>{title}</Text>
                            {seller?.tagline ? (
                                <Text numberOfLines={1} style={{ fontSize: 34 * unit, color: 'rgba(255,255,255,0.85)', marginTop: 6 * unit }}>{seller.tagline}</Text>
                            ) : null}
                        </View>
                    </View>
                    {contact ? (
                        <Text numberOfLines={1} style={{ fontSize: 30 * unit, color: 'rgba(255,255,255,0.9)', marginTop: 18 * unit }}>{contact}</Text>
                    ) : null}
                </View>
            </View>

            <Text style={{
                fontSize: 40 * unit,
                fontWeight: '800',
                color: colors.text,
                marginTop: SECTION_GAP * unit,
                marginHorizontal: PAD * unit,
                height: SECTION_TITLE_H * unit,
            }}>Meus anúncios</Text>

            <View style={{ paddingHorizontal: PAD * unit, marginTop: GRID_GAP * unit }}>
                {rows.map((row, rowIndex) => (
                    <View key={`row-${rowIndex}`} style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: GRID_GAP * unit }}>
                        {row.map(ad => <AdCell key={ad.id} ad={ad} unit={unit} />)}
                    </View>
                ))}
            </View>

            <Text style={{
                fontSize: 30 * unit,
                color: colors.textMuted,
                textAlign: 'center',
                height: FOOTER_H * unit,
                lineHeight: FOOTER_H * unit,
            }}>Anuncie grátis com o VendeJá</Text>
        </View>
    );
}
