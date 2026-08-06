/**
 * Editor de foto do anúncio (100% local).
 *
 * - Corte por proporção, rotação, zoom/pan, brilho, contraste, saturação,
 *   exposição, nitidez leve e filtros predefinidos.
 * - Desfazer, refazer e restaurar original.
 * - A foto original nunca é alterada: gera uma versão editada (data URI)
 *   localmente e preserva o original.
 */
import React, { useEffect, useMemo, useRef, useState, } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View, } from 'react-native';
import { useWindowDimensions } from 'react-native';
import { Canvas } from '@shopify/react-native-skia';
import { captureRef } from 'react-native-view-shot';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { Gesture, GestureDetector, } from 'react-native-gesture-handler';
import { runOnJS } from 'react-native-reanimated';
import PhotoCanvas from '../../editor/PhotoCanvas';
import { usePhotoImage } from '../../editor/photoImage';
import { DEFAULT_EDITS, FILTER_PRESETS, applyPreset, } from '../../editor/filters';
import { useHistory } from '../../editor/useHistory';
import ScaledArt from '../../components/ScaledArt';
import Slider from '../../components/Slider';
import ErrorBanner from '../../components/ErrorBanner';
import LoadingOverlay from '../../components/LoadingOverlay';
import PrimaryButton from '../../components/PrimaryButton';
import { useCreateAd } from '../../context/CreateAdContext';
import { colors, radius, spacing } from '../../theme/colors';

const EXPORT_W = 1080;
const CROP_OPTIONS = [
    { id: 'original', name: 'Original' },
    { id: 'square', name: '1:1' },
    { id: 'portrait', name: '4:5' },
    { id: 'vertical', name: '9:16' },
];
const ADJUSTMENTS = [
    { key: 'brightness', label: 'Brilho', min: 0.5, max: 1.5 },
    { key: 'contrast', label: 'Contraste', min: 0.5, max: 1.5 },
    { key: 'saturation', label: 'Saturação', min: 0, max: 2 },
    { key: 'exposure', label: 'Exposição', min: -1, max: 1 },
    { key: 'sharpen', label: 'Nitidez', min: 0, max: 1 },
];
const TABS = [
    { id: 'adjust', name: 'Ajustes', icon: 'tune' },
    { id: 'filters', name: 'Filtros', icon: 'auto-awesome' },
    { id: 'crop', name: 'Corte', icon: 'crop' },
    { id: 'rotate', name: 'Girar', icon: 'rotate-90-degrees-ccw' },
];

function clamp(value, min, max) {
    return Math.min(Math.max(value, min), max);
}

export default function PhotoEditorScreen({ navigation, route }) {
    const { index } = route.params ?? { index: 0 };
    const { draft, setPhotoEdits } = useCreateAd();
    const photo = draft.photos[index];
    const image = usePhotoImage(photo);
    const window = useWindowDimensions();
    const [tab, setTab] = useState('adjust');
    const [error, setError] = useState(null);
    const [applying, setApplying] = useState(false);
    const artRef = useRef(null);
    const history = useHistory(photo?.edits ? { ...photo.edits } : { ...DEFAULT_EDITS });
    const edits = history.present;

    // Proporção do enquadramento: recorte escolhido ou original da foto.
    const aspect = useMemo(() => {
        if (!image) {
            return 1;
        }
        const iw = image.width();
        const ih = image.height();
        const rot = ((edits.rotation ?? 0) % 360 + 360) % 360;
        const sideways = Math.abs(rot % 180) >= 89 && Math.abs(rot % 180) <= 91;
        if (edits.crop) {
            const a = (edits.crop.w * iw) / (edits.crop.h * ih);
            return sideways ? 1 / a : a;
        }
        const a = iw / ih;
        return sideways ? 1 / a : a;
    }, [image, edits.crop, edits.rotation]);

    const exportHeight = Math.round(EXPORT_W / aspect);
    const displayScale = Math.min((window.width * 0.94) / EXPORT_W, (window.height * 0.56) / exportHeight, 1);
    const dispW = EXPORT_W * displayScale;
    const dispH = exportHeight * displayScale;
    const editsRef = useRef(edits);
    editsRef.current = edits;
    const startRef = useRef(null);

    const dispHeightRef = useRef(dispH);
    dispHeightRef.current = dispH;

    function beginPanZoom() {
        startRef.current = editsRef.current;
        history.pushCurrent();
    }

    function applyPanZoom(translationX, translationY, zoomFactor) {
        const start = startRef.current;
        if (!start) {
            return;
        }
        const zoom = clamp((start.zoom ?? 1) * zoomFactor, 1, 6);
        const h = dispHeightRef.current;
        const extraX = Math.max((dispW * zoom - dispW) / 2, 1);
        const extraY = Math.max((h * zoom - h) / 2, 1);
        const dx = translationX;
        const dy = translationY;
        const panX = clamp((start.pan?.x ?? 0) + dx / extraX, -1, 1);
        const panY = clamp((start.pan?.y ?? 0) + dy / extraY, -1, 1);
        history.replace({ ...start, zoom, pan: { x: panX, y: panY } });
    }

    function endPanZoom() {
        startRef.current = null;
    }

    const panGesture = Gesture.Pan()
        .onBegin(() => {
            runOnJS(beginPanZoom)();
        })
        .onUpdate(event => {
            runOnJS(applyPanZoom)(event.translationX, event.translationY, 1);
        })
        .onEnd(() => {
            runOnJS(endPanZoom)();
        });

    const pinchGesture = Gesture.Pinch()
        .onBegin(() => {
            runOnJS(beginPanZoom)();
        })
        .onUpdate(event => {
            runOnJS(applyPanZoom)(0, 0, event.scale);
        })
        .onEnd(() => {
            runOnJS(endPanZoom)();
        });

    const canvasGesture = Gesture.Simultaneous(panGesture, pinchGesture);

    function selectCrop(id) {
        if (!image) {
            return;
        }
        const iw = image.width();
        const ih = image.height();
        if (id === 'original') {
            history.set({ ...edits, crop: null, pan: { x: 0, y: 0 }, zoom: 1 });
            return;
        }
        const aspectTarget = id === 'square' ? 1 : id === 'portrait' ? 4 / 5 : 9 / 16;
        const srcAspect = iw / ih;
        let crop;
        if (aspectTarget >= srcAspect) {
            const w = ih * aspectTarget;
            const x = Math.max((iw - w) / 2 / iw, 0);
            crop = { x, y: 0, w: Math.min(w / iw, 1), h: 1 };
        }
        else {
            const h = iw / aspectTarget;
            const y = Math.max((ih - h) / 2 / ih, 0);
            crop = { x: 0, y, w: 1, h: Math.min(h / ih, 1) };
        }
        history.set({ ...edits, crop, pan: { x: 0, y: 0 }, zoom: 1 });
    }

    function rotateBy(degrees) {
        const rotation = ((edits.rotation ?? 0) + degrees + 360) % 360;
        history.set({ ...edits, rotation });
    }

    function handleAdjust(key, next) {
        history.replace({ ...edits, [key]: next });
    }

    function handleAdjustCommit(key, next) {
        history.set({ ...edits, [key]: next });
    }

    function handlePreset(id) {
        history.set(applyPreset(edits, id));
    }

    function handleRestore() {
        history.reset({ ...DEFAULT_EDITS });
    }

    async function handleApply() {
        if (!artRef.current || !image) {
            setError('A foto ainda não carregou. Aguarde e tente novamente.');
            return;
        }
        setApplying(true);
        setError(null);
        try {
            // data-uri (e não arquivo temporário): o Android não lê `file://`
            // via fetch no upload; data URI funciona no Image e no upload.
            const uri = await captureRef(artRef, {
                format: 'jpg',
                quality: 0.95,
                result: 'data-uri',
                width: EXPORT_W,
                height: exportHeight,
            });
            setPhotoEdits(index, { edits, editedUri: uri });
            navigation.goBack();
        }
        catch {
            setError('Não foi possível gerar a versão editada. Tente novamente.');
        }
        finally {
            setApplying(false);
        }
    }

    useEffect(() => {
        if (!photo) {
            Alert.alert('Foto não encontrada', 'A foto selecionada não está mais disponível.');
            navigation.goBack();
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    if (!photo) {
        return null;
    }

    const cropActive = CROP_OPTIONS.find(c => {
        if (c.id === 'original') {
            return !edits.crop;
        }
        if (!edits.crop) {
            return false;
        }
        const iw = image?.width() ?? 1;
        const ih = image?.height() ?? 1;
        const a = (edits.crop.w * iw) / (edits.crop.h * ih);
        const target = c.id === 'square' ? 1 : c.id === 'portrait' ? 4 / 5 : 9 / 16;
        return Math.abs(a - target) < 0.01;
    });

    return (<View style={styles.root}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Text style={styles.title}>Editar foto</Text>
          <View style={styles.historyRow}>
            <IconButton icon="undo" label="Desfazer" onPress={history.undo} disabled={!history.canUndo}/>
            <IconButton icon="redo" label="Refazer" onPress={history.redo} disabled={!history.canRedo}/>
            <IconButton icon="restore" label="Original" onPress={handleRestore}/>
          </View>
        </View>

        <ErrorBanner message={error}/>

        <GestureDetector gesture={canvasGesture}>
          <View style={styles.canvasWrap}>
            <ScaledArt width={EXPORT_W} height={exportHeight} innerRef={artRef} maxWidth={window.width * 0.94} maxHeight={window.height * 0.56}>
              {({ width, height }) => (
              <Canvas style={StyleSheet.absoluteFill}>
                {image ? (<PhotoCanvas image={image} edits={edits} frame={{ x: 0, y: 0, width, height }} cover/>) : null}
              </Canvas>
              )}
            </ScaledArt>
          </View>
        </GestureDetector>
        <Text style={styles.hint}>Arraste para reposicionar e use a pinça para dar zoom.</Text>

        <View style={styles.privacyBox}>
          <Icon name="lock" size={16} color={colors.primaryDark}/>
          <Text style={styles.privacyText}>
            A foto original permanece preservada. As edições são aplicadas apenas a uma cópia.
          </Text>
        </View>

        <View style={styles.tabs}>
          {TABS.map(t => (<Pressable key={t.id} onPress={() => setTab(t.id)} style={[styles.tab, tab === t.id && styles.tabActive]}>
              <Icon name={t.icon} size={18} color={tab === t.id ? colors.primary : colors.textMuted}/>
              <Text style={[styles.tabText, tab === t.id && styles.tabTextActive]}>{t.name}</Text>
            </Pressable>))}
        </View>

        {tab === 'adjust' && (<View style={styles.panel}>
            {ADJUSTMENTS.map(a => (<Slider key={a.key} label={a.label} min={a.min} max={a.max} value={edits[a.key]} onChange={next => handleAdjust(a.key, next)} onSlidingStart={() => history.pushCurrent()} onSlidingComplete={next => handleAdjustCommit(a.key, next)}/>))}
          </View>)}

        {tab === 'filters' && (<View style={styles.panel}>
            <View style={styles.chipRow}>
              {FILTER_PRESETS.map(p => (<Pressable key={p.id} onPress={() => handlePreset(p.id)} style={[styles.chip, edits.preset === p.id && styles.chipActive]}>
                  <Text style={[styles.chipText, edits.preset === p.id && styles.chipTextActive]}>{p.name}</Text>
                </Pressable>))}
            </View>
          </View>)}

        {tab === 'crop' && (<View style={styles.panel}>
            <View style={styles.chipRow}>
              {CROP_OPTIONS.map(c => (<Pressable key={c.id} onPress={() => selectCrop(c.id)} style={[styles.chip, cropActive?.id === c.id && styles.chipActive]}>
                  <Text style={[styles.chipText, cropActive?.id === c.id && styles.chipTextActive]}>{c.name}</Text>
                </Pressable>))}
            </View>
            <Text style={styles.panelHint}>Use os dedos para enquadrar dentro da proporção escolhida.</Text>
          </View>)}

        {tab === 'rotate' && (<View style={styles.panel}>
            <View style={styles.rotateRow}>
              <RotateButton icon="rotate-90-degrees-ccw" label="Girar 90°" onPress={() => rotateBy(-90)}/>
              <RotateButton icon="rotate-right" label="Girar 90°" onPress={() => rotateBy(90)}/>
              <RotateButton icon="flip" label="Espelhar" onPress={() => history.set({ ...edits, flipH: !edits.flipH })}/>
              <RotateButton icon="vertical-align-center" label="Inverter" onPress={() => history.set({ ...edits, flipV: !edits.flipV })}/>
            </View>
          </View>)}
      </ScrollView>

      <View style={styles.footer}>
        <PrimaryButton title="Aplicar edição" onPress={handleApply} loading={applying} disabled={!image}/>
      </View>
      <LoadingOverlay visible={applying} message="Gerando versão editada…"/>
    </View>);
}

function IconButton({ icon, label, onPress, disabled }) {
    return (<Pressable onPress={onPress} disabled={disabled} style={[styles.iconButton, disabled && styles.iconButtonDisabled]} accessibilityLabel={label}>
      <Icon name={icon} size={20} color={disabled ? colors.border : colors.text}/>
      <Text style={[styles.iconButtonText, disabled && styles.iconButtonTextDisabled]}>{label}</Text>
    </Pressable>);
}

function RotateButton({ icon, label, onPress }) {
    return (<Pressable onPress={onPress} style={styles.rotateButton}>
      <Icon name={icon} size={22} color={colors.primary}/>
      <Text style={styles.rotateButtonText}>{label}</Text>
    </Pressable>);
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
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: spacing.md,
    },
    title: {
        fontSize: 22,
        fontWeight: '800',
        color: colors.text,
    },
    historyRow: {
        flexDirection: 'row',
        gap: spacing.sm,
    },
    iconButton: {
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: colors.surface,
        borderRadius: radius.md,
        borderWidth: 1,
        borderColor: colors.border,
        paddingHorizontal: spacing.sm,
        paddingVertical: spacing.xs,
        minWidth: 56,
    },
    iconButtonDisabled: {
        opacity: 0.4,
    },
    iconButtonText: {
        fontSize: 10,
        color: colors.textMuted,
        marginTop: 2,
    },
    iconButtonTextDisabled: {
        color: colors.border,
    },
    canvasWrap: {
        alignItems: 'center',
        marginBottom: spacing.xs,
    },
    hint: {
        fontSize: 12,
        color: colors.textMuted,
        textAlign: 'center',
        marginBottom: spacing.md,
    },
    privacyBox: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: colors.primaryLight,
        borderRadius: radius.md,
        borderWidth: 1,
        borderColor: colors.primary,
        padding: spacing.sm,
        marginBottom: spacing.md,
        gap: spacing.sm,
    },
    privacyText: {
        flex: 1,
        fontSize: 12,
        color: colors.primaryDark,
        fontWeight: '600',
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
        fontSize: 11,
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
    panelHint: {
        fontSize: 12,
        color: colors.textMuted,
        marginTop: spacing.md,
    },
    rotateRow: {
        flexDirection: 'row',
        gap: spacing.sm,
        justifyContent: 'space-between',
    },
    rotateButton: {
        flex: 1,
        alignItems: 'center',
        backgroundColor: colors.primaryLight,
        borderRadius: radius.md,
        paddingVertical: spacing.md,
        gap: spacing.xs,
    },
    rotateButtonText: {
        fontSize: 11,
        color: colors.primaryDark,
        fontWeight: '600',
    },
    footer: {
        padding: spacing.lg,
        borderTopWidth: 1,
        borderTopColor: colors.border,
        backgroundColor: colors.surface,
    },
});
