import React, { useEffect, useRef, useState } from 'react';
import { SheetModal } from '@/components/ui/primitives';

const PREVIEW_SIZE = 224;
const EXPORT_SIZE = 256;

export function AvatarCropModal({ src, onClose, onSave, cancelLabel, saveLabel, title }) {
  const [imgSize, setImgSize] = useState({ w: 0, h: 0 });
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const dragRef = useRef(null);
  const imgRef = useRef(null);

  useEffect(() => {
    if (!src) return;
    setZoom(1);
    setOffset({ x: 0, y: 0 });
    const img = new Image();
    img.onload = () => {
      imgRef.current = img;
      setImgSize({ w: img.naturalWidth, h: img.naturalHeight });
    };
    img.src = src;
  }, [src]);

  const baseScale = imgSize.w > 0 && imgSize.h > 0
    ? Math.max(PREVIEW_SIZE / imgSize.w, PREVIEW_SIZE / imgSize.h)
    : 1;
  const renderW = imgSize.w * baseScale * zoom;
  const renderH = imgSize.h * baseScale * zoom;
  const maxX = Math.max(0, (renderW - PREVIEW_SIZE) / 2);
  const maxY = Math.max(0, (renderH - PREVIEW_SIZE) / 2);

  const clampOffset = (x, y, nextZoom = zoom) => {
    const w = imgSize.w * baseScale * nextZoom;
    const h = imgSize.h * baseScale * nextZoom;
    const mx = Math.max(0, (w - PREVIEW_SIZE) / 2);
    const my = Math.max(0, (h - PREVIEW_SIZE) / 2);
    return {
      x: Math.max(-mx, Math.min(mx, x)),
      y: Math.max(-my, Math.min(my, y))
    };
  };

  const handleConfirm = () => {
    const img = imgRef.current;
    if (!img) return;
    const canvas = document.createElement('canvas');
    canvas.width = EXPORT_SIZE;
    canvas.height = EXPORT_SIZE;
    const ctx = canvas.getContext('2d');
    const ratio = EXPORT_SIZE / PREVIEW_SIZE;
    const drawW = renderW * ratio;
    const drawH = renderH * ratio;
    const drawX = (EXPORT_SIZE - drawW) / 2 + offset.x * ratio;
    const drawY = (EXPORT_SIZE - drawH) / 2 + offset.y * ratio;
    ctx.drawImage(img, drawX, drawY, drawW, drawH);
    onSave(canvas.toDataURL('image/jpeg', 0.86));
  };

  return (
    <SheetModal open={Boolean(src)} onClose={onClose} align="bottom" title={title}>
      <div className="flex flex-col items-center gap-4">
        <div
          className="relative w-56 h-56 rounded-full overflow-hidden bg-surface-container border-2 border-primary/40 touch-none select-none cursor-grab active:cursor-grabbing"
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            dragRef.current = { x: e.clientX, y: e.clientY, ox: offset.x, oy: offset.y };
          }}
          onPointerMove={(e) => {
            if (!dragRef.current) return;
            const nx = dragRef.current.ox + (e.clientX - dragRef.current.x);
            const ny = dragRef.current.oy + (e.clientY - dragRef.current.y);
            setOffset(clampOffset(nx, ny));
          }}
          onPointerUp={() => {
            dragRef.current = null;
          }}
          onPointerCancel={() => {
            dragRef.current = null;
          }}
        >
          {src && imgSize.w > 0 && (
            <img
              src={src}
              alt=""
              draggable={false}
              className="pointer-events-none absolute top-1/2 left-1/2 max-w-none"
              style={{
                width: renderW,
                height: renderH,
                transform: `translate(calc(-50% + ${Math.max(-maxX, Math.min(maxX, offset.x))}px), calc(-50% + ${Math.max(-maxY, Math.min(maxY, offset.y))}px))`
              }}
            />
          )}
        </div>

        <input
          type="range"
          min="1"
          max="3"
          step="0.02"
          value={zoom}
          onChange={(e) => {
            const nextZoom = Number(e.target.value);
            setZoom(nextZoom);
            setOffset((prev) => clampOffset(prev.x, prev.y, nextZoom));
          }}
          className="w-full accent-primary cursor-pointer"
        />

        <div className="w-full grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] px-4 rounded-full border border-outline-variant text-[13px] font-semibold cursor-pointer"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            className="min-h-[44px] px-4 rounded-full bg-primary text-on-primary text-[13px] font-semibold cursor-pointer"
          >
            {saveLabel}
          </button>
        </div>
      </div>
    </SheetModal>
  );
}
