import React, { useState } from 'react';
import { Sparkles, Hand, ZoomIn, ShieldCheck } from 'lucide-react';
import { playSurgicalRatchetClick } from '../utils/surgicalAudio';

// ── Authentic PDF Medical Equipment Images ──
import otSuiteImg from '../assets/products/robotic_integrated_ot_suite.jpg';
import endoscopyImg from '../assets/products/video_endoscopy_ultrasound_tower.jpg';
import ultrasoundImg from '../assets/products/acuson_automated_breast_ultrasound.jpg';
import cathLabImg from '../assets/products/hybrid_cath_lab_c_arm_suite.jpg';
import cArmImg from '../assets/products/mobile_c_arm_surgical_suite.jpg';
import biomedicalImg from '../assets/products/biomedical_calibration_workstation.jpg';
import cvent1200tImg from '../assets/products/cardiolabs_cvent1200t_ventilator_real.png';
import cms8000Img from '../assets/products/contec_cms8000_patient_monitor.jpg';
import airvo3Img from '../assets/products/airvo3_device_real.jpg';
import bt350Img from '../assets/products/bistos_bt350_fetal_monitor.jpg';
import ecg300gImg from '../assets/products/contec_ecg300g_machine.jpg';
import cms5100Img from '../assets/products/contec_cms5100_patient_monitor.jpg';
import brioventImg from '../assets/products/briovent_r2_icu_ventilator_real.webp';
import l108Img from '../assets/products/l108_turbine_icu_ventilator_real.jpg';
import neuflowImg from '../assets/products/neuflow_85_neonatal_ventilator.jpg';
import airvo2Img from '../assets/products/airvo2_hfnc_device_real.webp';
import fp950Img from '../assets/products/fp_950_bubble_cpap_system.jpg';
import mr850Img from '../assets/products/mr850_heated_humidifier.jpg';
import crestPumpImg from '../assets/products/crest_syringe_infusion_pump.webp';
import neopuffImg from '../assets/products/neopuff_infant_resuscitator.jpg';
import yonkerImg from '../assets/products/yonker_yk8000c_monitor.jpg';
import medinainImg from '../assets/products/medinain_flare_double_dome_light.jpg';
import sumitCamImg from '../assets/products/sumit_wireless_endoscopy_camera.jpg';
import ptVoluxImg from '../assets/products/pt_volux_infusion_pump.jpg';
import zealImg from '../assets/products/zeal_radiant_warmer.jpg';

interface InstrumentArtworkProps {
  id: string;
  category: string;
  imageUrl?: string;
  className?: string;
  isDetailed?: boolean;
  finish?: 'satin' | 'mirror' | 'tc-gold' | 'ceramic';
  forceActuate?: boolean;
}

export const InstrumentArtwork: React.FC<InstrumentArtworkProps> = ({
  id,
  category,
  imageUrl,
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
  const getProductImage = (productId: string, _cat: string) => {
    if (imageUrl) return imageUrl;

    const pId = productId.toLowerCase();

    if (pId.includes('briovent')) return brioventImg;
    if (pId.includes('l108') || pId.includes('l-108') || pId.includes('l 108')) return l108Img;
    if (pId.includes('neuflow')) return neuflowImg;
    if (pId.includes('airvo2') || pId.includes('airvo-2')) return airvo2Img;
    if (pId.includes('airvo3') || pId.includes('airvo-3') || pId.includes('airvo')) return airvo3Img;
    if (pId.includes('mr850') || pId.includes('humidifier')) return mr850Img;
    if (pId.includes('950') || pId.includes('bubble-cpap') || pId.includes('cpap')) return fp950Img;
    if (pId.includes('neopuff') || pId.includes('resuscitator')) return neopuffImg;
    if (pId.includes('zeal') || pId.includes('warmer')) return zealImg;
    if (pId.includes('bt350') || pId.includes('bistos') || pId.includes('fetal')) return bt350Img;
    if (pId.includes('cms8000')) return cms8000Img;
    if (pId.includes('yk8000') || pId.includes('yonker')) return yonkerImg;
    if (pId.includes('cms5100')) return cms5100Img;
    if (pId.includes('ecg300g') || pId.includes('ecg-300g') || pId.includes('ecg')) return ecg300gImg;
    if (pId.includes('cvent') || pId.includes('ventilator')) return cvent1200tImg;
    if (pId.includes('medinain') || pId.includes('flare') || pId.includes('dome') || pId.includes('light')) return medinainImg;
    if (pId.includes('sumit') || pId.includes('camera') || pId.includes('wireless-endoscopy')) return sumitCamImg;
    if (pId.includes('crest') || pId.includes('syringe')) return crestPumpImg;
    if (pId.includes('volux') || pId.includes('plenumtek') || pId.includes('infusion')) return ptVoluxImg;
    if (pId.includes('robotic') || pId.includes('ot-suite')) return otSuiteImg;
    if (pId.includes('endoscopy') || pId.includes('video-endoscopy')) return endoscopyImg;
    if (pId.includes('ultrasound') || pId.includes('breast') || pId.includes('abvs')) return ultrasoundImg;
    if (pId.includes('cath-lab') || pId.includes('hybrid')) return cathLabImg;
    if (pId.includes('carm') || pId.includes('c-arm') || pId.includes('fluoroscopy')) return cArmImg;
    if (pId.includes('biomedical') || pId.includes('calibration') || pId.includes('workstation')) return biomedicalImg;

    return cvent1200tImg;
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
