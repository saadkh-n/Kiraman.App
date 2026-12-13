'use client';

import React, { useState, useMemo } from 'react';
import {
  Truck,
  Store,
  Wallet,
  Search,
  X,
  Receipt,
  Eye,
  ArrowUpRight,
  RefreshCw,
  Phone,
  MessageCircle,
  Plus,
  PackageCheck,
} from 'lucide-react';
import {
  formatPKR,
  type KiramanProfile,
  type KiramanListing,
  type KiramanOrder,
  type KiramanFraudLog,
} from '@/lib/kiraman';
import type { WorkspaceTab } from './ContractorWorkspace';

interface SupplierWorkspaceProps {
  activeTab: WorkspaceTab;
  setActiveTab: (tab: WorkspaceTab) => void;
  currentUser: KiramanProfile;
  listings: KiramanListing[];
  contractors: KiramanProfile[];
  orders: KiramanOrder[];
  fraudLogs: KiramanFraudLog[];
  podPhotoMap: Record<string, string>;
  busy: boolean;
  presentationMode: boolean;
  onNotify: (type: 'tap' | 'success' | 'error' | 'alert') => void;
  onRefresh: () => void;
  onDispatchOrder: (order: KiramanOrder) => void;
  onOpenSupplierStore: (supplier: KiramanProfile) => void;
  onInspectOrder: (order: KiramanOrder) => void;
  onViewReceipt: (order: KiramanOrder) => void;
  onRestockListing: (listingId: string, addQty: number) => void;
  onAddListing: (newItem: {
    category: string;
    name_en: string;
    unit_en: string;
    locked_rate: number;
    stock_qty: number;
    delivery_hours: number;
  }) => void;
}

const APPLE_BTN =
  'transition-all duration-150 select-none active:scale-[0.97] active:opacity-85 cursor-pointer';
const PAPER_CARD =
  'bg-white border border-[#D4D4D8] shadow-[0_2px_10px_rgba(0,0,0,0.03)]';
const SMOKED_WELL = 'bg-[#F4F4F5] border border-[#E4E4E7]';

function getDepotCoverSvg(supplier: KiramanProfile): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 130">
    <rect width="400" height="130" fill="#0A0A0A"/>
    <g stroke="rgba(255,255,255,0.08)" stroke-width="1">
      <line x1="0" y1="32" x2="400" y2="32"/>
      <line x1="0" y1="65" x2="400" y2="65"/>
      <line x1="0" y1="98" x2="400" y2="98"/>
      <line x1="100" y1="0" x2="100" y2="130"/>
      <line x1="200" y1="0" x2="200" y2="130"/>
      <line x1="300" y1="0" x2="300" y2="130"/>
    </g>
    <rect x="20" y="20" width="144" height="22" rx="6" fill="#F59E0B"/>
    <text x="92" y="35" text-anchor="middle" fill="#0A0A0A" font-family="-apple-system, sans-serif" font-size="9" font-weight="900">VERIFIED DEPOT PORTAL</text>
    <text x="20" y="72" fill="#FFFFFF" font-family="-apple-system, sans-serif" font-size="17" font-weight="900">${supplier.business_name.slice(0, 28)}</text>
    <text x="20" y="96" fill="#A1A1AA" font-family="-apple-system, sans-serif" font-size="12" font-weight="700">${supplier.area || 'Main Depot'} • ${supplier.city || 'Lahore'} • Guaranteed Payouts</text>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

function getCategoryPlateSvg(category: string, name: string): string {
  const cat = (category || name).toLowerCase();
  const badgeColor = cat.includes('steel')
    ? '#3B82F6'
    : cat.includes('cement')
    ? '#22C55E'
    : '#F59E0B';
  const label = (category || 'MATERIAL').toUpperCase();

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 120">
    <rect width="400" height="120" fill="#18181B"/>
    <rect x="20" y="20" width="96" height="20" rx="5" fill="${badgeColor}"/>
    <text x="68" y="34" text-anchor="middle" fill="#0A0A0A" font-family="-apple-system, sans-serif" font-size="9" font-weight="900">${label}</text>
    <text x="20" y="68" fill="#FFFFFF" font-family="-apple-system, sans-serif" font-size="16" font-weight="900">${name.slice(0, 32)}</text>
    <text x="20" y="92" fill="#A1A1AA" font-family="-apple-system, sans-serif" font-size="11" font-weight="700">BOQ RATE-LOCKED STOREFRONT LISTING</text>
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

export default function SupplierWorkspace({
  activeTab,
  setActiveTab,
  currentUser,
  listings,
  contractors,
  orders,
  fraudLogs,
  podPhotoMap,
  busy,
  presentationMode,
  onNotify,
  onRefresh,
  onDispatchOrder,
  onOpenSupplierStore,
  onInspectOrder,
  onViewReceipt,
  onRestockListing,
  onAddListing,
}: SupplierWorkspaceProps) {
  const [depotSection, setDepotSection] = useState<'dispatch' | 'catalog'>('dispatch');
  const [addSkuOpen, setAddSkuOpen] = useState<boolean>(false);
  const [skuCategory, setSkuCategory] = useState<string>('Cement');
  const [skuName, setSkuName] = useState<string>('');
  const [skuUnit, setSkuUnit] = useState<string>('Bags');
  const [skuRate, setSkuRate] = useState<string>('1400');
  const [skuStock, setSkuStock] = useState<string>('500');

  const [searchQuery, setSearchQuery] = useState<string>('');
  const [searchScope, setSearchScope] = useState<
    'all' | 'orders' | 'catalog' | 'contractors'
  >('all');

  // Supplier's catalog items
  const myCatalog = useMemo(() => {
    const owned = listings.filter((l) => l.supplier_id === currentUser.id);
    return owned.length > 0 ? owned : listings;
  }, [listings, currentUser.id]);

  // Incoming orders for this supplier (or all active demo orders in presentation mode)
  const myOrders = useMemo(() => {
    return orders.filter(
      (o) =>
        presentationMode ||
        o.supplier_id === currentUser.id ||
        myCatalog.some((item) => item.id === o.listing_id)
    );
  }, [orders, presentationMode, currentUser.id, myCatalog]);

  const readyToDispatchOrders = useMemo(
    () => myOrders.filter((o) => o.status === 'IN_ESCROW'),
    [myOrders]
  );

  const inTransitOrders = useMemo(
    () =>
      myOrders.filter((o) =>
        ['DISPATCHED', 'POD_UPLOADED'].includes(o.status)
      ),
    [myOrders]
  );

  const settledOrders = useMemo(
    () => myOrders.filter((o) => o.status === 'PAID'),
    [myOrders]
  );

  const revenueStats = useMemo(() => {
    const settledTotal = settledOrders.reduce(
      (sum, o) => sum + Number(o.settled_amount ?? o.total_cost ?? 0),
      0
    );
    const guaranteedEscrowTotal = myOrders
      .filter((o) =>
        ['IN_ESCROW', 'DISPATCHED', 'POD_UPLOADED'].includes(o.status)
      )
      .reduce((sum, o) => sum + Number(o.total_cost ?? 0), 0);

    return {
      settledTotal,
      guaranteedEscrowTotal,
    };
  }, [settledOrders, myOrders]);

  const auditLogs = useMemo(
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

  // Supplier-Specific Search Index (Incoming Orders, My Catalog SKUs, Site Contractors)
  const q = searchQuery.trim().toLowerCase();
  const matchedOrders = useMemo(
    () =>
      myOrders.filter(
        (o) =>
          !q ||
          o.order_code.toLowerCase().includes(q) ||
          (o.waybill_code || '').toLowerCase().includes(q) ||
          o.material_name_en.toLowerCase().includes(q) ||
          (o.project_name || '').toLowerCase().includes(q) ||
          (o.contractor_name || '').toLowerCase().includes(q) ||
          o.status.toLowerCase().includes(q)
      ),
    [myOrders, q]
  );

  const matchedCatalog = useMemo(
    () =>
      myCatalog.filter(
        (item) =>
          !q ||
          item.name_en.toLowerCase().includes(q) ||
          item.category.toLowerCase().includes(q) ||
          item.unit_en.toLowerCase().includes(q)
      ),
    [myCatalog, q]
  );

  const matchedContractors = useMemo(
    () =>
      contractors.filter(
        (c) =>
          !q ||
          c.full_name.toLowerCase().includes(q) ||
          c.business_name.toLowerCase().includes(q) ||
          (c.area || '').toLowerCase().includes(q) ||
          (c.city || '').toLowerCase().includes(q)
      ),
    [contractors, q]
  );

  const handleCreateSku = (e: React.FormEvent) => {
    e.preventDefault();
    if (!skuName.trim()) return;
    onAddListing({
      category: skuCategory,
      name_en: skuName.trim(),
      unit_en: skuUnit.trim() || 'Units',
      locked_rate: Math.max(1, Number(skuRate) || 1000),
      stock_qty: Math.max(1, Number(skuStock) || 100),
      delivery_hours: 4,
    });
    setSkuName('');
    setAddSkuOpen(false);
  };

  return (
    <>
      {/* ================================================================= */}
      {/* TAB 1: DEPOT HUB (3-Tier Hierarchy — Supplier Storefront & Fleet) */}
      {/* ================================================================= */}
      {activeTab === 'home' && (
        <>
          <div className="flex items-center justify-between">
            <h1 className="text-2xl font-black tracking-tight text-[#0A0A0A]">
              Depot Hub
            </h1>
            <button
              type="button"
              onClick={() => {
                onNotify('tap');
                setAddSkuOpen(true);
              }}
              className={`px-3.5 py-2 rounded-full bg-[#0A0A0A] text-white text-xs font-extrabold flex items-center gap-1 ${APPLE_BTN}`}
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add SKU</span>
            </button>
          </div>

          {/* TIER 1: SLIM DEPOT STATUS STRIP (Pure Typography) */}
          <div
            className={`px-4 py-3 rounded-2xl ${PAPER_CARD} flex items-center justify-between gap-3`}
          >
            <div className="min-w-0">
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#D97706]">
                Verified Depot • {currentUser.area || currentUser.city || 'Lahore'}
              </p>
              <p className="text-sm font-black text-[#0A0A0A] truncate mt-0.5">
                {currentUser.business_name}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                onNotify('tap');
                onOpenSupplierStore(currentUser);
              }}
              className="text-xs font-black text-[#0A0A0A] underline shrink-0"
            >
              Public Store
            </button>
          </div>

          {/* TIER 2: HERO CARD — ESCROW-BACKED DISPATCH QUEUE */}
          <div className={`p-5 rounded-3xl ${PAPER_CARD} space-y-4`}>
            <div className="flex items-start justify-between gap-3">
              <div className="w-13 h-13 rounded-2xl krm-icon-tile flex items-center justify-center shrink-0">
                <Truck className="w-6 h-6 text-[#3B82F6]" />
              </div>
              <span
                className={`px-2.5 py-1 rounded-md text-[11px] font-extrabold ${
                  readyToDispatchOrders.length > 0
                    ? 'bg-[#22C55E]/15 text-[#16A34A]'
                    : `${SMOKED_WELL} text-[#0A0A0A]`
                }`}
              >
                {readyToDispatchOrders.length} ESCROW GUARANTEED
              </span>
            </div>

            <div>
              <h2 className="text-xl font-black text-[#0A0A0A]">
                Depot Dispatch Queue
              </h2>
              <p className="mt-1 text-[13px] text-[#3F3F46] leading-relaxed">
                {readyToDispatchOrders.length > 0
                  ? `${readyToDispatchOrders.length} order(s) have 100% locked Owner funds in escrow. Issue waybill & dispatch trucks now.`
                  : 'Every order in your dispatch queue is pre-funded in the Owner’s Escrow Vault before your truck leaves the depot.'}
              </p>
            </div>

            {readyToDispatchOrders.length > 0 ? (
              <button
                type="button"
                disabled={busy}
                onClick={() => onDispatchOrder(readyToDispatchOrders[0])}
                className={`w-full py-3.5 px-4 rounded-2xl bg-[#0A0A0A] text-white text-[13px] font-extrabold flex items-center justify-between ${APPLE_BTN}`}
              >
                <span>
                  Dispatch {readyToDispatchOrders[0].order_code} (
                  {formatPKR(readyToDispatchOrders[0].total_cost)})
                </span>
                <Truck className="w-4 h-4 text-[#3B82F6] shrink-0" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  onNotify('tap');
                  setDepotSection('dispatch');
                  setActiveTab('project');
                }}
                className={`w-full py-3.5 px-4 rounded-2xl bg-[#0A0A0A] text-white text-[13px] font-extrabold flex items-center justify-between ${APPLE_BTN}`}
              >
                <span>Open Dispatch & Waybill Board ({myOrders.length})</span>
                <ArrowUpRight className="w-4 h-4 text-[#3B82F6]" />
              </button>
            )}
          </div>

          {/* TIER 3: 2-COLUMN BENTO SPLIT (Storefront Inventory & Escrow Settlements) */}
          <div className="grid grid-cols-2 gap-3.5">
            {/* Left Bento Card: Storefront Inventory (Warm Amber Store Icon) */}
            <button
              type="button"
              onClick={() => {
                onNotify('tap');
                setDepotSection('catalog');
                setActiveTab('project');
              }}
              className={`text-left p-4 rounded-3xl ${PAPER_CARD} hover:border-[#0A0A0A] flex flex-col justify-between min-h-[172px] ${APPLE_BTN}`}
            >
              <div className="w-11 h-11 rounded-2xl krm-icon-tile flex items-center justify-center">
                <Store className="w-5 h-5 text-[#F59E0B]" />
              </div>

              <div className="mt-4">
                <span className="text-[11px] font-extrabold text-[#D97706] uppercase tracking-wider">
                  {myCatalog.length} Active SKUs
                </span>
                <h3 className="text-base font-black text-[#0A0A0A] mt-0.5 leading-snug">
                  Depot Inventory
                </h3>
                <p className="text-xs text-[#3F3F46] mt-1 line-clamp-2">
                  Manage BOQ locked rates & restock depot quantities.
                </p>
              </div>
            </button>

            {/* Right Bento Card: Escrow Settlements (Emerald Green Wallet Icon) */}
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
                  Settled Payouts
                </span>
                <h3 className="text-base font-black text-[#0A0A0A] mt-0.5 tabular-nums truncate">
                  {formatPKR(revenueStats.settledTotal)}
                </h3>
                <p className="text-xs text-[#3F3F46] mt-1 line-clamp-2">
                  +{formatPKR(revenueStats.guaranteedEscrowTotal)} locked in escrow.
                </p>
              </div>
            </button>
          </div>

          {/* Public Storefront Preview Card */}
          <div className={`rounded-3xl overflow-hidden ${PAPER_CARD}`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={getDepotCoverSvg(currentUser)}
              alt={currentUser.business_name}
              className="w-full h-28 object-cover"
            />
            <div className="p-4 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-sm font-black text-[#0A0A0A] truncate">
                  Storefront & BOQ Rate Sheet
                </p>
                <p className="text-xs text-[#3F3F46] truncate mt-0.5">
                  Visible to Owners & Contractors across {currentUser.city || 'Lahore'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  onNotify('tap');
                  onOpenSupplierStore(currentUser);
                }}
                className={`px-3.5 py-2 rounded-xl ${SMOKED_WELL} text-[#0A0A0A] text-xs font-extrabold shrink-0 ${APPLE_BTN}`}
              >
                Preview Store
              </button>
            </div>
          </div>
        </>
      )}

      {/* ================================================================= */}
      {/* TAB 2: DISPATCH BOARD & DEPOT CATALOG                             */}
      {/* ================================================================= */}
      {activeTab === 'project' && (
        <>
          <div className="flex items-center justify-between">
            <h1 className="text-2xl font-black tracking-tight text-[#0A0A0A]">
              Dispatch & Catalog
            </h1>
            <button
              type="button"
              onClick={() => {
                onNotify('tap');
                setAddSkuOpen(true);
              }}
              className={`px-3.5 py-2 rounded-full bg-[#0A0A0A] text-white text-xs font-extrabold flex items-center gap-1 ${APPLE_BTN}`}
            >
              <Plus className="w-3.5 h-3.5" />
              <span>New SKU</span>
            </button>
          </div>

          {/* Pure-Typography Sub-Navigation Switch */}
          <div className={`p-1 rounded-2xl ${SMOKED_WELL} grid grid-cols-2 gap-1`}>
            <button
              type="button"
              onClick={() => {
                onNotify('tap');
                setDepotSection('dispatch');
              }}
              className={`py-2.5 rounded-xl text-xs font-extrabold ${
                depotSection === 'dispatch'
                  ? 'bg-[#0A0A0A] text-white shadow-sm'
                  : 'text-[#3F3F46]'
              } ${APPLE_BTN}`}
            >
              Dispatch Queue ({myOrders.length})
            </button>
            <button
              type="button"
              onClick={() => {
                onNotify('tap');
                setDepotSection('catalog');
              }}
              className={`py-2.5 rounded-xl text-xs font-extrabold ${
                depotSection === 'catalog'
                  ? 'bg-[#0A0A0A] text-white shadow-sm'
                  : 'text-[#3F3F46]'
              } ${APPLE_BTN}`}
            >
              My Catalog ({myCatalog.length})
            </button>
          </div>

          {depotSection === 'dispatch' ? (
            <div className="space-y-3">
              {/* Supplier Pipeline Metrics Strip (Obsidian Card — NO Owner Vault Controls) */}
              <div className="p-5 rounded-3xl bg-[#0A0A0A] text-white space-y-3 shadow-[0_14px_34px_rgba(0,0,0,0.16)]">
                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#F59E0B]">
                      Guaranteed Escrow Pipeline
                    </span>
                    <h2 className="text-2xl font-black text-white mt-0.5 tabular-nums">
                      {formatPKR(revenueStats.guaranteedEscrowTotal)}
                    </h2>
                  </div>
                  <div className="w-11 h-11 rounded-2xl krm-icon-tile flex items-center justify-center">
                    <Truck className="w-5 h-5 text-[#3B82F6]" />
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-2 pt-1">
                  <div className="p-2.5 rounded-xl bg-white/[0.08]">
                    <span className="text-[11px] text-zinc-400 block">To Ship</span>
                    <span className="text-sm font-black text-[#22C55E]">
                      {readyToDispatchOrders.length} Orders
                    </span>
                  </div>
                  <div className="p-2.5 rounded-xl bg-white/[0.08]">
                    <span className="text-[11px] text-zinc-400 block">In Transit</span>
                    <span className="text-sm font-black text-white">
                      {inTransitOrders.length} Trucks
                    </span>
                  </div>
                  <div className="p-2.5 rounded-xl bg-white/[0.08]">
                    <span className="text-[11px] text-zinc-400 block">Settled</span>
                    <span className="text-sm font-black text-white">
                      {settledOrders.length} Paid
                    </span>
                  </div>
                </div>
              </div>

              {myOrders.length === 0 ? (
                <div
                  className={`p-5 rounded-3xl ${PAPER_CARD} text-center text-[13px] text-[#3F3F46]`}
                >
                  No incoming material orders yet. Orders appear here as soon as an Owner or Contractor requisitions from your storefront.
                </div>
              ) : (
                myOrders.map((order) => {
                  const isReady = order.status === 'IN_ESCROW';
                  const isPaid = order.status === 'PAID';
                  const isFlagged = order.status === 'FLAGGED';
                  const contractorObj = contractors.find(
                    (c) => c.id === order.contractor_id
                  );

                  return (
                    <div
                      key={order.id}
                      className={`p-4 rounded-3xl border-2 bg-white space-y-3 ${
                        isReady
                          ? 'border-[#3B82F6]'
                          : isPaid
                          ? 'border-[#22C55E]'
                          : isFlagged
                          ? 'border-[#EF4444]'
                          : 'border-[#D4D4D8]'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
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
                                isReady
                                  ? 'bg-[#22C55E]/15 text-[#16A34A]'
                                  : isPaid
                                  ? 'bg-[#22C55E]/15 text-[#16A34A]'
                                  : isFlagged
                                  ? 'bg-[#EF4444]/10 text-[#DC2626]'
                                  : `${SMOKED_WELL} text-[#0A0A0A]`
                              }`}
                            >
                              {isReady
                                ? 'ESCROW LOCKED • READY TO SHIP'
                                : order.status.replace('_', ' ')}
                            </span>
                          </div>

                          <p className="text-[15px] font-extrabold text-[#0A0A0A] mt-1">
                            {order.ordered_qty} {order.unit_en} •{' '}
                            {order.material_name_en}
                          </p>
                          <p className="text-xs text-[#3F3F46] mt-0.5">
                            Site: {order.project_name || 'Project Site'} • Contractor:{' '}
                            {order.contractor_name}
                          </p>
                        </div>

                        <div className="text-right shrink-0">
                          <p className="text-base font-black text-[#0A0A0A] tabular-nums">
                            {formatPKR(order.total_cost)}
                          </p>
                          <p className="text-[11px] text-[#16A34A] font-extrabold">
                            BOQ Guaranteed
                          </p>
                        </div>
                      </div>

                      {/* Supplier Role-Specific Actions ONLY */}
                      <div className="flex flex-wrap items-center gap-2 pt-0.5">
                        {order.status === 'IN_ESCROW' && (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => onDispatchOrder(order)}
                            className={`flex-1 py-3 px-4 rounded-2xl bg-[#0A0A0A] text-white text-[13px] font-extrabold flex items-center justify-center gap-2 ${APPLE_BTN}`}
                          >
                            <Truck className="w-4 h-4 text-[#3B82F6]" />
                            <span>Issue Waybill & Dispatch Truck</span>
                          </button>
                        )}

                        {order.status === 'PENDING_APPROVAL' && (
                          <div
                            className={`flex-1 py-2.5 px-3 rounded-xl ${SMOKED_WELL} text-xs font-bold text-[#3F3F46]`}
                          >
                            Hold Dispatch — awaiting Owner Escrow Vault lock
                          </div>
                        )}

                        {order.status === 'DISPATCHED' && (
                          <div className="flex-1 flex items-center justify-between gap-2">
                            <span
                              className={`flex-1 py-2.5 px-3 rounded-xl ${SMOKED_WELL} text-xs font-bold text-[#0A0A0A]`}
                            >
                              In Transit ({order.waybill_code || 'Waybill Active'}) — awaiting Contractor PoD
                            </span>
                            {contractorObj?.phone && (
                              <a
                                href={`tel:${contractorObj.phone}`}
                                className={`p-2.5 rounded-xl bg-[#0A0A0A] text-white ${APPLE_BTN}`}
                              >
                                <Phone className="w-4 h-4" />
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
                            <span>View Site PoD (Awaiting Owner Payout Release)</span>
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
                            <span>Escrow Settled • View Receipt</span>
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          ) : (
            /* Depot Storefront Inventory Management */
            <div className="space-y-3.5">
              {myCatalog.map((item) => (
                <div
                  key={item.id}
                  className={`rounded-3xl overflow-hidden ${PAPER_CARD}`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={getCategoryPlateSvg(item.category, item.name_en)}
                    alt={item.name_en}
                    className="w-full h-28 object-cover"
                  />
                  <div className="p-4 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="text-xs font-extrabold text-[#16A34A]">
                          Available Stock: {item.stock_qty} {item.unit_en}
                        </span>
                        <h3 className="text-base font-black text-[#0A0A0A] mt-0.5">
                          {item.name_en}
                        </h3>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="text-lg font-black text-[#0A0A0A] tabular-nums">
                          {formatPKR(item.locked_rate)}
                        </p>
                        <p className="text-xs text-[#52525B]">
                          Locked / {item.unit_en}
                        </p>
                      </div>
                    </div>

                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          onNotify('tap');
                          onRestockListing(item.id, 100);
                        }}
                        className={`flex-1 py-2.5 px-3 rounded-xl ${SMOKED_WELL} text-[#0A0A0A] text-xs font-extrabold ${APPLE_BTN}`}
                      >
                        +100 {item.unit_en} Restock
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onNotify('tap');
                          onOpenSupplierStore(currentUser);
                        }}
                        className={`py-2.5 px-3.5 rounded-xl bg-[#0A0A0A] text-white text-xs font-extrabold ${APPLE_BTN}`}
                      >
                        View in Store
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {/* ================================================================= */}
      {/* TAB 3: SUPPLIER SETTLEMENTS & WAYBILL HISTORY                     */}
      {/* ================================================================= */}
      {activeTab === 'history' && (
        <>
          <div className="flex items-center justify-between">
            <h1 className="text-2xl font-black tracking-tight text-[#0A0A0A]">
              Settlements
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

          <div className={`p-4 rounded-3xl ${PAPER_CARD} grid grid-cols-2 gap-3`}>
            <div className={`p-3 rounded-2xl ${SMOKED_WELL}`}>
              <span className="text-[11px] font-bold text-[#52525B] block">
                Total Escrow Settled
              </span>
              <span className="text-lg font-black text-[#16A34A] tabular-nums">
                {formatPKR(revenueStats.settledTotal)}
              </span>
            </div>
            <div className={`p-3 rounded-2xl ${SMOKED_WELL}`}>
              <span className="text-[11px] font-bold text-[#52525B] block">
                Guaranteed In Transit
              </span>
              <span className="text-lg font-black text-[#0A0A0A] tabular-nums">
                {formatPKR(revenueStats.guaranteedEscrowTotal)}
              </span>
            </div>
          </div>

          <div className="space-y-2.5">
            <h2 className="text-base font-black text-[#0A0A0A]">
              Waybill & Settlement Ledger ({myOrders.length})
            </h2>
            {myOrders.length === 0 ? (
              <div className={`p-4 rounded-2xl ${PAPER_CARD} text-[13px] text-[#3F3F46]`}>
                No dispatches or settlements recorded yet.
              </div>
            ) : (
              myOrders.map((ord) => {
                const hasPod = Boolean(
                  podPhotoMap[ord.id] ||
                    podPhotoMap[ord.order_code] ||
                    ['POD_UPLOADED', 'PAID'].includes(ord.status)
                );
                return (
                  <div
                    key={ord.id}
                    className={`p-4 rounded-2xl ${PAPER_CARD} flex items-center justify-between gap-2.5`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-black text-[#0A0A0A]">
                          {ord.order_code}
                        </span>
                        {ord.waybill_code && (
                          <span className="text-xs font-bold text-[#2563EB]">
                            • {ord.waybill_code}
                          </span>
                        )}
                      </div>
                      <p className="text-[13px] text-[#27272A] font-semibold truncate mt-0.5">
                        {ord.ordered_qty} {ord.unit_en} {ord.material_name_en}
                      </p>
                      <p className="text-[13px] font-black text-[#16A34A] mt-0.5 tabular-nums">
                        {formatPKR(ord.settled_amount ?? ord.total_cost)} •{' '}
                        {ord.status.replace('_', ' ')}
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {hasPod && (
                        <button
                          type="button"
                          onClick={() => {
                            onNotify('tap');
                            onInspectOrder(ord);
                          }}
                          className={`p-2.5 rounded-xl ${SMOKED_WELL} text-[#0A0A0A] ${APPLE_BTN}`}
                          title="Inspect Delivery PoD"
                        >
                          <PackageCheck className="w-4 h-4" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          onNotify('tap');
                          onViewReceipt(ord);
                        }}
                        className={`px-3.5 py-2 rounded-xl bg-[#0A0A0A] text-white text-xs font-extrabold flex items-center gap-1.5 ${APPLE_BTN}`}
                      >
                        <Receipt className="w-3.5 h-3.5" />
                        <span>Receipt</span>
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {auditLogs.length > 0 && (
            <div className="space-y-2.5">
              <h3 className="text-base font-black text-[#0A0A0A]">
                BOQ Rate-Lock Audit Log ({auditLogs.length})
              </h3>
              {auditLogs.map((log) => (
                <div
                  key={log.id}
                  className={`p-4 rounded-2xl ${PAPER_CARD} space-y-1`}
                >
                  <span className="text-xs font-black text-[#DC2626] uppercase">
                    {log.violation_code.replace(/_/g, ' ')}
                  </span>
                  <p className="text-[13px] text-[#0A0A0A]">{log.summary_en}</p>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {/* ================================================================= */}
      {/* TAB 4: SUPPLIER-SPECIFIC SEARCH INDEX                             */}
      {/* ================================================================= */}
      {activeTab === 'search' && (
        <>
          <div>
            <h1 className="text-2xl font-black tracking-tight text-[#0A0A0A]">
              Order & SKU Search
            </h1>
            <p className="text-xs text-[#3F3F46] mt-0.5">
              Search incoming orders, waybills, depot inventory & site contractors
            </p>
          </div>

          <div className="relative">
            <Search className="w-4 h-4 text-[#52525B] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Order KRM-, waybill WB-, SKU name, or contractor..."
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
                { id: 'orders', label: `Orders & Waybills (${matchedOrders.length})` },
                { id: 'catalog', label: `My Catalog (${matchedCatalog.length})` },
                { id: 'contractors', label: `Contractors (${matchedContractors.length})` },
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

          {(searchScope === 'all' || searchScope === 'orders') &&
            matchedOrders.length > 0 && (
              <div className="space-y-2.5">
                <h3 className="text-xs font-black uppercase tracking-wider text-[#52525B]">
                  Incoming Orders & Waybills
                </h3>
                {matchedOrders.map((ord) => (
                  <div
                    key={ord.id}
                    className={`p-4 rounded-2xl ${PAPER_CARD} flex items-center justify-between gap-2.5`}
                  >
                    <div className="min-w-0">
                      <p className="text-[14px] font-extrabold text-[#0A0A0A] truncate">
                        {ord.order_code} • {ord.material_name_en}
                      </p>
                      <p className="text-xs text-[#3F3F46] truncate tabular-nums">
                        {formatPKR(ord.total_cost)} • {ord.status.replace('_', ' ')}
                      </p>
                    </div>
                    {ord.status === 'IN_ESCROW' ? (
                      <button
                        type="button"
                        onClick={() => onDispatchOrder(ord)}
                        className={`px-3.5 py-2 rounded-xl bg-[#0A0A0A] text-white text-xs font-extrabold shrink-0 ${APPLE_BTN}`}
                      >
                        Dispatch
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onViewReceipt(ord)}
                        className={`px-3.5 py-2 rounded-xl ${SMOKED_WELL} text-[#0A0A0A] text-xs font-extrabold shrink-0 ${APPLE_BTN}`}
                      >
                        Receipt
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}

          {(searchScope === 'all' || searchScope === 'catalog') &&
            matchedCatalog.length > 0 && (
              <div className="space-y-2.5">
                <h3 className="text-xs font-black uppercase tracking-wider text-[#52525B]">
                  My Depot Inventory
                </h3>
                {matchedCatalog.map((item) => (
                  <div
                    key={item.id}
                    className={`p-4 rounded-2xl ${PAPER_CARD} flex items-center justify-between gap-2.5`}
                  >
                    <div className="min-w-0">
                      <p className="text-[14px] font-extrabold text-[#0A0A0A] truncate">
                        {item.name_en}
                      </p>
                      <p className="text-xs text-[#3F3F46] truncate tabular-nums">
                        Stock: {item.stock_qty} {item.unit_en} •{' '}
                        {formatPKR(item.locked_rate)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        onNotify('tap');
                        onRestockListing(item.id, 100);
                      }}
                      className={`px-3.5 py-2 rounded-xl bg-[#0A0A0A] text-white text-xs font-extrabold shrink-0 ${APPLE_BTN}`}
                    >
                      +100 Stock
                    </button>
                  </div>
                ))}
              </div>
            )}

          {(searchScope === 'all' || searchScope === 'contractors') &&
            matchedContractors.length > 0 && (
              <div className="space-y-2.5">
                <h3 className="text-xs font-black uppercase tracking-wider text-[#52525B]">
                  Site Contractors & Receivers
                </h3>
                {matchedContractors.map((c) => (
                  <div
                    key={c.id}
                    className={`p-4 rounded-2xl ${PAPER_CARD} flex items-center justify-between gap-2.5`}
                  >
                    <div className="min-w-0">
                      <p className="text-[14px] font-extrabold text-[#0A0A0A] truncate">
                        {c.business_name}
                      </p>
                      <p className="text-xs text-[#3F3F46] truncate">
                        {c.full_name} • {c.area || c.city || 'Lahore'}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <a
                        href={`tel:${c.phone || '+923214490122'}`}
                        className={`p-2 rounded-xl ${SMOKED_WELL} text-[#0A0A0A] ${APPLE_BTN}`}
                      >
                        <Phone className="w-4 h-4" />
                      </a>
                      <a
                        href={cleanWhatsAppUrl(
                          c.phone,
                          `Assalam-o-Alaikum ${c.full_name}, coordinating material delivery from ${currentUser.business_name}.`
                        )}
                        target="_blank"
                        rel="noreferrer"
                        className={`p-2 rounded-xl bg-[#16A34A] text-white ${APPLE_BTN}`}
                      >
                        <MessageCircle className="w-4 h-4" />
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            )}
        </>
      )}

      {/* ================================================================= */}
      {/* ADD NEW DEPOT SKU MODAL                                           */}
      {/* ================================================================= */}
      {addSkuOpen && (
        <div className="fixed inset-0 z-50 bg-black/45 backdrop-blur-md flex items-end sm:items-center justify-center p-3">
          <form
            onSubmit={handleCreateSku}
            className="w-full max-w-md rounded-3xl bg-white/95 backdrop-blur-2xl border border-[#D4D4D8] shadow-2xl p-5 space-y-3.5 animate-krm-sheet"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-black text-[#0A0A0A]">
                Add Material to Storefront
              </h3>
              <button
                type="button"
                onClick={() => setAddSkuOpen(false)}
                className={`p-2 rounded-full ${SMOKED_WELL} text-[#0A0A0A] ${APPLE_BTN}`}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-xs font-extrabold text-[#3F3F46] mb-1">
                  Category
                </label>
                <select
                  value={skuCategory}
                  onChange={(e) => setSkuCategory(e.target.value)}
                  className={`w-full px-3 py-2.5 rounded-xl ${PAPER_CARD} text-[13px] font-bold text-[#0A0A0A]`}
                >
                  <option value="Cement">Cement</option>
                  <option value="Steel">Steel</option>
                  <option value="Bricks">Bricks</option>
                  <option value="Aggregate">Aggregate</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-extrabold text-[#3F3F46] mb-1">
                  Unit
                </label>
                <input
                  type="text"
                  required
                  placeholder="Bags / Tons"
                  value={skuUnit}
                  onChange={(e) => setSkuUnit(e.target.value)}
                  className={`w-full px-3 py-2.5 rounded-xl ${PAPER_CARD} text-[13px] text-[#0A0A0A]`}
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-extrabold text-[#3F3F46] mb-1">
                Material Specification
              </label>
              <input
                type="text"
                required
                placeholder="e.g. Bestway OPC 53-Grade Cement (50kg)"
                value={skuName}
                onChange={(e) => setSkuName(e.target.value)}
                className={`w-full px-3.5 py-2.5 rounded-xl ${PAPER_CARD} text-[13px] text-[#0A0A0A]`}
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-xs font-extrabold text-[#3F3F46] mb-1">
                  Locked BOQ Rate (PKR)
                </label>
                <input
                  type="number"
                  required
                  min="1"
                  value={skuRate}
                  onChange={(e) => setSkuRate(e.target.value)}
                  className={`w-full px-3 py-2.5 rounded-xl ${PAPER_CARD} text-[13px] font-black text-[#0A0A0A]`}
                />
              </div>
              <div>
                <label className="block text-xs font-extrabold text-[#3F3F46] mb-1">
                  Opening Stock
                </label>
                <input
                  type="number"
                  required
                  min="1"
                  value={skuStock}
                  onChange={(e) => setSkuStock(e.target.value)}
                  className={`w-full px-3 py-2.5 rounded-xl ${PAPER_CARD} text-[13px] font-black text-[#0A0A0A]`}
                />
              </div>
            </div>

            <button
              type="submit"
              className={`w-full py-3.5 rounded-2xl bg-[#0A0A0A] text-white text-[13px] font-extrabold ${APPLE_BTN}`}
            >
              Publish to Storefront Catalog
            </button>
          </form>
        </div>
      )}
    </>
  );
}
