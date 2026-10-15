import React from 'react';

interface BrandLogoProps {
  /** `dark` = for dark backgrounds (white ECG line), `light` = original colours for light backgrounds */
  variant?: 'dark' | 'light';
  className?: string;
  /** Load immediately (above-the-fold placements like the navbar and hero) */
  eager?: boolean;
}

/**
 * Official Criti Care Medical Equipments logo lockup:
 * "Cc" emblem + ECG line + CRITI CARE / MEDICAL EQUIPMENTS + "A Complete Healthcare Solutions".
 * Rendered from the official artwork so the name always appears in the same format.
 */
export const BrandLogo: React.FC<BrandLogoProps> = ({ variant = 'dark', className = 'h-12 w-auto', eager = false }) => (
  <img
    src={variant === 'dark' ? '/images/criti_care_logo_full_dark.webp' : '/images/criti_care_logo_full.webp'}
    alt="Criti Care Medical Equipments - A Complete Healthcare Solutions"
    width={1409}
    height={366}
    loading={eager ? 'eager' : 'lazy'}
    decoding="async"
    draggable={false}
    className={`select-none object-contain ${className}`}
  />
);
