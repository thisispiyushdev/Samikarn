import React, { useRef, useLayoutEffect } from 'react';
import { gsap } from 'gsap';

const CustomCursor = () => {
  const cursorRef = useRef(null);

  useLayoutEffect(() => {
    const el = cursorRef.current;
    if (!el) return undefined;
    if (typeof window !== 'undefined' && !window.matchMedia('(pointer: fine)').matches) {
      return undefined;
    }

    let revealed = false;
    const xTo = gsap.quickTo(el, 'x', { duration: 0.15, ease: 'power2.out' });
    const yTo = gsap.quickTo(el, 'y', { duration: 0.15, ease: 'power2.out' });

    const updateCursor = (e) => {
      if (!revealed) {
        revealed = true;
        el.style.opacity = '1';
      }
      xTo(e.clientX - 12);
      yTo(e.clientY - 12);
    };

    const handleLeave = () => {
      el.style.opacity = '0';
      revealed = false;
    };

    window.addEventListener('mousemove', updateCursor, { passive: true });
    document.addEventListener('mouseleave', handleLeave);
    return () => {
      window.removeEventListener('mousemove', updateCursor);
      document.removeEventListener('mouseleave', handleLeave);
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      style={{ opacity: 0 }}
      className="custom-cursor fixed top-0 left-0 w-6 h-6 rounded-full bg-primary/40 border border-primary/70 mix-blend-multiply pointer-events-none z-[9999] hidden md:block transition-opacity duration-200"
      ref={cursorRef}
    />
  );
};

export default CustomCursor;
