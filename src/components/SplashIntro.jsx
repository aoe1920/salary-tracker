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
  const [phase, setPhase] = useState('play');
  const [target, setTarget] = useState(() => {
    const vw = typeof window !== 'undefined' ? window.innerWidth : 390;
    const vh = typeof window !== 'undefined' ? window.innerHeight : 844;
    const frameWidth = Math.min(vw, 430);
    const frameLeft = (vw - frameWidth) / 2;
    return {
      dx: frameLeft + 12 + 18 - vw / 2,
      dy: 12 + 18 - vh / 2,
      scale: 36 / 96,
      radius: 26
    };
  });
  const doneRef = useRef(onDone);
  doneRef.current = onDone;

  useEffect(() => {
    document.documentElement.dataset.splashActive = 'true';
    const measure = () => {
      const el = document.querySelector('[data-app-logo="header"]');
      if (!el) return;
      const rect = el.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const scale = rect.width / 96;
      setTarget({
        dx: rect.left + rect.width / 2 - vw / 2,
        dy: rect.top + rect.height / 2 - vh / 2,
        scale,
        radius: Math.round(10 / scale)
      });
    };

    const t1 = setTimeout(() => {
      measure();
      setPhase('dock');
    }, 1520);
    const t2 = setTimeout(() => {
      delete document.documentElement.dataset.splashActive;
      setPhase('done');
      doneRef.current?.();
    }, 2680);

    return () => {
      delete document.documentElement.dataset.splashActive;
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, []);

  if (phase === 'done') return null;

  const arcMidX = target.dx * 0.32;
  const arcMidY = target.dy * 0.72 - 42;

  return (
    <div
      className={`fixed inset-0 z-[100] flex items-center justify-center overflow-hidden ${phase === 'dock' ? 'pointer-events-none' : ''}`}
      aria-hidden="true"
    >
      <motion.div
        initial={{ opacity: 1 }}
        animate={{ opacity: phase === 'dock' ? 0 : 1 }}
        transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
        className="absolute inset-0 bg-bg"
      />

      {phase === 'play' && (
        <>
          <motion.div
            initial={{ scale: 0.3, opacity: 0 }}
            animate={{ scale: [0.3, 1.45, 1.1, 1.3], opacity: [0, 0.28, 0.14, 0] }}
            transition={{ duration: 1.45, ease: 'easeOut' }}
            className="absolute w-36 h-36 rounded-full bg-primary/35"
          />
          <motion.div
            initial={{ scaleX: 0.4, opacity: 0 }}
            animate={{ scaleX: [0.4, 1.05, 0.85, 1, 0.72, 1.05, 0.9], opacity: [0, 0.18, 0.12, 0.16, 0.08, 0.16, 0] }}
            transition={{ duration: 1.45, ease: 'easeInOut' }}
            className="absolute w-20 h-3 rounded-full bg-on-surface"
            style={{ transform: 'translateY(64px)' }}
          />
          {SPARKLES.map((s, idx) => (
            <motion.span
              key={idx}
              initial={{ x: 0, y: 0, scale: 0, opacity: 0 }}
              animate={{ x: s.x, y: s.y, scale: [0, 1.2, 0], opacity: [0, 0.95, 0] }}
              transition={{ duration: 0.72, delay: s.delay, ease: [0.22, 1, 0.36, 1] }}
              className="absolute rounded-full"
              style={{ width: s.size, height: s.size, background: s.color }}
            />
          ))}
        </>
      )}

      {phase === 'dock' && (
        <>
          <motion.div
            initial={{ x: target.dx, y: target.dy, scale: 0.92, opacity: 0 }}
            animate={{ x: target.dx, y: target.dy, scale: [0.92, 1.5], opacity: [0, 0.72, 0] }}
            transition={{ duration: 0.5, delay: 0.72, ease: [0.22, 1, 0.36, 1] }}
            className="absolute w-9 h-9 rounded-[10px] border-2 border-primary"
          />
          {[
            { dx: -24, dy: -16, color: '#1a73e8' },
            { dx: 24, dy: -14, color: '#1e8e3e' },
            { dx: -20, dy: 20, color: '#fbbc04' },
            { dx: 22, dy: 18, color: '#06b6d4' }
          ].map((sp, i) => (
            <motion.span
              key={i}
              initial={{ x: target.dx, y: target.dy, scale: 0, opacity: 0 }}
              animate={{ x: target.dx + sp.dx, y: target.dy + sp.dy, scale: [0, 1.15, 0], opacity: [0, 0.9, 0] }}
              transition={{ duration: 0.44, delay: 0.76 + i * 0.02, ease: [0.22, 1, 0.36, 1] }}
              className="absolute w-1.5 h-1.5 rounded-full"
              style={{ background: sp.color }}
            />
          ))}
        </>
      )}

      <motion.img
        src={appLogo}
        alt=""
        initial={{ scale: 0.28, opacity: 0, x: 0, y: 28, rotate: -14, borderRadius: 30 }}
        animate={
          phase === 'play'
            ? {
                scale: [0.28, 1.14, 0.94, 1.05, 1, 1.08, 0.93, 1],
                scaleX: [0.84, 1.1, 0.94, 1.04, 1, 1.06, 0.9, 1],
                scaleY: [1.18, 0.9, 1.08, 0.96, 1, 0.94, 1.12, 1],
                opacity: [0, 1, 1, 1, 1, 1, 1, 1],
                x: [0, 0, 0, -5, 5, 0, 0, 0],
                y: [28, -16, 4, -3, 0, -14, 8, 0],
                rotate: [-14, 7, -5, -11, 10, -4, 0, 0],
                borderRadius: 26
              }
            : {
                scale: [1, 0.88, target.scale * 1.08, target.scale],
                scaleX: [1, 1.1, 0.95, 1],
                scaleY: [1, 0.9, 1.05, 1],
                opacity: 1,
                x: [0, 14, arcMidX, target.dx],
                y: [0, 16, arcMidY, target.dy],
                rotate: [0, 10, -16, 0],
                borderRadius: [26, 26, 26, target.radius]
              }
        }
        transition={
          phase === 'play'
            ? { duration: 1.48, times: [0, 0.2, 0.34, 0.48, 0.62, 0.74, 0.88, 1], ease: 'easeInOut' }
            : { duration: 0.88, times: [0, 0.16, 0.56, 1], ease: [0.22, 1, 0.36, 1] }
        }
        className="relative z-10 w-24 h-24 object-cover shadow-lg will-change-transform"
        style={{ boxShadow: phase === 'dock' ? 'none' : undefined }}
      />
    </div>
  );
}
