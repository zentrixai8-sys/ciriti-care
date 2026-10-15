import React from 'react';
import { Building2 } from 'lucide-react';

interface ClientLogo {
  name: string;
  logo: string;
}

// Hospitals and institutions served by Criti Care (logos in public/clients/logos)
const CLIENTS: ClientLogo[] = [
  { name: 'AIIMS Raipur', logo: '/clients/logos/aiims-raipur.webp' },
  { name: 'Apollo Hospital', logo: '/clients/logos/apollo-hospital.webp' },
  { name: 'Narayana Multispeciality Hospital', logo: '/clients/logos/narayana-multispeciality-hospital.webp' },
  { name: 'Ramkrishna CARE Hospitals', logo: '/clients/logos/ramkrishna-care-hospitals.webp' },
  { name: 'Shri Balaji Group of Hospitals', logo: '/clients/logos/shri-balaji-hospitals.webp' },
  { name: 'ILS Hospitals', logo: '/clients/logos/ils-hospitals.webp' },
  { name: 'Mamta Superspeciality Hospital', logo: '/clients/logos/mamta-superspeciality-hospital.webp' },
  { name: 'Radiant Cancer Hospital', logo: '/clients/logos/radiant-cancer-hospital.webp' },
  { name: 'Shri Venkatesh Superspeciality Hospital', logo: '/clients/logos/shri-venkatesh-hospital.webp' },
  { name: 'Mahadev Hospital', logo: '/clients/logos/mahadev-hospital.webp' },
  { name: 'Bal Gopal Children Hospital', logo: '/clients/logos/bal-gopal-children-hospital.webp' },
  { name: 'Star Children Hospital', logo: '/clients/logos/star-children-hospital.webp' },
  { name: 'Shri Shishu Bhawan', logo: '/clients/logos/shri-shishu-bhawan.webp' },
  { name: 'Krishna Multispeciality Hospital', logo: '/clients/logos/krishna-multispeciality-hospital.webp' },
  { name: 'Shri Ram Care Hospital', logo: '/clients/logos/shri-ram-care-hospital.webp' },
  { name: 'Shree Narayana Hospital', logo: '/clients/logos/shree-narayana-hospital.webp' },
  { name: 'Heritage Hospital', logo: '/clients/logos/heritage-hospital.webp' },
  { name: 'Suyash Hospital', logo: '/clients/logos/suyash-hospital.webp' },
  { name: 'Ekta Hospital', logo: '/clients/logos/ekta-hospital.webp' },
  { name: 'OM Hospital', logo: '/clients/logos/om-hospital.webp' },
];

const half = Math.ceil(CLIENTS.length / 2);
const ROWS = [CLIENTS.slice(0, half), CLIENTS.slice(half)];

const LogoTile: React.FC<{ client: ClientLogo; hidden?: boolean }> = ({ client, hidden }) => (
  <div
    className="client-tile group relative shrink-0 w-32 sm:w-52 h-[72px] sm:h-28 rounded-xl sm:rounded-2xl bg-white flex items-center justify-center p-3 sm:p-5 shadow-[0_10px_30px_-12px_rgba(0,0,0,0.6)] ring-1 ring-white/10 transition-all duration-300 hover:-translate-y-1.5 hover:shadow-[0_20px_40px_-12px_rgba(34,211,238,0.45)] hover:ring-cyan-300/70"
    aria-hidden={hidden}
    title={client.name}
  >
    <img
      src={client.logo}
      alt={hidden ? '' : client.name}
      loading="lazy"
      decoding="async"
      draggable={false}
      className="max-h-full max-w-full object-contain select-none"
    />
    {/* Name label on hover */}
    <span className="pointer-events-none absolute left-1/2 -bottom-3 -translate-x-1/2 translate-y-1 opacity-0 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-300 whitespace-nowrap rounded-full bg-slate-900 border border-cyan-500/40 px-2.5 py-0.5 text-[10px] font-semibold text-cyan-200 shadow-lg">
      {client.name}
    </span>
  </div>
);

export const ClientLogoWall: React.FC = () => (
  <div className="relative">
    {/* Heading */}
    <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-8">
      <div>
        <div className="inline-flex items-center gap-2 text-[11px] font-mono font-bold uppercase tracking-[0.2em] text-cyan-300">
          <Building2 className="w-3.5 h-3.5" />
          Our Clients
        </div>
        <h3 className="mt-2 text-2xl sm:text-3xl font-black text-white font-display">
          Hospitals that trust Criti Care<span className="text-cyan-400">.</span>
        </h3>
      </div>
      <div className="flex items-baseline gap-2">
        <span className="text-4xl font-black font-display text-transparent bg-clip-text bg-gradient-to-r from-cyan-300 to-sky-400">
          {CLIENTS.length}+
        </span>
        <span className="text-xs font-mono uppercase tracking-wider text-slate-400">Hospitals &amp; Institutions</span>
      </div>
    </div>

    {/* Two marquee rows moving in opposite directions; hover pauses */}
    <div className="client-wall relative space-y-2 sm:space-y-6 py-1 sm:py-3 [mask-image:linear-gradient(to_right,transparent,#000_8%,#000_92%,transparent)] [-webkit-mask-image:linear-gradient(to_right,transparent,#000_8%,#000_92%,transparent)]">
      {ROWS.map((row, r) => (
        <div key={r} className="overflow-hidden py-3">
          <div className={`client-track flex w-max ${r === 1 ? 'client-track--reverse' : ''}`}>
            {[0, 1].map((dup) => (
              <div key={dup} className="flex shrink-0 gap-3 sm:gap-6 pr-3 sm:pr-6">
                {row.map((c) => (
                  <LogoTile key={`${dup}-${c.name}`} client={c} hidden={dup === 1} />
                ))}
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  </div>
);
