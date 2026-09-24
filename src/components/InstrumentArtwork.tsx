import React, { useState } from 'react';
import { Sparkles, Hand, ZoomIn, ShieldCheck } from 'lucide-react';
import { playSurgicalRatchetClick } from '../utils/surgicalAudio';

import scissorsImg from '../assets/images/surgical_scissors_tc_1790249619939.jpg';
import needleHolderImg from '../assets/images/needle_holder_tc_1790249639288.jpg';
import forcepsImg from '../assets/images/tissue_forceps_adson_1790249663906.jpg';
import clampsImg from '../assets/images/hemostatic_kelly_forceps_1790249694238.jpg';
import retractorImg from '../assets/images/surgical_retractor_weitlaner_1790249714534.jpg';
import scalpelImg from '../assets/images/surgical_scalpel_handles_1790249797766.jpg';
import trayImg from '../assets/images/surgical_or_tray_stage_1790249738670.jpg';

interface InstrumentArtworkProps {
  id: string;
  category: string;
  className?: string;
  isDetailed?: boolean;
  finish?: 'satin' | 'mirror' | 'tc-gold' | 'ceramic';
  forceActuate?: boolean;
}

export const InstrumentArtwork: React.FC<InstrumentArtworkProps> = ({
  id,
  category,
  className = "w-full h-52",
  isDetailed = false,
  finish = 'satin',
  forceActuate = false,
}) => {
  const [isHovered, setIsHovered] = useState<boolean>(false);
  const [touchActuated, setTouchActuated] = useState<boolean>(false);
  const [viewMode, setViewMode] = useState<'photo' | 'cad'>('photo');

  const isActuated = forceActuate || touchActuated;

  // Map instrument ID or category to high-fidelity studio asset
  const getProductImage = (productId: string, cat: string) => {
    const pId = productId.toLowerCase();
    const c = cat.toLowerCase();

    if (pId.includes('scissors') || c.includes('scissors')) return scissorsImg;
    if (pId.includes('needle-holder') || c.includes('needle')) return needleHolderImg;
    if (pId.includes('forceps') || pId.includes('adson') || pId.includes('debakey') || c.includes('forceps')) return forcepsImg;
    if (pId.includes('retractor') || pId.includes('weitlaner') || pId.includes('langenbeck') || c.includes('retractors')) return retractorImg;
    if (pId.includes('clamp') || pId.includes('mosquito') || pId.includes('kocher') || pId.includes('kelly')) return clampsImg;
    if (pId.includes('scalpel') || pId.includes('suction') || pId.includes('cannula') || c.includes('operating')) return scalpelImg;
    if (pId.includes('set') || pId.includes('tray') || pId.includes('kit') || pId.includes('basket')) return trayImg;
    
    return scissorsImg;
  };

  const imageSrc = getProductImage(id, category);

  const handleTouchActuation = (e: React.MouseEvent) => {
    e.stopPropagation();
    playSurgicalRatchetClick();
    setTouchActuated(true);
    setTimeout(() => setTouchActuated(false), 800);
  };

  return (
    <div
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      className={`relative overflow-hidden bg-gradient-to-b from-slate-900 via-[#0a1628] to-[#071326] flex items-center justify-center select-none ${className}`}
    >
      {/* Precision Sterilization Mat Grid Overlay */}
      <div 
        className="absolute inset-0 opacity-[0.07] pointer-events-none"
        style={{
          backgroundImage: `
            linear-gradient(to right, #38bdf8 1px, transparent 1px),
            linear-gradient(to bottom, #38bdf8 1px, transparent 1px)
          `,
          backgroundSize: '24px 24px',
        }}
      />

      {/* Radial Operating Room Surgical Luminaire Spotlight */}
      <div 
        className="absolute inset-0 pointer-events-none transition-opacity duration-700"
        style={{
          background: isHovered
            ? 'radial-gradient(circle at 50% 45%, rgba(14, 165, 233, 0.28) 0%, rgba(6, 182, 212, 0.1) 45%, transparent 75%)'
            : 'radial-gradient(circle at 50% 45%, rgba(14, 165, 233, 0.16) 0%, rgba(6, 182, 212, 0.05) 40%, transparent 70%)',
        }}
      />

      {/* Ultra-High-Fidelity Studio Image of Instrument */}
      <div className="relative w-full h-full flex items-center justify-center p-3">
        <img
          src={imageSrc}
          alt={`Ciriti Care ${id} German Surgical Instrument`}
          loading="lazy"
          className={`w-full h-full object-cover rounded-xl transition-all duration-700 filter drop-shadow-[0_12px_20px_rgba(0,0,0,0.6)] ${
            isHovered ? 'scale-105 brightness-105 contrast-105' : 'scale-100 brightness-100'
          } ${isActuated ? 'doctor-ratchet-action' : ''}`}
        />

        {/* Specular Glint Sheen on Hover */}
        <div 
          className={`absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent pointer-events-none transition-transform duration-1000 transform -skew-x-12 ${
            isHovered ? 'translate-x-full' : '-translate-x-full'
          }`}
        />
      </div>

      {/* Surgical Fiducial Reticle Marks */}
      <div className="absolute top-2 left-2 pointer-events-none flex items-center gap-1 opacity-50">
        <div className="w-1.5 h-1.5 border-t border-l border-cyan-400" />
        <span className="text-[8px] font-mono tracking-widest text-cyan-400">DIN 58298</span>
      </div>
      <div className="absolute bottom-2 right-2 pointer-events-none flex items-center gap-1 opacity-50">
        <span className="text-[8px] font-mono tracking-widest text-cyan-400">HRC 56±2</span>
        <div className="w-1.5 h-1.5 border-b border-r border-cyan-400" />
      </div>

      {/* Millimeter Metric Scale Ruler at Bottom */}
      <div className="absolute bottom-1 left-4 right-4 pointer-events-none opacity-30 flex items-end justify-between h-2 border-b border-cyan-500/50">
        {[...Array(11)].map((_, i) => (
          <div
            key={i}
            className={`w-[1px] bg-cyan-400 ${i % 5 === 0 ? 'h-2' : 'h-1'}`}
          />
        ))}
      </div>

      {/* Spring Tactile Actuation Feedback Ripple */}
      {isActuated && (
        <div className="absolute inset-0 bg-cyan-400/10 backdrop-brightness-125 animate-ping pointer-events-none rounded-xl" />
      )}
    </div>
  );
};
