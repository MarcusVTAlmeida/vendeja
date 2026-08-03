/**
 * Renderiza `children` em um espaço de desenho `width x height` (px)
 * exibido no tamanho reduzido que cabe na tela.
 *
 * Em vez de escalar via `transform` (que quebra a composição do canvas
 * Skia no Android/Fabric), os filhos recebem o tamanho de exibição via
 * render-prop `{ width, height }` e desenham já nesse tamanho. A captura
 * em alta resolução é feita com react-native-view-shot `width`/`height`.
 */
import React from 'react';
import { useWindowDimensions, View } from 'react-native';

export default function ScaledArt({ width, height, innerRef, children, style, maxWidth, maxHeight }) {
    const window = useWindowDimensions();
    const limitW = maxWidth ?? window.width * 0.94;
    const limitH = maxHeight ?? window.height * 0.82;
    const scale = Math.min(limitW / width, limitH / height, 1);
    const dispW = width * scale;
    const dispH = height * scale;
    const child = typeof children === 'function'
        ? children({ width: dispW, height: dispH })
        : React.cloneElement(children, { width: dispW, height: dispH });
    return (<View style={[{
            width: dispW,
            height: dispH,
            overflow: 'hidden',
        }, style]}>
      <View ref={innerRef} collapsable={false} style={{ width: dispW, height: dispH }}>
        {child}
      </View>
    </View>);
}
