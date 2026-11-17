import { SkeletonBlock } from './LoadingSkeleton';
import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { ChevronRight, ArrowUpRight } from 'lucide-react';
const EASE = [0.2, 0.8, 0.25, 1] as const;
const DASHBOARD_MACHINES = [
  { name: 'BRIOVENT R2', image: '/products/cutouts/briovent_r2_icu_ventilator_real.webp' },
  { name: 'CVENT-1200T', image: '/products/cutouts/cardiolabs_cvent1200t_ventilator_real.webp' },
  { name: 'L108', image: '/products/cutouts/l108_turbine_icu_ventilator_real.webp' },
];
export function DashboardToday({ activity, actionLabel, onOpen, loading = false }: { loading?: boolean; activity: string; actionLabel: string; onOpen: () => void }) {
  const still = useReducedMotion();
  const reduceMotion = still;
  const [machineIndex, setMachineIndex] = useState(0);
  useEffect(() => {
    if (still) return;
    const timer = window.setInterval(() => { if (!document.hidden) setMachineIndex((i) => (i + 1) % DASHBOARD_MACHINES.length); }, 3500);
    return () => window.clearInterval(timer);
  }, [still]);
  const machine = DASHBOARD_MACHINES[machineIndex];
  const today = new Date();
  return (
<motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: EASE }}
          className="relative isolate overflow-hidden rounded-[1.75rem] bg-[#2b2b2b] p-5 text-white shadow-xl"
        >
          <div aria-hidden className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-[#f6d55c]/25 blur-3xl" />
          <div aria-hidden="true" className="pointer-events-none absolute bottom-4 right-1 h-4 w-28 rounded-[50%] bg-black/50 blur-md sm:right-4 sm:w-36" />
          <div aria-hidden="true" className="pointer-events-none absolute bottom-4 right-0 top-2 w-[100px] overflow-hidden [perspective:600px] sm:right-2 sm:w-[120px]">
            <AnimatePresence initial={false}>
            <motion.div key={machine.name}
              initial={reduceMotion ? false : { x: '100%', opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              exit={{ x: '-100%', opacity: 0 }}
              transition={{ duration: 0.65, ease: EASE }}
              className="absolute inset-0">
            <img
              src={machine.image}
              alt=""
              className="h-full w-full object-contain drop-shadow-[8px_12px_8px_rgba(0,0,0,0.55)] [transform:rotateY(-12deg)_rotateZ(3deg)]"
            />
            </motion.div>
            </AnimatePresence>
          </div>
          <div className="relative flex items-center gap-2 pr-[96px] sm:gap-3 sm:pr-[132px]">
            <div className="flex h-16 w-12 shrink-0 flex-col items-center justify-center rounded-2xl bg-white/10 ring-1 ring-white/15 sm:w-16">
              <span className="text-2xl font-semibold leading-none">{today.getDate()}</span>
              <span className="text-[10px] font-semibold uppercase tracking-wider text-[#f6d55c]">
                {today.toLocaleDateString('en-IN', { month: 'short' })}
              </span>
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#f6d55c]">Today</p>
              <p className="truncate text-base">{today.toLocaleDateString('en-IN', { weekday: 'long' })}</p>
              <p className="mt-0.5 truncate text-[10px] leading-4 text-white/85 sm:text-xs">
                {loading ? <SkeletonBlock className="h-2 w-28 max-w-full align-middle" /> : activity}
              </p>
            </div>
          </div>
          <button
            onClick={onOpen}
            className="relative mt-4 inline-flex items-center gap-1 rounded-full bg-[#f6d55c] px-3 py-2 text-xs font-medium text-[#2b2b2b]"
          >
            {actionLabel} <ChevronRight className="h-3.5 w-3.5" />
          </button>
          <span className="pointer-events-none absolute bottom-2 right-3 text-[8px] font-semibold tracking-[0.12em] text-white/85">{machine.name}</span>
        </motion.div>
  );
}
export function DashboardCatalog({ onOpen }: { onOpen: () => void }) {
  return (
<section className="dashboard-catalog">
          <div className="mb-3 flex items-center justify-between"><h3 className="text-sm font-semibold text-slate-900">Equipment spotlight</h3><button onClick={onOpen} className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-700">Catalog <ChevronRight className="h-3 w-3" /></button></div>
          <div className="flex snap-x snap-mandatory gap-3 overflow-x-auto pb-2">
            {DASHBOARD_MACHINES.map((product, index) => (
              <button key={product.name} onClick={onOpen} className="w-[45%] min-w-[135px] max-w-[190px] shrink-0 snap-start overflow-hidden rounded-2xl border border-slate-300 bg-slate-100 p-2 text-left shadow-sm">
                <div className={`relative flex h-24 items-center justify-center rounded-xl ${index === 0 ? 'bg-sky-50' : index === 1 ? 'bg-amber-50' : 'bg-rose-50'}`}><img src={product.image} alt={product.name} loading="lazy" className="h-20 w-full object-contain drop-shadow-md" /></div>
                <div className="px-1 pb-1 pt-2"><h4 className="text-xs font-semibold text-slate-900">{product.name}</h4><p className="mt-0.5 text-[10px] font-medium text-slate-700">ICU ventilator</p><span className="mt-2 flex items-center justify-between text-[10px] font-semibold text-slate-700">View in catalog <ArrowUpRight className="h-3 w-3" /></span></div>
              </button>
            ))}
          </div>
        </section>
  );
}
