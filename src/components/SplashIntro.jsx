import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import appLogo from '@/assets/logo.png';

const SPARKLES = [
  { x: -64, y: -42, delay: 0.24, size: 7, color: '#1a73e8' },
  { x: 66, y: -38, delay: 0.28, size: 6, color: '#1e8e3e' },
  { x: -58, y: 34, delay: 0.34, size: 5, color: '#fbbc04' },
  { x: 62, y: 32, delay: 0.3, size: 6, color: '#06b6d4' },
  { x: -16, y: -68, delay: 0.22, size: 5, color: '#8ab4f8' },
  { x: 24, y: -62, delay: 0.32, size: 5, color: '#34a853' }
];

export function SplashIntro({ onDone }) {
  const [phase, setPhase] = useState('idle');
  const [target, setTarget] = useState(() => {
    const vw = typeof window !== 'undefined' ? window.innerWidth : 390;
    const vh = typeof window !== 'undefined' ? window.innerHeight : 844;
    const frameWidth = Math.min(vw, 430);
    const frameLeft = (vw - frameWidth) / 2;
    const cx = frameLeft + 12 + 18;
    const cy = 12 + 18;
    return {
      cx,
      cy,
      size: 36,
      dx: cx - vw / 2,
      dy: cy - vh / 2,
      scale: 36 / 96
    };
  });
  const doneRef = useRef(onDone);
  doneRef.current = onDone;

  useEffect(() => {
    const measure = () => {
      const el = document.querySelector('[data-app-logo="header"]');
      if (!el) return;
      const rect = el.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      setTarget({
        cx,
        cy,
        size: rect.width,
        dx: cx - vw / 2,
        dy: cy - vh / 2,
        scale: rect.width / 96
      });
    };

    let raf2 = 0;
    let t1 = 0;
    let t2 = 0;
    const raf1 = requestAnimationFrame(() => {
      measure();
      raf2 = requestAnimationFrame(() => {
        measure();
        setPhase('play');
        t1 = window.setTimeout(() => {
          measure();
          setPhase('dock');
        }, 1480);
        t2 = window.setTimeout(() => {
          setPhase('done');
          doneRef.current?.();
        }, 2560);
      });
    });

    return () => {
      cancelAnimationFrame(raf1);
      if (raf2) cancelAnimationFrame(raf2);
      if (t1) clearTimeout(t1);
      if (t2) clearTimeout(t2);
    };
  }, []);

  if (phase === 'done') return null;

  const isDock = phase === 'dock';
  const isPlay = phase === 'play';
  const arcMidX = target.dx * 0.32;
  const arcMidY = target.dy * 0.72 - 42;

  return (
    <div
      className={`fixed inset-0 z-[100] flex items-center justify-center overflow-hidden ${isDock ? 'pointer-events-none' : ''}`}
      aria-hidden="true"
    >
      <motion.div
        initial={{ opacity: 1 }}
        animate={{ opacity: isDock ? 0 : 1 }}
        transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
        className="absolute inset-0 bg-bg will-change-[opacity]"
      />

      <motion.div
        initial={{ scale: 0.3, opacity: 0 }}
        animate={isPlay ? { scale: [0.3, 1.45, 1.1, 1.3], opacity: [0, 0.28, 0.14, 0] } : { opacity: 0 }}
        transition={{ duration: isPlay ? 1.42 : 0.18, ease: 'easeOut' }}
        className="absolute w-36 h-36 rounded-full bg-primary/35 will-change-transform"
      />
      <motion.div
        initial={{ scaleX: 0.4, opacity: 0 }}
        animate={
          isPlay
            ? { scaleX: [0.4, 1.05, 0.85, 1, 0.72, 1.05, 0.9], opacity: [0, 0.18, 0.12, 0.16, 0.08, 0.16, 0] }
            : { opacity: 0 }
        }
        transition={{ duration: isPlay ? 1.42 : 0.18, ease: 'easeInOut' }}
        className="absolute w-20 h-3 rounded-full bg-on-surface will-change-transform"
        style={{ y: 64 }}
      />
      {SPARKLES.map((s, idx) => (
        <motion.span
          key={idx}
          initial={{ x: 0, y: 0, scale: 0, opacity: 0 }}
          animate={
            isPlay
              ? { x: s.x, y: s.y, scale: [0, 1.2, 0], opacity: [0, 0.95, 0] }
              : { opacity: 0 }
          }
          transition={{ duration: isPlay ? 0.72 : 0.15, delay: isPlay ? s.delay : 0, ease: [0.22, 1, 0.36, 1] }}
          className="absolute rounded-full will-change-transform"
          style={{ width: s.size, height: s.size, background: s.color }}
        />
      ))}

      <motion.div
        style={{
          left: target.cx,
          top: target.cy,
          width: target.size,
          height: target.size,
          x: '-50%',
          y: '-50%'
        }}
        initial={{ scale: 0.96, opacity: 0 }}
        animate={isDock ? { scale: [0.96, 1.32], opacity: [0, 0.42, 0] } : { scale: 0.96, opacity: 0 }}
        transition={{ duration: 0.38, delay: isDock ? 0.72 : 0, ease: [0.22, 1, 0.36, 1] }}
        className="fixed rounded-[10px] border border-primary/70 pointer-events-none will-change-transform"
      />
      <motion.div
        style={{
          left: target.cx,
          top: target.cy,
          width: target.size,
          height: target.size,
          x: '-50%',
          y: '-50%'
        }}
        initial={{ scale: 0.96, opacity: 0 }}
        animate={isDock ? { scale: [0.96, 1.5], opacity: [0, 0.22, 0] } : { scale: 0.96, opacity: 0 }}
        transition={{ duration: 0.44, delay: isDock ? 0.78 : 0, ease: [0.22, 1, 0.36, 1] }}
        className="fixed rounded-[12px] border border-primary/45 pointer-events-none will-change-transform"
      />

      <motion.img
        src={appLogo}
        alt=""
        width={96}
        height={96}
        decoding="sync"
        initial={{ scale: 0.28, opacity: 0, x: 0, y: 28, rotate: -14 }}
        animate={
          isDock
            ? {
                scale: [1, 0.88, target.scale * 1.1, target.scale * 0.96, target.scale],
                opacity: 1,
                x: [0, 14, arcMidX, target.dx, target.dx],
                y: [0, 16, arcMidY, target.dy, target.dy],
                rotate: [0, 10, -14, 0, 0]
              }
            : isPlay
              ? {
                  scale: [0.28, 1.12, 0.95, 1.04, 1, 1.07, 0.94, 1],
                  opacity: [0, 1, 1, 1, 1, 1, 1, 1],
                  x: [0, 0, 0, -5, 5, 0, 0, 0],
                  y: [28, -16, 4, -3, 0, -14, 8, 0],
                  rotate: [-14, 7, -5, -11, 10, -4, 0, 0]
                }
              : { scale: 0.28, opacity: 0, x: 0, y: 28, rotate: -14 }
        }
        transition={
          isDock
            ? { duration: 0.88, times: [0, 0.16, 0.56, 0.84, 1], ease: [0.22, 1, 0.36, 1] }
            : isPlay
              ? { duration: 1.44, times: [0, 0.2, 0.34, 0.48, 0.62, 0.74, 0.88, 1], ease: 'easeInOut' }
              : { duration: 0 }
        }
        className="relative z-10 w-24 h-24 rounded-[26px] object-cover will-change-transform transform-gpu"
      />
    </div>
  );
}
