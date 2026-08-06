/**
 * Renderização de uma foto com os ajustes de edição aplicados via Skia.
 *
 * A foto original NUNCA é alterada: corte, rotação, zoom, pan e filtros
 * são parâmetros não destrutivos aplicados na hora de desenhar.
 */
import React from 'react';
import { ColorMatrix, Group, Image, Rect, Skia, } from '@shopify/react-native-skia';
import { buildColorMatrix, buildSharpenKernel } from './filters';

/** Constrói a matriz que mapeia o recorte da foto para o retângulo alvo. */
export function buildPhotoTransform(image, edits, frame, cover = true) {
    const iw = image.width();
    const ih = image.height();
    const crop = edits.crop ?? { x: 0, y: 0, w: 1, h: 1 };
    const cw = crop.w * iw;
    const ch = crop.h * ih;
    const cx = (crop.x + crop.w / 2) * iw;
    const cy = (crop.y + crop.h / 2) * ih;
    const rot = ((edits.rotation ?? 0) % 360 + 360) % 360;
    const rad = (rot * Math.PI) / 180;
    const sideways = Math.abs(rot % 180) >= 89 && Math.abs(rot % 180) <= 91;
    const effCw = sideways ? ch : cw;
    const effCh = sideways ? cw : ch;
    const zoom = Math.max(edits.zoom ?? 1, 1);
    const base = cover
        ? Math.max(frame.width / effCw, frame.height / effCh)
        : Math.min(frame.width / effCw, frame.height / effCh);
    const scale = base * zoom;
    const extraX = Math.max(frame.width * zoom - frame.width, 0) / 2;
    const extraY = Math.max(frame.height * zoom - frame.height, 0) / 2;
    const panX = (edits.pan?.x ?? 0) * extraX;
    const panY = (edits.pan?.y ?? 0) * extraY;
    const m = Skia.Matrix();
    m.translate(frame.x + frame.width / 2 + panX, frame.y + frame.height / 2 + panY);
    m.scale(scale, scale);
    if (edits.flipH) {
        m.scale(-1, 1);
    }
    if (edits.flipV) {
        m.scale(1, -1);
    }
    m.rotate(rad);
    m.translate(-cx, -cy);
    return m;
}

/**
 * Desenha a foto dentro de `frame` (retângulo em coordenadas do canvas)
 * aplicando rotação, corte, zoom/pan e os filtros de cor/nitidez.
 */
export default function PhotoCanvas({ image, edits, frame, cover = true }) {
    if (!image || !frame) {
        return <Rect rect={frame ?? { x: 0, y: 0, width: 10, height: 10 }} color="#E2E8F0" />;
    }
    const colorMatrix = buildColorMatrix(edits);
    const sharp = (edits.sharpen ?? 0) > 0
        ? Skia.ImageFilter.MakeMatrixConvolution(3, 3, buildSharpenKernel(edits.sharpen), 1, 0, 1, 1, 0, false)
        : null;
    const source = { x: 0, y: 0, width: image.width(), height: image.height() };
    const matrix = buildPhotoTransform(image, edits, frame, cover);
    // Aplica a ColorMatrix e (se presente) o filtro de nitidez via ImageFilter
    return (
    <Group clip={frame}>
      <Group matrix={matrix}>
        <ColorMatrix matrix={colorMatrix}>
          <Image image={image} rect={source} fit="fill" filter={sharp ?? undefined} />
        </ColorMatrix>
      </Group>
    </Group>);
}
