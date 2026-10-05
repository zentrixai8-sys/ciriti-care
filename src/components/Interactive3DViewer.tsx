import React, { useEffect, useRef } from 'react';

/**
 * -----------------------------------------------------------------------------
 * Interactive3DViewer
 * Compatible with Framer Interactive3DViewer component
 * (https://framer.com/m/Interactive3DViewer-nTn47S.js@4q4EPuwYBuI0Yj31mcPU)
 * Powered by @google/model-viewer
 * -----------------------------------------------------------------------------
 */

export interface Interactive3DViewerProps {
  modelFile?: string;
  backgroundColor?: string;
  autoRotate?: boolean;
  cameraControls?: boolean;
  shadowIntensity?: number;
  exposure?: number;
  environmentImage?: 'neutral' | 'legacy' | string;
  cameraOrbit?: string;
  fieldOfView?: string;
  className?: string;
  style?: React.CSSProperties;
  poster?: string;
  alt?: string;
  children?: React.ReactNode;
}

export const Interactive3DViewer: React.FC<Interactive3DViewerProps> = ({
  modelFile,
  backgroundColor = 'transparent',
  autoRotate = true,
  cameraControls = true,
  shadowIntensity = 1.2,
  exposure = 1.1,
  environmentImage = 'neutral',
  cameraOrbit,
  fieldOfView,
  className = '',
  style = {},
  poster,
  alt = 'Cardiolabs Cvent-1200T ICU Ventilator 3D Model',
  children,
}) => {
  const viewerRef = useRef<HTMLElement | null>(null);

  // Load Google Model Viewer script dynamically if not present
  useEffect(() => {
    if (typeof document === 'undefined') return;
    const scriptId = 'google-model-viewer-script';
    if (!document.getElementById(scriptId)) {
      const script = document.createElement('script');
      script.id = scriptId;
      script.type = 'module';
      script.src = 'https://unpkg.com/@google/model-viewer/dist/model-viewer.min.js';
      document.head.appendChild(script);
    }
  }, []);

  return (
    <div
      className={`relative w-full h-full overflow-hidden ${className}`}
      style={{ backgroundColor, ...style }}
    >
      {modelFile ? (
        <model-viewer
          ref={viewerRef}
          src={modelFile}
          alt={alt}
          poster={poster}
          style={{ width: '100%', height: '100%', outline: 'none' }}
          {...(autoRotate ? { 'auto-rotate': true, 'rotation-per-second': '18deg' } : {})}
          {...(cameraControls ? { 'camera-controls': true, 'touch-action': 'pan-y' } : {})}
          shadow-intensity={shadowIntensity}
          shadow-softness="0.8"
          exposure={exposure}
          environment-image={environmentImage}
          camera-orbit={cameraOrbit || '25deg 75deg 2.2m'}
          min-camera-orbit="auto auto 1m"
          max-camera-orbit="auto auto 4m"
          field-of-view={fieldOfView || '32deg'}
          interaction-prompt="auto"
          ar
          ar-modes="webxr scene-viewer quick-look"
          loading="eager"
        >
          {children}
        </model-viewer>
      ) : (
        <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center text-slate-400 font-sans relative overflow-hidden bg-gradient-to-b from-slate-900 via-[#071326] to-slate-950">
          {/* Subtle medical grid background */}
          <div className="absolute inset-0 bg-[radial-gradient(#0284c7_1px,transparent_1px)] [background-size:16px_16px] opacity-20 pointer-events-none" />
          
          <div className="relative w-16 h-16 rounded-2xl bg-gradient-to-br from-cyan-500/20 via-blue-500/10 to-indigo-500/20 border border-cyan-500/30 flex items-center justify-center mb-4 shadow-[0_0_30px_rgba(6,182,212,0.2)]">
            <div className="w-8 h-8 rounded-lg border border-cyan-400/40 flex items-center justify-center rotate-45 animate-[spin_12s_linear_infinite]">
              <div className="w-4 h-4 bg-cyan-400/30 rounded-xs" />
            </div>
            <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-cyan-400 shadow-[0_0_8px_#22d3ee] animate-ping" />
          </div>
          <span className="text-xs font-mono font-bold tracking-widest uppercase text-cyan-400 bg-cyan-950/60 border border-cyan-800/60 px-2.5 py-0.5 rounded-full mb-2">
            3D Spatial Viewport
          </span>
          <p className="text-sm font-semibold text-slate-200 tracking-tight">Interactive Medical 3D Engine</p>
          <p className="text-xs text-slate-400 mt-1 max-w-xs">Supports glTF 2.0 / GLB high-precision surgical instruments</p>
        </div>
      )}
    </div>
  );
};

export default Interactive3DViewer;
