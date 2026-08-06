/**
 * Composição visual da arte final do anúncio.
 *
 * - Fundo (cor sólida ou gradiente), foto com edições e molduras: Skia.
 * - Textos, selos e logo: camadas React Native absolutamente posicionadas
 *   sobre o canvas (arrastáveis e redimensionáveis quando `interactive`).
 *
 * A arte é capturada com react-native-view-shot: nada sobe a servidor.
 */
import React, { useMemo } from 'react';
import { Image as RNImage, StyleSheet, Text, View, } from 'react-native';
import { Canvas, Image, ImageShader, LinearGradient, Rect, Shader, } from '@shopify/react-native-skia';
import Animated, { runOnJS, useAnimatedStyle, useSharedValue, } from 'react-native-reanimated';
import { Gesture, GestureDetector, } from 'react-native-gesture-handler';
import { usePhotoImage } from '../editor/photoImage';
import { detectBackgroundColor, getChromaKeyEffect, } from '../editor/filters';
import { resolveElementText, toRadians } from './model';

function clamp(value, min, max) {
    return Math.min(Math.max(value, min), max);
}

/** Retângulo em coordenadas de canvas a partir de frações. */
function rectFrom(fractions, width, height) {
    return {
        x: fractions.x * width,
        y: fractions.y * height,
        width: fractions.w * width,
        height: fractions.h * height,
    };
}

/** Pontos inicial/final de um gradiente linear a partir do ângulo. */
function gradientPoints(angle, width, height) {
    const rad = (angle * Math.PI) / 180;
    const dx = Math.cos(rad);
    const dy = Math.sin(rad);
    const cx = width / 2;
    const cy = height / 2;
    const len = Math.abs(width * dx) + Math.abs(height * dy);
    return {
        start: { x: cx - (dx * len) / 2, y: cy - (dy * len) / 2 },
        end: { x: cx + (dx * len) / 2, y: cy + (dy * len) / 2 },
    };
}

/** Conteúdo visual de um elemento (sem gestos). */
function ElementContent({ element, width, height, data }) {
    const left = element.x * width;
    const top = element.y * height;
    const boxW = element.w * width;
    const boxH = element.h * height;
    const fontSize = element.fontSize * width;
    const text = resolveElementText(element.role, data, element);
    const rotate = `${toRadians(element.rotation ?? 0)}rad`;

    const style = {
        position: 'absolute',
        left,
        top,
        width: boxW,
        height: boxH,
        opacity: element.opacity ?? 1,
    };

    if (element.kind === 'shape') {
        return (<View style={[style, { backgroundColor: element.bg, transform: [{ rotate }] }]}/>);
    }
    if (element.kind === 'logo') {
        return (<View style={[style, {
                alignItems: 'center',
                justifyContent: 'center',
                transform: [{ rotate }],
            }]}>
        {element.imageUri ? (<RNImage source={{ uri: element.imageUri }} style={styles.logoImage} resizeMode="contain"/>) : (<Text style={[
                { fontSize, fontWeight: element.weight, color: element.color },
            ]}>
              {text}
            </Text>)}
      </View>);
    }
    if (element.kind === 'badge') {
        const radius = element.radius > 0 ? element.radius * width : boxH / 2;
        return (<View style={[style, {
                backgroundColor: element.bg,
                borderRadius: radius,
                alignItems: 'center',
                justifyContent: 'center',
                paddingHorizontal: boxW * 0.04,
                transform: [{ rotate }],
            }]}>
        <Text style={{
                fontSize,
                fontWeight: element.weight ?? '800',
                color: element.color,
                textAlign: 'center',
            }} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6}>
          {text}
        </Text>
      </View>);
    }
    const lines = Math.max(1, Math.floor(boxH / Math.max(fontSize * 1.25, 1)));
    if (text === '') {
        return null;
    }
    return (<View style={[style, { transform: [{ rotate }] }]}>
      <Text style={{
            fontSize,
            fontWeight: element.weight ?? '400',
            color: element.color,
            textAlign: element.align ?? 'left',
            lineHeight: Math.round(fontSize * 1.25),
        }} numberOfLines={lines}>
        {text}
      </Text>
    </View>);
}

/**
 * Elemento interativo: arrastar (pan) e redimensionar (pinça).
 * `displayScale` corrige as coordenadas quando o canvas é exibido
 * reduzido na tela (renderizado em 1080px e escalado visualmente).
 */
function InteractiveElement({ element, width, height, data, selected, onSelect, onChange, displayScale = 1 }) {
    const translateX = useSharedValue(0);
    const translateY = useSharedValue(0);
    const pinchScale = useSharedValue(1);

    function commitMove(id, translationX, translationY) {
        const fx = clamp(element.x + translationX / (width * displayScale), 0, 1 - element.w);
        const fy = clamp(element.y + translationY / (height * displayScale), 0, 1 - element.h);
        onChange(id, { x: fx, y: fy });
    }

    function commitPinch(id, scale) {
        const factor = clamp(scale, 0.5, 4);
        onChange(id, {
            w: clamp(element.w * factor, 0.03, 1),
            h: clamp(element.h * factor, 0.03, 1),
            fontSize: element.fontSize * factor,
        });
    }

    const pan = Gesture.Pan()
        .onStart(() => {
            if (!element.locked) {
                runOnJS(onSelect)(element.id);
            }
        })
        .onUpdate(event => {
            translateX.value = event.translationX / displayScale;
            translateY.value = event.translationY / displayScale;
        })
        .onEnd(event => {
            translateX.value = 0;
            translateY.value = 0;
            runOnJS(commitMove)(element.id, event.translationX, event.translationY);
        });

    const pinch = Gesture.Pinch()
        .enabled(selected && !element.locked)
        .onStart(() => {
            runOnJS(onSelect)(element.id);
        })
        .onUpdate(event => {
            pinchScale.value = Math.min(Math.max(event.scale, 0.5), 4);
        })
        .onEnd(event => {
            pinchScale.value = 1;
            runOnJS(commitPinch)(element.id, event.scale);
        });

    const gesture = Gesture.Exclusive(pinch, pan);
    const animatedStyle = useAnimatedStyle(() => ({
        transform: [
            { translateX: translateX.value },
            { translateY: translateY.value },
            { scale: pinchScale.value },
        ],
    }));

    return (<View style={{
            position: 'absolute',
            left: element.x * width,
            top: element.y * height,
            width: element.w * width,
            height: element.h * height,
            opacity: element.opacity ?? 1,
        }}>
      <GestureDetector gesture={gesture}>
        <Animated.View style={[styles.elementHit, animatedStyle, selected && !element.locked && styles.selectedBox]}>
          <ElementContent element={element} width={width} height={height} data={data}/>
        </Animated.View>
      </GestureDetector>
    </View>);
}

/**
 * Arte final. `width`/`height` definem o espaço de desenho (em px),
 * permitindo renderizar interativo em tamanho de tela ou exportar em 1080px.
 */
export default function ArtCanvas({ width, height, photo, design, data, interactive = false, selectedId = null, onSelect, onChange, displayScale = 1 }) {
    const photoImage = usePhotoImage(photo);
    const background = design.background;

    const photoRect = useMemo(() => rectFrom(design.photo, width, height), [design.photo, width, height]);

    // Remoção de fundo da foto (chroma key local): torna transparente a cor
    // de fundo detectada nas bordas. Nunca envia a foto para fora do aparelho.
    const chroma = useMemo(() => {
        if (!design.removeBackground || !photoImage) {
            return null;
        }
        const effect = getChromaKeyEffect();
        const keyColor = effect ? detectBackgroundColor(photoImage) : null;
        if (!effect || !keyColor) {
            return null;
        }
        return {
            effect,
            uniforms: {
                keyColor,
                tolerance: design.removeBgTolerance ?? 0.14,
                feather: 0.02,
            },
        };
    }, [design.removeBackground, design.removeBgTolerance, photoImage]);

    const gradient = useMemo(() => {
        if (background.type !== 'gradient') {
            return null;
        }
        const colors = background.colors ?? ['#16A34A', '#15803D'];
        return {
            colors,
            ...gradientPoints(background.angle ?? 135, width, height),
        };
    }, [background, width, height]);

    const frame = design.frame;
    const rootStyle = {
        width,
        height,
        backgroundColor: background.type === 'solid' ? background.color : '#FFFFFF',
        overflow: 'hidden',
    };
    if (frame) {
        rootStyle.borderWidth = Math.max(1, frame.width * width);
        rootStyle.borderColor = frame.color;
        rootStyle.borderRadius = frame.radius * width;
    }

    return (<View style={rootStyle}>
      <Canvas style={[styles.canvasFill, { width, height }]}>
        {gradient ? (
        <Rect rect={canvasRect(width, height)}>
          <LinearGradient colors={gradient.colors} start={gradient.start} end={gradient.end}/>
        </Rect>
        ) : (
        <Rect rect={canvasRect(width, height)} color={background.color ?? '#FFFFFF'}/>
        )}
        {photoImage ? (chroma ? (
        <Shader source={chroma.effect} uniforms={chroma.uniforms}>
          <ImageShader image={photoImage} fit="contain" rect={photoRect}/>
        </Shader>
        ) : (
        <Image image={photoImage} rect={photoRect} fit="contain"/>
        )) : null}
      </Canvas>

      <View pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, width, height }}>
        {(design.elements ?? []).map(element => (interactive
                ? (<InteractiveElement key={element.id} element={element} width={width} height={height} data={data} selected={selectedId === element.id} onSelect={onSelect} onChange={onChange} displayScale={displayScale}/>)
                : (<ElementContent key={element.id} element={element} width={width} height={height} data={data}/>)))}
      </View>
    </View>);
}

function canvasRect(width, height) {
    return { x: 0, y: 0, width, height };
}

const styles = StyleSheet.create({
    canvasFill: {
        ...StyleSheet.absoluteFillObject,
    },
    elementHit: {
        width: '100%',
        height: '100%',
    },
    selectedBox: {
        borderWidth: 1.5,
        borderColor: '#2563EB',
        borderStyle: 'dashed',
        borderRadius: 4,
    },
    logoImage: {
        width: '100%',
        height: '100%',
    },
});
