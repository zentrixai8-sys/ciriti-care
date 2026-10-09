import React from 'react';
import { Phone, MessageSquare, MapPin, Navigation, Clock, ShieldCheck, Mail, Building } from 'lucide-react';
import { BUSINESS_INFO } from '../data/instrumentsData';

export const ContactSection: React.FC = () => {
  return (
    <section id="contact" className="py-20 bg-slate-50 border-b border-slate-200 scroll-mt-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto mb-16">
          <div className="text-xs font-mono tracking-wider uppercase text-cyan-700 font-semibold mb-2">
            LOCATION & DIRECT ACCESS
          </div>
          <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 text-balance">
            Let's Talk About Your Medical Instrument Requirements
          </h2>
          <p className="mt-4 text-base text-slate-600 leading-relaxed">
            Visit our Raipur operations or connect with our instrument specialists for product samples, catalog inquiries, and institutional supply agreements.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          
          {/* Business Details Card (Col 5) */}
          <div className="lg:col-span-5 bg-white rounded-2xl p-6 sm:p-8 border border-slate-200 shadow-sm flex flex-col justify-between">
            <div className="space-y-6">
              
              <div>
                <div className="inline-flex items-center gap-2 text-xs font-mono text-cyan-700 bg-cyan-50 px-2.5 py-1 rounded border border-cyan-100 font-semibold mb-3">
                  REGISTERED HEALTHCARE HEADQUARTERS
                </div>
                <h3 className="text-2xl font-black text-slate-900 tracking-tight font-display">
                  {BUSINESS_INFO.name}
                </h3>
                <p className="text-xs text-amber-600 font-bold font-mono mt-0.5">
                  {BUSINESS_INFO.tagline}
                </p>
                <div className="mt-2 text-xs text-slate-700 font-medium">
                  Executive Leadership: <strong className="text-slate-950 font-bold">{BUSINESS_INFO.executive}</strong> ({BUSINESS_INFO.designation})
                </div>
              </div>

              {/* Head Office Address */}
              <div className="flex items-start gap-3.5 pt-2">
                <div className="w-9 h-9 rounded-lg bg-slate-100 flex items-center justify-center text-cyan-700 shrink-0 border border-slate-200">
                  <MapPin className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                    <span>Head Office (Raipur)</span>
                    <span className="text-[9px] font-mono bg-cyan-50 text-cyan-700 px-1.5 py-0.2 rounded border border-cyan-200">HQ</span>
                  </h4>
                  <p className="text-xs sm:text-sm text-slate-700 mt-1 leading-snug">
                    {BUSINESS_INFO.headOffice}
                  </p>
                </div>
              </div>

              {/* Branch Office Address */}
              <div className="flex items-start gap-3.5">
                <div className="w-9 h-9 rounded-lg bg-slate-100 flex items-center justify-center text-amber-600 shrink-0 border border-slate-200">
                  <Building className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                    <span>Branch Office (Bilaspur)</span>
                    <span className="text-[9px] font-mono bg-amber-50 text-amber-700 px-1.5 py-0.2 rounded border border-amber-200">Branch</span>
                  </h4>
                  <p className="text-xs sm:text-sm text-slate-700 mt-1 leading-snug">
                    {BUSINESS_INFO.branchOffice}
                  </p>
                </div>
              </div>

              {/* Direct Cell & Hotline */}
              <div className="flex items-start gap-3.5">
                <div className="w-9 h-9 rounded-lg bg-slate-100 flex items-center justify-center text-cyan-700 shrink-0 border border-slate-200">
                  <Phone className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                    Executive Hotline & Cell
                  </h4>
                  <a
                    href={`tel:${BUSINESS_INFO.phone}`}
                    className="text-base font-bold font-mono text-cyan-800 hover:text-cyan-950 block mt-0.5"
                  >
                    {BUSINESS_INFO.displayPhone}
                  </a>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Available for surgical procurement, equipment supply & technical service
                  </p>
                </div>
              </div>

              {/* Email & Web */}
              <div className="flex items-start gap-3.5">
                <div className="w-9 h-9 rounded-lg bg-slate-100 flex items-center justify-center text-cyan-700 shrink-0 border border-slate-200">
                  <Mail className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                    Official Communication
                  </h4>
                  <a
                    href={`mailto:${BUSINESS_INFO.email}`}
                    className="text-xs font-mono text-slate-700 hover:text-cyan-700 block mt-0.5"
                  >
                    Email: <span className="font-semibold text-slate-900">{BUSINESS_INFO.email}</span>
                  </a>
                  <span className="text-xs font-mono text-slate-700 block mt-0.5">
                    Web: <span className="font-semibold text-cyan-700">{BUSINESS_INFO.website}</span>
                  </span>
                </div>
              </div>

            </div>

            {/* Required Action Buttons: Call Now, WhatsApp Us, Get Directions */}
            <div className="mt-8 pt-6 border-t border-slate-100 space-y-2.5">
              <div className="grid grid-cols-2 gap-2.5">
                <a
                  href={`tel:${BUSINESS_INFO.phone}`}
                  className="flex items-center justify-center gap-2 py-3 px-4 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors shadow-xs"
                >
                  <Phone className="w-3.5 h-3.5 text-cyan-400" />
                  <span>Call Now</span>
                </a>

                <a
                  href={BUSINESS_INFO.whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-center gap-2 py-3 px-4 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition-colors shadow-xs"
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  <span>WhatsApp Us</span>
                </a>
              </div>

              <a
                href={BUSINESS_INFO.mapUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full flex items-center justify-center gap-2 py-2.5 px-4 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg border border-slate-200 transition-colors"
              >
                <Navigation className="w-3.5 h-3.5 text-cyan-700" />
                <span>Get Directions (Google Maps)</span>
              </a>
            </div>

          </div>

          {/* Embedded Google Maps Style Location Section (Col 7) */}
          <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden flex flex-col">
            
            {/* Map Header Bar */}
            <div className="px-5 py-3.5 bg-slate-900 text-white flex items-center justify-between border-b border-slate-800">
              <div className="flex items-center gap-2">
                <MapPin className="w-4 h-4 text-cyan-400" />
                <span className="text-xs font-mono font-medium text-slate-200">
                  Sarona, Wallfort Salasar, Raipur
                </span>
              </div>
              <a
                href={BUSINESS_INFO.mapUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[11px] font-mono text-cyan-400 hover:text-white underline"
              >
                Open in Maps App
              </a>
            </div>

            {/* Interactive Clean Map Canvas */}
            <div className="relative flex-1 min-h-[340px] bg-slate-100 overflow-hidden">
              <iframe
                title="Ciriti Care Location Map"
                src="https://maps.google.com/maps?q=Sarona%2C%20Wallfort%20Salasar%2C%20Raipur%2C%20Chhattisgarh&t=&z=14&ie=UTF8&iwloc=&output=embed"
                className="w-full h-full min-h-[350px] border-0"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
              />

              {/* Floating Location Overlay Badge */}
              <div className="absolute bottom-4 left-4 bg-white/95 backdrop-blur-md rounded-lg p-3 shadow-lg border border-slate-200 max-w-xs pointer-events-none hidden sm:block">
                <div className="text-xs font-bold text-slate-900">CIRITI CARE</div>
                <div className="text-[11px] text-slate-600">Sarona, Wallfort Salasar, Raipur, CG</div>
                <div className="text-[10px] text-cyan-700 font-mono mt-1">Direct Surgical Supply Depot</div>
              </div>
            </div>

            {/* Map Bottom Metadata */}
            <div className="p-4 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between text-xs text-slate-600 gap-2">
              <div className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-500" />
                <span>Serving all Raipur hospitals, AIIMS Raipur vicinity & CG districts</span>
              </div>
              <span className="font-mono text-[11px] text-slate-400">Lat: 21.2372° N · Long: 81.5794° E</span>
            </div>

          </div>

        </div>

      </div>
    </section>
  );
};
