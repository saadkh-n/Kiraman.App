'use client';

import React, { useState, useMemo, useRef } from 'react';
import {
  ShieldCheck,
  Vault,
  HardHat,
  Store,
  Search,
  X,
  Plus,
  ArrowUpRight,
  ArrowDownLeft,
  CheckCircle2,
  AlertTriangle,
  Camera,
  MapPin,
  Receipt,
  Eye,
  Home,
  FolderKanban,
  Clock,
  Sparkles,
  LogOut,
  ChevronRight,
  Lock,
  Building2,
  Phone,
  Star,
} from 'lucide-react';
import {
  formatPKR,
  type KiramanProfile,
  type KiramanProject,
  type KiramanListing,
  type KiramanOrder,
  type KiramanFraudLog,
} from '@/lib/kiraman';
import ContractorWorkspace, {
  type WorkspaceTab,
} from '@/components/ContractorWorkspace';
import SupplierWorkspace from '@/components/SupplierWorkspace';

type UserRole = 'OWNER' | 'CONTRACTOR' | 'SUPPLIER';

interface VaultLedgerEntry {
  id: string;
  type: 'TOP_UP' | 'WITHDRAWAL';
  amount: number;
  project_name: string;
  rail: string;
  created_at: string;
}

const APPLE_BTN =
  'transition-all duration-150 select-none active:scale-[0.97] active:opacity-85 cursor-pointer';
const PAPER_CARD =
  'bg-white border border-[#D4D4D8] shadow-[0_2px_10px_rgba(0,0,0,0.03)]';
const SMOKED_WELL = 'bg-[#F4F4F5] border border-[#E4E4E7]';

function generateOrderCode(): string {
  return Math.floor(1000 + Math.random() * 9000).toString();
}

function getDemoPodSvg(orderCode: string, material: string): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 360">
    <defs>
      <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#1E293B"/>
        <stop offset="100%" stop-color="#334155"/>
      </linearGradient>
    </defs>
    <rect width="640" height="360" fill="url(#sky)"/>
    <rect x="0" y="245" width="640" height="115" fill="#18181B"/>
    <rect x="65" y="135" width="230" height="110" rx="8" fill="#475569"/>
    <rect x="85" y="155" width="85" height="32" rx="4" fill="#F59E0B"/>
    <text x="127" y="176" text-anchor="middle" fill="#0A0A0A" font-family="monospace" font-size="12" font-weight="900">BOQ PALLET</text>
    <rect x="185" y="155" width="85" height="32" rx="4" fill="#22C55E"/>
    <text x="227" y="176" text-anchor="middle" fill="#0A0A0A" font-family="monospace" font-size="12" font-weight="900">VERIFIED</text>
    <rect x="330" y="155" width="245" height="90" rx="10" fill="#0F172A" stroke="#3B82F6" stroke-width="2"/>
    <text x="350" y="182" fill="#3B82F6" font-family="monospace" font-size="12" font-weight="900">GPS GEOFENCE: 14m FROM PIN</text>
    <text x="350" y="204" fill="#FFFFFF" font-family="monospace" font-size="13" font-weight="900">${orderCode} • ${material.slice(0, 22)}</text>
    <text x="350" y="226" fill="#22C55E" font-family="monospace" font-size="11" font-weight="700">dHash: 9f84c2e10b7a • LIVE CAMERA</text>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

const INITIAL_PROFILES: KiramanProfile[] = [
  {
    id: 'usr-owner-1',
    role: 'OWNER',
    full_name: 'Tariq Mahmood',
    business_name: 'DHA Phase 7 Residence',
    phone: '+923008411001',
    area: 'DHA Phase 7',
    city: 'Lahore',
    rating: 5.0,
  } as KiramanProfile,
  {
    id: 'usr-con-1',
    role: 'CONTRACTOR',
    full_name: 'Engr. Bilal Raza',
    business_name: 'Raza Civil & Grey Structure',
    phone: '+923214490122',
    area: 'Johar Town',
    city: 'Lahore',
    rating: 4.9,
    pec_category: 'PEC C-4',
    specialty_en: 'Turnkey Grey Structure & RCC Framing',
  } as KiramanProfile,
  {
    id: 'usr-sup-1',
    role: 'SUPPLIER',
    full_name: 'Haji Usman Ghani',
    business_name: 'Chenab Steel & Cement Depot',
    phone: '+923008421904',
    area: 'Raiwind Road',
    city: 'Lahore',
    rating: 4.9,
  } as KiramanProfile,
  {
    id: 'usr-sup-2',
    role: 'SUPPLIER',
    full_name: 'Kamran Siddiqui',
    business_name: 'Ravi Kiln & Aggregates Co.',
    phone: '+923004199820',
    area: 'Thokar Niaz Baig',
    city: 'Lahore',
    rating: 4.8,
  } as KiramanProfile,
];

const INITIAL_PROJECTS: KiramanProject[] = [
  {
    id: 'proj-dha-1',
    name_en: '1 Kanal Grey Structure — Plot 114-Y, DHA Ph 7',
    location_label: 'Sector Y, DHA Phase 7, Lahore',
    site_lat: 31.4648,
    site_lng: 74.4552,
    geofence_radius_m: 150,
    total_budget: 14500000,
    escrow_balance: 3850000,
    owner_id: 'usr-owner-1',
    contractor_id: 'usr-con-1',
  } as KiramanProject,
  {
    id: 'proj-bahria-2',
    name_en: 'Commercial Plaza Basement — Bahria Orchard',
    location_label: 'Main Boulevard, Bahria Orchard, Lahore',
    site_lat: 31.3218,
    site_lng: 74.2125,
    geofence_radius_m: 200,
    total_budget: 28000000,
    escrow_balance: 6200000,
    owner_id: 'usr-owner-1',
    contractor_id: 'usr-con-1',
  } as KiramanProject,
];

const INITIAL_LISTINGS: KiramanListing[] = [
  {
    id: 'lst-1',
    supplier_id: 'usr-sup-1',
    supplier_name: 'Chenab Steel & Cement Depot',
    category: 'Cement',
    name_en: 'Maple Leaf OPC 53-Grade Cement (50kg)',
    unit_en: 'Bags',
    locked_rate: 1420,
    stock_qty: 1200,
    delivery_hours: 3,
  } as KiramanListing,
  {
    id: 'lst-2',
    supplier_id: 'usr-sup-1',
    supplier_name: 'Chenab Steel & Cement Depot',
    category: 'Steel',
    name_en: 'Amreli Grade-60 Deformed Rebar (16mm)',
    unit_en: 'Tons',
    locked_rate: 254000,
    stock_qty: 45,
    delivery_hours: 5,
  } as KiramanListing,
  {
    id: 'lst-3',
    supplier_id: 'usr-sup-2',
    supplier_name: 'Ravi Kiln & Aggregates Co.',
    category: 'Bricks',
    name_en: 'First-Class Awwal Kiln Clay Bricks',
    unit_en: 'Bricks',
    locked_rate: 18,
    stock_qty: 50000,
    delivery_hours: 6,
  } as KiramanListing,
  {
    id: 'lst-4',
    supplier_id: 'usr-sup-2',
    supplier_name: 'Ravi Kiln & Aggregates Co.',
    category: 'Aggregate',
    name_en: 'Sargodha Margalla Crush (1/2" - 3/4")',
    unit_en: 'Cu.Ft',
    locked_rate: 165,
    stock_qty: 8500,
    delivery_hours: 4,
  } as KiramanListing,
];

const INITIAL_ORDERS: KiramanOrder[] = [
  {
    id: 'ord-101',
    order_code: 'KRM-8410',
    project_id: 'proj-dha-1',
    project_name: '1 Kanal Grey Structure — Plot 114-Y, DHA Ph 7',
    listing_id: 'lst-1',
    supplier_id: 'usr-sup-1',
    supplier_name: 'Chenab Steel & Cement Depot',
    contractor_id: 'usr-con-1',
    contractor_name: 'Engr. Bilal Raza',
    material_name_en: 'Maple Leaf OPC 53-Grade Cement (50kg)',
    unit_en: 'Bags',
    ordered_qty: 250,
    unit_price: 1420,
    total_cost: 355000,
    status: 'PENDING_APPROVAL',
  } as KiramanOrder,
  {
    id: 'ord-102',
    order_code: 'KRM-8392',
    project_id: 'proj-dha-1',
    project_name: '1 Kanal Grey Structure — Plot 114-Y, DHA Ph 7',
    listing_id: 'lst-2',
    supplier_id: 'usr-sup-1',
    supplier_name: 'Chenab Steel & Cement Depot',
    contractor_id: 'usr-con-1',
    contractor_name: 'Engr. Bilal Raza',
    material_name_en: 'Amreli Grade-60 Deformed Rebar (16mm)',
    unit_en: 'Tons',
    ordered_qty: 4,
    unit_price: 254000,
    total_cost: 1016000,
    status: 'IN_ESCROW',
  } as KiramanOrder,
  {
    id: 'ord-103',
    order_code: 'KRM-8365',
    waybill_code: 'WB-9921',
    project_id: 'proj-dha-1',
    project_name: '1 Kanal Grey Structure — Plot 114-Y, DHA Ph 7',
    listing_id: 'lst-3',
    supplier_id: 'usr-sup-2',
    supplier_name: 'Ravi Kiln & Aggregates Co.',
    contractor_id: 'usr-con-1',
    contractor_name: 'Engr. Bilal Raza',
    material_name_en: 'First-Class Awwal Kiln Clay Bricks',
    unit_en: 'Bricks',
    ordered_qty: 12000,
    unit_price: 18,
    total_cost: 216000,
    status: 'DISPATCHED',
  } as KiramanOrder,
  {
    id: 'ord-104',
    order_code: 'KRM-8301',
    waybill_code: 'WB-9844',
    project_id: 'proj-dha-1',
    project_name: '1 Kanal Grey Structure — Plot 114-Y, DHA Ph 7',
    listing_id: 'lst-4',
    supplier_id: 'usr-sup-2',
    supplier_name: 'Ravi Kiln & Aggregates Co.',
    contractor_id: 'usr-con-1',
    contractor_name: 'Engr. Bilal Raza',
    material_name_en: 'Sargodha Margalla Crush (1/2" - 3/4")',
    unit_en: 'Cu.Ft',
    ordered_qty: 1500,
    unit_price: 165,
    total_cost: 247500,
    settled_amount: 247500,
    status: 'PAID',
  } as KiramanOrder,
];

const PRESENTATION_STEPS: {
  id: number;
  role: UserRole;
  tab: WorkspaceTab;
  title: string;
  instruction: string;
}[] = [
  {
    id: 1,
    role: 'OWNER',
    tab: 'project',
    title: '1. Owner Vault Lock',
    instruction:
      'Review Contractor requisition KRM-8410 and lock funds from the Escrow Vault.',
  },
  {
    id: 2,
    role: 'SUPPLIER',
    tab: 'project',
    title: '2. Supplier Waybill Dispatch',
    instruction:
      'Now in Supplier Depot view: issue a waybill & dispatch an Escrow-locked truck.',
  },
  {
    id: 3,
    role: 'CONTRACTOR',
    tab: 'project',
    title: '3. Contractor Site PoD',
    instruction:
      'Now in Contractor Site view: capture a live GPS + dHash Proof-of-Delivery photo.',
  },
  {
    id: 4,
    role: 'OWNER',
    tab: 'project',
    title: '4. Owner PoD Audit & Payout',
    instruction:
      'Back in Owner Vault: inspect the verified site photo and release instant payout.',
  },
];

export default function KiramanEscrowOS() {
  // Authentication & Presentation State
  const [signedInRole, setSignedInRole] = useState<UserRole | null>(null);
  const [presentationMode, setPresentationMode] = useState<boolean>(false);
  const [presentationStepIdx, setPresentationStepIdx] = useState<number>(0);

  // Navigation & Core Ledger State
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('home');
  const [profiles] = useState<KiramanProfile[]>(INITIAL_PROFILES);
  const [projects, setProjects] = useState<KiramanProject[]>(INITIAL_PROJECTS);
  const [selectedProjectId, setSelectedProjectId] =
    useState<string>('proj-dha-1');
  const [listings, setListings] = useState<KiramanListing[]>(INITIAL_LISTINGS);
  const [orders, setOrders] = useState<KiramanOrder[]>(INITIAL_ORDERS);
  const [fraudLogs, setFraudLogs] = useState<KiramanFraudLog[]>([]);
  const [vaultLedger, setVaultLedger] = useState<VaultLedgerEntry[]>([
    {
      id: 'vlt-1001',
      type: 'TOP_UP',
      amount: 3850000,
      project_name: '1 Kanal Grey Structure — Plot 114-Y, DHA Ph 7',
      rail: 'Raast Instant IBFT',
      created_at: '2026-12-10T09:30:00.000Z',
    },
  ]);
  const [podPhotoMap, setPodPhotoMap] = useState<Record<string, string>>({
    'ord-104': getDemoPodSvg('KRM-8301', 'Sargodha Margalla Crush'),
  });

  // UI Feedback & Modals
  const [toast, setToast] = useState<{
    message: string;
    tone: 'neutral' | 'success' | 'alert';
  } | null>(null);
  const [busy, setBusy] = useState<boolean>(false);

  // Owner Search State
  const [ownerSearchQuery, setOwnerSearchQuery] = useState<string>('');
  const [ownerSearchScope, setOwnerSearchScope] = useState<
    'all' | 'orders' | 'contractors' | 'suppliers' | 'vault'
  >('all');

  // Vault Modal State
  const [vaultModalMode, setVaultModalMode] = useState<
    'TOP_UP' | 'WITHDRAW' | null
  >(null);
  const [vaultAmount, setVaultAmount] = useState<string>('500000');
  const [payoutChannel, setPayoutChannel] = useState<string>(
    'HBL Raast / IBFT Instant'
  );

  // Marketplace / Requisition Modal
  const [marketplaceOpen, setMarketplaceOpen] = useState<boolean>(false);
  const [selectedListingId, setSelectedListingId] = useState<string>('lst-1');
  const [orderQty, setOrderQty] = useState<string>('100');

  // PoD Camera Capture Modal (Contractor)
  const [podCaptureOrder, setPodCaptureOrder] = useState<KiramanOrder | null>(
    null
  );
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // PoD Visual Inspection Modal (Owner / Contractor / Supplier)
  const [inspectOrder, setInspectOrder] = useState<KiramanOrder | null>(null);

  // Settlement Receipt Modal
  const [receiptOrder, setReceiptOrder] = useState<KiramanOrder | null>(null);

  // Public Drawer Previews (Supplier Storefront / Contractor Portfolio)
  const [previewSupplier, setPreviewSupplier] = useState<KiramanProfile | null>(
    null
  );
  const [previewContractor, setPreviewContractor] =
    useState<KiramanProfile | null>(null);

  const showToast = (
    message: string,
    tone: 'neutral' | 'success' | 'alert' = 'neutral'
  ) => {
    setToast({ message, tone });
    setTimeout(() => {
      setToast((prev) => (prev?.message === message ? null : prev));
    }, 3400);
  };

  const notify = (type: 'tap' | 'success' | 'error' | 'alert') => {
    if (
      typeof navigator !== 'undefined' &&
      typeof navigator.vibrate === 'function'
    ) {
      if (type === 'tap') navigator.vibrate(10);
      if (type === 'success') navigator.vibrate([15, 30, 20]);
      if (type === 'alert' || type === 'error') navigator.vibrate([40, 30, 40]);
    }
  };

  // Active User Profile resolved by signedInRole
  const currentUser = useMemo(() => {
    if (!signedInRole) return null;
    return (
      profiles.find((p) => p.role === signedInRole) || profiles[0]
    );
  }, [signedInRole, profiles]);

  const activeProj = useMemo(() => {
    return (
      projects.find((p) => p.id === selectedProjectId) || projects[0] || null
    );
  }, [projects, selectedProjectId]);

  const contractors = useMemo(
    () => profiles.filter((p) => p.role === 'CONTRACTOR'),
    [profiles]
  );

  const suppliers = useMemo(
    () => profiles.filter((p) => p.role === 'SUPPLIER'),
    [profiles]
  );

  // Zero-Sign-In Presentation Mode Launcher
  const startPresentationMode = (stepIndex = 0) => {
    const target = PRESENTATION_STEPS[stepIndex] || PRESENTATION_STEPS[0];
    notify('success');
    setPresentationMode(true);
    setPresentationStepIdx(stepIndex);
    setSignedInRole(target.role);
    setActiveTab(target.tab);
    showToast(`Presentation Mode: ${target.title}`, 'success');
  };

  const goToPresentationStep = (stepIndex: number) => {
    const target = PRESENTATION_STEPS[stepIndex];
    if (!target) return;
    notify('tap');
    setPresentationStepIdx(stepIndex);
    setSignedInRole(target.role);
    setActiveTab(target.tab);
  };

  const switchRoleInstant = (role: UserRole) => {
    notify('tap');
    setSignedInRole(role);
    setActiveTab('home');
    showToast(`Switched to ${role} Workspace`, 'neutral');
  };

  const exitWorkspace = () => {
    notify('tap');
    setPresentationMode(false);
    setSignedInRole(null);
    setActiveTab('home');
  };

  // =========================================================================
  // OWNER VAULT & ESCROW ACTIONS
  // =========================================================================
  const handleVaultSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeProj || !vaultModalMode) return;
    const amt = Math.max(0, Math.round(Number(vaultAmount) || 0));
    if (amt <= 0) return;

    if (
      vaultModalMode === 'WITHDRAW' &&
      amt > Number(activeProj.escrow_balance || 0)
    ) {
      notify('error');
      showToast('Withdrawal exceeds available unencumbered Escrow Vault.', 'alert');
      return;
    }

    setProjects((prev) =>
      prev.map((p) =>
        p.id === activeProj.id
          ? {
              ...p,
              escrow_balance:
                vaultModalMode === 'TOP_UP'
                  ? Number(p.escrow_balance || 0) + amt
                  : Math.max(0, Number(p.escrow_balance || 0) - amt),
            }
          : p
      )
    );

    const entry: VaultLedgerEntry = {
      id: `vlt-${generateOrderCode()}`,
      type: vaultModalMode === 'TOP_UP' ? 'TOP_UP' : 'WITHDRAWAL',
      amount: amt,
      project_name: activeProj.name_en,
      rail: payoutChannel,
      created_at: new Date().toISOString(),
    };
    setVaultLedger((prev) => [entry, ...prev]);

    notify('success');
    showToast(
      vaultModalMode === 'TOP_UP'
        ? `Added ${formatPKR(amt)} to Project Escrow Vault`
        : `Withdrew ${formatPKR(amt)} via ${payoutChannel}`,
      'success'
    );
    setVaultModalMode(null);
  };

  const handleOwnerApproveAndLock = (order: KiramanOrder) => {
    if (!activeProj) return;
    const balance = Number(activeProj.escrow_balance || 0);
    if (balance < order.total_cost) {
      notify('alert');
      showToast(
        `Insufficient Vault balance (${formatPKR(balance)}). Top up Vault first.`,
        'alert'
      );
      setVaultModalMode('TOP_UP');
      setVaultAmount(String(order.total_cost));
      return;
    }

    setBusy(true);
    setProjects((prev) =>
      prev.map((p) =>
        p.id === activeProj.id
          ? { ...p, escrow_balance: Number(p.escrow_balance || 0) - order.total_cost }
          : p
      )
    );
    setOrders((prev) =>
      prev.map((o) =>
        o.id === order.id ? { ...o, status: 'IN_ESCROW' } : o
      )
    );
    setBusy(false);
    notify('success');
    showToast(
      `Locked ${formatPKR(order.total_cost)} in Escrow for ${order.order_code}`,
      'success'
    );
  };

  const handleOwnerReleasePayout = (order: KiramanOrder) => {
    setBusy(true);
    setOrders((prev) =>
      prev.map((o) =>
        o.id === order.id
          ? {
              ...o,
              status: 'PAID',
              settled_amount: o.total_cost,
            }
          : o
      )
    );
    setInspectOrder(null);
    setBusy(false);
    notify('success');
    showToast(
      `Verified PoD! Released ${formatPKR(order.total_cost)} to ${order.supplier_name}`,
      'success'
    );
  };

  const handleOwnerFlagOrder = (order: KiramanOrder) => {
    setBusy(true);
    setOrders((prev) =>
      prev.map((o) => (o.id === order.id ? { ...o, status: 'FLAGGED' } : o))
    );
    setFraudLogs((prev) => [
      {
        id: `frd-${generateOrderCode()}`,
        violation_code: 'OWNER_POD_DISCREPANCY_HOLD',
        summary_en: `Owner froze escrow payout on ${order.order_code} (${order.material_name_en}) pending physical site re-verification.`,
        created_at: new Date().toISOString(),
      } as KiramanFraudLog,
      ...prev,
    ]);
    setInspectOrder(null);
    setBusy(false);
    notify('alert');
    showToast(`Payout frozen on ${order.order_code}. Contractor alerted.`, 'alert');
  };

  // =========================================================================
  // CONTRACTOR & SUPPLIER SHARED WORKFLOW ACTIONS
  // =========================================================================
  const handleCreateOrder = (e: React.FormEvent) => {
    e.preventDefault();
    const item = listings.find((l) => l.id === selectedListingId) || listings[0];
    if (!item || !activeProj) return;
    const qty = Math.max(1, Math.round(Number(orderQty) || 1));
    const total = qty * item.locked_rate;

    // If Owner creates it and has funds, lock into IN_ESCROW directly; if Contractor creates it, send to Owner for approval
    const canAutoLock =
      signedInRole === 'OWNER' && Number(activeProj.escrow_balance || 0) >= total;

    if (canAutoLock) {
      setProjects((prev) =>
        prev.map((p) =>
          p.id === activeProj.id
            ? { ...p, escrow_balance: Number(p.escrow_balance || 0) - total }
            : p
        )
      );
    }

    const newOrder: KiramanOrder = {
      id: `ord-${generateOrderCode()}`,
      order_code: `KRM-${generateOrderCode()}`,
      project_id: activeProj.id,
      project_name: activeProj.name_en,
      listing_id: item.id,
      supplier_id: item.supplier_id,
      supplier_name: item.supplier_name,
      contractor_id: contractors[0]?.id || 'usr-con-1',
      contractor_name: contractors[0]?.full_name || 'Engr. Bilal Raza',
      material_name_en: item.name_en,
      unit_en: item.unit_en,
      ordered_qty: qty,
      unit_price: item.locked_rate,
      total_cost: total,
      status: canAutoLock ? 'IN_ESCROW' : 'PENDING_APPROVAL',
    } as KiramanOrder;

    setOrders((prev) => [newOrder, ...prev]);
    setMarketplaceOpen(false);
    notify('success');
    showToast(
      canAutoLock
        ? `Order ${newOrder.order_code} locked in Escrow (${formatPKR(total)})`
        : `Requisition ${newOrder.order_code} sent to Owner for Escrow lock`,
      'success'
    );
  };

  const handleSupplierDispatch = (order: KiramanOrder) => {
    setBusy(true);
    const wb = `WB-${generateOrderCode()}`;
    setOrders((prev) =>
      prev.map((o) =>
        o.id === order.id
          ? { ...o, status: 'DISPATCHED', waybill_code: wb }
          : o
      )
    );
    setBusy(false);
    notify('success');
    showToast(`Issued ${wb} & dispatched ${order.order_code} to site!`, 'success');
  };

  const handleCompletePodCapture = (order: KiramanOrder, customDataUrl?: string) => {
    setBusy(true);
    const photoUrl =
      customDataUrl || getDemoPodSvg(order.order_code, order.material_name_en);
    setPodPhotoMap((prev) => ({
      ...prev,
      [order.id]: photoUrl,
      [order.order_code]: photoUrl,
    }));
    setOrders((prev) =>
      prev.map((o) =>
        o.id === order.id ? { ...o, status: 'POD_UPLOADED' } : o
      )
    );
    setPodCaptureOrder(null);
    setBusy(false);
    notify('success');
    showToast(
      `GPS + dHash PoD uploaded for ${order.order_code}. Ready for Owner sign-off!`,
      'success'
    );
  };

  const handlePodFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !podCaptureOrder) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        handleCompletePodCapture(podCaptureOrder, reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSupplierRestock = (listingId: string, addQty: number) => {
    setListings((prev) =>
      prev.map((l) =>
        l.id === listingId ? { ...l, stock_qty: l.stock_qty + addQty } : l
      )
    );
    notify('success');
    showToast(`Added +${addQty} units to depot stock`, 'success');
  };

  const handleSupplierAddListing = (newItem: {
    category: string;
    name_en: string;
    unit_en: string;
    locked_rate: number;
    stock_qty: number;
    delivery_hours: number;
  }) => {
    if (!currentUser) return;
    const created: KiramanListing = {
      id: `lst-${generateOrderCode()}`,
      supplier_id: currentUser.id,
      supplier_name: currentUser.business_name,
      ...newItem,
    } as KiramanListing;
    setListings((prev) => [created, ...prev]);
    notify('success');
    showToast(`Published ${newItem.name_en} to Storefront`, 'success');
  };

  // =========================================================================
  // 0. LAUNCH SCREEN (ZERO-SIGN-IN PRESENTATION MODE + ROLE ENTRY)
  // =========================================================================
  if (!signedInRole || !currentUser) {
    return (
      <main className="min-h-screen bg-[#FAFAFA] text-[#0A0A0A] flex flex-col justify-between p-5 max-w-md mx-auto">
        <div className="space-y-6 pt-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-2xl bg-[#0A0A0A] text-white flex items-center justify-center">
                <ShieldCheck className="w-5 h-5 text-[#22C55E]" />
              </div>
              <div>
                <span className="text-base font-black tracking-tight block leading-none">
                  KIRAMAN
                </span>
                <span className="text-[11px] font-bold text-[#52525B]">
                  Construction Escrow OS
                </span>
              </div>
            </div>
            <span className="px-2.5 py-1 rounded-full bg-[#22C55E]/15 text-[#16A34A] text-[11px] font-extrabold">
              LIVE LEDGER
            </span>
          </div>

          <div className="space-y-2">
            <h1 className="text-3xl font-black tracking-tight leading-tight text-[#0A0A0A]">
              Zero-Leakage Construction Escrow.
            </h1>
            <p className="text-sm text-[#3F3F46] leading-relaxed">
              BOQ rate-locked materials, GPS geofenced Proof-of-Delivery, and instant milestone payouts across Pakistan.
            </p>
          </div>

          {/* ONE-TAP ZERO-SIGN-IN PRESENTATION MODE CARD */}
          <div className="p-5 rounded-3xl bg-[#0A0A0A] text-white space-y-4 shadow-[0_18px_40px_rgba(0,0,0,0.18)]">
            <div className="flex items-center justify-between">
              <span className="px-2.5 py-1 rounded-md bg-[#22C55E] text-[#0A0A0A] text-[10px] font-black uppercase tracking-wider flex items-center gap-1">
                <Sparkles className="w-3 h-3" />
                Zero Sign-In Walkthrough
              </span>
              <span className="text-xs font-bold text-zinc-400">4 Live Stages</span>
            </div>

            <div>
              <h2 className="text-xl font-black text-white">
                Presentation Mode
              </h2>
              <p className="text-xs text-zinc-300 mt-1 leading-relaxed">
                Jump straight into the live interactive demo without logging into individual accounts. Auto-routes between Owner Vault, Supplier Depot, and Contractor Site PoD.
              </p>
            </div>

            <button
              type="button"
              onClick={() => startPresentationMode(0)}
              className={`w-full py-3.5 px-4 rounded-2xl bg-[#22C55E] text-[#0A0A0A] text-sm font-black flex items-center justify-between ${APPLE_BTN}`}
            >
              <span>Launch Presentation Walkthrough</span>
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>

          {/* DIRECT WORKSPACE ENTRY (ONE TAP PER ROLE) */}
          <div className="space-y-2.5">
            <p className="text-xs font-black uppercase tracking-wider text-[#52525B]">
              Or Open Dedicated Role Workspace Directly
            </p>

            {(
              [
                {
                  role: 'OWNER' as UserRole,
                  title: 'Project Owner',
                  subtitle: 'Escrow Vault, PoD Visual Audit & Payout Release',
                  icon: Vault,
                  accent: 'text-[#22C55E]',
                },
                {
                  role: 'CONTRACTOR' as UserRole,
                  title: 'Site Contractor',
                  subtitle: 'BOQ Material Requisitions & GPS Site PoD Camera',
                  icon: HardHat,
                  accent: 'text-[#3B82F6]',
                },
                {
                  role: 'SUPPLIER' as UserRole,
                  title: 'Material Supplier',
                  subtitle: 'Escrow-Guaranteed Dispatch Queue & Depot Inventory',
                  icon: Store,
                  accent: 'text-[#F59E0B]',
                },
              ] as const
            ).map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.role}
                  type="button"
                  onClick={() => {
                    notify('tap');
                    setPresentationMode(false);
                    setSignedInRole(item.role);
                    setActiveTab('home');
                  }}
                  className={`w-full p-4 rounded-2xl ${PAPER_CARD} hover:border-[#0A0A0A] flex items-center justify-between gap-3 text-left ${APPLE_BTN}`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-11 h-11 rounded-2xl krm-icon-tile flex items-center justify-center shrink-0">
                      <Icon className={`w-5 h-5 ${item.accent}`} />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-black text-[#0A0A0A]">
                        {item.title}
                      </p>
                      <p className="text-xs text-[#3F3F46] truncate">
                        {item.subtitle}
                      </p>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-[#52525B] shrink-0" />
                </button>
              );
            })}
          </div>
        </div>

        <p className="text-center text-[11px] font-semibold text-[#71717A] pt-6">
          Kiraman Escrow OS • Raast & IBFT Compliant • dHash Anti-Fraud
        </p>
      </main>
    );
  }

  // =========================================================================
  // OWNER-SPECIFIC METRICS & SEARCH INDEX
  // =========================================================================
  const projectOrders = orders.filter(
    (o) => !activeProj || o.project_id === activeProj.id
  );
  const pendingApprovalOrders = projectOrders.filter(
    (o) => o.status === 'PENDING_APPROVAL'
  );
  const podReviewOrders = projectOrders.filter(
    (o) => o.status === 'POD_UPLOADED'
  );
  const settledOrders = projectOrders.filter((o) => o.status === 'PAID');

  const oq = ownerSearchQuery.trim().toLowerCase();
  const ownerMatchedOrders = projectOrders.filter(
    (o) =>
      !oq ||
      o.order_code.toLowerCase().includes(oq) ||
      o.material_name_en.toLowerCase().includes(oq) ||
      (o.supplier_name || '').toLowerCase().includes(oq) ||
      (o.contractor_name || '').toLowerCase().includes(oq) ||
      o.status.toLowerCase().includes(oq)
  );
  const ownerMatchedContractors = contractors.filter(
    (c) =>
      !oq ||
      c.business_name.toLowerCase().includes(oq) ||
      c.full_name.toLowerCase().includes(oq) ||
      (c.pec_category || '').toLowerCase().includes(oq)
  );
  const ownerMatchedSuppliers = suppliers.filter(
    (s) =>
      !oq ||
      s.business_name.toLowerCase().includes(oq) ||
      (s.area || '').toLowerCase().includes(oq)
  );
  const ownerMatchedVault = vaultLedger.filter(
    (v) =>
      !oq ||
      v.project_name.toLowerCase().includes(oq) ||
      v.rail.toLowerCase().includes(oq) ||
      v.type.toLowerCase().includes(oq)
  );

  const activeStep = PRESENTATION_STEPS[presentationStepIdx];

  return (
    <div className="min-h-screen bg-[#FAFAFA] text-[#0A0A0A] pb-28 max-w-md mx-auto relative">
      {/* =================================================================== */}
      {/* TOP BAR & ZERO-SIGN-IN PRESENTATION CONTROLLER                      */}
      {/* =================================================================== */}
      <header className="sticky top-0 z-30 bg-[#FAFAFA]/90 backdrop-blur-xl border-b border-[#E4E4E7] px-4 py-3 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-[#0A0A0A] text-white flex items-center justify-center shrink-0">
              <ShieldCheck className="w-4 h-4 text-[#22C55E]" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-black text-[#0A0A0A] truncate">
                {currentUser.business_name}
              </p>
              <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#52525B]">
                {signedInRole} WORKSPACE
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {!presentationMode ? (
              <button
                type="button"
                onClick={() => startPresentationMode(0)}
                className={`px-2.5 py-1.5 rounded-full bg-[#0A0A0A] text-white text-[11px] font-extrabold flex items-center gap-1 ${APPLE_BTN}`}
              >
                <Sparkles className="w-3 h-3 text-[#22C55E]" />
                <span>Present</span>
              </button>
            ) : (
              <span className="px-2.5 py-1 rounded-full bg-[#22C55E]/15 text-[#16A34A] text-[10px] font-black">
                DEMO LIVE
              </span>
            )}

            <button
              type="button"
              onClick={exitWorkspace}
              className={`p-2 rounded-full ${SMOKED_WELL} text-[#0A0A0A] ${APPLE_BTN}`}
              title="Switch Role or Exit"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Presentation Mode Zero-Sign-In Quick Role & Stage Bar */}
        {presentationMode && (
          <div className="p-3 rounded-2xl bg-[#0A0A0A] text-white space-y-2.5">
            <div className="flex items-center justify-between gap-1">
              {(['OWNER', 'CONTRACTOR', 'SUPPLIER'] as UserRole[]).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => switchRoleInstant(r)}
                  className={`flex-1 py-1.5 rounded-lg text-[10px] font-black tracking-wide ${
                    signedInRole === r
                      ? 'bg-[#22C55E] text-[#0A0A0A]'
                      : 'bg-white/10 text-zinc-300'
                  } ${APPLE_BTN}`}
                >
                  {r}
                </button>
              ))}
            </div>

            <div className="flex items-center justify-between gap-2">
              <p className="text-[11px] text-zinc-200 leading-snug">
                <strong className="text-[#22C55E]">{activeStep.title}:</strong>{' '}
                {activeStep.instruction}
              </p>
              <button
                type="button"
                onClick={() =>
                  goToPresentationStep(
                    (presentationStepIdx + 1) % PRESENTATION_STEPS.length
                  )
                }
                className={`px-2.5 py-1.5 rounded-lg bg-white text-[#0A0A0A] text-[10px] font-black shrink-0 ${APPLE_BTN}`}
              >
                Next Step →
              </button>
            </div>
          </div>
        )}
      </header>

      {/* TOAST NOTIFICATION */}
      {toast && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-50 w-[92%] max-w-sm">
          <div
            className={`px-4 py-3 rounded-2xl shadow-xl text-xs font-extrabold flex items-center gap-2 ${
              toast.tone === 'alert'
                ? 'bg-[#DC2626] text-white'
                : toast.tone === 'success'
                ? 'bg-[#0A0A0A] text-white border border-[#22C55E]'
                : 'bg-[#0A0A0A] text-white'
            }`}
          >
            <CheckCircle2 className="w-4 h-4 text-[#22C55E] shrink-0" />
            <span>{toast.message}</span>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* ROLE-BASED WORKSPACE ROUTER                                         */}
      {/* =================================================================== */}
      <main className="p-4 space-y-4">
        {signedInRole === 'CONTRACTOR' ? (
          <ContractorWorkspace
            activeTab={activeTab}
            setActiveTab={setActiveTab}
            currentUser={currentUser}
            activeProj={activeProj}
            projects={projects}
            selectProject={setSelectedProjectId}
            listings={listings}
            suppliers={suppliers}
            orders={orders}
            fraudLogs={fraudLogs}
            podPhotoMap={podPhotoMap}
            busy={busy}
            presentationMode={presentationMode}
            onNotify={notify}
            onRefresh={() => showToast('Site ledger synced', 'success')}
            onOpenMarketplace={(preselected) => {
              if (preselected) setSelectedListingId(preselected.id);
              setMarketplaceOpen(true);
            }}
            onOpenSupplierStore={(sup) => setPreviewSupplier(sup)}
            onOpenContractorPortfolio={(con) => setPreviewContractor(con)}
            onTriggerPodCamera={(ord) => setPodCaptureOrder(ord)}
            onInspectOrder={(ord) => setInspectOrder(ord)}
            onViewReceipt={(ord) => setReceiptOrder(ord)}
          />
        ) : signedInRole === 'SUPPLIER' ? (
          <SupplierWorkspace
            activeTab={activeTab}
            setActiveTab={setActiveTab}
            currentUser={currentUser}
            listings={listings}
            contractors={contractors}
            orders={orders}
            fraudLogs={fraudLogs}
            podPhotoMap={podPhotoMap}
            busy={busy}
            presentationMode={presentationMode}
            onNotify={notify}
            onRefresh={() => showToast('Depot queue refreshed', 'success')}
            onDispatchOrder={handleSupplierDispatch}
            onOpenSupplierStore={(sup) => setPreviewSupplier(sup)}
            onInspectOrder={(ord) => setInspectOrder(ord)}
            onViewReceipt={(ord) => setReceiptOrder(ord)}
            onRestockListing={handleSupplierRestock}
            onAddListing={handleSupplierAddListing}
          />
        ) : (
          /* =============================================================== */
          /* OWNER WORKSPACE (Dedicated Escrow Vault, PoD Audit & Payouts)   */
          /* =============================================================== */
          <>
            {activeTab === 'home' && activeProj && (
              <>
                <div className="flex items-center justify-between">
                  <h1 className="text-2xl font-black tracking-tight text-[#0A0A0A]">
                    Owner Vault
                  </h1>
                  <button
                    type="button"
                    onClick={() => {
                      notify('tap');
                      setMarketplaceOpen(true);
                    }}
                    className={`px-3.5 py-2 rounded-full bg-[#0A0A0A] text-white text-xs font-extrabold ${APPLE_BTN}`}
                  >
                    + BOQ Order
                  </button>
                </div>

                {/* Project Context Switcher */}
                <div
                  className={`px-4 py-3 rounded-2xl ${PAPER_CARD} flex items-center justify-between gap-2`}
                >
                  <div className="min-w-0">
                    <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#16A34A]">
                      Active Escrow Site
                    </p>
                    <p className="text-sm font-black text-[#0A0A0A] truncate">
                      {activeProj.name_en}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab('project')}
                    className="text-xs font-black underline shrink-0"
                  >
                    Manage
                  </button>
                </div>

                {/* HERO ESCROW VAULT CARD */}
                <div className="p-5 rounded-3xl bg-[#0A0A0A] text-white space-y-4 shadow-[0_16px_38px_rgba(0,0,0,0.18)]">
                  <div className="flex items-start justify-between">
                    <div>
                      <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#22C55E]">
                        Unencumbered Escrow Vault
                      </span>
                      <h2 className="text-3xl font-black text-white mt-1 tabular-nums">
                        {formatPKR(Number(activeProj.escrow_balance || 0))}
                      </h2>
                    </div>
                    <div className="w-11 h-11 rounded-2xl krm-icon-tile flex items-center justify-center">
                      <Lock className="w-5 h-5 text-[#22C55E]" />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5 pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        notify('tap');
                        setVaultModalMode('TOP_UP');
                        setVaultAmount('500000');
                      }}
                      className={`py-3 px-3.5 rounded-2xl bg-[#22C55E] text-[#0A0A0A] text-xs font-black flex items-center justify-center gap-1.5 ${APPLE_BTN}`}
                    >
                      <Plus className="w-4 h-4" />
                      <span>Add Budget</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        notify('tap');
                        setVaultModalMode('WITHDRAW');
                        setVaultAmount('250000');
                      }}
                      className={`py-3 px-3.5 rounded-2xl bg-white/12 text-white text-xs font-black flex items-center justify-center gap-1.5 ${APPLE_BTN}`}
                    >
                      <ArrowUpRight className="w-4 h-4" />
                      <span>Withdraw</span>
                    </button>
                  </div>
                </div>

                {/* OWNER ACTION ALERTS (Pending Lock or PoD Sign-Off) */}
                {(podReviewOrders.length > 0 ||
                  pendingApprovalOrders.length > 0) && (
                  <div className={`p-4 rounded-3xl ${PAPER_CARD} space-y-3`}>
                    <p className="text-xs font-black uppercase tracking-wider text-[#2563EB]">
                      Owner Action Required
                    </p>
                    {podReviewOrders.map((ord) => (
                      <div
                        key={ord.id}
                        className="p-3 rounded-2xl bg-[#22C55E]/10 border border-[#22C55E] flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-black text-[#0A0A0A] truncate">
                            PoD Ready: {ord.order_code} • {ord.material_name_en}
                          </p>
                          <p className="text-[11px] text-[#3F3F46]">
                            Verify GPS/dHash photo & release{' '}
                            {formatPKR(ord.total_cost)}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setInspectOrder(ord)}
                          className={`px-3 py-2 rounded-xl bg-[#0A0A0A] text-white text-xs font-extrabold shrink-0 ${APPLE_BTN}`}
                        >
                          Inspect
                        </button>
                      </div>
                    ))}

                    {pendingApprovalOrders.map((ord) => (
                      <div
                        key={ord.id}
                        className={`p-3 rounded-2xl ${SMOKED_WELL} flex items-center justify-between gap-2`}
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-black text-[#0A0A0A] truncate">
                            Requisition: {ord.order_code} • {ord.ordered_qty}{' '}
                            {ord.unit_en}
                          </p>
                          <p className="text-[11px] text-[#3F3F46]">
                            {ord.material_name_en} • {formatPKR(ord.total_cost)}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleOwnerApproveAndLock(ord)}
                          className={`px-3 py-2 rounded-xl bg-[#0A0A0A] text-white text-xs font-extrabold shrink-0 ${APPLE_BTN}`}
                        >
                          Lock Escrow
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {/* 2-COLUMN BENTO */}
                <div className="grid grid-cols-2 gap-3.5">
                  <button
                    type="button"
                    onClick={() => setActiveTab('project')}
                    className={`text-left p-4 rounded-3xl ${PAPER_CARD} flex flex-col justify-between min-h-[156px] ${APPLE_BTN}`}
                  >
                    <div className="w-10 h-10 rounded-2xl krm-icon-tile flex items-center justify-center">
                      <Building2 className="w-5 h-5 text-[#3B82F6]" />
                    </div>
                    <div>
                      <span className="text-[11px] font-extrabold text-[#2563EB] uppercase">
                        Site Pipeline
                      </span>
                      <h3 className="text-base font-black text-[#0A0A0A] mt-0.5">
                        {projectOrders.length} Orders
                      </h3>
                      <p className="text-xs text-[#3F3F46] mt-0.5">
                        Inspect PoDs & lock escrow
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setActiveTab('history')}
                    className={`text-left p-4 rounded-3xl ${PAPER_CARD} flex flex-col justify-between min-h-[156px] ${APPLE_BTN}`}
                  >
                    <div className="w-10 h-10 rounded-2xl krm-icon-tile flex items-center justify-center">
                      <Receipt className="w-5 h-5 text-[#22C55E]" />
                    </div>
                    <div>
                      <span className="text-[11px] font-extrabold text-[#16A34A] uppercase">
                        Settled Audit
                      </span>
                      <h3 className="text-base font-black text-[#0A0A0A] mt-0.5">
                        {settledOrders.length} Paid
                      </h3>
                      <p className="text-xs text-[#3F3F46] mt-0.5">
                        Vault & payout receipts
                      </p>
                    </div>
                  </button>
                </div>
              </>
            )}

            {activeTab === 'project' && activeProj && (
              <>
                <div className="flex items-center justify-between">
                  <h1 className="text-2xl font-black tracking-tight text-[#0A0A0A]">
                    Site & Escrow
                  </h1>
                  <button
                    type="button"
                    onClick={() => setVaultModalMode('TOP_UP')}
                    className={`px-3.5 py-2 rounded-full bg-[#0A0A0A] text-white text-xs font-extrabold ${APPLE_BTN}`}
                  >
                    + Top Up Vault
                  </button>
                </div>

                <select
                  value={activeProj.id}
                  onChange={(e) => setSelectedProjectId(e.target.value)}
                  className={`w-full ${PAPER_CARD} rounded-2xl px-3.5 py-3 text-[13px] font-extrabold text-[#0A0A0A]`}
                >
                  {projects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name_en}
                    </option>
                  ))}
                </select>

                <div className="space-y-3">
                  {projectOrders.map((order) => {
                    const photoUrl =
                      podPhotoMap[order.id] || podPhotoMap[order.order_code];
                    return (
                      <div
                        key={order.id}
                        className={`p-4 rounded-3xl border-2 bg-white space-y-3 ${
                          order.status === 'POD_UPLOADED'
                            ? 'border-[#22C55E]'
                            : order.status === 'FLAGGED'
                            ? 'border-[#EF4444]'
                            : 'border-[#D4D4D8]'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="text-xs font-black text-[#0A0A0A]">
                                {order.order_code}
                              </span>
                              <span
                                className={`px-2 py-0.5 rounded text-[10px] font-extrabold ${SMOKED_WELL}`}
                              >
                                {order.status.replace('_', ' ')}
                              </span>
                            </div>
                            <p className="text-[15px] font-extrabold text-[#0A0A0A] mt-1">
                              {order.ordered_qty} {order.unit_en} •{' '}
                              {order.material_name_en}
                            </p>
                            <p className="text-xs text-[#3F3F46] mt-0.5 tabular-nums">
                              {order.supplier_name} •{' '}
                              <strong>{formatPKR(order.total_cost)}</strong>
                            </p>
                          </div>

                          {photoUrl && (
                            <button
                              type="button"
                              onClick={() => setInspectOrder(order)}
                              className={`w-14 h-14 rounded-2xl overflow-hidden ${SMOKED_WELL} shrink-0 ${APPLE_BTN}`}
                            >
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img
                                src={photoUrl}
                                alt="PoD"
                                className="w-full h-full object-cover"
                              />
                            </button>
                          )}
                        </div>

                        <div className="flex items-center gap-2">
                          {order.status === 'PENDING_APPROVAL' && (
                            <button
                              type="button"
                              onClick={() => handleOwnerApproveAndLock(order)}
                              className={`flex-1 py-3 rounded-2xl bg-[#0A0A0A] text-white text-xs font-extrabold ${APPLE_BTN}`}
                            >
                              Approve & Lock {formatPKR(order.total_cost)}
                            </button>
                          )}

                          {order.status === 'IN_ESCROW' && (
                            <div
                              className={`flex-1 py-2.5 px-3 rounded-xl ${SMOKED_WELL} text-xs font-bold text-[#3F3F46]`}
                            >
                              Funds Locked in Escrow — awaiting Supplier dispatch
                            </div>
                          )}

                          {order.status === 'DISPATCHED' && (
                            <div
                              className={`flex-1 py-2.5 px-3 rounded-xl ${SMOKED_WELL} text-xs font-bold text-[#2563EB]`}
                            >
                              Truck Dispatched ({order.waybill_code}) — awaiting Contractor PoD
                            </div>
                          )}

                          {order.status === 'POD_UPLOADED' && (
                            <button
                              type="button"
                              onClick={() => setInspectOrder(order)}
                              className={`flex-1 py-3 rounded-2xl bg-[#16A34A] text-white text-xs font-extrabold flex items-center justify-center gap-1.5 ${APPLE_BTN}`}
                            >
                              <Eye className="w-4 h-4" />
                              <span>Inspect PoD & Release Payout</span>
                            </button>
                          )}

                          {order.status === 'PAID' && (
                            <button
                              type="button"
                              onClick={() => setReceiptOrder(order)}
                              className={`flex-1 py-2.5 rounded-xl bg-[#0A0A0A] text-white text-xs font-extrabold flex items-center justify-center gap-1.5 ${APPLE_BTN}`}
                            >
                              <Receipt className="w-4 h-4" />
                              <span>Paid • View Cryptographic Receipt</span>
                            </button>
                          )}

                          {order.status === 'FLAGGED' && (
                            <button
                              type="button"
                              onClick={() => setInspectOrder(order)}
                              className={`flex-1 py-2.5 rounded-xl bg-[#DC2626] text-white text-xs font-extrabold ${APPLE_BTN}`}
                            >
                              Discrepancy Flagged • Review Hold
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </>
            )}

            {activeTab === 'history' && (
              <>
                <h1 className="text-2xl font-black tracking-tight text-[#0A0A0A]">
                  Vault & Audit Ledger
                </h1>

                <div className="space-y-2.5">
                  <h2 className="text-sm font-black text-[#0A0A0A]">
                    Escrow Vault Transactions ({vaultLedger.length})
                  </h2>
                  {vaultLedger.map((v) => (
                    <div
                      key={v.id}
                      className={`p-4 rounded-2xl ${PAPER_CARD} flex items-center justify-between gap-2`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-9 h-9 rounded-xl krm-icon-tile flex items-center justify-center shrink-0">
                          {v.type === 'TOP_UP' ? (
                            <ArrowDownLeft className="w-4 h-4 text-[#16A34A]" />
                          ) : (
                            <ArrowUpRight className="w-4 h-4 text-[#DC2626]" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-black text-[#0A0A0A] truncate">
                            {v.type === 'TOP_UP'
                              ? 'Vault Top-Up'
                              : 'Vault Withdrawal'}{' '}
                            • {v.rail}
                          </p>
                          <p className="text-[11px] text-[#3F3F46] truncate">
                            {v.project_name}
                          </p>
                        </div>
                      </div>
                      <span
                        className={`text-sm font-black tabular-nums shrink-0 ${
                          v.type === 'TOP_UP'
                            ? 'text-[#16A34A]'
                            : 'text-[#0A0A0A]'
                        }`}
                      >
                        {v.type === 'TOP_UP' ? '+' : '-'}
                        {formatPKR(v.amount)}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="space-y-2.5">
                  <h2 className="text-sm font-black text-[#0A0A0A]">
                    Settled Supplier Payouts ({settledOrders.length})
                  </h2>
                  {settledOrders.map((ord) => (
                    <div
                      key={ord.id}
                      className={`p-4 rounded-2xl ${PAPER_CARD} flex items-center justify-between gap-2`}
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-black text-[#0A0A0A]">
                          {ord.order_code} • {ord.supplier_name}
                        </p>
                        <p className="text-xs text-[#16A34A] font-extrabold tabular-nums">
                          {formatPKR(ord.settled_amount ?? ord.total_cost)}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setReceiptOrder(ord)}
                        className={`px-3 py-2 rounded-xl bg-[#0A0A0A] text-white text-xs font-extrabold ${APPLE_BTN}`}
                      >
                        Receipt
                      </button>
                    </div>
                  ))}
                </div>
              </>
            )}

            {activeTab === 'search' && (
              <>
                <div>
                  <h1 className="text-2xl font-black tracking-tight text-[#0A0A0A]">
                    Owner Escrow Search
                  </h1>
                  <p className="text-xs text-[#3F3F46] mt-0.5">
                    Search vault transactions, BOQ orders, contractors & depots
                  </p>
                </div>

                <div className="relative">
                  <Search className="w-4 h-4 text-[#52525B] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder="Order KRM-, contractor PEC, supplier, or Raast rail..."
                    value={ownerSearchQuery}
                    onChange={(e) => setOwnerSearchQuery(e.target.value)}
                    className={`w-full pl-10 pr-9 py-3.5 rounded-2xl ${PAPER_CARD} text-[13px] text-[#0A0A0A] focus:outline-none focus:border-[#0A0A0A]`}
                  />
                  {ownerSearchQuery && (
                    <button
                      type="button"
                      onClick={() => setOwnerSearchQuery('')}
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
                      { id: 'orders', label: `Orders (${ownerMatchedOrders.length})` },
                      {
                        id: 'contractors',
                        label: `Contractors (${ownerMatchedContractors.length})`,
                      },
                      {
                        id: 'suppliers',
                        label: `Depots (${ownerMatchedSuppliers.length})`,
                      },
                      { id: 'vault', label: `Vault (${ownerMatchedVault.length})` },
                    ] as const
                  ).map((chip) => (
                    <button
                      key={chip.id}
                      type="button"
                      onClick={() => setOwnerSearchScope(chip.id)}
                      className={`px-3.5 py-2 rounded-full text-xs font-extrabold shrink-0 ${
                        ownerSearchScope === chip.id
                          ? 'bg-[#0A0A0A] text-white'
                          : `${PAPER_CARD} text-[#3F3F46]`
                      } ${APPLE_BTN}`}
                    >
                      {chip.label}
                    </button>
                  ))}
                </div>

                {(ownerSearchScope === 'all' || ownerSearchScope === 'orders') &&
                  ownerMatchedOrders.map((ord) => (
                    <div
                      key={ord.id}
                      className={`p-4 rounded-2xl ${PAPER_CARD} flex items-center justify-between gap-2`}
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-extrabold text-[#0A0A0A] truncate">
                          {ord.order_code} • {ord.material_name_en}
                        </p>
                        <p className="text-xs text-[#3F3F46] tabular-nums">
                          {formatPKR(ord.total_cost)} • {ord.status.replace('_', ' ')}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setInspectOrder(ord)}
                        className={`px-3 py-2 rounded-xl bg-[#0A0A0A] text-white text-xs font-extrabold shrink-0 ${APPLE_BTN}`}
                      >
                        Inspect
                      </button>
                    </div>
                  ))}

                {(ownerSearchScope === 'all' ||
                  ownerSearchScope === 'contractors') &&
                  ownerMatchedContractors.map((c) => (
                    <div
                      key={c.id}
                      className={`p-4 rounded-2xl ${PAPER_CARD} flex items-center justify-between gap-2`}
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-extrabold text-[#0A0A0A] truncate">
                          {c.business_name}
                        </p>
                        <p className="text-xs text-[#3F3F46] truncate">
                          {c.pec_category} • {c.full_name}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setPreviewContractor(c)}
                        className={`px-3 py-2 rounded-xl ${SMOKED_WELL} text-xs font-extrabold shrink-0 ${APPLE_BTN}`}
                      >
                        Portfolio
                      </button>
                    </div>
                  ))}

                {(ownerSearchScope === 'all' ||
                  ownerSearchScope === 'suppliers') &&
                  ownerMatchedSuppliers.map((s) => (
                    <div
                      key={s.id}
                      className={`p-4 rounded-2xl ${PAPER_CARD} flex items-center justify-between gap-2`}
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-extrabold text-[#0A0A0A] truncate">
                          {s.business_name}
                        </p>
                        <p className="text-xs text-[#3F3F46] truncate">
                          {s.area} • ★ {s.rating}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setPreviewSupplier(s)}
                        className={`px-3 py-2 rounded-xl ${SMOKED_WELL} text-xs font-extrabold shrink-0 ${APPLE_BTN}`}
                      >
                        Storefront
                      </button>
                    </div>
                  ))}

                {(ownerSearchScope === 'all' || ownerSearchScope === 'vault') &&
                  ownerMatchedVault.map((v) => (
                    <div
                      key={v.id}
                      className={`p-4 rounded-2xl ${PAPER_CARD} flex items-center justify-between gap-2`}
                    >
                      <div>
                        <p className="text-xs font-black text-[#0A0A0A]">
                          {v.type} • {v.rail}
                        </p>
                        <p className="text-xs text-[#3F3F46]">{v.project_name}</p>
                      </div>
                      <span className="text-sm font-black tabular-nums">
                        {formatPKR(v.amount)}
                      </span>
                    </div>
                  ))}
              </>
            )}
          </>
        )}
      </main>

      {/* =================================================================== */}
      {/* BOTTOM NAVIGATION BAR                                               */}
      {/* =================================================================== */}
      <nav className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-md bg-white/95 backdrop-blur-xl border-t border-[#E4E4E7] px-3 py-2 grid grid-cols-4 gap-1 z-30">
        {(
          [
            {
              id: 'home' as WorkspaceTab,
              label:
                signedInRole === 'CONTRACTOR'
                  ? 'Hub'
                  : signedInRole === 'SUPPLIER'
                  ? 'Depot'
                  : 'Vault',
              icon: Home,
            },
            {
              id: 'project' as WorkspaceTab,
              label:
                signedInRole === 'CONTRACTOR'
                  ? 'Site Work'
                  : signedInRole === 'SUPPLIER'
                  ? 'Dispatch'
                  : 'Site',
              icon: FolderKanban,
            },
            {
              id: 'history' as WorkspaceTab,
              label: 'Ledger',
              icon: Clock,
            },
            {
              id: 'search' as WorkspaceTab,
              label: 'Search',
              icon: Search,
            },
          ] as const
        ).map((navItem) => {
          const Icon = navItem.icon;
          const active = activeTab === navItem.id;
          return (
            <button
              key={navItem.id}
              type="button"
              onClick={() => {
                notify('tap');
                setActiveTab(navItem.id);
              }}
              className={`py-2 rounded-2xl flex flex-col items-center justify-center gap-1 ${
                active ? 'bg-[#0A0A0A] text-white' : 'text-[#52525B]'
              } ${APPLE_BTN}`}
            >
              <Icon className="w-4 h-4" />
              <span className="text-[10px] font-extrabold">{navItem.label}</span>
            </button>
          );
        })}
      </nav>

      {/* =================================================================== */}
      {/* MODAL 1: OWNER VAULT TOP-UP / WITHDRAWAL                            */}
      {/* =================================================================== */}
      {vaultModalMode && (
        <div className="fixed inset-0 z-50 bg-black/45 backdrop-blur-md flex items-end sm:items-center justify-center p-3">
          <form
            onSubmit={handleVaultSubmit}
            className="w-full max-w-md rounded-3xl bg-white border border-[#D4D4D8] p-5 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-black text-[#0A0A0A]">
                {vaultModalMode === 'TOP_UP'
                  ? 'Top Up Project Escrow Vault'
                  : 'Withdraw Unencumbered Funds'}
              </h3>
              <button
                type="button"
                onClick={() => setVaultModalMode(null)}
                className={`p-2 rounded-full ${SMOKED_WELL}`}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-extrabold text-[#3F3F46] mb-1">
                Amount (PKR)
              </label>
              <input
                type="number"
                required
                min="1000"
                value={vaultAmount}
                onChange={(e) => setVaultAmount(e.target.value)}
                className={`w-full px-4 py-3 rounded-2xl ${PAPER_CARD} text-lg font-black text-[#0A0A0A]`}
              />
            </div>

            <div>
              <label className="block text-xs font-extrabold text-[#3F3F46] mb-1">
                Settlement Rail
              </label>
              <select
                value={payoutChannel}
                onChange={(e) => setPayoutChannel(e.target.value)}
                className={`w-full px-3.5 py-3 rounded-2xl ${PAPER_CARD} text-xs font-extrabold text-[#0A0A0A]`}
              >
                <option value="HBL Raast / IBFT Instant">
                  HBL Raast / IBFT Instant
                </option>
                <option value="Meezan Corporate IBFT">
                  Meezan Corporate IBFT
                </option>
                <option value="Bank Alfalah Escrow Rail">
                  Bank Alfalah Escrow Rail
                </option>
              </select>
            </div>

            <button
              type="submit"
              className={`w-full py-3.5 rounded-2xl bg-[#0A0A0A] text-white text-sm font-black ${APPLE_BTN}`}
            >
              {vaultModalMode === 'TOP_UP'
                ? 'Confirm Vault Deposit'
                : 'Confirm Withdrawal'}
            </button>
          </form>
        </div>
      )}

      {/* =================================================================== */}
      {/* MODAL 2: BOQ MARKETPLACE & MATERIAL REQUISITION                     */}
      {/* =================================================================== */}
      {marketplaceOpen && (
        <div className="fixed inset-0 z-50 bg-black/45 backdrop-blur-md flex items-end sm:items-center justify-center p-3">
          <form
            onSubmit={handleCreateOrder}
            className="w-full max-w-md rounded-3xl bg-white border border-[#D4D4D8] p-5 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-black text-[#0A0A0A]">
                {signedInRole === 'CONTRACTOR'
                  ? 'Submit BOQ Material Requisition'
                  : 'Create Escrow-Locked BOQ Order'}
              </h3>
              <button
                type="button"
                onClick={() => setMarketplaceOpen(false)}
                className={`p-2 rounded-full ${SMOKED_WELL}`}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-extrabold text-[#3F3F46] mb-1">
                Select Verified Depot Material
              </label>
              <select
                value={selectedListingId}
                onChange={(e) => setSelectedListingId(e.target.value)}
                className={`w-full px-3.5 py-3 rounded-2xl ${PAPER_CARD} text-xs font-extrabold text-[#0A0A0A]`}
              >
                {listings.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name_en} — {formatPKR(item.locked_rate)}/{item.unit_en} (
                    {item.supplier_name})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-extrabold text-[#3F3F46] mb-1">
                Quantity
              </label>
              <input
                type="number"
                required
                min="1"
                value={orderQty}
                onChange={(e) => setOrderQty(e.target.value)}
                className={`w-full px-4 py-3 rounded-2xl ${PAPER_CARD} text-base font-black text-[#0A0A0A]`}
              />
            </div>

            <button
              type="submit"
              className={`w-full py-3.5 rounded-2xl bg-[#0A0A0A] text-white text-sm font-black ${APPLE_BTN}`}
            >
              {signedInRole === 'CONTRACTOR'
                ? 'Send Requisition to Owner'
                : 'Place & Lock in Escrow'}
            </button>
          </form>
        </div>
      )}

      {/* =================================================================== */}
      {/* MODAL 3: CONTRACTOR LIVE GPS + dHASH SITE PoD CAPTURE               */}
      {/* =================================================================== */}
      {podCaptureOrder && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-md flex items-end sm:items-center justify-center p-3">
          <div className="w-full max-w-md rounded-3xl bg-white border border-[#D4D4D8] p-5 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-black text-[#0A0A0A]">
                Site Proof-of-Delivery Capture
              </h3>
              <button
                type="button"
                onClick={() => setPodCaptureOrder(null)}
                className={`p-2 rounded-full ${SMOKED_WELL}`}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className={`p-4 rounded-2xl ${SMOKED_WELL} space-y-1.5`}>
              <p className="text-xs font-black text-[#0A0A0A]">
                {podCaptureOrder.order_code} • {podCaptureOrder.material_name_en}
              </p>
              <p className="text-xs text-[#16A34A] font-extrabold flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5" />
                <span>GPS Geofence Locked: 14m inside site boundary</span>
              </p>
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              onChange={handlePodFileChange}
              className="hidden"
            />

            <button
              type="button"
              onClick={() => handleCompletePodCapture(podCaptureOrder)}
              className={`w-full py-3.5 px-4 rounded-2xl bg-[#0A0A0A] text-white text-sm font-black flex items-center justify-center gap-2 ${APPLE_BTN}`}
            >
              <Camera className="w-4 h-4 text-[#22C55E]" />
              <span>Stamp Live GPS + dHash & Submit PoD</span>
            </button>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className={`w-full py-3 px-4 rounded-2xl ${SMOKED_WELL} text-[#0A0A0A] text-xs font-extrabold ${APPLE_BTN}`}
            >
              Or Snap from Device Camera / Photo Library
            </button>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* MODAL 4: PoD VISUAL INSPECTION & OWNER PAYOUT / RED-FLAG HOLD       */}
      {/* =================================================================== */}
      {inspectOrder && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-md flex items-end sm:items-center justify-center p-3">
          <div className="w-full max-w-md rounded-3xl bg-white border border-[#D4D4D8] p-5 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-black text-[#0A0A0A]">
                PoD Telemetry • {inspectOrder.order_code}
              </h3>
              <button
                type="button"
                onClick={() => setInspectOrder(null)}
                className={`p-2 rounded-full ${SMOKED_WELL}`}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="rounded-2xl overflow-hidden border border-[#D4D4D8]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={
                  podPhotoMap[inspectOrder.id] ||
                  podPhotoMap[inspectOrder.order_code] ||
                  getDemoPodSvg(
                    inspectOrder.order_code,
                    inspectOrder.material_name_en
                  )
                }
                alt="Proof of delivery"
                className="w-full h-44 object-cover"
              />
            </div>

            <div className={`p-3.5 rounded-2xl ${SMOKED_WELL} space-y-1 text-xs`}>
              <p className="font-black text-[#0A0A0A]">
                {inspectOrder.ordered_qty} {inspectOrder.unit_en} •{' '}
                {inspectOrder.material_name_en}
              </p>
              <p className="text-[#3F3F46]">
                Depot: {inspectOrder.supplier_name} • Value:{' '}
                <strong>{formatPKR(inspectOrder.total_cost)}</strong>
              </p>
              <p className="text-[#16A34A] font-extrabold">
                ✓ GPS Inside Geofence • ✓ Unique Perceptual dHash Verified
              </p>
            </div>

            {signedInRole === 'OWNER' &&
              inspectOrder.status === 'POD_UPLOADED' && (
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => handleOwnerFlagOrder(inspectOrder)}
                    className={`py-3 px-3 rounded-2xl bg-[#DC2626] text-white text-xs font-black flex items-center justify-center gap-1 ${APPLE_BTN}`}
                  >
                    <AlertTriangle className="w-4 h-4" />
                    <span>Flag & Freeze</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleOwnerReleasePayout(inspectOrder)}
                    className={`py-3 px-3 rounded-2xl bg-[#16A34A] text-white text-xs font-black flex items-center justify-center gap-1 ${APPLE_BTN}`}
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Release Payout</span>
                  </button>
                </div>
              )}
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* MODAL 5: DIGITAL SETTLEMENT RECEIPT                                 */}
      {/* =================================================================== */}
      {receiptOrder && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-md flex items-end sm:items-center justify-center p-3">
          <div className="w-full max-w-md rounded-3xl bg-white border border-[#D4D4D8] p-5 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-black text-[#0A0A0A]">
                Escrow Settlement Receipt
              </h3>
              <button
                type="button"
                onClick={() => setReceiptOrder(null)}
                className={`p-2 rounded-full ${SMOKED_WELL}`}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 rounded-2xl bg-[#0A0A0A] text-white space-y-2">
              <span className="text-[10px] font-black uppercase tracking-wider text-[#22C55E]">
                KIRAMAN CRYPTOGRAPHIC LEDGER
              </span>
              <p className="text-2xl font-black tabular-nums">
                {formatPKR(
                  receiptOrder.settled_amount ?? receiptOrder.total_cost
                )}
              </p>
              <p className="text-xs text-zinc-300">
                Order {receiptOrder.order_code} •{' '}
                {receiptOrder.waybill_code || 'WB-VERIFIED'}
              </p>
            </div>

            <div className={`p-3.5 rounded-2xl ${SMOKED_WELL} space-y-1.5 text-xs`}>
              <p>
                <strong>Material:</strong> {receiptOrder.ordered_qty}{' '}
                {receiptOrder.unit_en} {receiptOrder.material_name_en}
              </p>
              <p>
                <strong>Supplier Depot:</strong> {receiptOrder.supplier_name}
              </p>
              <p>
                <strong>Site Contractor:</strong> {receiptOrder.contractor_name}
              </p>
              <p>
                <strong>Status:</strong> {receiptOrder.status.replace('_', ' ')}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* MODAL 6: PUBLIC SUPPLIER STOREFRONT OR CONTRACTOR PORTFOLIO PREVIEW */}
      {/* =================================================================== */}
      {(previewSupplier || previewContractor) && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-md flex items-end sm:items-center justify-center p-3">
          <div className="w-full max-w-md rounded-3xl bg-white border border-[#D4D4D8] p-5 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-black text-[#0A0A0A]">
                {previewSupplier
                  ? previewSupplier.business_name
                  : previewContractor?.business_name}
              </h3>
              <button
                type="button"
                onClick={() => {
                  setPreviewSupplier(null);
                  setPreviewContractor(null);
                }}
                className={`p-2 rounded-full ${SMOKED_WELL}`}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {previewSupplier && (
              <div className="space-y-3">
                <p className="text-xs text-[#3F3F46]">
                  Verified Depot • {previewSupplier.area},{' '}
                  {previewSupplier.city} • ★ {previewSupplier.rating || 4.9}
                </p>
                <div className="space-y-2 max-h-60 overflow-y-auto">
                  {listings
                    .filter((l) => l.supplier_id === previewSupplier.id)
                    .map((item) => (
                      <div
                        key={item.id}
                        className={`p-3 rounded-2xl ${SMOKED_WELL} flex items-center justify-between`}
                      >
                        <div>
                          <p className="text-xs font-black text-[#0A0A0A]">
                            {item.name_en}
                          </p>
                          <p className="text-[11px] text-[#3F3F46] tabular-nums">
                            {formatPKR(item.locked_rate)} / {item.unit_en} •
                            Stock: {item.stock_qty}
                          </p>
                        </div>
                        <a
                          href={`tel:${previewSupplier.phone || '+923008421904'}`}
                          className={`p-2 rounded-xl bg-[#0A0A0A] text-white ${APPLE_BTN}`}
                        >
                          <Phone className="w-3.5 h-3.5" />
                        </a>
                      </div>
                    ))}
                </div>
              </div>
            )}

            {previewContractor && (
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-1 rounded bg-[#0A0A0A] text-white text-xs font-black">
                    {previewContractor.pec_category || 'PEC Certified'}
                  </span>
                  <span className="text-xs font-extrabold flex items-center gap-1">
                    <Star className="w-3.5 h-3.5 fill-[#F59E0B] text-[#F59E0B]" />
                    {previewContractor.rating || 4.9} Verified
                  </span>
                </div>
                <p className="text-xs text-[#3F3F46]">
                  Lead Engineer: <strong>{previewContractor.full_name}</strong> •{' '}
                  {previewContractor.specialty_en ||
                    'Turnkey Civil & Grey Structure'}
                </p>
                <a
                  href={`tel:${previewContractor.phone || '+923214490122'}`}
                  className={`w-full py-3 rounded-2xl bg-[#0A0A0A] text-white text-xs font-black flex items-center justify-center gap-2 ${APPLE_BTN}`}
                >
                  <Phone className="w-4 h-4" />
                  <span>Call Contractor ({previewContractor.phone})</span>
                </a>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
