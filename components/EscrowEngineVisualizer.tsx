'use client';

import { ShieldCheck, Lock, MapPin, Sparkles } from 'lucide-react';
import { formatPKR } from '@/lib/kiraman';

interface EscrowEngineProps {
  availableBudget: number;
  lockedEscrow: number;
  paidSupplier: number;
  isUrdu: boolean;
  compact?: boolean;
}

export default function EscrowEngineVisualizer({
  availableBudget,
  lockedEscrow,
  paidSupplier,
  isUrdu,
  compact = false,
}: EscrowEngineProps) {
  const initialBudget = Math.max(1, availableBudget + lockedEscrow + paidSupplier);
  const budgetLeftPct = Math.max(0, Math.min(100, Math.round((availableBudget / initialBudget) * 100)));
  const budgetUsedPct = 100 - budgetLeftPct;

  // Real financial progress + demo-visible architectural lift so even 1-2 orders visibly build floors
  const rawConstructionPct = (paidSupplier / initialBudget) * 100;
  const visualBuildPct =
    paidSupplier <= 0
      ? 8 // Foundation laid at start
      : Math.min(100, Math.max(22, Math.round(rawConstructionPct * 4.5 + 18)));

  const hasLockedFunds = lockedEscrow > 0;
  const hasPaidFunds = paidSupplier > 0;
  const flowAnimClass = isUrdu ? 'animate-cash-rtl' : 'animate-cash-ltr';

  // 14 stacked gold coins representing 100% of the budget tower
  const totalCoins = 14;
  const activeCoins = Math.max(1, Math.round((budgetLeftPct / 100) * totalCoins));

  // 4 building floors that construct progressively from bottom to top
  const floors = [
    { id: 4, labelEn: 'Roof & Parapet', labelUr: 'چھت اور پیراپیٹ', threshold: 82 },
    { id: 3, labelEn: 'First Floor', labelUr: 'پہلی منزل', threshold: 58 },
    { id: 2, labelEn: 'Ground Floor', labelUr: 'گراؤنڈ فلور', threshold: 34 },
    { id: 1, labelEn: 'Foundation & Plinth', labelUr: 'بنیاد اور پلنتھ', threshold: 5 },
  ];

  return (
    <div className="rounded-3xl bg-gradient-to-br from-[#0E1525] via-[#0A101D] to-[#060911] text-white border border-white/12 p-5 sm:p-6 shadow-[0_24px_60px_rgba(0,0,0,0.45)] relative overflow-hidden">
      {/* Ambient Radial Lighting */}
      <div className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-80 h-44 rounded-full bg-amber-500/12 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 right-10 w-64 h-40 rounded-full bg-emerald-500/12 blur-3xl" />

      {/* Top Engine Status Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-5 border-b border-white/10 relative z-10">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
          <span className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-300">
            {isUrdu ? 'کراماً لائیو ایسکرو انجن' : 'Kiraman Live Escrow Engine'}
          </span>
        </div>
        <span className="text-[11px] font-semibold text-slate-400 tabular-nums">
          {isUrdu
            ? `بجٹ استعمال: ${budgetUsedPct}% • تعمیر مکمل: ${visualBuildPct}%`
            : `Budget Allocated: ${budgetUsedPct}% • Site Built: ${visualBuildPct}%`}
        </span>
      </div>

      {/* 3-Stage Visual Pipeline: Coin Tower -> Escrow Vault -> Rising Building */}
      <div
        className={`grid ${
          compact
            ? 'grid-cols-1 gap-4 pt-5'
            : 'grid-cols-1 md:grid-cols-[1fr_auto_1.1fr_auto_1fr] items-stretch gap-3 md:gap-2 pt-6'
        } relative z-10`}
      >
        {/* LEFT NODE: TALL TOWER OF GOLD COINS (BUDGET REMAINING) */}
        <div className="rounded-2xl bg-white/[0.04] border border-white/10 p-4 flex flex-col justify-between relative">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-amber-400/15 text-amber-300 border border-amber-400/30">
              {isUrdu ? 'بجٹ ٹاور' : 'Budget Tower'}
            </span>
            <span className="text-xs font-extrabold text-amber-300 tabular-nums">
              {budgetLeftPct}% {isUrdu ? 'باقی' : 'Left'}
            </span>
          </div>

          {/* Visual Coin Stack */}
          <div className="my-4 h-36 flex flex-col items-center justify-end relative">
            <div className="w-24 flex flex-col-reverse gap-[3px]">
              {Array.from({ length: totalCoins }).map((_, idx) => {
                const isPresent = idx < activeCoins;
                const isTopCoin = idx === activeCoins - 1;
                return (
                  <div
                    key={idx}
                    className={`h-2 w-full rounded-full transition-all duration-500 border ${
                      isPresent
                        ? isTopCoin && hasLockedFunds
                          ? 'bg-gradient-to-r from-amber-300 via-yellow-200 to-amber-400 border-yellow-100 shadow-[0_0_12px_rgba(251,191,36,0.9)] -translate-y-0.5'
                          : 'bg-gradient-to-r from-amber-500 via-amber-300 to-amber-500 border-amber-200/70 shadow-xs'
                        : 'bg-white/[0.03] border-dashed border-white/10 opacity-35'
                    }`}
                  />
                );
              })}
            </div>
            {/* Base Pedestal */}
            <div className="w-28 h-1.5 rounded-full bg-slate-700 mt-1" />
          </div>

          <div>
            <p className="text-[11px] font-medium text-slate-400">
              {isUrdu ? 'باقی دستیاب بجٹ' : 'Remaining Budget'}
            </p>
            <p className="text-lg sm:text-xl font-extrabold text-white tabular-nums mt-0.5">
              {formatPKR(availableBudget)}
            </p>
          </div>
        </div>

        {/* CONDUIT 1: COINS PEELING INTO VAULT */}
        <div className={`flex flex-col items-center justify-center ${compact ? 'py-1' : 'px-1'}`}>
          <div className={`${compact ? 'w-1 h-9' : 'w-1 h-8 md:w-20 md:h-1.5'} rounded-full bg-white/10 relative overflow-visible`}>
            <div
              className={`absolute inset-0 rounded-full transition-opacity duration-500 ${
                hasLockedFunds ? 'bg-gradient-to-r from-amber-400 to-yellow-300 opacity-90' : 'bg-amber-400/30 opacity-40'
              }`}
            />
            <div
              className={`hidden md:flex items-center justify-center w-6 h-6 rounded-full bg-amber-400 text-slate-950 font-extrabold text-[10px] shadow-[0_0_16px_rgba(251,191,36,0.95)] absolute top-1/2 ${flowAnimClass}`}
            >
              Rs
            </div>
          </div>
          <span className="text-[10px] font-bold text-amber-300 mt-2 whitespace-nowrap">
            {isUrdu ? '1. سکے والٹ میں لاک' : '1. Coins to Vault'}
          </span>
        </div>

        {/* CENTER NODE: KIRAMAN ESCROW VAULT */}
        <div className="rounded-3xl bg-gradient-to-b from-amber-500/15 via-[#131D31] to-[#0B111E] border-2 border-amber-400/50 p-5 shadow-[0_0_40px_rgba(245,158,11,0.18)] flex flex-col justify-between relative">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-1 rounded-full bg-amber-400/20 text-amber-300 border border-amber-400/40">
              {isUrdu ? 'محفوظ ایسکرو والٹ' : 'Escrow Vault'}
            </span>
            <span className="text-[11px] font-bold text-emerald-400">
              {hasLockedFunds ? (isUrdu ? 'فنڈز لاک ہیں' : 'Custody Active') : (isUrdu ? 'تیار' : 'Standby')}
            </span>
          </div>

          {/* Metallic Vault Door Emblem */}
          <div className="my-4 flex items-center justify-center">
            <div className={`w-24 h-24 rounded-full border-4 ${hasLockedFunds ? 'border-amber-400 shadow-[0_0_30px_rgba(251,191,36,0.35)]' : 'border-slate-700'} bg-[#0B111E] flex items-center justify-center relative transition-all duration-500`}>
              <div className="w-16 h-16 rounded-full border border-dashed border-amber-300/50 flex items-center justify-center bg-amber-400/10">
                <Lock className={`w-7 h-7 ${hasLockedFunds ? 'text-amber-300' : 'text-slate-400'} stroke-[2.3]`} />
              </div>
              <span className="absolute -bottom-1 -right-1 w-7 h-7 rounded-full bg-emerald-500 text-slate-950 flex items-center justify-center border-2 border-[#0E1525] shadow-md">
                <ShieldCheck className="w-4 h-4 stroke-[2.8]" />
              </span>
            </div>
          </div>

          <div>
            <p className="text-[11px] font-semibold text-amber-200/80">
              {isUrdu ? 'والٹ میں محفوظ رقم' : 'Locked in Vault'}
            </p>
            <p className="text-2xl font-extrabold text-amber-400 tabular-nums mt-0.5">
              {formatPKR(lockedEscrow)}
            </p>
            <div className="mt-2.5 pt-2.5 border-t border-white/10 flex items-center gap-1.5 text-[10px] font-semibold text-slate-300">
              <MapPin className="w-3 h-3 text-emerald-400 shrink-0" />
              <span>
                {isUrdu
                  ? 'تصدیق شدہ ڈیلیوری پر خودکار ادائیگی'
                  : 'Releases to supplier on GPS + Photo PoD'}
              </span>
            </div>
          </div>
        </div>

        {/* CONDUIT 2: VAULT RELEASE TO BUILD SITE */}
        <div className={`flex flex-col items-center justify-center ${compact ? 'py-1' : 'px-1'}`}>
          <div className={`${compact ? 'w-1 h-9' : 'w-1 h-8 md:w-20 md:h-1.5'} rounded-full bg-white/10 relative overflow-visible`}>
            <div
              className={`absolute inset-0 rounded-full transition-opacity duration-500 ${
                hasPaidFunds ? 'bg-gradient-to-r from-amber-400 to-emerald-400 opacity-95' : 'bg-emerald-400/25 opacity-35'
              }`}
            />
            <div
              style={{ animationDelay: '1.3s' }}
              className={`hidden md:flex items-center justify-center w-6 h-6 rounded-full bg-emerald-400 text-slate-950 font-extrabold text-[10px] shadow-[0_0_16px_rgba(52,211,153,0.95)] absolute top-1/2 ${flowAnimClass}`}
            >
              Rs
            </div>
          </div>
          <span className="text-[10px] font-bold text-emerald-300 mt-2 whitespace-nowrap">
            {isUrdu ? '2. ادائیگی اور تعمیر' : '2. Build & Pay'}
          </span>
        </div>

        {/* RIGHT NODE: PROGRESSIVE BUILDING CONSTRUCTION */}
        <div className="rounded-2xl bg-white/[0.04] border border-emerald-500/30 p-4 flex flex-col justify-between relative">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-400/30">
              {isUrdu ? 'تعمیراتی پیش رفت' : 'Villa Progress'}
            </span>
            <span className="text-xs font-extrabold text-emerald-400 tabular-nums flex items-center gap-1">
              {hasPaidFunds && <Sparkles className="w-3 h-3" />}
              {visualBuildPct}% {isUrdu ? 'مکمل' : 'Built'}
            </span>
          </div>

          {/* Progressive 4-Stage Villa Structure */}
          <div className="my-4 h-36 flex flex-col items-center justify-end">
            {/* Roof Cap */}
            <div
              className={`w-28 h-2.5 rounded-t-lg transition-all duration-700 border ${
                visualBuildPct >= 82
                  ? 'bg-emerald-400 border-emerald-200 shadow-[0_0_15px_rgba(52,211,153,0.5)]'
                  : 'bg-white/[0.03] border-dashed border-white/15'
              }`}
            />

            {/* Floors Stacking Upwards */}
            <div className="w-26 flex flex-col gap-1 mt-0.5">
              {floors.slice(1).map((floor) => {
                const isBuilt = visualBuildPct >= floor.threshold;
                return (
                  <div
                    key={floor.id}
                    className={`h-7 w-full rounded-md px-2 flex items-center justify-between transition-all duration-700 border ${
                      isBuilt
                        ? 'bg-gradient-to-r from-emerald-500/30 to-teal-500/25 border-emerald-400/70 text-emerald-100 shadow-xs'
                        : 'bg-white/[0.02] border-dashed border-white/15 text-slate-600'
                    }`}
                  >
                    {/* Architectural Windows */}
                    <div className="flex items-center gap-1.5">
                      <span className={`w-2.5 h-3 rounded-xs ${isBuilt ? 'bg-amber-300/90 shadow-[0_0_6px_rgba(253,224,71,0.7)]' : 'bg-white/5'}`} />
                      <span className={`w-2.5 h-3 rounded-xs ${isBuilt ? 'bg-amber-300/90 shadow-[0_0_6px_rgba(253,224,71,0.7)]' : 'bg-white/5'}`} />
                    </div>
                    <span className="text-[9px] font-bold truncate">
                      {isUrdu ? floor.labelUr : floor.labelEn}
                    </span>
                  </div>
                );
              })}
            </div>

            {/* Ground Concrete Slab */}
            <div className="w-32 h-2 rounded-full bg-emerald-500/40 border border-emerald-400/50 mt-1" />
          </div>

          <div>
            <p className="text-[11px] font-medium text-slate-400">
              {isUrdu ? 'سپلائر کو براہِ راست ادا شدہ' : 'Disbursed to Suppliers'}
            </p>
            <p className="text-lg sm:text-xl font-extrabold text-emerald-400 tabular-nums mt-0.5">
              {formatPKR(paidSupplier)}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}