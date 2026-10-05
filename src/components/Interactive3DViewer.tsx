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
        // @ts-expect-error model-viewer is a standard custom element registered by @google/model-viewer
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
        <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center text-slate-400 font-sans">
          <div className="w-12 h-12 rounded-2xl bg-slate-800/80 border border-slate-700 flex items-center justify-center mb-3">
            <span className="text-xl">📦</span>
          </div>
          <p className="text-sm font-medium text-slate-300">Add GLB or GLTF model</p>
          <p className="text-xs text-slate-500 mt-1">Google Model-Viewer 3D Container</p>
        </div>
      )}
    </div>
  );
};

export default Interactive3DViewer;
