/**
 * Etapa 5 do assistente: editor de design da arte final.
 *
 * - Escolhe formato (1:1, 4:5, 9:16 ou original), template, fundo, moldura.
 * - Adiciona, move, edita e remove elementos (título, preço, selo, CTA,
 *   marca d'água, texto livre…).
 * - Elementos são arrastados (pan) e redimensionados (pinça) no próprio
 *   canvas. Tudo é montado LOCALMENTE com Skia + React Native.
 */
import React, { useEffect, useMemo, useRef, useState, } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View, } from 'react-native';
import { useWindowDimensions } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import ArtCanvas from '../../design/ArtCanvas';
import {
    ADDABLE_ROLES, BG_COLORS, FRAME_OPTIONS, GRADIENTS, ROLE_LABELS,
    TEXT_COLORS, buildArtData, createElement, formatById, moveElement,
    removeElement, updateElement,
} from '../../design/model';
import { ART_TEMPLATES, applyTemplate, createDesign, templateById, } from '../../design/templates';
import ScaledArt from '../../components/ScaledArt';
import Slider from '../../components/Slider';
import PrimaryButton from '../../components/PrimaryButton';
import { useCreateAd } from '../../context/CreateAdContext';
import { colors, radius, spacing } from '../../theme/colors';

const EXPORT_W = 1080;

const TABS = [
    { id: 'templates', name: 'Modelo', icon: 'palette' },
    { id: 'format', name: 'Formato', icon: 'aspect-ratio' },
    { id: 'background', name: 'Fundo', icon: 'format-color-fill' },
    { id: 'photo', name: 'Foto', icon: 'image' },
    { id: 'frame', name: 'Moldura', icon: 'crop-free' },
    { id: 'elements', name: 'Elementos', icon: 'add-box' },
];

const EDITABLE_TEXT_ROLES = ['badge', 'cta', 'brand', 'watermark', 'custom', 'logo'];

export default function DesignScreen({ navigation }) {
    const { draft, setDesign, refreshSeller } = useCreateAd();
    const window = useWindowDimensions();
    const data = useMemo(() => buildArtData(draft), [draft]);
    const coverPhoto = draft.photos[0] ?? null;

    useEffect(() => {
        refreshSeller();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const [design, setDesignState] = useState(() => draft.design ?? createDesign('minimal', data));
    const [selectedId, setSelectedId] = useState(null);
    const [tab, setTab] = useState('templates');
    const artRef = useRef(null);

    const format = formatById(design.format);
    let ratio = format.ratio;
    if (design.format === 'original') {
        const src = coverPhoto && coverPhoto.width > 0 ? coverPhoto.width / coverPhoto.height : 1;
        ratio = Number.isFinite(src) && src > 0 ? src : 1;
    }
    const exportHeight = Math.round(EXPORT_W / ratio);

    const selectedElement = design.elements.find(e => e.id === selectedId) ?? null;

    function updateDesign(patch) {
        setDesignState(prev => ({ ...prev, ...patch }));
    }

    function handleElementChange(id, patch) {
        setDesignState(prev => ({ ...prev, elements: updateElement(prev.elements, id, patch) }));
    }

    function handleAddElement(role) {
        const template = templateById(design.template);
        const next = createElement(template, role, {}, data);
        setDesignState(prev => ({ ...prev, elements: [...prev.elements, next] }));
        setSelectedId(next.id);
        setTab('elements');
    }

    function handleRemoveElement(id) {
        setDesignState(prev => ({ ...prev, elements: removeElement(prev.elements, id) }));
        setSelectedId(null);
    }

    function handleMoveElement(id, direction) {
        setDesignState(prev => ({ ...prev, elements: moveElement(prev.elements, id, direction) }));
    }

    function handleTemplate(id) {
        setDesignState(applyTemplate(design, id, data));
    }

    function handleContinue() {
        setDesign(design);
        navigation.navigate('ArtPreview');
    }

    return (<View style={styles.root}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={styles.title}>Arte final</Text>
        <Text style={styles.subtitle}>
          Escolha o modelo e ajuste os elementos. Arraste e use a pinça para redimensionar.
        </Text>

        {/* Canvas interativo desenhado no tamanho de exibição */}
        <View style={styles.canvasWrap}>
          <ScaledArt width={EXPORT_W} height={exportHeight} innerRef={artRef} maxWidth={window.width * 0.94} maxHeight={window.height * 0.44}>
            {({ width, height }) => (
            <ArtCanvas width={width} height={height} photo={coverPhoto} design={design} data={data} interactive selectedId={selectedId} onSelect={setSelectedId} onChange={handleElementChange} displayScale={1}/>
            )}
          </ScaledArt>
        </View>

        <View style={styles.tabs}>
          {TABS.map(t => (<Pressable key={t.id} onPress={() => setTab(t.id)} style={[styles.tab, tab === t.id && styles.tabActive]}>
              <Icon name={t.icon} size={18} color={tab === t.id ? colors.primary : colors.textMuted}/>
              <Text style={[styles.tabText, tab === t.id && styles.tabTextActive]}>{t.name}</Text>
            </Pressable>))}
        </View>

        {tab === 'templates' && (<Panel>
            <ChipList options={ART_TEMPLATES.map(t => ({ id: t.id, name: t.name }))} selected={design.template} onSelect={handleTemplate}/>
          </Panel>)}

        {tab === 'format' && (<Panel>
            <ChipList options={formatById('square') ? [{ id: 'square', name: '1:1' }, { id: 'portrait', name: '4:5' }, { id: 'vertical', name: '9:16' }, { id: 'original', name: 'Original' }] : []} selected={design.format} onSelect={id => updateDesign({ format: id })}/>
            {design.format === 'original' ? (<Text style={styles.panelHint}>Segue a proporção da foto de capa.</Text>) : null}
          </Panel>)}

        {tab === 'background' && (<Panel>
            <Text style={styles.groupLabel}>Cores</Text>
            <SwatchList options={BG_COLORS} selected={design.background.type === 'solid' ? design.background.color : null} onSelect={color => updateDesign({ background: { type: 'solid', color } })}/>
            <Text style={styles.groupLabel}>Gradientes</Text>
            <View style={styles.chipRow}>
              {GRADIENTS.map(g => (<Pressable key={g.name} onPress={() => updateDesign({ background: { type: 'gradient', colors: g.colors, angle: g.angle } })} style={[styles.chip, design.background.type === 'gradient' && design.background.colors?.[0] === g.colors[0] && styles.chipActive]}>
                  <Text style={[styles.chipText, design.background.type === 'gradient' && design.background.colors?.[0] === g.colors[0] && styles.chipTextActive]}>{g.name}</Text>
                </Pressable>))}
            </View>
          </Panel>)}

        {tab === 'frame' && (<Panel>
            <ChipList options={FRAME_OPTIONS.map(f => ({ id: f.id, name: f.name }))} selected={design.frame ? design.frame.width === 0.008 ? 'fina' : design.frame.width === 0.02 ? 'grossa' : 'none' : 'none'} onSelect={id => updateDesign({
                frame: id === 'none' ? null : { color: '#FFFFFF', width: id === 'fina' ? 0.008 : 0.02, radius: 0.015 },
            })}/>
          </Panel>)}

        {tab === 'photo' && (<Panel>
            <Pressable onPress={() => updateDesign({ removeBackground: !design.removeBackground })} style={[styles.chip, design.removeBackground && styles.chipActive, styles.toggleChip]}>
              <Text style={[styles.chipText, design.removeBackground && styles.chipTextActive]}>
                {design.removeBackground ? 'Remover fundo: ativo' : 'Remover fundo'}
              </Text>
            </Pressable>
            {design.removeBackground ? (<>
                <Slider label="Sensibilidade" min={0.05} max={0.4} value={design.removeBgTolerance ?? 0.14} onChange={next => updateDesign({ removeBgTolerance: next })} onSlidingComplete={next => updateDesign({ removeBgTolerance: next })}/>
                <Text style={styles.panelHint}>
                  Remove o fundo da foto de capa (chroma key 100% local — a foto não sai do aparelho).
                  Funciona melhor em fotos com fundo liso. Ajuste a sensibilidade se sobrar ou sumir demais.
                </Text>
              </>) : (<Text style={styles.panelHint}>Ative para remover automaticamente o fundo da foto de capa.</Text>)}
          </Panel>)}

        {tab === 'elements' && (<Panel>
            <Text style={styles.groupLabel}>Adicionar elemento</Text>
            <View style={styles.chipRow}>
              {ADDABLE_ROLES.map(role => (<Pressable key={role.role} onPress={() => handleAddElement(role.role)} style={styles.chip}>
                  <Text style={styles.chipText}>+ {role.name}</Text>
                </Pressable>))}
            </View>
            <Text style={styles.groupLabel}>Elementos ({design.elements.length})</Text>
            {design.elements.map(element => (<View key={element.id} style={styles.elementRow}>
                <Pressable style={styles.elementName} onPress={() => setSelectedId(element.id)}>
                  <Text style={styles.elementNameText}>{ROLE_LABELS[element.role] ?? element.role}</Text>
                </Pressable>
                <Pressable style={styles.iconBtn} onPress={() => handleMoveElement(element.id, 'back')} accessibilityLabel="Trazer para trás">
                  <Icon name="arrow-back" size={18} color={colors.textMuted}/>
                </Pressable>
                <Pressable style={styles.iconBtn} onPress={() => handleMoveElement(element.id, 'front')} accessibilityLabel="Trazer para frente">
                  <Icon name="arrow-forward" size={18} color={colors.textMuted}/>
                </Pressable>
                <Pressable style={[styles.iconBtn, styles.iconBtnDanger]} onPress={() => handleRemoveElement(element.id)} accessibilityLabel="Remover elemento">
                  <Icon name="delete-outline" size={18} color={colors.danger}/>
                </Pressable>
              </View>))}
          </Panel>)}

        {selectedElement ? (<Panel>
            <View style={styles.panelHeader}>
              <Text style={styles.groupLabel}>{ROLE_LABELS[selectedElement.role] ?? 'Elemento'}</Text>
              <Pressable onPress={() => setSelectedId(null)} accessibilityLabel="Fechar edição">
                <Icon name="close" size={20} color={colors.textMuted}/>
              </Pressable>
            </View>

            {EDITABLE_TEXT_ROLES.includes(selectedElement.role) && selectedElement.kind !== 'shape' ? (<TextInput style={styles.textInput} value={selectedElement.text ?? ''} onChangeText={text => handleElementChange(selectedElement.id, { text })} placeholder={ROLE_LABELS[selectedElement.role]} placeholderTextColor={colors.placeholder}/>) : null}
            {selectedElement.role === 'title' || selectedElement.role === 'price' || selectedElement.role === 'location' || selectedElement.role === 'condition' || selectedElement.role === 'seller' || selectedElement.role === 'sellerContact' || selectedElement.role === 'promo' ? (<Text style={styles.panelHint}>O conteúdo vem dos dados do anúncio.</Text>) : null}

            <Slider label="Tamanho" min={0.012} max={0.12} value={selectedElement.fontSize} onChange={next => handleElementChange(selectedElement.id, { fontSize: next })} onSlidingComplete={next => handleElementChange(selectedElement.id, { fontSize: next })}/>
            <Slider label="Opacidade" min={0.1} max={1} value={selectedElement.opacity ?? 1} onChange={next => handleElementChange(selectedElement.id, { opacity: next })} onSlidingComplete={next => handleElementChange(selectedElement.id, { opacity: next })}/>
            <Slider label="Rotação" min={-20} max={20} value={selectedElement.rotation ?? 0} onChange={next => handleElementChange(selectedElement.id, { rotation: next })} onSlidingComplete={next => handleElementChange(selectedElement.id, { rotation: next })}/>

            <Text style={styles.groupLabel}>Cor do texto</Text>
            <SwatchList options={TEXT_COLORS} selected={selectedElement.color} onSelect={color => handleElementChange(selectedElement.id, { color })}/>

            {selectedElement.kind === 'text' ? (<View style={styles.alignRow}>
                {[['left', 'format-align-left'], ['center', 'format-align-center'], ['right', 'format-align-right']].map(([align, icon]) => (<Pressable key={align} onPress={() => handleElementChange(selectedElement.id, { align })} style={[styles.alignBtn, selectedElement.align === align && styles.alignBtnActive]}>
                    <Icon name={icon} size={20} color={selectedElement.align === align ? colors.primary : colors.textMuted}/>
                  </Pressable>))}
              </View>) : null}

            {selectedElement.kind === 'badge' || selectedElement.kind === 'shape' ? (<>
                <Text style={styles.groupLabel}>Cor de fundo</Text>
                <SwatchList options={TEXT_COLORS} selected={selectedElement.bg} onSelect={color => handleElementChange(selectedElement.id, { bg: color })}/>
                <Slider label="Arredondamento" min={0} max={0.06} value={selectedElement.radius ?? 0} onChange={next => handleElementChange(selectedElement.id, { radius: next })} onSlidingComplete={next => handleElementChange(selectedElement.id, { radius: next })}/>
              </>) : null}

            <PrimaryButton title="Remover elemento" variant="danger" onPress={() => handleRemoveElement(selectedElement.id)} style={styles.removeButton}/>
          </Panel>) : null}
      </ScrollView>

      <View style={styles.footer}>
        <PrimaryButton title="Continuar para a arte" onPress={handleContinue}/>
      </View>
    </View>);
}

function Panel({ children }) {
    return (<View style={styles.panel}>{children}</View>);
}

function ChipList({ options, selected, onSelect }) {
    return (<View style={styles.chipRow}>
      {options.map(option => (<Pressable key={option.id} onPress={() => onSelect(option.id)} style={[styles.chip, selected === option.id && styles.chipActive]}>
          <Text style={[styles.chipText, selected === option.id && styles.chipTextActive]}>{option.name}</Text>
        </Pressable>))}
    </View>);
}

function SwatchList({ options, selected, onSelect }) {
    return (<View style={styles.swatchRow}>
      {options.map(color => (<Pressable key={color} onPress={() => onSelect(color)} style={[styles.swatch, { backgroundColor: color }, selected === color && styles.swatchActive]} accessibilityLabel={color}>
          {selected === color ? <Icon name="check" size={16} color={color.toLowerCase() === '#FFFFFF' ? colors.black : colors.white}/> : null}
        </Pressable>))}
    </View>);
}

const styles = StyleSheet.create({
    root: {
        flex: 1,
        backgroundColor: colors.background,
    },
    content: {
        padding: spacing.lg,
        paddingBottom: spacing.xl,
    },
    title: {
        fontSize: 24,
        fontWeight: '800',
        color: colors.text,
    },
    subtitle: {
        fontSize: 14,
        color: colors.textMuted,
        marginTop: spacing.xs,
        marginBottom: spacing.md,
    },
    canvasWrap: {
        alignItems: 'center',
        marginBottom: spacing.md,
        backgroundColor: colors.surface,
        borderRadius: radius.lg,
        borderWidth: 1,
        borderColor: colors.border,
        paddingVertical: spacing.lg,
        shadowColor: colors.text,
        shadowOpacity: 0.06,
        shadowRadius: 12,
        shadowOffset: { width: 0, height: 4 },
        elevation: 2,
    },
    tabs: {
        flexDirection: 'row',
        backgroundColor: colors.surface,
        borderRadius: radius.md,
        borderWidth: 1,
        borderColor: colors.border,
        overflow: 'hidden',
        marginBottom: spacing.md,
    },
    tab: {
        flex: 1,
        alignItems: 'center',
        paddingVertical: spacing.sm,
        gap: 2,
    },
    tabActive: {
        backgroundColor: colors.primaryLight,
    },
    tabText: {
        fontSize: 10,
        color: colors.textMuted,
        fontWeight: '600',
    },
    tabTextActive: {
        color: colors.primaryDark,
    },
    panel: {
        backgroundColor: colors.surface,
        borderRadius: radius.md,
        borderWidth: 1,
        borderColor: colors.border,
        padding: spacing.md,
        marginBottom: spacing.md,
    },
    panelHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: spacing.sm,
    },
    groupLabel: {
        fontSize: 13,
        fontWeight: '700',
        color: colors.text,
        marginTop: spacing.sm,
        marginBottom: spacing.sm,
    },
    chipRow: {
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
    chipActive: {
        backgroundColor: colors.primary,
        borderColor: colors.primary,
    },
    chipText: {
        fontSize: 13,
        color: colors.text,
    },
    chipTextActive: {
        color: colors.white,
        fontWeight: '700',
    },
    toggleChip: {
        alignSelf: 'flex-start',
        marginBottom: spacing.md,
    },
    swatchRow: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: spacing.sm,
        marginBottom: spacing.sm,
    },
    swatch: {
        width: 34,
        height: 34,
        borderRadius: radius.full,
        borderWidth: 1,
        borderColor: colors.border,
        alignItems: 'center',
        justifyContent: 'center',
    },
    swatchActive: {
        borderWidth: 2,
        borderColor: colors.primary,
    },
    elementRow: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: colors.background,
        borderRadius: radius.md,
        paddingHorizontal: spacing.md,
        paddingVertical: spacing.sm,
        marginBottom: spacing.sm,
    },
    elementName: {
        flex: 1,
    },
    elementNameText: {
        fontSize: 14,
        color: colors.text,
        fontWeight: '600',
    },
    iconBtn: {
        padding: spacing.xs,
        marginLeft: spacing.sm,
    },
    iconBtnDanger: {
        backgroundColor: colors.dangerLight,
        borderRadius: radius.sm,
    },
    textInput: {
        borderWidth: 1,
        borderColor: colors.border,
        borderRadius: radius.md,
        paddingHorizontal: spacing.md,
        paddingVertical: spacing.sm,
        fontSize: 15,
        color: colors.text,
        backgroundColor: colors.surface,
        minHeight: 44,
        marginBottom: spacing.md,
    },
    panelHint: {
        fontSize: 12,
        color: colors.textMuted,
        marginTop: spacing.sm,
        marginBottom: spacing.md,
    },
    alignRow: {
        flexDirection: 'row',
        gap: spacing.sm,
        marginBottom: spacing.sm,
    },
    alignBtn: {
        padding: spacing.sm,
        borderWidth: 1,
        borderColor: colors.border,
        borderRadius: radius.md,
    },
    alignBtnActive: {
        borderColor: colors.primary,
        backgroundColor: colors.primaryLight,
    },
    removeButton: {
        marginTop: spacing.md,
    },
    footer: {
        padding: spacing.lg,
        borderTopWidth: 1,
        borderTopColor: colors.border,
        backgroundColor: colors.surface,
    },
});
