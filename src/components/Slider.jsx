/**
 * Controle deslizante horizontal reutilizável (gesture-handler + reanimated).
 * Chama `onChange` durante o arraste e `onSlidingComplete` ao soltar.
 */
import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View, } from 'react-native';
import { Gesture, GestureDetector, } from 'react-native-gesture-handler';
import Animated, { runOnJS, useAnimatedStyle, useSharedValue, } from 'react-native-reanimated';
import { colors, radius } from '../theme/colors';

function clamp(value, min, max) {
    return Math.min(Math.max(value, min), max);
}

export default function Slider({ label, value, min = 0, max = 1, onChange, onSlidingComplete, onSlidingStart, style }) {
    const [trackWidth, setTrackWidth] = useState(0);
    const fraction = clamp((value - min) / (max - min), 0, 1);
    const position = useSharedValue(fraction);
    const startFraction = useSharedValue(fraction);

    useEffect(() => {
        position.value = clamp((value - min) / (max - min), 0, 1);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [value, min, max]);

    function notifyStart() {
        onSlidingStart?.();
    }
    function notifyChange(next) {
        onChange?.(next);
    }
    function notifyComplete(next) {
        onSlidingComplete?.(next);
    }

    const gesture = Gesture.Pan()
        .onBegin(() => {
            startFraction.value = position.value;
            runOnJS(notifyStart)();
        })
        .onUpdate(event => {
            if (trackWidth <= 0) {
                return;
            }
            const frac = Math.min(Math.max(startFraction.value + event.translationX / trackWidth, 0), 1);
            position.value = frac;
            const next = min + frac * (max - min);
            runOnJS(notifyChange)(next);
        })
        .onEnd(() => {
            const frac = Math.min(Math.max(position.value, 0), 1);
            const next = min + frac * (max - min);
            runOnJS(notifyComplete)(next);
        });

    const thumbStyle = useAnimatedStyle(() => ({
        transform: [{ translateX: position.value * trackWidth }],
    }));

    return (<View style={[styles.container, style]}>
      <View style={styles.labelRow}>
        <Text style={styles.label}>{label}</Text>
        <Text style={styles.value}>{value.toFixed(2)}</Text>
      </View>
      <View style={styles.track} onLayout={event => setTrackWidth(event.nativeEvent.layout.width)}>
        <View style={[styles.fill, { width: `${fraction * 100}%` }]}/>
        <GestureDetector gesture={gesture}>
          <Animated.View style={[styles.thumb, thumbStyle]}>
            <View style={styles.thumbInner}/>
          </Animated.View>
        </GestureDetector>
      </View>
    </View>);
}

const styles = StyleSheet.create({
    container: {
        marginBottom: 12,
    },
    labelRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: 6,
    },
    label: {
        fontSize: 13,
        fontWeight: '600',
        color: colors.text,
    },
    value: {
        fontSize: 13,
        color: colors.textMuted,
        fontVariant: ['tabular-nums'],
    },
    track: {
        height: 32,
        justifyContent: 'center',
    },
    fill: {
        height: 6,
        borderRadius: radius.full,
        backgroundColor: colors.primary,
        position: 'absolute',
        left: 0,
        alignSelf: 'flex-start',
    },
    thumb: {
        position: 'absolute',
        left: -14,
        top: 0,
        width: 28,
        height: 28,
        alignItems: 'center',
        justifyContent: 'center',
    },
    thumbInner: {
        width: 18,
        height: 18,
        borderRadius: radius.full,
        backgroundColor: colors.white,
        borderWidth: 2,
        borderColor: colors.primary,
    },
});
