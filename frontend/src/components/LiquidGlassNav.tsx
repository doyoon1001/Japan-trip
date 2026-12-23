import React, { useEffect, useRef, useState } from 'react';

interface LiquidGlassNavProps {
  children: React.ReactNode;
  className?: string;
  borderRadius?: number;
  tintOpacity?: number;
}

export function LiquidGlassNav({
  children,
  className = '',
  borderRadius = 24,
  tintOpacity = 0.3,
}: LiquidGlassNavProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const [webglSupported, setWebglSupported] = useState<boolean>(true);
  const [reducedMotion, setReducedMotion] = useState<boolean>(false);

  useEffect(() => {
    // 1. Check prefers-reduced-motion
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mediaQuery.matches);
    const handleMotionChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mediaQuery.addEventListener('change', handleMotionChange);

    // 2. Check WebGL support
    try {
      const canvas = document.createElement('canvas');
      const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
      if (!gl) {
        setWebglSupported(false);
      }
    } catch {
      setWebglSupported(false);
    }

    // Load scripts if WebGL is supported & no reduced motion
    if (webglSupported && !reducedMotion) {
      if (!(window as any).html2canvas) {
        const scriptHtml2Canvas = document.createElement('script');
        scriptHtml2Canvas.src = 'https://cdn.jsdelivr.net/npm/html2canvas@1.4.1/dist/html2canvas.min.js';
        scriptHtml2Canvas.async = true;
        document.body.appendChild(scriptHtml2Canvas);
      }

      if (!document.querySelector('link[href*="glass.css"]')) {
        const link = document.createElement('link');
        link.rel = 'stylesheet';
        link.href = '/liquid-glass/glass.css';
        document.head.appendChild(link);
      }
      if (!document.querySelector('link[href*="styles.css"]')) {
        const link = document.createElement('link');
        link.rel = 'stylesheet';
        link.href = '/liquid-glass/styles.css';
        document.head.appendChild(link);
      }

      if (!(window as any).Container) {
        const scriptContainer = document.createElement('script');
        scriptContainer.src = '/liquid-glass/container.js';
        scriptContainer.async = true;
        document.body.appendChild(scriptContainer);
      }
    }

    return () => {
      mediaQuery.removeEventListener('change', handleMotionChange);
    };
  }, [webglSupported, reducedMotion]);

  useEffect(() => {
    if (!webglSupported || reducedMotion || !wrapperRef.current) return;

    let containerInstance: any = null;
    let observer: ResizeObserver | null = null;

    const checkContainer = setInterval(() => {
      const Container = (window as any).Container;
      const html2canvas = (window as any).html2canvas;
      if (Container && html2canvas && wrapperRef.current && !containerInstance) {
        clearInterval(checkContainer);

        containerInstance = new Container({
          borderRadius,
          type: 'rounded',
          tintOpacity,
        });

        containerInstance.element.style.width = '100%';
        containerInstance.element.style.height = '100%';
        containerInstance.element.style.minHeight = '64px';
        containerInstance.element.style.display = 'flex';
        containerInstance.element.style.alignItems = 'center';
        containerInstance.element.style.justifyContent = 'space-between';

        if (containerRef.current) {
          while (containerRef.current.firstChild) {
            containerInstance.element.appendChild(containerRef.current.firstChild);
          }
          wrapperRef.current.appendChild(containerInstance.element);
          containerInstance.updateSizeFromDOM();
        }

        observer = new ResizeObserver(() => {
          if (containerInstance && typeof containerInstance.updateSizeFromDOM === 'function') {
            containerInstance.updateSizeFromDOM();
          }
        });
        observer.observe(wrapperRef.current);
      }
    }, 100);

    return () => {
      clearInterval(checkContainer);
      if (observer) observer.disconnect();
      if (containerInstance && containerInstance.element && containerInstance.element.parentNode) {
        containerInstance.element.parentNode.removeChild(containerInstance.element);
      }
    };
  }, [webglSupported, reducedMotion, borderRadius, tintOpacity]);

  // Fallback for WebGL not supported or reduced motion enabled
  // High contrast fallback: solid/semi-translucent white with dark text and sharp shadow
  if (!webglSupported || reducedMotion) {
    return (
      <div
        className={`bg-white/95 backdrop-blur-md border border-gray-300 shadow-md rounded-2xl px-6 py-3 flex items-center justify-between text-gray-900 font-semibold ${className}`}
      >
        {children}
      </div>
    );
  }

  return (
    <div
      ref={wrapperRef}
      className={`relative w-full overflow-hidden rounded-2xl shadow-sm ${className}`}
      style={{ minHeight: '64px' }}
    >
      <div
        ref={containerRef}
        className="w-full h-full flex items-center justify-between text-gray-900 font-semibold px-6"
        style={{ zIndex: 2, position: 'relative' }}
      >
        {children}
      </div>
    </div>
  );
}
