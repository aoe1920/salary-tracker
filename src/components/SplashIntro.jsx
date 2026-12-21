import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import appLogo from '@/assets/logo.png';

export function SplashIntro({ onDone }) {
  const [phase, setPhase] = useState('pop');
  const [target, setTarget] = useState(() => {
    const vw = typeof window !== 'undefined' ? window.innerWidth : 390;
    const frameWidth = Math.min(vw, 430);
    const frameLeft = (vw - frameWidth) / 2;
    return {
      dx: frameLeft + 16 + 18 - vw / 2,
      dy: 12 + 18 - (typeof window !== 'undefined' ? window.innerHeight : 844) / 2,
      scale: 36 / 96,
      radius: 26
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
      setTarget({
        dx: rect.left + rect.width / 2 - vw / 2,
        dy: rect.top + rect.height / 2 - vh / 2,
        scale: rect.width / 96,
        radius: Math.round(10 / (rect.width / 96))
      });
    };

    const t1 = setTimeout(() => {
      measure();
      setPhase('dock');
    }, 820);
    const t2 = setTimeout(() => {
      setPhase('done');
      doneRef.current?.();
    }, 1640);

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, []);

  if (phase === 'done') return null;

  return (
    <div
      className={`fixed inset-0 z-[100] flex items-center justify-center ${phase === 'dock' ? 'pointer-events-none' : ''}`}
      aria-hidden="true"
    >
      <motion.div
        initial={{ opacity: 1 }}
        animate={{ opacity: phase === 'dock' ? 0 : 1 }}
        transition={{ duration: 0.62, ease: [0.22, 1, 0.36, 1] }}
        className="absolute inset-0 bg-bg"
      />
      <motion.img
        src={appLogo}
        alt=""
        initial={{ scale: 0.36, opacity: 0, x: 0, y: 0, borderRadius: 26 }}
        animate={
          phase === 'pop'
            ? { scale: 1, opacity: 1, x: 0, y: 0, borderRadius: 26 }
            : { scale: target.scale, opacity: 1, x: target.dx, y: target.dy, borderRadius: target.radius }
        }
        transition={
          phase === 'pop'
            ? { type: 'spring', stiffness: 260, damping: 15, mass: 0.9 }
            : { duration: 0.78, ease: [0.22, 1, 0.36, 1] }
        }
        className="relative z-10 w-24 h-24 object-cover shadow-lg will-change-transform"
        style={{ boxShadow: phase === 'dock' ? 'none' : undefined }}
      />
    </div>
  );
}
