import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import appLogo from '@/assets/logo.png';

export function SplashIntro({ onDone }) {
  const [phase, setPhase] = useState('pop');

  useEffect(() => {
    const t1 = setTimeout(() => setPhase('dock'), 520);
    const t2 = setTimeout(() => {
      setPhase('done');
      onDone?.();
    }, 1020);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [onDone]);

  if (phase === 'done') return null;

  const vw = typeof window !== 'undefined' ? window.innerWidth : 390;
  const vh = typeof window !== 'undefined' ? window.innerHeight : 844;
  const frameWidth = Math.min(vw, 430);
  const frameLeft = (vw - frameWidth) / 2;
  const targetCenterX = frameLeft + 16 + 18;
  const targetCenterY = 12 + 18;
  const deltaX = targetCenterX - vw / 2;
  const deltaY = targetCenterY - vh / 2;

  return (
    <motion.div
      initial={{ opacity: 1 }}
      animate={{ opacity: phase === 'dock' ? 0 : 1 }}
      transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
      className={`fixed inset-0 z-[100] bg-bg flex items-center justify-center ${phase === 'dock' ? 'pointer-events-none' : ''}`}
      aria-hidden="true"
    >
      <motion.img
        src={appLogo}
        alt=""
        initial={{ scale: 0.38, opacity: 0, x: 0, y: 0 }}
        animate={
          phase === 'pop'
            ? { scale: 1, opacity: 1, x: 0, y: 0 }
            : { scale: 0.375, opacity: 0.9, x: deltaX, y: deltaY }
        }
        transition={
          phase === 'pop'
            ? { type: 'spring', stiffness: 360, damping: 16, mass: 0.8 }
            : { duration: 0.44, ease: [0.32, 0.72, 0, 1] }
        }
        className="w-24 h-24 rounded-[26px] object-cover shadow-xl"
      />
    </motion.div>
  );
}
