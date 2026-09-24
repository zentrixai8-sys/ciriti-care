import React, { useState } from 'react';
import { ArrowUpRight, Layers, Sparkles } from 'lucide-react';
import { CATEGORIES } from '../data/instrumentsData';

interface CategoriesSectionProps {
  onSelectCategory: (categoryId: string) => void;
}

export const CategoriesSection: React.FC<CategoriesSectionProps> = ({ onSelectCategory }) => {
  const [hoveredCat, setHoveredCat] = useState<string | null>(null);

  return (
    <section id="categories" className="py-20 bg-slate-50 border-b border-slate-200 relative overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative">
        
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto mb-16">
          <div className="inline-flex items-center gap-2 text-xs font-mono tracking-wider uppercase text-cyan-800 font-semibold mb-2">
            <Layers className="w-3.5 h-3.5" />
            <span>OPERATING THEATER CLASSIFICATION</span>
          </div>
          <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 text-balance font-display">
            Explore Our Surgical Instruments
          </h2>
          <p className="mt-4 text-base text-slate-600 leading-relaxed">
            Standardized hospital surgical suites, day surgery clinics, and tertiary care institutions trust Ciriti Care for certified, passivated operative instrumentation.
          </p>
        </div>

        {/* 10 Categories Grid with Juicy Tactile Spring & Metallic Glint */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-5">
          {CATEGORIES.map((cat, idx) => (
            <div
              key={cat.id}
              onClick={() => onSelectCategory(cat.id)}
              onMouseEnter={() => setHoveredCat(cat.id)}
              onMouseLeave={() => setHoveredCat(null)}
              className="juicy-specimen-card group relative flex flex-col justify-between bg-white rounded-2xl border border-slate-200/90 p-5 shadow-xs hover:border-cyan-400/80 cursor-pointer overflow-hidden"
            >
              {/* Specular Glint */}
              <div className="juicy-glint" />

              <div>
                {/* Visual Header / Index & Reference */}
                <div className="flex items-center justify-between pb-3 mb-3 border-b border-slate-100">
                  <span className="font-mono text-xs font-bold text-slate-400">
                    {(idx + 1).toString().padStart(2, '0')}
                  </span>
                  <span className="text-[11px] font-mono text-cyan-800 bg-cyan-50 px-2 py-0.5 rounded-full border border-cyan-100 font-semibold flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-cyan-500 animate-pulse" />
                    <span>{cat.instrumentCount}+ Tools</span>
                  </span>
                </div>

                {/* Category Title */}
                <h3 className="text-base font-bold text-slate-900 group-hover:text-cyan-700 transition-colors leading-snug font-display">
                  {cat.name}
                </h3>

                {/* Short Description */}
                <p className="mt-2 text-xs text-slate-600 line-clamp-3 leading-relaxed">
                  {cat.description}
                </p>

                {/* Featured Tools Example */}
                <div className="mt-3 pt-2 text-[11px] text-slate-500 font-mono">
                  <span className="text-slate-400 block text-[10px] uppercase tracking-wider mb-0.5">Core Line:</span>
                  <span className="text-slate-700 font-medium">{cat.featuredInstrument}</span>
                </div>
              </div>

              {/* View Products CTA with Juicy Arrow Knob */}
              <div className="mt-5 pt-3 border-t border-slate-100">
                <div className="w-full flex items-center justify-between text-xs font-semibold text-slate-800 group-hover:text-cyan-700 transition-colors py-1">
                  <span>Filter Catalogue</span>
                  <div className="juicy-btn w-7 h-7 rounded-full bg-slate-100 group-hover:bg-cyan-600 group-hover:text-white flex items-center justify-center transition-colors shadow-xs">
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </div>
                </div>
              </div>

            </div>
          ))}
        </div>

      </div>
    </section>
  );
};
