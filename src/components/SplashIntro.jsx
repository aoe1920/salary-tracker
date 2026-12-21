import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import appLogo from '@/assets/logo.png';

export function SplashIntro({ onDone }) {
  const [phase, setPhase] = useState('play');
  const [target, setTarget] = useState(() => {
    const vw = typeof window !== 'undefined' ? window.innerWidth : 390;
    const vh = typeof window !== 'undefined' ? window.innerHeight : 844;
    const frameWidth = Math.min(vw, 430);
    const frameLeft = (vw - frameWidth) / 2;
    return {
      dx: frameLeft + 16 + 18 - vw / 2,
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
    }, 1550);
    const t2 = setTimeout(() => {
      delete document.documentElement.dataset.splashActive;
      setPhase('done');
      doneRef.current?.();
    }, 2480);

    return () => {
      delete document.documentElement.dataset.splashActive;
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, []);

  if (phase === 'done') return null;

  const arcMidX = target.dx * 0.34;
  const arcMidY = target.dy * 0.72 - 36;

  return (
    <div
      className={`fixed inset-0 z-[100] flex items-center justify-center ${phase === 'dock' ? 'pointer-events-none' : ''}`}
      aria-hidden="true"
    >
      <motion.div
        initial={{ opacity: 1 }}
        animate={{ opacity: phase === 'dock' ? 0 : 1 }}
        transition={{ duration: 0.72, ease: [0.22, 1, 0.36, 1] }}
        className="absolute inset-0 bg-bg"
      />
      <motion.img
        src={appLogo}
        alt=""
        initial={{ scale: 0.3, opacity: 0, x: 0, y: 24, rotate: -14, borderRadius: 30 }}
        animate={
          phase === 'play'
            ? {
                scale: [0.3, 1.12, 0.94, 1.04, 1, 1.06, 0.94, 1],
                scaleX: [0.85, 1.08, 0.95, 1.03, 1, 1.04, 0.92, 1],
                scaleY: [1.15, 0.92, 1.06, 0.97, 1, 0.96, 1.1, 1],
                opacity: [0, 1, 1, 1, 1, 1, 1, 1],
                x: [0, 0, 0, -4, 4, 0, 0, 0],
                y: [24, -14, 4, -2, 0, -10, 6, 0],
                rotate: [-14, 6, -4, -10, 9, -3, 0, 0],
                borderRadius: 26
              }
            : {
                scale: [1, 0.9, target.scale * 1.06, target.scale],
                scaleX: [1, 1.08, 0.96, 1],
                scaleY: [1, 0.92, 1.04, 1],
                opacity: 1,
                x: [0, 12, arcMidX, target.dx],
                y: [0, 14, arcMidY, target.dy],
                rotate: [0, 8, -14, 0],
                borderRadius: [26, 26, 26, target.radius]
              }
        }
        transition={
          phase === 'play'
            ? { duration: 1.48, times: [0, 0.2, 0.34, 0.48, 0.62, 0.74, 0.88, 1], ease: 'easeInOut' }
            : { duration: 0.9, times: [0, 0.16, 0.56, 1], ease: [0.22, 1, 0.36, 1] }
        }
        className="relative z-10 w-24 h-24 object-cover shadow-lg will-change-transform"
        style={{ boxShadow: phase === 'dock' ? 'none' : undefined }}
      />
    </div>
  );
}
