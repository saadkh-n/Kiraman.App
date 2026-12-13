'use client';

import React, { useState, useMemo } from 'react';
import {
  HardHat,
  Store,
  Wallet,
  Camera,
  MapPin,
  Search,
  X,
  Receipt,
  Eye,
  ArrowUpRight,
  RefreshCw,
  Phone,
  MessageCircle,
  Star,
  AlertTriangle,
  PackageCheck,
} from 'lucide-react';
import {
  formatPKR,
  type KiramanProfile,
  type KiramanProject,
  type KiramanListing,
  type KiramanOrder,
  type KiramanFraudLog,
} from '@/lib/kiraman';

export type WorkspaceTab = 'home' | 'project' | 'history' | 'search';

interface ContractorWorkspaceProps {
  activeTab: WorkspaceTab;
  setActiveTab: (tab: WorkspaceTab) => void;
  currentUser: KiramanProfile;
  activeProj: KiramanProject | null;
  projects: KiramanProject[];
  selectProject: (projectId: string) => void;
  listings: KiramanListing[];
  suppliers: KiramanProfile[];
  orders: KiramanOrder[];
  fraudLogs: KiramanFraudLog[];
  podPhotoMap: Record<string, string>;
  busy: boolean;
  presentationMode: boolean;
  onNotify: (type: 'tap' | 'success' | 'error' | 'alert') => void;
  onRefresh: () => void;
  onOpenMarketplace: (preselected?: KiramanListing) => void;
  onOpenSupplierStore: (supplier: KiramanProfile) => void;
  onOpenContractorPortfolio: (contractor: KiramanProfile) => void;
  onTriggerPodCamera: (order: KiramanOrder) => void;
  onInspectOrder: (order: KiramanOrder) => void;
  onViewReceipt: (order: KiramanOrder) => void;
}

const APPLE_BTN =
  'transition-all duration-150 select-none active:scale-[0.97] active:opacity-85 cursor-pointer';
const PAPER_CARD =
  'bg-white border border-[#D4D4D8] shadow-[0_2px_10px_rgba(0,0,0,0.03)]';
const SMOKED_WELL = 'bg-[#F4F4F5] border border-[#E4E4E7]';

function getContractorBannerSvg(contractor: KiramanProfile): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 130">
    <rect width="400" height="130" fill="#0F172A"/>
    <g stroke="rgba(59,130,246,0.24)" stroke-width="1.5" fill="none">
      <rect x="282" y="20" width="92" height="90"/>
      <line x1="282" y1="50" x2="374" y2="50"/>
      <line x1="282" y1="80" x2="374" y2="80"/>
      <line x1="328" y1="20" x2="328" y2="110"/>
    </g>
    <rect x="20" y="20" width="144" height="22" rx="6" fill="#3B82F6"/>
    <text x="92" y="35" text-anchor="middle" fill="#FFFFFF" font-family="-apple-system, sans-serif" font-size="9" font-weight="900">FIELD EXECUTION HUB</text>
    <text x="20" y="72" fill="#FFFFFF" font-family="-apple-system, sans-serif" font-size="17" font-weight="900">${contractor.business_name.slice(0, 26)}</text>
    <text x="20" y="96" fill="#CBD5E1" font-family="-apple-system, sans-serif" font-size="12" font-weight="700">${contractor.pec_category || 'PEC Certified'} • GPS &amp; dHash Verified</text>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

function cleanWhatsAppUrl(phone?: string | null, message?: string): string {
  const digits = (phone || '+923008421904').replace(/\D/g, '');
  const normalized = digits.startsWith('0')
    ? `92${digits.slice(1)}`
    : digits || '923008421904';
  const query = message ? `?text=${encodeURIComponent(message)}` : '';
  return `https://wa.me/${normalized}${query}`;
}

export default function ContractorWorkspace({
  activeTab,
  setActiveTab,
  currentUser,
  activeProj,
  projects,
  selectProject,
  listings,
  suppliers,
  orders,
  fraudLogs,
  podPhotoMap,
  busy,
  presentationMode,
  onNotify,
  onRefresh,
  onOpenMarketplace,
  onOpenSupplierStore,
  onOpenContractorPortfolio,
  onTriggerPodCamera,
  onInspectOrder,
  onViewReceipt,
}: ContractorWorkspaceProps) {
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [searchScope, setSearchScope] = useState<
    'all' | 'materials' | 'depots' | 'dispatches'
  >('all');

  // Contractor-relevant orders (assigned site or contractor ID)
  const myOrders = useMemo(() => {
    return orders.filter(
      (o) =>
        presentationMode ||
        o.contractor_id === currentUser.id ||
        (activeProj && o.project_id === activeProj.id)
    );
  }, [orders, presentationMode, currentUser.id, activeProj]);

  const awaitingPodOrders = useMemo(
    () => myOrders.filter((o) => o.status === 'DISPATCHED'),
    [myOrders]
  );

  const inReviewPodOrders = useMemo(
    () => myOrders.filter((o) => o.status === 'POD_UPLOADED'),
    [myOrders]
  );

  const flaggedOrders = useMemo(
    () => myOrders.filter((o) => o.status === 'FLAGGED'),
    [myOrders]
  );

  const settledOrders = useMemo(
    () => myOrders.filter((o) => o.status === 'PAID'),
    [myOrders]
  );

  const earningsStats = useMemo(() => {
    const totalMaterialHandled = settledOrders.reduce(
      (sum, o) => sum + Number(o.settled_amount ?? o.total_cost ?? 0),
      0
    );
    const activeEscrowPipeline = myOrders
      .filter((o) =>
        ['PENDING_APPROVAL', 'IN_ESCROW', 'DISPATCHED', 'POD_UPLOADED'].includes(
          o.status
        )
      )
      .reduce((sum, o) => sum + Number(o.total_cost ?? 0), 0);

    // 12% Contractor execution & supervision milestone share
    const earnedFees = Math.round(totalMaterialHandled * 0.12);
    const pendingFees = Math.round(activeEscrowPipeline * 0.12);

    return {
      totalMaterialHandled,
      activeEscrowPipeline,
      earnedFees,
      pendingFees,
    };
  }, [settledOrders, myOrders]);

  const securityAlerts = useMemo(
    () =>
      fraudLogs.filter(
        (f) =>
          ![
            'POD_PHOTO_SYNC',
            'VAULT_TOP_UP',
            'VAULT_WITHDRAWAL',
          ].includes(f.violation_code)
      ),
    [fraudLogs]
  );

  // Contractor-Specific Search Index (Materials, Depots, My Dispatches/Waybills)
  const q = searchQuery.trim().toLowerCase();
  const matchedMaterials = useMemo(
    () =>
      listings.filter(
        (m) =>
          !q ||
          m.name_en.toLowerCase().includes(q) ||
          m.category.toLowerCase().includes(q) ||
          m.supplier_name.toLowerCase().includes(q)
      ),
    [listings, q]
  );

  const matchedDepots = useMemo(
    () =>
      suppliers.filter(
        (s) =>
          !q ||
          s.business_name.toLowerCase().includes(q) ||
          s.full_name.toLowerCase().includes(q) ||
          (s.area || '').toLowerCase().includes(q) ||
          (s.city || '').toLowerCase().includes(q)
      ),
    [suppliers, q]
  );

  const matchedDispatches = useMemo(
    () =>
      myOrders.filter(
        (o) =>
          !q ||
          o.order_code.toLowerCase().includes(q) ||
          (o.waybill_code || '').toLowerCase().includes(q) ||
          o.material_name_en.toLowerCase().includes(q) ||
          (o.supplier_name || '').toLowerCase().includes(q) ||
          o.status.toLowerCase().includes(q)
      ),
    [myOrders, q]
  );

  return (
    <>
      {/* ================================================================= */}
      {/* TAB 1: CONTRACTOR HUB (3-Tier Hierarchy — Zero Owner Vault UI)    */}
      {/* ================================================================= */}
      {activeTab === 'home' && (
        <>
          <div className="flex items-center justify-between">
            <h1 className="text-2xl font-black tracking-tight text-[#0A0A0A]">
              Contractor Hub
            </h1>
            <button
              type="button"
              onClick={() => {
                onNotify('tap');
                onOpenMarketplace();
              }}
              className={`px-3.5 py-2 rounded-full bg-[#0A0A0A] text-white text-xs font-extrabold ${APPLE_BTN}`}
            >
              + Request Material
            </button>
          </div>

          {/* TIER 1: SLIM ASSIGNED SITE CONTEXT STRIP (Pure Typography) */}
          <div
            className={`px-4 py-3 rounded-2xl ${PAPER_CARD} flex items-center justify-between gap-3`}
          >
            <div className="min-w-0">
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#3B82F6]">
                Assigned Site • {activeProj?.geofence_radius_m || 150}m GPS Pin
              </p>
              <p className="text-sm font-black text-[#0A0A0A] truncate mt-0.5">
                {activeProj ? activeProj.name_en : 'No Assigned Site Yet'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                onNotify('tap');
                setActiveTab('project');
              }}
              className="text-xs font-black text-[#0A0A0A] underline shrink-0"
            >
              Site Queue
            </button>
          </div>

          {/* TIER 2: HERO CARD — SITE DELIVERY & PoD ACTION CENTER */}
          <div className={`p-5 rounded-3xl ${PAPER_CARD} space-y-4`}>
            <div className="flex items-start justify-between gap-3">
              <div className="w-13 h-13 rounded-2xl krm-icon-tile flex items-center justify-center shrink-0">
                <Camera className="w-6 h-6 text-[#3B82F6]" />
              </div>
              <span
                className={`px-2.5 py-1 rounded-md text-[11px] font-extrabold ${
                  awaitingPodOrders.length > 0
                    ? 'bg-[#3B82F6]/15 text-[#2563EB]'
                    : `${SMOKED_WELL} text-[#0A0A0A]`
                }`}
              >
                {awaitingPodOrders.length} AT SITE GATE
              </span>
            </div>

            <div>
              <h2 className="text-xl font-black text-[#0A0A0A]">
                Site Proof-of-Delivery
              </h2>
              <p className="mt-1 text-[13px] text-[#3F3F46] leading-relaxed">
                {awaitingPodOrders.length > 0
                  ? `${awaitingPodOrders.length} dispatched shipment(s) arrived. Capture a live GPS & dHash site photo to trigger Owner payout.`
                  : 'Requisition BOQ-locked materials from verified depots or capture live site delivery photos upon truck arrival.'}
              </p>
            </div>

            {awaitingPodOrders.length > 0 ? (
              <button
                type="button"
                disabled={busy}
                onClick={() => onTriggerPodCamera(awaitingPodOrders[0])}
                className={`w-full py-3.5 px-4 rounded-2xl bg-[#0A0A0A] text-white text-[13px] font-extrabold flex items-center justify-between ${APPLE_BTN}`}
              >
                <span>
                  Capture PoD: {awaitingPodOrders[0].order_code} (
                  {awaitingPodOrders[0].material_name_en})
                </span>
                <Camera className="w-4 h-4 text-[#3B82F6] shrink-0" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  onNotify('tap');
                  onOpenMarketplace();
                }}
                className={`w-full py-3.5 px-4 rounded-2xl bg-[#0A0A0A] text-white text-[13px] font-extrabold flex items-center justify-between ${APPLE_BTN}`}
              >
                <span>Submit BOQ Material Requisition</span>
                <ArrowUpRight className="w-4 h-4 text-[#F59E0B]" />
              </button>
            )}
          </div>

          {/* TIER 3: 2-COLUMN BENTO SPLIT (Order Materials & Contractor Payouts) */}
          <div className="grid grid-cols-2 gap-3.5">
            {/* Left Bento Card: Material Requisition (Warm Amber Store Icon) */}
            <button
              type="button"
              onClick={() => {
                onNotify('tap');
                onOpenMarketplace();
              }}
              className={`text-left p-4 rounded-3xl ${PAPER_CARD} hover:border-[#0A0A0A] flex flex-col justify-between min-h-[172px] ${APPLE_BTN}`}
            >
              <div className="w-11 h-11 rounded-2xl krm-icon-tile flex items-center justify-center">
                <Store className="w-5 h-5 text-[#F59E0B]" />
              </div>

              <div className="mt-4">
                <span className="text-[11px] font-extrabold text-[#D97706] uppercase tracking-wider">
                  BOQ Rate-Locked
                </span>
                <h3 className="text-base font-black text-[#0A0A0A] mt-0.5 leading-snug">
                  Order Supplies
                </h3>
                <p className="text-xs text-[#3F3F46] mt-1 line-clamp-2">
                  Browse {listings.length} materials & send requests to Owner.
                </p>
              </div>
            </button>

            {/* Right Bento Card: Contractor Earnings (Emerald Green Wallet Icon) */}
            <button
              type="button"
              onClick={() => {
                onNotify('tap');
                setActiveTab('history');
              }}
              className={`text-left p-4 rounded-3xl ${PAPER_CARD} hover:border-[#0A0A0A] flex flex-col justify-between min-h-[172px] ${APPLE_BTN}`}
            >
              <div className="w-11 h-11 rounded-2xl krm-icon-tile flex items-center justify-center">
                <Wallet className="w-5 h-5 text-[#22C55E]" />
              </div>

              <div className="mt-4">
                <span className="text-[11px] font-extrabold text-[#16A34A] uppercase tracking-wider">
                  Verified Earnings
                </span>
                <h3 className="text-base font-black text-[#0A0A0A] mt-0.5 tabular-nums truncate">
                  {formatPKR(earningsStats.earnedFees)}
                </h3>
                <p className="text-xs text-[#3F3F46] mt-1 line-clamp-2">
                  +{formatPKR(earningsStats.pendingFees)} pending in escrow.
                </p>
              </div>
            </button>
          </div>

          {/* Public Contractor Portfolio Card */}
          <div className={`rounded-3xl overflow-hidden ${PAPER_CARD}`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={getContractorBannerSvg(currentUser)}
              alt={currentUser.business_name}
              className="w-full h-28 object-cover"
            />
            <div className="p-4 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="text-sm font-black text-[#0A0A0A] truncate">
                    {currentUser.business_name}
                  </span>
                  <span className="px-2 py-0.5 rounded bg-[#0A0A0A] text-white text-[10px] font-black flex items-center gap-0.5 shrink-0">
                    <Star className="w-2.5 h-2.5 fill-white" />
                    {currentUser.rating || 4.9}
                  </span>
                </div>
                <p className="text-xs text-[#3F3F46] truncate mt-0.5">
                  {currentUser.specialty_en || 'Turnkey Civil & Grey Structure'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  onNotify('tap');
                  onOpenContractorPortfolio(currentUser);
                }}
                className={`px-3.5 py-2 rounded-xl ${SMOKED_WELL} text-[#0A0A0A] text-xs font-extrabold shrink-0 ${APPLE_BTN}`}
              >
                My Portfolio
              </button>
            </div>
          </div>
        </>
      )}

      {/* ================================================================= */}
      {/* TAB 2: SITE WORK & DELIVERIES (Contractor Execution Pipeline)     */}
      {/* ================================================================= */}
      {activeTab === 'project' && (
        <>
          <div className="flex items-center justify-between">
            <h1 className="text-2xl font-black tracking-tight text-[#0A0A0A]">
              Site Work
            </h1>
            <button
              type="button"
              onClick={() => {
                onNotify('tap');
                onOpenMarketplace();
              }}
              className={`px-3.5 py-2 rounded-full bg-[#0A0A0A] text-white text-xs font-extrabold ${APPLE_BTN}`}
            >
              + Requisition
            </button>
          </div>

          {projects.length > 1 && (
            <select
              value={activeProj?.id || ''}
              onChange={(e) => {
                onNotify('tap');
                selectProject(e.target.value);
              }}
              className={`w-full ${PAPER_CARD} rounded-2xl px-3.5 py-3 text-[13px] font-extrabold text-[#0A0A0A]`}
            >
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name_en}
                </option>
              ))}
            </select>
          )}

          {/* Site Execution Card (Geofence & Field Status — NO Owner Vault Controls) */}
          {activeProj && (
            <div className="p-5 rounded-3xl bg-[#0A0A0A] text-white space-y-4 shadow-[0_14px_34px_rgba(0,0,0,0.16)]">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#3B82F6]">
                    Active Construction Site
                  </span>
                  <h2 className="text-lg font-black text-white mt-0.5 leading-snug">
                    {activeProj.name_en}
                  </h2>
                  <p className="text-xs text-zinc-300 mt-1 flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-[#22C55E] shrink-0" />
                    <span className="truncate">
                      {activeProj.location_label || 'GPS Geofenced Site'}
                    </span>
                  </p>
                </div>
                <div className="w-11 h-11 rounded-2xl krm-icon-tile flex items-center justify-center shrink-0">
                  <HardHat className="w-5 h-5 text-[#3B82F6]" />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div className="p-3 rounded-2xl bg-white/[0.08]">
                  <span className="text-[11px] text-zinc-400 block">At Gate</span>
                  <span className="text-sm font-black text-[#3B82F6] mt-0.5 block">
                    {awaitingPodOrders.length} Trucks
                  </span>
                </div>
                <div className="p-3 rounded-2xl bg-white/[0.08]">
                  <span className="text-[11px] text-zinc-400 block">In Review</span>
                  <span className="text-sm font-black text-white mt-0.5 block">
                    {inReviewPodOrders.length} PoDs
                  </span>
                </div>
                <div className="p-3 rounded-2xl bg-white/[0.08]">
                  <span className="text-[11px] text-zinc-400 block">Geofence</span>
                  <span className="text-sm font-black text-[#22C55E] mt-0.5 block">
                    {activeProj.geofence_radius_m || 150}m Pin
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* Contractor Order & Delivery Queue */}
          <div className="space-y-3">
            <h3 className="text-base font-black text-[#0A0A0A]">
              Site Deliveries & Requisitions ({myOrders.length})
            </h3>

            {myOrders.length === 0 ? (
              <div
                className={`p-5 rounded-3xl ${PAPER_CARD} text-center text-[13px] text-[#3F3F46] space-y-3`}
              >
                <p>No material deliveries queued for this site yet.</p>
                <button
                  type="button"
                  onClick={() => {
                    onNotify('tap');
                    onOpenMarketplace();
                  }}
                  className={`px-4 py-2.5 rounded-xl bg-[#0A0A0A] text-white text-xs font-extrabold ${APPLE_BTN}`}
                >
                  Request Materials from Depot
                </button>
              </div>
            ) : (
              myOrders.map((order) => {
                const photoUrl =
                  podPhotoMap[order.id] || podPhotoMap[order.order_code];
                const isFlagged = order.status === 'FLAGGED';
                const isPaid = order.status === 'PAID';
                const supplierObj = suppliers.find(
                  (s) => s.id === order.supplier_id
                );

                return (
                  <div
                    key={order.id}
                    className={`p-4 rounded-3xl border-2 bg-white space-y-3 ${
                      isFlagged
                        ? 'border-[#EF4444]'
                        : isPaid
                        ? 'border-[#22C55E]'
                        : order.status === 'DISPATCHED'
                        ? 'border-[#3B82F6]'
                        : 'border-[#D4D4D8]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-xs font-black text-[#0A0A0A]">
                            {order.order_code}
                          </span>
                          {order.waybill_code && (
                            <span className="px-2 py-0.5 rounded bg-[#3B82F6]/10 text-[#2563EB] text-[10px] font-extrabold">
                              {order.waybill_code}
                            </span>
                          )}
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-extrabold ${
                              isFlagged
                                ? 'bg-[#EF4444]/10 text-[#DC2626]'
                                : isPaid
                                ? 'bg-[#22C55E]/15 text-[#16A34A]'
                                : `${SMOKED_WELL} text-[#0A0A0A]`
                            }`}
                          >
                            {order.status.replace('_', ' ')}
                          </span>
                        </div>

                        <p className="text-[15px] font-extrabold text-[#0A0A0A] mt-1">
                          {order.ordered_qty} {order.unit_en} •{' '}
                          {order.material_name_en}
                        </p>
                        <p className="text-xs text-[#3F3F46] mt-0.5">
                          Depot: {order.supplier_name} • BOQ Value:{' '}
                          <strong className="text-[#0A0A0A] tabular-nums">
                            {formatPKR(order.total_cost)}
                          </strong>
                        </p>
                      </div>

                      {photoUrl && (
                        <button
                          type="button"
                          onClick={() => {
                            onNotify('tap');
                            onInspectOrder(order);
                          }}
                          className={`w-14 h-14 rounded-2xl overflow-hidden ${SMOKED_WELL} shrink-0 ${APPLE_BTN}`}
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={photoUrl}
                            alt="Submitted PoD"
                            className="w-full h-full object-cover"
                          />
                        </button>
                      )}
                    </div>

                    {/* Contractor Role-Specific Actions ONLY */}
                    <div className="flex flex-wrap items-center gap-2 pt-0.5">
                      {order.status === 'DISPATCHED' && (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => onTriggerPodCamera(order)}
                          className={`flex-1 py-3 px-4 rounded-2xl bg-[#0A0A0A] text-white text-[13px] font-extrabold flex items-center justify-center gap-2 ${APPLE_BTN}`}
                        >
                          <Camera className="w-4 h-4 text-[#3B82F6]" />
                          <span>Capture Live Site PoD Photo</span>
                        </button>
                      )}

                      {order.status === 'FLAGGED' && (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => onTriggerPodCamera(order)}
                          className={`flex-1 py-3 px-4 rounded-2xl bg-[#DC2626] text-white text-[13px] font-extrabold flex items-center justify-center gap-2 ${APPLE_BTN}`}
                        >
                          <Camera className="w-4 h-4" />
                          <span>Re-Capture Verified Site Photo</span>
                        </button>
                      )}

                      {order.status === 'PENDING_APPROVAL' && (
                        <div
                          className={`flex-1 py-2.5 px-3 rounded-xl ${SMOKED_WELL} text-xs font-bold text-[#3F3F46]`}
                        >
                          Sent to Owner — awaiting Escrow Vault lock
                        </div>
                      )}

                      {order.status === 'IN_ESCROW' && (
                        <div className="flex-1 flex items-center justify-between gap-2">
                          <span
                            className={`flex-1 py-2.5 px-3 rounded-xl ${SMOKED_WELL} text-xs font-bold text-[#0A0A0A]`}
                          >
                            Escrow Locked — awaiting depot truck dispatch
                          </span>
                          {supplierObj?.phone && (
                            <a
                              href={cleanWhatsAppUrl(
                                supplierObj.phone,
                                `Assalam-o-Alaikum ${order.supplier_name}, checking dispatch status for ${order.order_code} (${order.material_name_en}).`
                              )}
                              target="_blank"
                              rel="noreferrer"
                              className={`p-2.5 rounded-xl bg-[#16A34A] text-white ${APPLE_BTN}`}
                            >
                              <MessageCircle className="w-4 h-4" />
                            </a>
                          )}
                        </div>
                      )}

                      {order.status === 'POD_UPLOADED' && (
                        <button
                          type="button"
                          onClick={() => {
                            onNotify('tap');
                            onInspectOrder(order);
                          }}
                          className={`flex-1 py-2.5 px-3.5 rounded-xl ${SMOKED_WELL} text-[#0A0A0A] text-xs font-extrabold flex items-center justify-center gap-1.5 ${APPLE_BTN}`}
                        >
                          <Eye className="w-4 h-4" />
                          <span>View Submitted PoD (Awaiting Owner Sign-Off)</span>
                        </button>
                      )}

                      {order.status === 'PAID' && (
                        <button
                          type="button"
                          onClick={() => {
                            onNotify('tap');
                            onViewReceipt(order);
                          }}
                          className={`flex-1 py-2.5 px-3.5 rounded-xl bg-[#16A34A] text-white text-xs font-extrabold flex items-center justify-center gap-1.5 ${APPLE_BTN}`}
                        >
                          <Receipt className="w-4 h-4" />
                          <span>Verified & Paid • View Receipt</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </>
      )}

      {/* ================================================================= */}
      {/* TAB 3: CONTRACTOR HISTORY (Submitted PoDs & Milestone Payouts)    */}
      {/* ================================================================= */}
      {activeTab === 'history' && (
        <>
          <div className="flex items-center justify-between">
            <h1 className="text-2xl font-black tracking-tight text-[#0A0A0A]">
              PoD & Payouts
            </h1>
            <button
              type="button"
              onClick={() => {
                onNotify('tap');
                onRefresh();
              }}
              className={`p-2.5 rounded-full ${PAPER_CARD} text-[#0A0A0A] ${APPLE_BTN}`}
            >
              <RefreshCw className="w-4 h-4" />
            </button>
          </div>

          {/* Payout Summary Strip */}
          <div className={`p-4 rounded-3xl ${PAPER_CARD} grid grid-cols-2 gap-3`}>
            <div className={`p-3 rounded-2xl ${SMOKED_WELL}`}>
              <span className="text-[11px] font-bold text-[#52525B] block">
                Settled Fee Earnings
              </span>
              <span className="text-lg font-black text-[#16A34A] tabular-nums">
                {formatPKR(earningsStats.earnedFees)}
              </span>
            </div>
            <div className={`p-3 rounded-2xl ${SMOKED_WELL}`}>
              <span className="text-[11px] font-bold text-[#52525B] block">
                In-Escrow Fee Pipeline
              </span>
              <span className="text-lg font-black text-[#0A0A0A] tabular-nums">
                {formatPKR(earningsStats.pendingFees)}
              </span>
            </div>
          </div>

          {/* Submitted Site Photos */}
          <div className="space-y-2.5">
            <h2 className="text-base font-black text-[#0A0A0A]">
              My Submitted Site PoD Photos
            </h2>
            {myOrders.filter(
              (o) =>
                podPhotoMap[o.id] ||
                podPhotoMap[o.order_code] ||
                ['POD_UPLOADED', 'PAID', 'FLAGGED'].includes(o.status)
            ).length === 0 ? (
              <div className={`p-4 rounded-2xl ${PAPER_CARD} text-[13px] text-[#3F3F46]`}>
                No site delivery photos captured yet.
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3">
                {myOrders
                  .filter(
                    (o) =>
                      podPhotoMap[o.id] ||
                      podPhotoMap[o.order_code] ||
                      ['POD_UPLOADED', 'PAID', 'FLAGGED'].includes(o.status)
                  )
                  .map((ord) => {
                    const img = podPhotoMap[ord.id] || podPhotoMap[ord.order_code];
                    return (
                      <button
                        key={ord.id}
                        type="button"
                        onClick={() => {
                          onNotify('tap');
                          onInspectOrder(ord);
                        }}
                        className={`text-left rounded-2xl overflow-hidden ${PAPER_CARD} ${APPLE_BTN}`}
                      >
                        <div
                          className={`h-28 w-full ${SMOKED_WELL} flex items-center justify-center relative`}
                        >
                          {img ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={img}
                              alt={ord.material_name_en}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <PackageCheck className="w-6 h-6 text-[#0A0A0A]" />
                          )}
                          <span
                            className={`absolute top-2 right-2 px-2 py-0.5 rounded text-[10px] font-extrabold ${
                              ord.status === 'FLAGGED'
                                ? 'bg-[#EF4444] text-white'
                                : ord.status === 'PAID'
                                ? 'bg-[#16A34A] text-white'
                                : 'bg-[#0A0A0A] text-white'
                            }`}
                          >
                            {ord.status === 'PAID' ? 'VERIFIED' : ord.status}
                          </span>
                        </div>
                        <div className="p-3">
                          <p className="text-xs font-extrabold text-[#0A0A0A] truncate">
                            {ord.order_code}
                          </p>
                          <p className="text-xs text-[#3F3F46] truncate">
                            {ord.material_name_en}
                          </p>
                        </div>
                      </button>
                    );
                  })}
              </div>
            )}
          </div>

          {/* Settled Receipts */}
          <div className="space-y-2.5">
            <h3 className="text-base font-black text-[#0A0A0A]">
              Delivery & Milestone Receipts ({settledOrders.length})
            </h3>
            {settledOrders.length === 0 ? (
              <div className={`p-4 rounded-2xl ${PAPER_CARD} text-[13px] text-[#3F3F46]`}>
                Completed receipts will appear once the Owner signs off on your PoD.
              </div>
            ) : (
              settledOrders.map((ord) => (
                <div
                  key={ord.id}
                  className={`p-4 rounded-2xl ${PAPER_CARD} flex items-center justify-between gap-2.5`}
                >
                  <div className="min-w-0">
                    <p className="text-xs font-black text-[#0A0A0A]">
                      {ord.order_code} • {ord.material_name_en}
                    </p>
                    <p className="text-[13px] font-black text-[#16A34A] mt-0.5 tabular-nums">
                      Fee Earned: +
                      {formatPKR(
                        Math.round(Number(ord.settled_amount ?? ord.total_cost) * 0.12)
                      )}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onNotify('tap');
                      onViewReceipt(ord);
                    }}
                    className={`px-3.5 py-2 rounded-xl bg-[#0A0A0A] text-white text-xs font-extrabold flex items-center gap-1.5 shrink-0 ${APPLE_BTN}`}
                  >
                    <Receipt className="w-3.5 h-3.5" />
                    <span>Receipt</span>
                  </button>
                </div>
              ))
            )}
          </div>

          {securityAlerts.length > 0 && (
            <div className="space-y-2.5">
              <h3 className="text-base font-black text-[#DC2626]">
                Compliance & Gate Alerts ({securityAlerts.length})
              </h3>
              {securityAlerts.map((log) => (
                <div
                  key={log.id}
                  className="p-4 rounded-2xl bg-white border-2 border-[#EF4444] space-y-1"
                >
                  <div className="flex items-center gap-1.5 text-xs font-black text-[#DC2626]">
                    <AlertTriangle className="w-4 h-4" />
                    <span>{log.violation_code.replace(/_/g, ' ')}</span>
                  </div>
                  <p className="text-[13px] text-[#0A0A0A]">{log.summary_en}</p>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {/* ================================================================= */}
      {/* TAB 4: CONTRACTOR-SPECIFIC SEARCH INDEX                           */}
      {/* ================================================================= */}
      {activeTab === 'search' && (
        <>
          <div>
            <h1 className="text-2xl font-black tracking-tight text-[#0A0A0A]">
              Depot & Order Search
            </h1>
            <p className="text-xs text-[#3F3F46] mt-0.5">
              Search BOQ materials, supplier depots, and active waybills
            </p>
          </div>

          <div className="relative">
            <Search className="w-4 h-4 text-[#52525B] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Cement, rebar, depot area, order KRM- or waybill..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className={`w-full pl-10 pr-9 py-3.5 rounded-2xl ${PAPER_CARD} text-[13px] text-[#0A0A0A] placeholder-[#71717A] focus:outline-none focus:border-[#0A0A0A]`}
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#52525B]"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="flex gap-1.5 overflow-x-auto pb-1">
            {(
              [
                { id: 'all', label: 'All' },
                { id: 'materials', label: `BOQ Materials (${matchedMaterials.length})` },
                { id: 'depots', label: `Supplier Depots (${matchedDepots.length})` },
                { id: 'dispatches', label: `My Orders (${matchedDispatches.length})` },
              ] as const
            ).map((chip) => {
              const active = searchScope === chip.id;
              return (
                <button
                  key={chip.id}
                  type="button"
                  onClick={() => {
                    onNotify('tap');
                    setSearchScope(chip.id);
                  }}
                  className={`px-3.5 py-2 rounded-full text-xs font-extrabold shrink-0 ${
                    active
                      ? 'bg-[#0A0A0A] text-white'
                      : `${PAPER_CARD} text-[#3F3F46]`
                  } ${APPLE_BTN}`}
                >
                  {chip.label}
                </button>
              );
            })}
          </div>

          {(searchScope === 'all' || searchScope === 'dispatches') &&
            matchedDispatches.length > 0 && (
              <div className="space-y-2.5">
                <h3 className="text-xs font-black uppercase tracking-wider text-[#52525B]">
                  My Site Orders & Waybills
                </h3>
                {matchedDispatches.map((ord) => (
                  <div
                    key={ord.id}
                    className={`p-4 rounded-2xl ${PAPER_CARD} flex items-center justify-between gap-2.5`}
                  >
                    <div className="min-w-0">
                      <p className="text-[14px] font-extrabold text-[#0A0A0A] truncate">
                        {ord.order_code} • {ord.material_name_en}
                      </p>
                      <p className="text-xs text-[#3F3F46] truncate">
                        {ord.waybill_code ? `${ord.waybill_code} • ` : ''}
                        {ord.status.replace('_', ' ')}
                      </p>
                    </div>
                    {ord.status === 'DISPATCHED' ? (
                      <button
                        type="button"
                        onClick={() => onTriggerPodCamera(ord)}
                        className={`px-3.5 py-2 rounded-xl bg-[#0A0A0A] text-white text-xs font-extrabold shrink-0 ${APPLE_BTN}`}
                      >
                        Capture PoD
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onViewReceipt(ord)}
                        className={`px-3.5 py-2 rounded-xl ${SMOKED_WELL} text-[#0A0A0A] text-xs font-extrabold shrink-0 ${APPLE_BTN}`}
                      >
                        Details
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}

          {(searchScope === 'all' || searchScope === 'materials') &&
            matchedMaterials.length > 0 && (
              <div className="space-y-2.5">
                <h3 className="text-xs font-black uppercase tracking-wider text-[#52525B]">
                  BOQ-Locked Materials
                </h3>
                {matchedMaterials.map((item) => (
                  <div
                    key={item.id}
                    className={`p-4 rounded-2xl ${PAPER_CARD} flex items-center justify-between gap-2.5`}
                  >
                    <div className="min-w-0">
                      <p className="text-[14px] font-extrabold text-[#0A0A0A] truncate">
                        {item.name_en}
                      </p>
                      <p className="text-xs text-[#3F3F46] truncate tabular-nums">
                        {item.supplier_name} • {formatPKR(item.locked_rate)} /{' '}
                        {item.unit_en}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        onNotify('tap');
                        onOpenMarketplace(item);
                      }}
                      className={`px-3.5 py-2 rounded-xl bg-[#0A0A0A] text-white text-xs font-extrabold shrink-0 ${APPLE_BTN}`}
                    >
                      Requisition
                    </button>
                  </div>
                ))}
              </div>
            )}

          {(searchScope === 'all' || searchScope === 'depots') &&
            matchedDepots.length > 0 && (
              <div className="space-y-2.5">
                <h3 className="text-xs font-black uppercase tracking-wider text-[#52525B]">
                  Verified Supplier Depots
                </h3>
                {matchedDepots.map((sup) => (
                  <div
                    key={sup.id}
                    className={`p-4 rounded-2xl ${PAPER_CARD} flex items-center justify-between gap-2.5`}
                  >
                    <div className="min-w-0">
                      <p className="text-[14px] font-extrabold text-[#0A0A0A] truncate">
                        {sup.business_name}
                      </p>
                      <p className="text-xs text-[#3F3F46] truncate">
                        {sup.area || sup.city || 'Lahore'} • ★ {sup.rating || 4.8}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <a
                        href={`tel:${sup.phone || '+923008421904'}`}
                        className={`p-2 rounded-xl ${SMOKED_WELL} text-[#0A0A0A] ${APPLE_BTN}`}
                      >
                        <Phone className="w-4 h-4" />
                      </a>
                      <button
                        type="button"
                        onClick={() => {
                          onNotify('tap');
                          onOpenSupplierStore(sup);
                        }}
                        className={`px-3.5 py-2 rounded-xl bg-[#0A0A0A] text-white text-xs font-extrabold ${APPLE_BTN}`}
                      >
                        Storefront
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
        </>
      )}
    </>
  );
}
