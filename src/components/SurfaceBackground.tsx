import React from 'react';
import { rgba, overlayColor } from '../data/themes';

/**
 * Camada de fundo (imagem) renderizada ATRÁS do conteúdo, permitindo desfoque
 * (blur) sem borrar a interface. Use dentro de um wrapper `relative`.
 */
export function SurfaceBackground({
  imageUrl,
  dark,
  bgColor,
  opacity = 1,
  blur = 0,
}: {
  imageUrl: string;
  dark?: boolean;
  bgColor?: string;
  opacity?: number;
  blur?: number;
}) {
  const dim = Math.min(1, Math.max(0, 1 - opacity));
  return (
    <div aria-hidden className="absolute inset-0 overflow-hidden pointer-events-none" style={{ zIndex: 0 }}>
      <div
        className="absolute inset-0"
        style={{
          backgroundImage: `url("${imageUrl}")`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          // scale evita bordas transparentes causadas pelo blur
          filter: blur ? `blur(${blur}px)` : undefined,
          transform: blur ? 'scale(1.08)' : undefined,
        }}
      />
      {dim > 0 && <div className="absolute inset-0" style={{ backgroundColor: rgba(overlayColor(dark, bgColor), dim) }} />}
    </div>
  );
}
