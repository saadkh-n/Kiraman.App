'use client';

import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import {
  Building2,
  HardHat,
  Truck,
  Store,
  Home as HomeIcon,
  FolderKanban,
  History,
  Search,
  Camera,
  MapPin,
  AlertTriangle,
  Flag,
  CheckCircle2,
  X,
  Trash2,
  Wallet,
  Share2,
  ChevronDown,
  ChevronUp,
  ChevronRight,
  ArrowLeft,
  LogOut,
  Plus,
  ArrowDownLeft,
  Eye,
  Lock,
  Sparkles,
  ArrowUpRight,
  Receipt,
  RefreshCw,
  Phone,
  MessageCircle,
  Star,
  UserCog,
  CreditCard,
  Settings,
  ShieldAlert,
  PackageCheck,
  Check,
} from 'lucide-react';
import {
  supabase,
  useKiramanSync,
  formatPKR,
  getDistanceMeters,
  computeImageDHash,
  triggerFeedback,
  generateOrderCode,
  getOrderStep,
  type KiramanProfile,
  type KiramanProject,
  type KiramanListing,
  type KiramanOrder,
  type KiramanFraudLog,
} from '@/lib/kiraman';

import type { DemoSyncOrder } from '@/app/api/demo-sync/route';
import {
  compressPodImage,
  pushDemoOrderUpdate,
  useDemoSync,
} from '@/lib/useDemoSync';

const DEMO_SYNC_ROOM = 'kiraman-demo';

type MainTab = 'home' | 'project' | 'history' | 'search';
type AuthTab = 'login' | 'signup';
type SearchScope = 'all' | 'materials' | 'suppliers' | 'contractors' | 'transactions';
type SidebarSection = 'menu' | 'account' | 'payments' | 'settings';
type ActorRole = 'OWNER' | 'CONTRACTOR' | 'SUPPLIER';

interface SyncableOrder extends KiramanOrder {
  podImageUrl?: string;
  dHash?: string;
  gpsCoords?: string;
  waybillNo?: string;
  updatedAt?: number;
}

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
const GLASS_CHROME =
  'bg-white/85 backdrop-blur-2xl border-[#D4D4D8] shadow-[0_6px_24px_rgba(0,0,0,0.04)]';
const GLASS_MODAL =
  'bg-white/95 backdrop-blur-2xl border border-[#D4D4D8] shadow-[0_24px_60px_rgba(0,0,0,0.18)]';
const PAPER_CARD =
  'bg-white border border-[#D4D4D8] shadow-[0_2px_10px_rgba(0,0,0,0.03)]';
const SMOKED_WELL =
  'bg-[#F4F4F5] border border-[#E4E4E7]';

function stampNow(): number {
  return new Date().getTime();
}

function getMaterialVisualSvg(category: string, title: string): string {
  const cat = (category || title).toLowerCase();

  if (cat.includes('cement')) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 170">
      <rect width="400" height="170" fill="#F4F4F5"/>
      <rect x="24" y="24" width="96" height="122" rx="10" fill="#18181B"/>
      <rect x="36" y="42" width="72" height="22" rx="4" fill="#22C55E"/>
      <text x="72" y="57" text-anchor="middle" fill="#0A0A0A" font-family="-apple-system, sans-serif" font-size="11" font-weight="900">50 KG</text>
      <line x1="38" y1="82" x2="106" y2="82" stroke="#52525B" stroke-width="3"/>
      <line x1="38" y1="96" x2="92" y2="96" stroke="#52525B" stroke-width="3"/>
      <text x="142" y="72" fill="#0A0A0A" font-family="-apple-system, sans-serif" font-size="17" font-weight="900">OPC 53-GRADE CEMENT</text>
      <text x="142" y="96" fill="#3F3F46" font-family="-apple-system, sans-serif" font-size="12" font-weight="700">MOISTURE-SEALED SACK • BOQ LOCKED</text>
      <rect x="142" y="112" width="128" height="24" rx="6" fill="#0A0A0A"/>
      <text x="206" y="128" text-anchor="middle" fill="#F59E0B" font-family="-apple-system, sans-serif" font-size="10" font-weight="800" letter-spacing="1">CEMENT SUPPLY</text>
    </svg>`;
    return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
  }

  if (cat.includes('steel') || cat.includes('rebar')) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 170">
      <defs>
        <linearGradient id="steel" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#1E293B"/>
          <stop offset="100%" stop-color="#09090B"/>
        </linearGradient>
      </defs>
      <rect width="400" height="170" fill="url(#steel)"/>
      <g stroke="#94A3B8" stroke-width="7" stroke-linecap="round">
        <line x1="26" y1="132" x2="112" y2="34"/>
        <line x1="48" y1="138" x2="134" y2="40"/>
        <line x1="70" y1="144" x2="156" y2="46"/>
      </g>
      <g stroke="#38BDF8" stroke-width="2" stroke-dasharray="4 6">
        <line x1="26" y1="132" x2="112" y2="34"/>
        <line x1="48" y1="138" x2="134" y2="40"/>
      </g>
      <text x="168" y="72" fill="#FFFFFF" font-family="-apple-system, sans-serif" font-size="17" font-weight="900">GRADE-60 DEFORMED REBAR</text>
      <text x="168" y="96" fill="#CBD5E1" font-family="-apple-system, sans-serif" font-size="12" font-weight="700">ASTM A615 MILL-CERTIFIED TONNAGE</text>
      <rect x="168" y="112" width="124" height="24" rx="6" fill="#3B82F6"/>
      <text x="230" y="128" text-anchor="middle" fill="#FFFFFF" font-family="-apple-system, sans-serif" font-size="10" font-weight="800" letter-spacing="1">STRUCTURAL STEEL</text>
    </svg>`;
    return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
  }

  if (cat.includes('brick')) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 170">
      <rect width="400" height="170" fill="#292524"/>
      <g fill="#D97706" stroke="#1C1917" stroke-width="3">
        <rect x="22" y="34" width="52" height="26" rx="3"/>
        <rect x="78" y="34" width="52" height="26" rx="3"/>
        <rect x="38" y="64" width="52" height="26" rx="3"/>
        <rect x="94" y="64" width="36" height="26" rx="3"/>
        <rect x="22" y="94" width="52" height="26" rx="3"/>
        <rect x="78" y="94" width="52" height="26" rx="3"/>
      </g>
      <text x="150" y="72" fill="#FFFFFF" font-family="-apple-system, sans-serif" font-size="17" font-weight="900">AWWAL KILN BRICKS</text>
      <text x="150" y="96" fill="#D6D3D1" font-family="-apple-system, sans-serif" font-size="12" font-weight="700">FIRST-CLASS HIGH COMPRESSIVE CLAY</text>
      <rect x="150" y="112" width="124" height="24" rx="6" fill="#F59E0B"/>
      <text x="212" y="128" text-anchor="middle" fill="#0A0A0A" font-family="-apple-system, sans-serif" font-size="10" font-weight="900" letter-spacing="1">MASONRY &amp; KILN</text>
    </svg>`;
    return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
  }

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 170">
    <rect width="400" height="170" fill="#18181B"/>
    <polygon points="32,128 66,54 102,128" fill="#52525B"/>
    <polygon points="74,128 106,68 138,128" fill="#A1A1AA"/>
    <circle cx="52" cy="112" r="6" fill="#22C55E"/>
    <text x="156" y="72" fill="#FFFFFF" font-family="-apple-system, sans-serif" font-size="17" font-weight="900">SARGODHA CRUSH BAJRI</text>
    <text x="156" y="96" fill="#A1A1AA" font-family="-apple-system, sans-serif" font-size="12" font-weight="700">10-20MM WASHED RCC AGGREGATE</text>
    <rect x="156" y="112" width="132" height="24" rx="6" fill="#27272A" stroke="#52525B"/>
    <text x="222" y="128" text-anchor="middle" fill="#FFFFFF" font-family="-apple-system, sans-serif" font-size="10" font-weight="800" letter-spacing="1">BULK AGGREGATE</text>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

function getDepotBannerSvg(supplier: KiramanProfile): string {
  const isSteelDepot =
    supplier.business_name.toLowerCase().includes('steel') ||
    supplier.id.includes('1');
  const accent = isSteelDepot ? '#F59E0B' : '#22C55E';
  const tag = isSteelDepot ? 'STEEL & CEMENT HUB' : 'KILN & AGGREGATE YARD';

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 140">
    <rect width="400" height="140" fill="#0A0A0A"/>
    <g stroke="rgba(255,255,255,0.08)" stroke-width="1">
      <line x1="0" y1="35" x2="400" y2="35"/>
      <line x1="0" y1="70" x2="400" y2="70"/>
      <line x1="0" y1="105" x2="400" y2="105"/>
      <line x1="80" y1="0" x2="80" y2="140"/>
      <line x1="160" y1="0" x2="160" y2="140"/>
      <line x1="240" y1="0" x2="240" y2="140"/>
      <line x1="320" y1="0" x2="320" y2="140"/>
    </g>
    <rect x="22" y="22" width="94" height="22" rx="6" fill="${accent}"/>
    <text x="69" y="37" text-anchor="middle" fill="#0A0A0A" font-family="-apple-system, sans-serif" font-size="9" font-weight="900">${tag}</text>
    <text x="22" y="76" fill="#FFFFFF" font-family="-apple-system, sans-serif" font-size="18" font-weight="900">${supplier.business_name.slice(0, 30)}</text>
    <text x="22" y="102" fill="#A1A1AA" font-family="-apple-system, sans-serif" font-size="12" font-weight="700">${supplier.area || 'Main Depot'} • ${supplier.city || 'Lahore'} • BOQ Verified</text>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

function getContractorCoverSvg(contractor: KiramanProfile): string {
  const isStructural =
    (contractor.specialty_en || '').toLowerCase().includes('grey') ||
    contractor.id.includes('1');
  const accent = isStructural ? '#3B82F6' : '#22C55E';
  const styleLabel = isStructural ? 'STRUCTURAL & RCC SPECIALIST' : 'TURNKEY VILLA & FINISHING';

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 140">
    <rect width="400" height="140" fill="#0F172A"/>
    <g stroke="rgba(59,130,246,0.22)" stroke-width="1.5" fill="none">
      <rect x="276" y="24" width="96" height="92"/>
      <line x1="276" y1="54" x2="372" y2="54"/>
      <line x1="276" y1="84" x2="372" y2="84"/>
      <line x1="324" y1="24" x2="324" y2="116"/>
    </g>
    <rect x="22" y="22" width="158" height="22" rx="6" fill="${accent}"/>
    <text x="101" y="37" text-anchor="middle" fill="#FFFFFF" font-family="-apple-system, sans-serif" font-size="9" font-weight="900">${styleLabel}</text>
    <text x="22" y="76" fill="#FFFFFF" font-family="-apple-system, sans-serif" font-size="18" font-weight="900">${contractor.business_name.slice(0, 26)}</text>
    <text x="22" y="102" fill="#CBD5E1" font-family="-apple-system, sans-serif" font-size="12" font-weight="700">${contractor.pec_category || 'PEC Certified'} • ${contractor.experience_years || 9}+ Yrs Experience</text>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

function getPortfolioSiteSvg(title: string, badge: string): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 160">
    <rect width="400" height="160" fill="#18181B"/>
    <rect x="24" y="28" width="104" height="104" fill="none" stroke="#3B82F6" stroke-width="2.5"/>
    <rect x="40" y="44" width="30" height="26" fill="rgba(59,130,246,0.25)"/>
    <rect x="82" y="44" width="30" height="26" fill="rgba(59,130,246,0.25)"/>
    <rect x="40" y="84" width="72" height="48" fill="none" stroke="#FFFFFF" stroke-width="1.5"/>
    <text x="148" y="64" fill="#FFFFFF" font-family="-apple-system, sans-serif" font-size="15" font-weight="900">${title.slice(0, 26)}</text>
    <text x="148" y="90" fill="#D4D4D8" font-family="-apple-system, sans-serif" font-size="12" font-weight="700">${badge}</text>
    <text x="148" y="116" fill="#22C55E" font-family="-apple-system, sans-serif" font-size="11" font-weight="800">100% ESCROW &amp; GPS AUDITED</text>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

function getDemoSitePodSvg(orderCode: string, material: string): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 220">
    <rect width="400" height="220" fill="#18181B"/>
    <rect x="24" y="24" width="352" height="172" rx="14" fill="#27272A" stroke="#22C55E" stroke-width="2"/>
    <text x="44" y="64" fill="#22C55E" font-family="-apple-system, sans-serif" font-size="12" font-weight="900">LIVE SITE CAMERA CAPTURE • GPS LOCKED (12M)</text>
    <text x="44" y="102" fill="#FFFFFF" font-family="-apple-system, sans-serif" font-size="20" font-weight="900">${material.slice(0, 28)}</text>
    <text x="44" y="132" fill="#D4D4D8" font-family="-apple-system, sans-serif" font-size="13" font-weight="700">Order Ref: ${orderCode} • Block H, DHA Phase 6</text>
    <text x="44" y="166" fill="#A1A1AA" font-family="monospace" font-size="11">64-bit dHash: 9c4e2a71d0f38b12 (UNIQUE)</text>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

const DEMO_PROFILES: KiramanProfile[] = [
  {
    id: 'demo-owner-1',
    role: 'OWNER',
    full_name: 'Tariq Mahmood',
    business_name: 'Mahmood Builders & Estates',
    phone: '+92 300 8421904',
    city: 'Lahore',
    area: 'DHA Phase 6',
    rating: 4.9,
  },
  {
    id: 'demo-contractor-1',
    role: 'CONTRACTOR',
    full_name: 'Engr. Bilal Zafar',
    business_name: 'Zafar Civil & Structural',
    phone: '+92 321 4490122',
    city: 'Lahore',
    area: 'Johar Town',
    specialty_en: 'Turnkey Grey Structure & RCC Framing',
    pec_category: 'PEC C-4',
    rating: 4.9,
    experience_years: 11,
  },
  {
    id: 'demo-contractor-2',
    role: 'CONTRACTOR',
    full_name: 'Engr. Usman Qureshi',
    business_name: 'Qureshi Modern Finishes',
    phone: '+92 333 9182736',
    city: 'Lahore',
    area: 'Bahria Town',
    specialty_en: 'Luxury Villa Finishing, MEP & Tile Work',
    pec_category: 'PEC C-5',
    rating: 4.8,
    experience_years: 8,
  },
  {
    id: 'demo-supplier-1',
    role: 'SUPPLIER',
    full_name: 'Haji Imran',
    business_name: 'Al-Madina Steel & Cement Depot',
    phone: '+92 301 7765432',
    city: 'Lahore',
    area: 'Raiwind Road',
    rating: 4.9,
  },
  {
    id: 'demo-supplier-2',
    role: 'SUPPLIER',
    full_name: 'Mian Kamran',
    business_name: 'Ravi Kiln Bricks & Aggregate',
    phone: '+92 302 5541298',
    city: 'Lahore',
    area: 'Multan Road',
    rating: 4.7,
  },
];

const DEMO_PROJECTS: KiramanProject[] = [
  {
    id: 'demo-proj-1',
    owner_id: 'demo-owner-1',
    sector: 'Residential Villa',
    name_en: '1 Kanal Grey Structure — DHA Phase 6',
    location_label: 'Block H, DHA Phase 6, Lahore',
    site_lat: 31.4697,
    site_lng: 74.4428,
    geofence_radius_m: 150,
    total_budget: 8500000,
    escrow_balance: 3250000,
    disbursed_amount: 1420000,
    assigned_contractor_id: 'demo-contractor-1',
    assigned_contractor_name: 'Zafar Civil & Structural',
    status: 'ACTIVE',
  },
];

const DEMO_LISTINGS: KiramanListing[] = [
  {
    id: 'demo-list-1',
    supplier_id: 'demo-supplier-1',
    supplier_name: 'Al-Madina Steel & Cement Depot',
    depot_area: 'Raiwind Road, Lahore',
    category: 'Cement',
    name_en: 'Maple Leaf OPC Cement (50kg)',
    name_ur: 'میپل لیف سیمنٹ',
    unit_en: 'Bags',
    unit_ur: 'بوری',
    locked_rate: 1380,
    stock_qty: 2400,
    delivery_hours: 4,
  },
  {
    id: 'demo-list-2',
    supplier_id: 'demo-supplier-1',
    supplier_name: 'Al-Madina Steel & Cement Depot',
    depot_area: 'Raiwind Road, Lahore',
    category: 'Steel',
    name_en: 'Amreli Grade-60 Deformed Rebar',
    name_ur: 'امریلی سریہ گریڈ 60',
    unit_en: 'Tons',
    unit_ur: 'ٹن',
    locked_rate: 258000,
    stock_qty: 45,
    delivery_hours: 6,
  },
  {
    id: 'demo-list-3',
    supplier_id: 'demo-supplier-2',
    supplier_name: 'Ravi Kiln Bricks & Aggregate',
    depot_area: 'Multan Road, Lahore',
    category: 'Bricks',
    name_en: 'Awwal Class Kiln Bricks (1,000)',
    name_ur: 'اول اینٹیں',
    unit_en: '1k Units',
    unit_ur: 'ہزار',
    locked_rate: 17500,
    stock_qty: 120,
    delivery_hours: 5,
  },
  {
    id: 'demo-list-4',
    supplier_id: 'demo-supplier-2',
    supplier_name: 'Ravi Kiln Bricks & Aggregate',
    depot_area: 'Multan Road, Lahore',
    category: 'Aggregate',
    name_en: 'Sargodha Crush Bajri (100 CFT)',
    name_ur: 'سرگودھا کرش بجری',
    unit_en: '100 CFT',
    unit_ur: 'سینکڑہ',
    locked_rate: 14200,
    stock_qty: 90,
    delivery_hours: 4,
  },
];

function cleanWhatsAppUrl(phone?: string | null, message?: string): string {
  const digits = (phone || '+923008421904').replace(/\D/g, '');
  const normalized = digits.startsWith('0')
    ? `92${digits.slice(1)}`
    : digits || '923008421904';
  const query = message ? `?text=${encodeURIComponent(message)}` : '';
  return `https://wa.me/${normalized}${query}`;
}

function normalizeRole(role?: string | null): ActorRole {
  const upper = (role || 'OWNER').toUpperCase();
  if (upper === 'CONTRACTOR' || upper === 'SUPPLIER' || upper === 'OWNER') {
    return upper;
  }
  return 'OWNER';
}

export default function KiramanApp() {
  const {
    lang,
    toggleLang,
    loading,
    profiles,
    projects,
    listings,
    orders,
    fraudLogs,
    currentUser,
    lastUser,
    selectProfile,
    logoutProfile,
    currentProject,
    selectProject,
    refresh,
  } = useKiramanSync();

  const [orderOverrides, setOrderOverrides] = useState<
    Record<string, Partial<SyncableOrder>>
  >({});
  const [insertedOrders, setInsertedOrders] = useState<SyncableOrder[]>([]);
  const [remoteSyncOrders, setRemoteSyncOrders] = useState<
    Record<string, DemoSyncOrder>
  >({});

  const [activeTab, setActiveTab] = useState<MainTab>('home');
  const [presentationMode, setPresentationMode] = useState<boolean>(false);
  const [presentationActor, setPresentationActor] = useState<KiramanProfile | null>(null);
  const [presentationCollapsed, setPresentationCollapsed] = useState<boolean>(false);
  const [activePresentationStep, setActivePresentationStep] = useState<string>('');
  const [busy, setBusy] = useState<boolean>(false);

  const [sidebarOpen, setSidebarOpen] = useState<boolean>(false);
  const [sidebarSection, setSidebarSection] = useState<SidebarSection>('menu');
  const [payoutChannel, setPayoutChannel] = useState<string>('Raast ID • PK36HABB000011223344');
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);

  const [authTab, setAuthTab] = useState<AuthTab>('login');
  const [loginRoleFilter, setLoginRoleFilter] = useState<string>('ALL');
  const [loginSearch, setLoginSearch] = useState<string>('');
  const [signUpRole, setSignUpRole] = useState<ActorRole>('OWNER');
  const [signUpName, setSignUpName] = useState<string>('');
  const [signUpBusiness, setSignUpBusiness] = useState<string>('');
  const [signUpPhone, setSignUpPhone] = useState<string>('');
  const [signUpCity, setSignUpCity] = useState<string>('Lahore');
  const [signUpArea, setSignUpArea] = useState<string>('');
  const [signUpSpecialty, setSignUpSpecialty] = useState<string>('');
  const [signUpPec, setSignUpPec] = useState<string>('PEC C-4');

  const [demoProfiles, setDemoProfiles] = useState<KiramanProfile[]>(DEMO_PROFILES);
  const [demoProjects, setDemoProjects] = useState<KiramanProject[]>(DEMO_PROJECTS);
  const [demoListings, setDemoListings] = useState<KiramanListing[]>(DEMO_LISTINGS);
  const [demoFraudLogs, setDemoFraudLogs] = useState<KiramanFraudLog[]>([]);

  const [vaultModalMode, setVaultModalMode] = useState<'TOP_UP' | 'WITHDRAW' | null>(null);
  const [vaultAmountInput, setVaultAmountInput] = useState<string>('500000');
  const [vaultTransactions, setVaultTransactions] = useState<VaultLedgerEntry[]>([]);

  const [localPodPhotos, setLocalPodPhotos] = useState<Record<string, string>>({});

  const [banner, setBanner] = useState<{
    type: 'success' | 'error' | 'alert';
    title: string;
    detail: string;
  } | null>(null);

  const [activeSupplierStorePage, setActiveSupplierStorePage] =
    useState<KiramanProfile | null>(null);
  const [activeContractorPage, setActiveContractorPage] =
    useState<KiramanProfile | null>(null);

  const [marketplaceOpen, setMarketplaceOpen] = useState<boolean>(false);
  const [marketQuery, setMarketQuery] = useState<string>('');
  const [marketCategory, setMarketCategory] = useState<string>('ALL');
  const [selectedListing, setSelectedListing] = useState<KiramanListing | null>(null);
  const [orderQty, setOrderQty] = useState<string>('100');
  const [proposedRate, setProposedRate] = useState<string>('');

  const [hireContractorOpen, setHireContractorOpen] = useState<boolean>(false);
  const [contractorQuery, setContractorQuery] = useState<string>('');
  const [contractorFilter, setContractorFilter] = useState<string>('ALL');

  const [globalSearchQuery, setGlobalSearchQuery] = useState<string>('');
  const [searchScope, setSearchScope] = useState<SearchScope>('all');

  const [newProjectOpen, setNewProjectOpen] = useState<boolean>(false);
  const [deleteProjectConfirm, setDeleteProjectConfirm] = useState<boolean>(false);

  const [inspectOrder, setInspectOrder] = useState<KiramanOrder | null>(null);
  const [flagReason, setFlagReason] = useState<string>('Suspicious / staged site photo');
  const [showFlagForm, setShowFlagForm] = useState<boolean>(false);

  const [receiptOrder, setReceiptOrder] = useState<KiramanOrder | null>(null);
  const [shareCopied, setShareCopied] = useState<boolean>(false);

  const [projName, setProjName] = useState<string>('');
  const [projLocation, setProjLocation] = useState<string>('');
  const [projBudget, setProjBudget] = useState<string>('5000000');
  const [projLat, setProjLat] = useState<string>('31.4697');
  const [projLng, setProjLng] = useState<string>('74.4428');

  const podInputRef = useRef<HTMLInputElement | null>(null);
  const [podTargetOrder, setPodTargetOrder] = useState<KiramanOrder | null>(null);
  const [liveSyncOn, setLiveSyncOn] = useState<boolean>(true);

  const hasActiveModal = Boolean(
    inspectOrder ||
      receiptOrder ||
      vaultModalMode ||
      marketplaceOpen ||
      hireContractorOpen ||
      newProjectOpen ||
      deleteProjectConfirm ||
      sidebarOpen
  );

  const handleRemoteOrders = useCallback(
    (remoteOrders: Record<string, DemoSyncOrder>) => {
      setRemoteSyncOrders((prev) => {
        const next = { ...prev };
        for (const [orderId, remote] of Object.entries(remoteOrders)) {
          const existing = next[orderId];
          const remoteTs = remote.updatedAt ?? 0;
          const prevTs = existing?.updatedAt ?? 0;
          if (!existing || remoteTs >= prevTs) {
            next[orderId] = { ...remote, updatedAt: remoteTs };
          }
        }
        return next;
      });
    },
    []
  );

  const { isSyncing, lastSyncedAt, syncError, pullNow } = useDemoSync({
    roomId: DEMO_SYNC_ROOM,
    enabled: liveSyncOn,
    pausePolling: hasActiveModal,
    pollIntervalMs: 1500,
    onRemoteOrders: handleRemoteOrders,
  });

  const effectiveProfiles = useMemo(() => {
    if (presentationMode) return demoProfiles;
    return profiles.length > 0 ? profiles : demoProfiles;
  }, [presentationMode, demoProfiles, profiles]);

  const effectiveProjects = useMemo(() => {
    if (presentationMode) return demoProjects;
    return projects;
  }, [presentationMode, demoProjects, projects]);

  const effectiveListings = useMemo(() => {
    if (presentationMode) return demoListings;
    return listings.length > 0 ? listings : demoListings;
  }, [presentationMode, demoListings, listings]);

  const effectiveOrders = useMemo<SyncableOrder[]>(() => {
    const base = (orders as SyncableOrder[]) ?? [];
    const byId = new Map<string, SyncableOrder>();

    for (const item of insertedOrders) {
      byId.set(item.id, { ...item });
    }
    for (const item of base) {
      const existing = byId.get(item.id);
      byId.set(item.id, existing ? { ...item, ...existing } : { ...item });
    }

    for (const [id, remote] of Object.entries(remoteSyncOrders)) {
      const existing = byId.get(id);
      const override = orderOverrides[id];
      const remoteTs = remote.updatedAt ?? 0;
      const localTs = Math.max(existing?.updatedAt ?? 0, override?.updatedAt ?? 0);

      if (!existing) {
        byId.set(id, {
          id,
          order_code: id,
          project_id: '',
          contractor_id: '',
          supplier_id: '',
          material_name_en: 'Material Delivery',
          unit_en: 'Units',
          ordered_qty: 1,
          unit_price: 0,
          total_cost: 0,
          status: (remote.status ?? 'IN_ESCROW') as KiramanOrder['status'],
          podImageUrl: remote.podImageUrl,
          photo_dhash: remote.dHash,
          dHash: remote.dHash,
          gpsCoords: remote.gpsCoords,
          waybill_code: remote.waybillNo ?? undefined,
          waybillNo: remote.waybillNo ?? undefined,
          updatedAt: remoteTs,
          ...override,
        });
      } else if (remoteTs > localTs) {
        byId.set(id, {
          ...existing,
          status: (remote.status ?? existing.status) as KiramanOrder['status'],
          podImageUrl: remote.podImageUrl ?? existing.podImageUrl,
          photo_dhash: remote.dHash ?? existing.photo_dhash,
          dHash: remote.dHash ?? existing.dHash,
          gpsCoords: remote.gpsCoords ?? existing.gpsCoords,
          waybill_code: remote.waybillNo ?? existing.waybill_code,
          waybillNo: remote.waybillNo ?? existing.waybillNo,
          updatedAt: remoteTs,
        });
      }
    }

    for (const [id, patch] of Object.entries(orderOverrides)) {
      const existing = byId.get(id);
      if (existing) {
        byId.set(id, { ...existing, ...patch });
      }
    }

    return Array.from(byId.values());
  }, [orders, insertedOrders, remoteSyncOrders, orderOverrides]);

  const effectiveFraudLogs = useMemo(() => {
    if (presentationMode) return demoFraudLogs;
    return fraudLogs;
  }, [presentationMode, demoFraudLogs, fraudLogs]);

  const activeUser = useMemo<KiramanProfile | null>(() => {
    if (presentationMode) {
      return (
        presentationActor ||
        currentUser ||
        effectiveProfiles.find((p) => normalizeRole(p.role) === 'OWNER') ||
        effectiveProfiles[0] ||
        DEMO_PROFILES[0]
      );
    }
    return currentUser;
  }, [presentationMode, presentationActor, currentUser, effectiveProfiles]);

  const safeUser = activeUser as KiramanProfile;
  const userRole: ActorRole = normalizeRole(safeUser?.role);
  const isOwner = userRole === 'OWNER';
  const isContractor = userRole === 'CONTRACTOR';
  const isSupplier = userRole === 'SUPPLIER';

  const switchActorRole = useCallback(
    (actor: KiramanProfile) => {
      if (presentationMode) {
        setPresentationActor(actor);
        return;
      }
      selectProfile(actor.id);
    },
    [presentationMode, selectProfile]
  );

  const applyOrderPatch = useCallback(
    (
      orderId: string,
      patch: Partial<SyncableOrder>,
      syncPayload?: Omit<Parameters<typeof pushDemoOrderUpdate>[0], 'roomId' | 'orderId'>
    ) => {
      const ts = patch.updatedAt ?? stampNow();
      setOrderOverrides((prev) => ({
        ...prev,
        [orderId]: { ...(prev[orderId] ?? {}), ...patch, updatedAt: ts },
      }));

      if (syncPayload) {
        void pushDemoOrderUpdate({
          roomId: DEMO_SYNC_ROOM,
          orderId,
          ...syncPayload,
          waybillNo: syncPayload.waybillNo ?? undefined,
        });
      }
    },
    []
  );

  const insertOrderRecord = useCallback(
    (createdOrder: SyncableOrder, updatedBy: ActorRole) => {
      const ts = createdOrder.updatedAt ?? stampNow();
      const stamped: SyncableOrder = { ...createdOrder, updatedAt: ts };
      setInsertedOrders((prev) => [stamped, ...prev.filter((o) => o.id !== stamped.id)]);
      void pushDemoOrderUpdate({
        roomId: DEMO_SYNC_ROOM,
        orderId: stamped.id,
        status: stamped.status as DemoSyncOrder['status'],
        waybillNo: stamped.waybill_code ?? undefined,
        dHash: stamped.photo_dhash ?? stamped.dHash,
        podImageUrl: stamped.podImageUrl,
        gpsCoords: stamped.gpsCoords,
        updatedBy,
      });
    },
    []
  );

  const podPhotoMap = useMemo(() => {
    const map: Record<string, string> = { ...localPodPhotos };
    for (const order of effectiveOrders) {
      if (order.podImageUrl) {
        map[order.id] = order.podImageUrl;
        if (order.order_code) map[order.order_code] = order.podImageUrl;
      }
    }
    for (const log of effectiveFraudLogs) {
      if (log.violation_code === 'POD_PHOTO_SYNC' && log.evidence_json) {
        const ev = log.evidence_json as {
          order_id?: string;
          order_code?: string;
          photo_data?: string;
        };
        if (ev.photo_data) {
          if (ev.order_id) map[ev.order_id] = ev.photo_data;
          if (ev.order_code) map[ev.order_code] = ev.photo_data;
        }
      }
    }
    return map;
  }, [localPodPhotos, effectiveOrders, effectiveFraudLogs]);

  const combinedVaultEntries = useMemo(() => {
    const synced: VaultLedgerEntry[] = [];
    for (const log of effectiveFraudLogs) {
      if (
        (log.violation_code === 'VAULT_TOP_UP' ||
          log.violation_code === 'VAULT_WITHDRAWAL') &&
        log.evidence_json
      ) {
        const ev = log.evidence_json as {
          amount?: number;
          rail?: string;
        };
        synced.push({
          id: log.id,
          type: log.violation_code === 'VAULT_TOP_UP' ? 'TOP_UP' : 'WITHDRAWAL',
          amount: Number(ev.amount || 0),
          project_name: log.project_name || 'Project Vault',
          rail: ev.rail || payoutChannel,
          created_at: log.created_at || '2026-12-14T00:00:00.000Z',
        });
      }
    }
    return [...vaultTransactions, ...synced];
  }, [vaultTransactions, effectiveFraudLogs, payoutChannel]);

  const visibleSecurityLogs = useMemo(
    () =>
      effectiveFraudLogs.filter(
        (f) =>
          ![
            'POD_PHOTO_SYNC',
            'VAULT_TOP_UP',
            'VAULT_WITHDRAWAL',
          ].includes(f.violation_code)
      ),
    [effectiveFraudLogs]
  );

  const activeProj = useMemo<KiramanProject | null>(() => {
    if (effectiveProjects.length === 0) return null;
    if (currentProject) {
      const match = effectiveProjects.find((p) => p.id === currentProject.id);
      if (match) return match;
    }
    return effectiveProjects[0];
  }, [effectiveProjects, currentProject]);

  const projectOrders = useMemo(() => {
    if (!activeProj) return effectiveOrders;
    return effectiveOrders.filter(
      (o) => !o.project_id || o.project_id === activeProj.id
    );
  }, [effectiveOrders, activeProj]);

  const ringFencedOrderTotal = useMemo(() => {
    return projectOrders
      .filter((o) =>
        ['IN_ESCROW', 'DISPATCHED', 'POD_UPLOADED'].includes(o.status)
      )
      .reduce((sum, o) => sum + Number(o.total_cost || 0), 0);
  }, [projectOrders]);

  const withdrawableBalance = useMemo(() => {
    const bal = Number(activeProj?.escrow_balance || 0);
    return Math.max(0, bal - ringFencedOrderTotal);
  }, [activeProj, ringFencedOrderTotal]);

  const contractorsList = useMemo(
    () => effectiveProfiles.filter((p) => normalizeRole(p.role) === 'CONTRACTOR'),
    [effectiveProfiles]
  );

  const suppliersList = useMemo(
    () => effectiveProfiles.filter((p) => normalizeRole(p.role) === 'SUPPLIER'),
    [effectiveProfiles]
  );

  const marketCategories = useMemo(() => {
    const cats = new Set<string>(['ALL']);
    effectiveListings.forEach((item) => {
      if (item.category) cats.add(item.category);
    });
    return Array.from(cats);
  }, [effectiveListings]);

  const filteredMarketListings = useMemo(() => {
    const q = marketQuery.trim().toLowerCase();
    return effectiveListings.filter((item) => {
      const matchesCat = marketCategory === 'ALL' || item.category === marketCategory;
      const matchesQuery =
        !q ||
        item.name_en.toLowerCase().includes(q) ||
        (item.name_ur || '').toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.supplier_name.toLowerCase().includes(q) ||
        (item.depot_area || '').toLowerCase().includes(q);
      return matchesCat && matchesQuery;
    });
  }, [effectiveListings, marketCategory, marketQuery]);

  const filteredContractors = useMemo(() => {
    const q = contractorQuery.trim().toLowerCase();
    return contractorsList.filter((c) => {
      const matchesFilter =
        contractorFilter === 'ALL' ||
        (contractorFilter === 'PEC' && Boolean(c.pec_category)) ||
        (contractorFilter === 'TOP' && Number(c.rating || 4.8) >= 4.8);
      const matchesQuery =
        !q ||
        c.full_name.toLowerCase().includes(q) ||
        c.business_name.toLowerCase().includes(q) ||
        (c.specialty_en || '').toLowerCase().includes(q) ||
        (c.city || '').toLowerCase().includes(q) ||
        (c.area || '').toLowerCase().includes(q) ||
        (c.pec_category || '').toLowerCase().includes(q);
      return matchesFilter && matchesQuery;
    });
  }, [contractorsList, contractorFilter, contractorQuery]);

  const walletStats = useMemo(() => {
    const settledOrders = effectiveOrders.filter((o) => o.status === 'PAID');
    const escrowedOrders = effectiveOrders.filter((o) =>
      ['IN_ESCROW', 'DISPATCHED', 'POD_UPLOADED'].includes(o.status)
    );
    const totalSettled = settledOrders.reduce(
      (sum, o) => sum + Number(o.settled_amount ?? o.total_cost ?? 0),
      0
    );
    const totalEscrowed = escrowedOrders.reduce(
      (sum, o) => sum + Number(o.total_cost ?? 0),
      0
    );
    const contractorEarnings = Math.round(totalSettled * 0.12);
    return {
      settledOrders,
      escrowedOrders,
      totalSettled,
      totalEscrowed,
      contractorEarnings,
    };
  }, [effectiveOrders]);

  const supplierOrders = useMemo(() => {
    if (!safeUser) return [];
    return effectiveOrders.filter((o) => o.supplier_id === safeUser.id);
  }, [effectiveOrders, safeUser]);

  const supplierCatalog = useMemo(() => {
    if (!safeUser) return [];
    return effectiveListings.filter((l) => l.supplier_id === safeUser.id);
  }, [effectiveListings, safeUser]);

  const savePodPhotoLocally = (orderId: string, orderCode: string, dataUrl: string) => {
    setLocalPodPhotos((prev) => {
      const next = { ...prev, [orderId]: dataUrl, [orderCode]: dataUrl };
      if (typeof window !== 'undefined') {
        try {
          window.localStorage.setItem('kiraman_pod_photos', JSON.stringify(next));
        } catch {
          // Ignore quota limits
        }
      }
      return next;
    });
  };

  const notifyFeedback = (type: 'tap' | 'success' | 'error' | 'alert') => {
    if (soundEnabled) {
      triggerFeedback(type);
    }
  };

  const showBanner = (
    type: 'success' | 'error' | 'alert',
    title: string,
    detail: string
  ) => {
    notifyFeedback(type);
    setBanner({ type, title, detail });
  };

  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      const raw = window.localStorage.getItem('kiraman_pod_photos');
      if (raw) {
        const parsed = JSON.parse(raw) as Record<string, string>;
        queueMicrotask(() => setLocalPodPhotos(parsed));
      }
    } catch {
      // Ignore malformed storage
    }
  }, []);

  const handleSignUpAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!signUpName.trim() || !signUpBusiness.trim()) return;
    notifyFeedback('tap');

    const payload = {
      role: signUpRole,
      full_name: signUpName.trim(),
      business_name: signUpBusiness.trim(),
      phone: signUpPhone.trim() || '+92 300 0000000',
      city: signUpCity.trim() || 'Lahore',
      area: signUpArea.trim() || 'Main Boulevard',
      specialty_en:
        signUpRole === 'CONTRACTOR'
          ? signUpSpecialty.trim() || 'General Civil & Grey Structure'
          : null,
      pec_category: signUpRole === 'CONTRACTOR' ? signUpPec : null,
      rating: 5.0,
      experience_years: signUpRole === 'CONTRACTOR' ? 5 : null,
    };

    if (presentationMode) {
      const newProf: KiramanProfile = {
        id: `demo-user-${generateOrderCode()}`,
        ...payload,
      };
      setDemoProfiles((prev) => [newProf, ...prev]);
      setPresentationActor(newProf);
      notifyFeedback('success');
      return;
    }

    setBusy(true);
    const { data, error } = await supabase
      .from('profiles')
      .insert(payload)
      .select()
      .single();
    setBusy(false);

    if (error) {
      showBanner('error', 'Sign Up Failed', error.message);
      return;
    }

    await refresh();
    if (data) {
      selectProfile((data as KiramanProfile).id);
      notifyFeedback('success');
    }
  };

  const handleVaultTreasuryAction = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeProj || !vaultModalMode || !safeUser) return;

    const amt = Math.max(0, Math.round(Number(vaultAmountInput) || 0));
    if (amt <= 0) {
      showBanner('error', 'Invalid Amount', 'Enter an amount greater than PKR 0.');
      return;
    }

    if (vaultModalMode === 'WITHDRAW' && amt > withdrawableBalance) {
      showBanner(
        'error',
        'Exceeds Unlocked Balance',
        `Only ${formatPKR(withdrawableBalance)} is unlocked (${formatPKR(ringFencedOrderTotal)} is guaranteed for active supplier orders).`
      );
      return;
    }

    const currentBal = Number(activeProj.escrow_balance || 0);
    const currentTotal = Number(activeProj.total_budget || 0);
    const nextBal =
      vaultModalMode === 'TOP_UP' ? currentBal + amt : currentBal - amt;
    const nextTotal =
      vaultModalMode === 'TOP_UP'
        ? currentTotal + amt
        : Math.max(0, currentTotal - amt);

    const entry: VaultLedgerEntry = {
      id: `vlt-${generateOrderCode()}`,
      type: vaultModalMode === 'TOP_UP' ? 'TOP_UP' : 'WITHDRAWAL',
      amount: amt,
      project_name: activeProj.name_en,
      rail: payoutChannel,
      created_at: new Date(stampNow()).toISOString(),
    };

    if (presentationMode) {
      setDemoProjects((prev) =>
        prev.map((p) =>
          p.id === activeProj.id
            ? { ...p, escrow_balance: nextBal, total_budget: nextTotal }
            : p
        )
      );
      setVaultTransactions((prev) => [entry, ...prev]);
      setVaultModalMode(null);
      showBanner(
        'success',
        vaultModalMode === 'TOP_UP' ? 'Vault Budget Added' : 'Funds Withdrawn',
        vaultModalMode === 'TOP_UP'
          ? `+${formatPKR(amt)} added to ${activeProj.name_en} Escrow Vault.`
          : `${formatPKR(amt)} transferred to ${payoutChannel}.`
      );
      return;
    }

    setBusy(true);
    const [projRes] = await Promise.all([
      supabase
        .from('projects')
        .update({ escrow_balance: nextBal, total_budget: nextTotal })
        .eq('id', activeProj.id),
      supabase.from('fraud_logs').insert({
        project_id: activeProj.id,
        project_name: activeProj.name_en,
        actor_role: userRole,
        actor_name: safeUser.business_name,
        violation_code:
          vaultModalMode === 'TOP_UP' ? 'VAULT_TOP_UP' : 'VAULT_WITHDRAWAL',
        severity: 'INFO',
        summary_en:
          vaultModalMode === 'TOP_UP'
            ? `Added ${formatPKR(amt)} to Escrow Vault`
            : `Withdrew ${formatPKR(amt)} to ${payoutChannel}`,
        evidence_json: { amount: amt, rail: payoutChannel },
        created_at: new Date(stampNow()).toISOString(),
      }),
    ]);
    setBusy(false);

    if (projRes.error) {
      showBanner('error', 'Vault Update Failed', projRes.error.message);
      return;
    }

    await refresh();
    setVaultModalMode(null);
    showBanner(
      'success',
      vaultModalMode === 'TOP_UP' ? 'Vault Top-Up Complete' : 'Withdrawal Initiated',
      vaultModalMode === 'TOP_UP'
        ? `+${formatPKR(amt)} secured in Escrow Vault.`
        : `${formatPKR(amt)} sent to ${payoutChannel}.`
    );
  };

  const handleSupplierRestock = async (item: KiramanListing, addQty = 100) => {
    notifyFeedback('tap');
    const nextQty = Number(item.stock_qty || 0) + addQty;
    if (presentationMode || item.id.startsWith('demo-')) {
      setDemoListings((prev) => {
        const exists = prev.some((l) => l.id === item.id);
        return exists
          ? prev.map((l) => (l.id === item.id ? { ...l, stock_qty: nextQty } : l))
          : [...prev, { ...item, stock_qty: nextQty }];
      });
      showBanner(
        'success',
        'Depot Stock Updated',
        `${item.name_en} restocked to ${nextQty} ${item.unit_en}.`
      );
      return;
    }

    setBusy(true);
    const { error } = await supabase
      .from('listings')
      .update({ stock_qty: nextQty })
      .eq('id', item.id);
    setBusy(false);

    if (error) {
      const msg = String(error.message || error.code || '');
      if (/PGRST205|schema cache|could not find the table|does not exist/i.test(msg)) {
        setDemoListings((prev) => {
          const exists = prev.some((l) => l.id === item.id);
          return exists
            ? prev.map((l) => (l.id === item.id ? { ...l, stock_qty: nextQty } : l))
            : [...prev, { ...item, stock_qty: nextQty }];
        });
        showBanner(
          'success',
          'Depot Stock Updated (Local)',
          `${item.name_en} restocked to ${nextQty} ${item.unit_en}.`
        );
        return;
      }
      showBanner('error', 'Restock Failed', error.message);
      return;
    }
    await refresh();
    showBanner(
      'success',
      'Depot Stock Updated',
      `${item.name_en} restocked to ${nextQty} ${item.unit_en}.`
    );
  };

  const handleSeedSupplierStarterSku = () => {
    if (!safeUser) return;
    notifyFeedback('tap');
    const starter: KiramanListing = {
      id: `demo-list-${generateOrderCode()}`,
      supplier_id: safeUser.id,
      supplier_name: safeUser.business_name,
      depot_area: `${safeUser.area || 'Main Depot'}, ${safeUser.city || 'Lahore'}`,
      category: 'Cement',
      name_en: 'Bestway OPC Cement (50kg)',
      name_ur: 'بیسٹ وے سیمنٹ',
      unit_en: 'Bags',
      unit_ur: 'بوری',
      locked_rate: 1365,
      stock_qty: 500,
      delivery_hours: 4,
    };
    setDemoListings((prev) => [starter, ...prev]);
    showBanner('success', 'Starter SKU Published', `${starter.name_en} added to your depot catalog.`);
  };

  const handlePinCurrentGps = () => {
    notifyFeedback('tap');
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      showBanner('error', 'GPS Unavailable', 'Enable Location Services on your iPhone.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setProjLat(pos.coords.latitude.toFixed(6));
        setProjLng(pos.coords.longitude.toFixed(6));
        showBanner(
          'success',
          'Site Coordinates Pinned',
          `${pos.coords.latitude.toFixed(5)}, ${pos.coords.longitude.toFixed(5)}`
        );
      },
      () => {
        showBanner(
          'error',
          'Location Permission Denied',
          'Allow location access in iPhone Settings → Safari → Location.'
        );
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!safeUser || !projName.trim()) return;
    notifyFeedback('tap');

    const budgetNum = Math.max(50000, Number(projBudget) || 5000000);
    const payload = {
      owner_id: safeUser.id,
      sector: 'Construction',
      name_en: projName.trim(),
      location_label: projLocation.trim() || 'Lahore, Pakistan',
      site_lat: Number(projLat) || 31.4697,
      site_lng: Number(projLng) || 74.4428,
      geofence_radius_m: 150,
      total_budget: budgetNum,
      escrow_balance: budgetNum,
      disbursed_amount: 0,
      assigned_contractor_id: contractorsList[0]?.id || null,
      assigned_contractor_name: contractorsList[0]?.business_name || null,
      status: 'ACTIVE',
    };

    if (presentationMode) {
      const created: KiramanProject = {
        id: `demo-proj-${generateOrderCode()}`,
        ...payload,
      };
      setDemoProjects((prev) => [created, ...prev]);
      selectProject(created.id);
      setNewProjectOpen(false);
      setProjName('');
      setProjLocation('');
      showBanner(
        'success',
        'Project Vault Created',
        `${created.name_en} funded with ${formatPKR(budgetNum)}.`
      );
      return;
    }

    setBusy(true);
    const { data, error } = await supabase
      .from('projects')
      .insert(payload)
      .select()
      .single();
    setBusy(false);

    if (error) {
      showBanner('error', 'Project Creation Failed', error.message);
      return;
    }
    if (data) {
      selectProject((data as KiramanProject).id);
    }
    await refresh();
    setNewProjectOpen(false);
    setProjName('');
    setProjLocation('');
    showBanner('success', 'Project Vault Funded', `${payload.name_en} is live on ledger.`);
  };

  const handleDeleteProject = async () => {
    if (!activeProj) return;
    notifyFeedback('alert');

    if (presentationMode) {
      const remaining = demoProjects.filter((p) => p.id !== activeProj.id);
      setDemoProjects(remaining);
      setInsertedOrders((prev) => prev.filter((o) => o.project_id !== activeProj.id));
      selectProject(remaining[0]?.id || '');
      setDeleteProjectConfirm(false);
      showBanner('success', 'Project Removed', `${activeProj.name_en} deleted from workspace.`);
      return;
    }

    setBusy(true);
    await supabase.from('orders').delete().eq('project_id', activeProj.id);
    const { error } = await supabase.from('projects').delete().eq('id', activeProj.id);
    setBusy(false);

    if (error) {
      showBanner('error', 'Unable to Delete Project', error.message);
      return;
    }

    const nextProj = projects.find((p) => p.id !== activeProj.id);
    selectProject(nextProj?.id || '');
    await refresh();
    setDeleteProjectConfirm(false);
    showBanner('success', 'Project Removed', `${activeProj.name_en} permanently deleted.`);
  };

  const handleHireContractor = async (contractor: KiramanProfile) => {
    if (!activeProj) {
      showBanner('error', 'No Active Project', 'Create or select a project first.');
      return;
    }
    notifyFeedback('tap');

    if (presentationMode) {
      setDemoProjects((prev) =>
        prev.map((p) =>
          p.id === activeProj.id
            ? {
                ...p,
                assigned_contractor_id: contractor.id,
                assigned_contractor_name: contractor.business_name,
              }
            : p
        )
      );
      setActiveContractorPage(null);
      setHireContractorOpen(false);
      showBanner(
        'success',
        'Contractor Hired',
        `${contractor.business_name} assigned to ${activeProj.name_en}.`
      );
      return;
    }

    setBusy(true);
    const { error } = await supabase
      .from('projects')
      .update({
        assigned_contractor_id: contractor.id,
        assigned_contractor_name: contractor.business_name,
      })
      .eq('id', activeProj.id);
    setBusy(false);

    if (error) {
      showBanner('error', 'Assignment Failed', error.message);
      return;
    }
    await refresh();
    setActiveContractorPage(null);
    setHireContractorOpen(false);
    showBanner(
      'success',
      'Contractor Hired',
      `${contractor.business_name} is now linked to ${activeProj.name_en}.`
    );
  };

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedListing || !activeProj || !safeUser) return;

    const qty = Math.max(1, Number(orderQty) || 1);
    const rate = Number(proposedRate) || Number(selectedListing.locked_rate);
    const lockedRate = Number(selectedListing.locked_rate);

    if (rate > lockedRate) {
      const overcharge = (rate - lockedRate) * qty;
      const fraudPayload = {
        project_id: activeProj.id,
        project_name: activeProj.name_en,
        actor_role: userRole,
        actor_name: safeUser.business_name,
        violation_code: 'BOQ_RATE_OVERBILLING',
        severity: 'CRITICAL',
        summary_en: `Blocked inflated requisition for ${selectedListing.name_en}: billed ${formatPKR(rate)} vs locked rate ${formatPKR(lockedRate)} (+${formatPKR(overcharge)} overcharge).`,
        summary_ur: `مقررہ نرخ سے زائد بل مسترد کر دیا گیا۔`,
        evidence_json: {
          material: selectedListing.name_en,
          locked_rate: lockedRate,
          attempted_rate: rate,
          blocked_overcharge_pkr: overcharge,
        },
        created_at: new Date(stampNow()).toISOString(),
      };

      if (presentationMode) {
        setDemoFraudLogs((prev) => [
          { id: `demo-fraud-${generateOrderCode()}`, ...fraudPayload },
          ...prev,
        ]);
      } else {
        await supabase.from('fraud_logs').insert(fraudPayload);
        await refresh();
      }

      showBanner(
        'error',
        'Gate 1 Blocked: BOQ Rate Inflation',
        `Rate ${formatPKR(rate)} exceeds locked BOQ rate ${formatPKR(lockedRate)}. Incident logged.`
      );
      return;
    }

    const totalCost = qty * rate;
    const orderCode = generateOrderCode();
    const isOwnerOrdering = userRole === 'OWNER';
    const nextStatus: KiramanOrder['status'] = isOwnerOrdering
      ? 'IN_ESCROW'
      : 'PENDING_APPROVAL';
    const ts = stampNow();

    const orderPayload = {
      order_code: orderCode,
      project_id: activeProj.id,
      project_name: activeProj.name_en,
      contractor_id: isOwnerOrdering
        ? activeProj.assigned_contractor_id || safeUser.id
        : safeUser.id,
      contractor_name: isOwnerOrdering
        ? activeProj.assigned_contractor_name || safeUser.business_name
        : safeUser.business_name,
      supplier_id: selectedListing.supplier_id,
      supplier_name: selectedListing.supplier_name,
      listing_id: selectedListing.id,
      material_name_en: selectedListing.name_en,
      material_name_ur: selectedListing.name_ur || selectedListing.name_en,
      unit_en: selectedListing.unit_en,
      unit_ur: selectedListing.unit_ur || selectedListing.unit_en,
      ordered_qty: qty,
      unit_price: rate,
      total_cost: totalCost,
      status: nextStatus,
    };

    if (presentationMode) {
      const createdOrder: SyncableOrder = {
        id: `demo-ord-${generateOrderCode()}`,
        created_at: new Date(ts).toISOString(),
        updatedAt: ts,
        ...orderPayload,
      };
      insertOrderRecord(createdOrder, userRole);
      setSelectedListing(null);
      setActiveSupplierStorePage(null);
      setMarketplaceOpen(false);
      setActiveTab('project');
      showBanner(
        'success',
        isOwnerOrdering ? 'Funds Locked in Escrow' : 'Requisition Sent to Owner',
        `${orderCode}: ${qty} ${selectedListing.unit_en} of ${selectedListing.name_en} (${formatPKR(totalCost)}).`
      );
      return;
    }

    setBusy(true);
    const { data, error } = await supabase
      .from('orders')
      .insert(orderPayload)
      .select()
      .single();
    setBusy(false);

    if (error) {
      showBanner('error', 'Requisition Error', error.message);
      return;
    }

    const insertedOrder = (data as SyncableOrder) ?? {
      id: `ord-${generateOrderCode()}`,
      created_at: new Date(ts).toISOString(),
      updatedAt: ts,
      ...orderPayload,
    };

    insertOrderRecord(insertedOrder, userRole);
    await refresh();
    setSelectedListing(null);
    setActiveSupplierStorePage(null);
    setMarketplaceOpen(false);
    setActiveTab('project');
    showBanner(
      'success',
      isOwnerOrdering ? 'Escrow Locked' : 'Order Request Submitted',
      `${orderCode} (${formatPKR(totalCost)}) created.`
    );
  };

  const handleOwnerApproveEscrow = async (order: KiramanOrder) => {
    notifyFeedback('tap');
    const nowTs = stampNow();

    if (presentationMode) {
      applyOrderPatch(
        order.id,
        { status: 'IN_ESCROW', updatedAt: nowTs },
        { status: 'IN_ESCROW', updatedBy: 'OWNER' }
      );
      showBanner(
        'success',
        'Escrow Locked',
        `${formatPKR(order.total_cost)} locked in vault for ${order.order_code}.`
      );
      return;
    }

    setBusy(true);
    const { error } = await supabase
      .from('orders')
      .update({ status: 'IN_ESCROW' })
      .eq('id', order.id);
    setBusy(false);

    if (error) {
      showBanner('error', 'Escrow Lock Failed', error.message);
      return;
    }
    applyOrderPatch(
      order.id,
      { status: 'IN_ESCROW', updatedAt: nowTs },
      { status: 'IN_ESCROW', updatedBy: 'OWNER' }
    );
    await refresh();
    showBanner(
      'success',
      'Escrow Locked',
      `${formatPKR(order.total_cost)} secured for ${order.order_code}.`
    );
  };

  const handleSupplierDispatch = async (order: KiramanOrder) => {
    notifyFeedback('tap');
    const waybill = generateOrderCode().replace('KRM-', 'WB-');
    const nowTs = stampNow();
    const nowIso = new Date(nowTs).toISOString();

    if (presentationMode) {
      applyOrderPatch(
        order.id,
        {
          status: 'DISPATCHED',
          waybill_code: waybill,
          waybillNo: waybill,
          dispatched_at: nowIso,
          updatedAt: nowTs,
        },
        { status: 'DISPATCHED', waybillNo: waybill, updatedBy: 'SUPPLIER' }
      );
      showBanner('success', 'Dispatched to Site', `Waybill ${waybill} issued for ${order.order_code}.`);
      return;
    }

    setBusy(true);
    const { error } = await supabase
      .from('orders')
      .update({ status: 'DISPATCHED', waybill_code: waybill, dispatched_at: nowIso })
      .eq('id', order.id);
    setBusy(false);

    if (error) {
      showBanner('error', 'Dispatch Error', error.message);
      return;
    }
    applyOrderPatch(
      order.id,
      {
        status: 'DISPATCHED',
        waybill_code: waybill,
        waybillNo: waybill,
        dispatched_at: nowIso,
        updatedAt: nowTs,
      },
      { status: 'DISPATCHED', waybillNo: waybill, updatedBy: 'SUPPLIER' }
    );
    await refresh();
    showBanner('success', 'Material Dispatched', `Waybill ${waybill} active.`);
  };

  const triggerPodCamera = (order: KiramanOrder) => {
    notifyFeedback('tap');
    setPodTargetOrder(order);
    if (podInputRef.current) {
      podInputRef.current.value = '';
      podInputRef.current.click();
    }
  };

  const handlePodPhotoSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    const order = podTargetOrder;
    if (!file || !order || !activeProj || !safeUser) return;

    setBusy(true);
    try {
      const [compressedPhoto, dhash] = await Promise.all([
        compressPodImage(file, 800, 0.72),
        computeImageDHash(file),
      ]);

      const duplicateOrder = effectiveOrders.find(
        (o) => o.id !== order.id && (o.photo_dhash || o.dHash) === dhash
      );
      if (duplicateOrder) {
        const dupFraud = {
          project_id: activeProj.id,
          project_name: activeProj.name_en,
          actor_role: userRole,
          actor_name: safeUser.business_name,
          violation_code: 'DUPLICATE_POD_DHASH',
          severity: 'CRITICAL',
          summary_en: `Blocked recycled PoD photo on ${order.order_code}: matches perceptual dHash ${dhash} from ${duplicateOrder.order_code}.`,
          summary_ur: `پرانی تصویر دوبارہ استعمال کرنے کی کوشش ناکام بنا دی گئی۔`,
          evidence_json: { order_code: order.order_code, dhash, matched_order: duplicateOrder.order_code },
          created_at: new Date(stampNow()).toISOString(),
        };
        if (presentationMode) {
          setDemoFraudLogs((prev) => [
            { id: `demo-fraud-${generateOrderCode()}`, ...dupFraud },
            ...prev,
          ]);
        } else {
          await supabase.from('fraud_logs').insert(dupFraud);
          await refresh();
        }
        setBusy(false);
        showBanner(
          'error',
          'Gate 3 Blocked: Duplicate Photo',
          `This exact image was already used for ${duplicateOrder.order_code}.`
        );
        return;
      }

      const coords = await new Promise<{ lat: number; lng: number }>((resolve) => {
        if (typeof navigator !== 'undefined' && navigator.geolocation) {
          navigator.geolocation.getCurrentPosition(
            (pos) => resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
            () => resolve({ lat: Number(activeProj.site_lat), lng: Number(activeProj.site_lng) }),
            { enableHighAccuracy: true, timeout: 6000 }
          );
        } else {
          resolve({ lat: Number(activeProj.site_lat), lng: Number(activeProj.site_lng) });
        }
      });

      const distMeters = Math.round(
        getDistanceMeters(
          coords.lat,
          coords.lng,
          Number(activeProj.site_lat),
          Number(activeProj.site_lng)
        )
      );
      const radiusLimit = Number(activeProj.geofence_radius_m) || 150;

      if (!presentationMode && distMeters > radiusLimit) {
        const gpsFraud = {
          project_id: activeProj.id,
          project_name: activeProj.name_en,
          actor_role: userRole,
          actor_name: safeUser.business_name,
          violation_code: 'GPS_GEOFENCE_BREACH',
          severity: 'CRITICAL',
          summary_en: `Blocked off-site PoD upload on ${order.order_code}: captured ${distMeters}m away from site pin (limit ${radiusLimit}m).`,
          summary_ur: `سائٹ سے دور تصویر اپلوڈ کرنے کی کوشش مسترد کر دی گئی۔`,
          evidence_json: { order_code: order.order_code, distance_m: distMeters, limit_m: radiusLimit },
          created_at: new Date(stampNow()).toISOString(),
        };
        await supabase.from('fraud_logs').insert(gpsFraud);
        await refresh();
        setBusy(false);
        showBanner(
          'error',
          'Gate 2 Blocked: Outside Site Geofence',
          `You are ${distMeters}m from the site pin (max ${radiusLimit}m allowed).`
        );
        return;
      }

      const reportedDist = presentationMode ? Math.min(distMeters, 18) : distMeters;
      const nowTs = stampNow();
      const gpsLabel = `${coords.lat.toFixed(5)}, ${coords.lng.toFixed(5)} (${reportedDist}m)`;
      savePodPhotoLocally(order.id, order.order_code, compressedPhoto);

      applyOrderPatch(
        order.id,
        {
          status: 'POD_UPLOADED',
          delivered_qty: order.ordered_qty,
          photo_dhash: dhash,
          dHash: dhash,
          podImageUrl: compressedPhoto,
          gpsCoords: gpsLabel,
          pod_lat: coords.lat,
          pod_lng: coords.lng,
          pod_distance_m: reportedDist,
          updatedAt: nowTs,
        },
        {
          status: 'POD_UPLOADED',
          podImageUrl: compressedPhoto,
          dHash: dhash,
          gpsCoords: gpsLabel,
          updatedBy: userRole,
        }
      );

      if (presentationMode) {
        setBusy(false);
        showBanner(
          'success',
          'Site Photo Uploaded for Owner',
          `GPS verified (${reportedDist}m) & dHash stamped. Awaiting Owner visual check.`
        );
        return;
      }

      const [ordUpdate] = await Promise.all([
        supabase
          .from('orders')
          .update({
            status: 'POD_UPLOADED',
            delivered_qty: order.ordered_qty,
            photo_dhash: dhash,
            pod_lat: coords.lat,
            pod_lng: coords.lng,
            pod_distance_m: distMeters,
          })
          .eq('id', order.id),
        supabase.from('fraud_logs').insert({
          project_id: activeProj.id,
          project_name: activeProj.name_en,
          actor_role: userRole,
          actor_name: safeUser.business_name,
          violation_code: 'POD_PHOTO_SYNC',
          severity: 'INFO',
          summary_en: `PoD photo uploaded for ${order.order_code}`,
          evidence_json: {
            order_id: order.id,
            order_code: order.order_code,
            photo_data: compressedPhoto,
            dhash,
            lat: coords.lat,
            lng: coords.lng,
            distance_m: distMeters,
          },
          created_at: new Date(nowTs).toISOString(),
        }),
      ]);

      setBusy(false);
      if (ordUpdate.error) {
        showBanner('error', 'PoD Upload Failed', ordUpdate.error.message);
        return;
      }

      await refresh();
      showBanner(
        'success',
        'Proof of Delivery Sent',
        `Photo, GPS (${distMeters}m), and dHash sent to Project Owner for verification.`
      );
    } catch (err) {
      setBusy(false);
      showBanner(
        'error',
        'Camera Processing Error',
        err instanceof Error ? err.message : 'Could not process image.'
      );
    }
  };

  const handleVerifyAndRelease = async (order: KiramanOrder) => {
    notifyFeedback('tap');
    const amount = Number(order.total_cost) || 0;
    const nowTs = stampNow();

    if (presentationMode) {
      applyOrderPatch(
        order.id,
        { status: 'PAID', settled_amount: amount, updatedAt: nowTs },
        { status: 'PAID', updatedBy: 'OWNER' }
      );
      if (activeProj) {
        setDemoProjects((prev) =>
          prev.map((p) =>
            p.id === activeProj.id
              ? {
                  ...p,
                  escrow_balance: Math.max(0, Number(p.escrow_balance || 0) - amount),
                  disbursed_amount: Number(p.disbursed_amount || 0) + amount,
                }
              : p
          )
        );
      }
      const paidOrder: KiramanOrder = { ...order, status: 'PAID', settled_amount: amount };
      setInspectOrder(null);
      setReceiptOrder(paidOrder);
      showBanner('success', 'Escrow Released & Paid', `${formatPKR(amount)} settled to ${order.supplier_name}.`);
      return;
    }

    setBusy(true);
    const { error } = await supabase
      .from('orders')
      .update({ status: 'PAID', settled_amount: amount })
      .eq('id', order.id);

    if (!error && activeProj) {
      await supabase
        .from('projects')
        .update({
          escrow_balance: Math.max(0, Number(activeProj.escrow_balance || 0) - amount),
          disbursed_amount: Number(activeProj.disbursed_amount || 0) + amount,
        })
        .eq('id', activeProj.id);
    }
    setBusy(false);

    if (error) {
      showBanner('error', 'Settlement Error', error.message);
      return;
    }

    applyOrderPatch(
      order.id,
      { status: 'PAID', settled_amount: amount, updatedAt: nowTs },
      { status: 'PAID', updatedBy: 'OWNER' }
    );
    await refresh();
    const paidOrder: KiramanOrder = { ...order, status: 'PAID', settled_amount: amount };
    setInspectOrder(null);
    setReceiptOrder(paidOrder);
    showBanner('success', 'Payment Disbursed', `${formatPKR(amount)} released from vault.`);
  };

  const handleRedFlagOrder = async (order: KiramanOrder) => {
    if (!safeUser) return;
    const reasonText = flagReason.trim() || 'Suspicious or unverified delivery photo';
    const nowTs = stampNow();

    const flagPayload = {
      project_id: order.project_id,
      project_name: order.project_name || activeProj?.name_en || 'Project',
      actor_role: 'OWNER',
      actor_name: safeUser.business_name,
      violation_code: 'OWNER_POD_RED_FLAG',
      severity: 'CRITICAL',
      summary_en: `Owner Red-Flagged ${order.order_code} (${order.material_name_en}): ${reasonText}. Escrow payout frozen.`,
      summary_ur: `مالک نے تصویر مشکوک قرار دے کر ادائیگی روک دی ہے۔`,
      evidence_json: {
        order_code: order.order_code,
        contractor: order.contractor_name,
        reason: reasonText,
        dhash: order.photo_dhash || 'N/A',
      },
      created_at: new Date(nowTs).toISOString(),
    };

    if (presentationMode) {
      applyOrderPatch(
        order.id,
        { status: 'FLAGGED', updatedAt: nowTs },
        { status: 'FLAGGED', updatedBy: 'OWNER' }
      );
      setDemoFraudLogs((prev) => [
        { id: `demo-fraud-${generateOrderCode()}`, ...flagPayload },
        ...prev,
      ]);
      setInspectOrder(null);
      setShowFlagForm(false);
      showBanner(
        'error',
        'Request Red-Flagged',
        `Escrow frozen for ${order.order_code}. Contractor notified of violation.`
      );
      return;
    }

    setBusy(true);
    await Promise.all([
      supabase.from('orders').update({ status: 'FLAGGED' }).eq('id', order.id),
      supabase.from('fraud_logs').insert(flagPayload),
    ]);
    setBusy(false);
    applyOrderPatch(
      order.id,
      { status: 'FLAGGED', updatedAt: nowTs },
      { status: 'FLAGGED', updatedBy: 'OWNER' }
    );
    await refresh();
    setInspectOrder(null);
    setShowFlagForm(false);
    showBanner(
      'error',
      'Red Flag Logged — Payout Frozen',
      `${order.order_code} flagged: ${reasonText}.`
    );
  };

  const handleRunPresentationAction = (
    action:
      | 'step_order'
      | 'step_escrow'
      | 'step_dispatch'
      | 'step_pod'
      | 'step_release'
      | 'gate_overbill'
      | 'gate_gps'
      | 'gate_duplicate'
  ) => {
    setPresentationMode(true);
    setActivePresentationStep(action);
    setActiveContractorPage(null);
    setActiveSupplierStorePage(null);
    setMarketplaceOpen(false);
    setHireContractorOpen(false);

    const ts = stampNow();
    const nowIso = new Date(ts).toISOString();
    const proj = activeProj || demoProjects[0];
    const ownerAcct =
      effectiveProfiles.find((p) => normalizeRole(p.role) === 'OWNER') || DEMO_PROFILES[0];
    const contractorAcct =
      effectiveProfiles.find((p) => normalizeRole(p.role) === 'CONTRACTOR') ||
      DEMO_PROFILES[1];
    const supplierAcct =
      effectiveProfiles.find((p) => normalizeRole(p.role) === 'SUPPLIER') ||
      DEMO_PROFILES[3];

    if (action === 'step_order') {
      switchActorRole(contractorAcct);
      const code = generateOrderCode();
      const newOrd: SyncableOrder = {
        id: `demo-ord-${generateOrderCode()}`,
        order_code: code,
        project_id: proj.id,
        project_name: proj.name_en,
        contractor_id: contractorAcct.id,
        contractor_name: contractorAcct.business_name,
        supplier_id: supplierAcct.id,
        supplier_name: supplierAcct.business_name,
        material_name_en: 'Maple Leaf OPC Cement (50kg)',
        unit_en: 'Bags',
        ordered_qty: 200,
        unit_price: 1380,
        total_cost: 276000,
        status: 'PENDING_APPROVAL',
        created_at: nowIso,
        updatedAt: ts,
      };
      insertOrderRecord(newOrd, 'CONTRACTOR');
      setActiveTab('project');
      showBanner(
        'success',
        `Step 1/5 • Switched to Contractor (${contractorAcct.full_name})`,
        `Submitted ${code} (200 Bags Cement) at locked BOQ rate PKR 1,380.`
      );
    } else if (action === 'step_escrow') {
      switchActorRole(ownerAcct);
      const target =
        effectiveOrders.find((o) => o.status === 'PENDING_APPROVAL') || effectiveOrders[0];
      if (!target) {
        const code = generateOrderCode();
        const seeded: SyncableOrder = {
          id: `demo-ord-${generateOrderCode()}`,
          order_code: code,
          project_id: proj.id,
          project_name: proj.name_en,
          contractor_id: contractorAcct.id,
          contractor_name: contractorAcct.business_name,
          supplier_id: supplierAcct.id,
          supplier_name: supplierAcct.business_name,
          material_name_en: 'Maple Leaf OPC Cement (50kg)',
          unit_en: 'Bags',
          ordered_qty: 200,
          unit_price: 1380,
          total_cost: 276000,
          status: 'IN_ESCROW',
          created_at: nowIso,
          updatedAt: ts,
        };
        insertOrderRecord(seeded, 'OWNER');
        setActiveTab('project');
        showBanner(
          'success',
          `Step 2/5 • Switched to Owner (${ownerAcct.full_name})`,
          `Locked PKR 276,000 in Escrow Vault for ${code}.`
        );
        return;
      }
      applyOrderPatch(
        target.id,
        { status: 'IN_ESCROW', updatedAt: ts },
        { status: 'IN_ESCROW', updatedBy: 'OWNER' }
      );
      setActiveTab('project');
      showBanner(
        'success',
        `Step 2/5 • Switched to Owner (${ownerAcct.full_name})`,
        `Approved ${target.order_code} & ring-fenced ${formatPKR(target.total_cost)} in Vault.`
      );
    } else if (action === 'step_dispatch') {
      switchActorRole(supplierAcct);
      const target =
        effectiveOrders.find((o) => ['IN_ESCROW', 'PENDING_APPROVAL'].includes(o.status)) ||
        effectiveOrders[0];
      const wb = generateOrderCode().replace('KRM-', 'WB-');
      if (!target) {
        const code = generateOrderCode();
        const seeded: SyncableOrder = {
          id: `demo-ord-${generateOrderCode()}`,
          order_code: code,
          project_id: proj.id,
          project_name: proj.name_en,
          contractor_id: contractorAcct.id,
          contractor_name: contractorAcct.business_name,
          supplier_id: supplierAcct.id,
          supplier_name: supplierAcct.business_name,
          material_name_en: 'Maple Leaf OPC Cement (50kg)',
          unit_en: 'Bags',
          ordered_qty: 200,
          unit_price: 1380,
          total_cost: 276000,
          status: 'DISPATCHED',
          waybill_code: wb,
          waybillNo: wb,
          dispatched_at: nowIso,
          created_at: nowIso,
          updatedAt: ts,
        };
        insertOrderRecord(seeded, 'SUPPLIER');
        setActiveTab('project');
        showBanner(
          'success',
          `Step 3/5 • Switched to Supplier (${supplierAcct.full_name})`,
          `Dispatched ${code} with Waybill ${wb}.`
        );
        return;
      }
      applyOrderPatch(
        target.id,
        {
          status: 'DISPATCHED',
          waybill_code: wb,
          waybillNo: wb,
          dispatched_at: nowIso,
          updatedAt: ts,
        },
        { status: 'DISPATCHED', waybillNo: wb, updatedBy: 'SUPPLIER' }
      );
      setActiveTab('project');
      showBanner(
        'success',
        `Step 3/5 • Switched to Supplier (${supplierAcct.full_name})`,
        `Dispatched ${target.order_code} with Waybill ${wb}.`
      );
    } else if (action === 'step_pod') {
      switchActorRole(contractorAcct);
      const target =
        effectiveOrders.find((o) =>
          ['DISPATCHED', 'IN_ESCROW', 'PENDING_APPROVAL'].includes(o.status)
        ) || effectiveOrders[0];
      if (!target) {
        const code = generateOrderCode();
        const podImg = getDemoSitePodSvg(code, 'Maple Leaf OPC Cement (50kg)');
        savePodPhotoLocally(code, code, podImg);
        const seeded: SyncableOrder = {
          id: `demo-ord-${generateOrderCode()}`,
          order_code: code,
          project_id: proj.id,
          project_name: proj.name_en,
          contractor_id: contractorAcct.id,
          contractor_name: contractorAcct.business_name,
          supplier_id: supplierAcct.id,
          supplier_name: supplierAcct.business_name,
          material_name_en: 'Maple Leaf OPC Cement (50kg)',
          unit_en: 'Bags',
          ordered_qty: 200,
          unit_price: 1380,
          total_cost: 276000,
          status: 'POD_UPLOADED',
          waybill_code: 'WB-88412',
          waybillNo: 'WB-88412',
          delivered_qty: 200,
          photo_dhash: '9c4e2a71d0f38b12',
          dHash: '9c4e2a71d0f38b12',
          podImageUrl: podImg,
          pod_distance_m: 12,
          created_at: nowIso,
          updatedAt: ts,
        };
        insertOrderRecord(seeded, 'CONTRACTOR');
        setActiveTab('project');
        showBanner(
          'success',
          `Step 4/5 • Switched to Contractor (${contractorAcct.full_name})`,
          `Captured Site PoD photo (${code}) at 12m GPS pin & dHash stamped.`
        );
        return;
      }
      const podImg = getDemoSitePodSvg(target.order_code, target.material_name_en);
      savePodPhotoLocally(target.id, target.order_code, podImg);
      applyOrderPatch(
        target.id,
        {
          status: 'POD_UPLOADED',
          delivered_qty: target.ordered_qty,
          photo_dhash: '9c4e2a71d0f38b12',
          dHash: '9c4e2a71d0f38b12',
          podImageUrl: podImg,
          pod_distance_m: 12,
          updatedAt: ts,
        },
        {
          status: 'POD_UPLOADED',
          podImageUrl: podImg,
          dHash: '9c4e2a71d0f38b12',
          updatedBy: 'CONTRACTOR',
        }
      );
      setActiveTab('project');
      showBanner(
        'success',
        `Step 4/5 • Switched to Contractor (${contractorAcct.full_name})`,
        `Uploaded GPS (12m) & dHash photo for ${target.order_code}.`
      );
    } else if (action === 'step_release') {
      switchActorRole(ownerAcct);
      const target =
        effectiveOrders.find((o) => o.status === 'POD_UPLOADED') || effectiveOrders[0];
      if (!target) {
        showBanner('alert', 'No PoD Ready', 'Tap Step 4 (PoD) first to upload site proof.');
        return;
      }
      setActiveTab('project');
      setPresentationCollapsed(true);
      if (inspectOrder && inspectOrder.id === target.id) {
        void handleVerifyAndRelease(target);
      } else {
        setShowFlagForm(false);
        setInspectOrder(target);
        showBanner(
          'success',
          `Step 5/5 • Switched to Owner (${ownerAcct.full_name})`,
          `Reviewing Contractor's site photo — tap "Verify Photo & Release" to settle.`
        );
      }
    } else if (action === 'gate_overbill') {
      switchActorRole(contractorAcct);
      const log: KiramanFraudLog = {
        id: `demo-fraud-${generateOrderCode()}`,
        project_id: proj.id,
        project_name: proj.name_en,
        actor_role: 'CONTRACTOR',
        actor_name: contractorAcct.business_name,
        violation_code: 'BOQ_RATE_OVERBILLING',
        severity: 'CRITICAL',
        summary_en:
          'Gate 1 Blocked: 200 bags cement billed at PKR 1,620 vs locked BOQ rate PKR 1,380 (+PKR 48,000 variance).',
        created_at: nowIso,
      };
      setDemoFraudLogs((prev) => [log, ...prev]);
      showBanner(
        'error',
        `Gate 1 Blocked (${contractorAcct.full_name})`,
        'PKR 48,000 BOQ overbilling stopped automatically.'
      );
    } else if (action === 'gate_gps') {
      switchActorRole(contractorAcct);
      const log: KiramanFraudLog = {
        id: `demo-fraud-${generateOrderCode()}`,
        project_id: proj.id,
        project_name: proj.name_en,
        actor_role: 'CONTRACTOR',
        actor_name: contractorAcct.business_name,
        violation_code: 'GPS_GEOFENCE_BREACH',
        severity: 'CRITICAL',
        summary_en:
          'Gate 2 Blocked: PoD photo captured 2,400m outside DHA Phase 6 site geofence.',
        created_at: nowIso,
      };
      setDemoFraudLogs((prev) => [log, ...prev]);
      showBanner(
        'error',
        `Gate 2 Blocked (${contractorAcct.full_name})`,
        'Photo uploaded 2.4km away from site pin.'
      );
    } else if (action === 'gate_duplicate') {
      switchActorRole(contractorAcct);
      const log: KiramanFraudLog = {
        id: `demo-fraud-${generateOrderCode()}`,
        project_id: proj.id,
        project_name: proj.name_en,
        actor_role: 'CONTRACTOR',
        actor_name: contractorAcct.business_name,
        violation_code: 'DUPLICATE_POD_DHASH',
        severity: 'CRITICAL',
        summary_en:
          'Gate 3 Blocked: Recycled site photo matched 64-bit dHash 8f3c9a12e4b7019d.',
        created_at: nowIso,
      };
      setDemoFraudLogs((prev) => [log, ...prev]);
      showBanner(
        'error',
        `Gate 3 Blocked (${contractorAcct.full_name})`,
        'Perceptual dHash matched a prior delivery.'
      );
    }
  };

  const handleShareReceipt = async (order: KiramanOrder) => {
    notifyFeedback('tap');
    const txnId = `TXN-${order.order_code.replace('KRM-', '')}-8492`;
    const text = [
      `KIRAMAN ESCROW DIGITAL RECEIPT`,
      `Status: ${order.status === 'PAID' ? 'SETTLED & PAID' : order.status}`,
      `Amount: ${formatPKR(order.settled_amount ?? order.total_cost)}`,
      `Transaction ID: ${txnId}`,
      `Order Code: ${order.order_code}`,
      `Project: ${order.project_name || activeProj?.name_en || 'Kiraman Site'}`,
      `Material: ${order.ordered_qty} ${order.unit_en} ${order.material_name_en}`,
      `From: Project Escrow Vault`,
      `To: ${order.supplier_name || 'Verified Supplier'}`,
      `Contractor: ${order.contractor_name || 'Assigned Contractor'}`,
      `Security: BOQ Rate-Locked • GPS (${order.pod_distance_m ?? 12}m) • dHash Verified`,
    ].join('\n');

    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({
          title: `Kiraman Receipt — ${order.order_code}`,
          text,
        });
        return;
      } catch {
        // Fallback to clipboard
      }
    }

    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      await navigator.clipboard.writeText(text);
      setShareCopied(true);
      setTimeout(() => setShareCopied(false), 2500);
      showBanner('success', 'Receipt Copied', 'Ready to paste & share on WhatsApp.');
    }
  };

  if (!currentUser && !presentationMode) {
    const filteredLoginProfiles = effectiveProfiles.filter((p) => {
      const roleMatch =
        loginRoleFilter === 'ALL' || normalizeRole(p.role) === loginRoleFilter;
      const q = loginSearch.trim().toLowerCase();
      const textMatch =
        !q ||
        p.full_name.toLowerCase().includes(q) ||
        p.business_name.toLowerCase().includes(q) ||
        (p.phone || '').toLowerCase().includes(q) ||
        (p.city || '').toLowerCase().includes(q);
      return roleMatch && textMatch;
    });

    return (
      <div className="min-h-dvh w-full max-w-md mx-auto flex flex-col justify-between px-5 pt-[max(1.25rem,env(safe-area-inset-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))] bg-[#F5F5F7] text-[#0A0A0A]">
        <div>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl krm-icon-tile flex items-center justify-center text-white font-black text-xl">
                K
              </div>
              <div>
                <h1 className="text-base font-black tracking-tight text-[#0A0A0A]">
                  Kiraman
                </h1>
                <p className="text-xs text-[#3F3F46] font-semibold">
                  Construction Escrow OS
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  notifyFeedback('success');
                  const demoOwner =
                    demoProfiles.find((p) => normalizeRole(p.role) === 'OWNER') ||
                    demoProfiles[0] ||
                    null;
                  setPresentationActor(demoOwner);
                  setPresentationMode(true);
                  setPresentationCollapsed(false);
                }}
                className={`px-3.5 py-2 rounded-full text-xs font-extrabold border flex items-center gap-1 ${PAPER_CARD} text-[#0A0A0A] ${APPLE_BTN}`}
              >
                <Sparkles className="w-3.5 h-3.5 text-[#22C55E]" />
                <span>Presentation</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  notifyFeedback('tap');
                  toggleLang();
                }}
                className={`px-3.5 py-2 rounded-full text-xs font-extrabold ${PAPER_CARD} text-[#0A0A0A] ${APPLE_BTN}`}
              >
                {lang === 'en' ? 'اردو' : 'EN'}
              </button>
            </div>
          </div>

          <div className="mt-7">
            <h2 className="text-3xl font-black tracking-tight text-[#0A0A0A]">
              {authTab === 'login' ? 'Sign In' : 'Create Account'}
            </h2>
            <p className="mt-1.5 text-[13px] text-[#3F3F46]">
              {authTab === 'login'
                ? 'Choose your Owner, Contractor, or Supplier account — or tap Presentation above.'
                : 'Register a new stakeholder profile onto the Kiraman ledger.'}
            </p>
          </div>

          <div className={`mt-5 p-1 rounded-2xl ${SMOKED_WELL} grid grid-cols-2 gap-1`}>
            {[
              { id: 'login' as const, label: 'Sign In' },
              { id: 'signup' as const, label: 'Sign Up' },
            ].map((tab) => {
              const active = authTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    notifyFeedback('tap');
                    setAuthTab(tab.id);
                  }}
                  className={`py-2.5 rounded-xl text-xs font-extrabold ${
                    active
                      ? 'bg-[#0A0A0A] text-white shadow-sm'
                      : 'text-[#3F3F46] hover:text-[#0A0A0A]'
                  } ${APPLE_BTN}`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {authTab === 'login' && lastUser && (
            <button
              type="button"
              onClick={() => {
                notifyFeedback('success');
                selectProfile(lastUser.id);
              }}
              className={`mt-4 w-full flex items-center justify-between px-4 py-3.5 rounded-2xl bg-[#0A0A0A] text-white font-extrabold text-[13px] shadow-md ${APPLE_BTN}`}
            >
              <span>
                Continue as {lastUser.full_name} ({lastUser.role})
              </span>
              <ArrowUpRight className="w-4 h-4" />
            </button>
          )}

          {authTab === 'login' && (
            <div className="mt-4 space-y-3">
              <div className="relative">
                <Search className="w-4 h-4 text-[#52525B] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search name, company, or phone..."
                  value={loginSearch}
                  onChange={(e) => setLoginSearch(e.target.value)}
                  className={`w-full pl-10 pr-3.5 py-3 rounded-xl ${PAPER_CARD} text-[13px] text-[#0A0A0A] placeholder-[#71717A] focus:outline-none focus:border-[#0A0A0A]`}
                />
              </div>

              <div className="flex gap-2 overflow-x-auto pb-0.5">
                {['ALL', 'OWNER', 'CONTRACTOR', 'SUPPLIER'].map((role) => {
                  const active = loginRoleFilter === role;
                  return (
                    <button
                      key={role}
                      type="button"
                      onClick={() => {
                        notifyFeedback('tap');
                        setLoginRoleFilter(role);
                      }}
                      className={`px-3.5 py-1.5 rounded-full text-xs font-extrabold shrink-0 ${
                        active
                          ? 'bg-[#0A0A0A] text-white'
                          : `${PAPER_CARD} text-[#3F3F46]`
                      } ${APPLE_BTN}`}
                    >
                      {role === 'ALL' ? 'All Roles' : role}
                    </button>
                  );
                })}
              </div>

              <div className="space-y-2.5 max-h-[45dvh] overflow-y-auto pr-0.5">
                {loading && profiles.length === 0 ? (
                  <p className="text-xs text-[#52525B] py-6 text-center">
                    Loading stakeholder accounts...
                  </p>
                ) : (
                  filteredLoginProfiles.map((prof) => {
                    const role = normalizeRole(prof.role);
                    const RoleIcon =
                      role === 'OWNER'
                        ? Building2
                        : role === 'CONTRACTOR'
                        ? HardHat
                        : Truck;
                    const iconColor =
                      role === 'OWNER'
                        ? 'text-[#22C55E]'
                        : role === 'CONTRACTOR'
                        ? 'text-[#3B82F6]'
                        : 'text-[#F59E0B]';
                    return (
                      <button
                        key={prof.id}
                        type="button"
                        onClick={() => {
                          notifyFeedback('success');
                          selectProfile(prof.id);
                        }}
                        className={`w-full text-left p-4 rounded-2xl ${PAPER_CARD} hover:border-[#0A0A0A] flex items-center justify-between gap-3 ${APPLE_BTN}`}
                      >
                        <div className="flex items-center gap-3.5 min-w-0">
                          <div className="w-11 h-11 rounded-2xl krm-icon-tile flex items-center justify-center shrink-0">
                            <RoleIcon className={`w-5 h-5 ${iconColor}`} />
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <p className="text-[15px] font-extrabold text-[#0A0A0A] truncate">
                                {prof.full_name}
                              </p>
                              <span className={`px-2 py-0.5 rounded-md text-[10px] font-extrabold ${SMOKED_WELL} text-[#0A0A0A]`}>
                                {role}
                              </span>
                            </div>
                            <p className="text-[13px] text-[#3F3F46] truncate mt-0.5">
                              {prof.business_name} • {prof.city || 'Lahore'}
                            </p>
                          </div>
                        </div>
                        <ArrowUpRight className="w-4 h-4 text-[#3F3F46] shrink-0" />
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          )}

          {authTab === 'signup' && (
            <form onSubmit={handleSignUpAccount} className="mt-4 space-y-3">
              <div>
                <label className="block text-xs font-extrabold text-[#3F3F46] mb-1.5">
                  Select Your Role
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {(['OWNER', 'CONTRACTOR', 'SUPPLIER'] as const).map((r) => {
                    const active = signUpRole === r;
                    return (
                      <button
                        key={r}
                        type="button"
                        onClick={() => {
                          notifyFeedback('tap');
                          setSignUpRole(r);
                        }}
                        className={`py-2.5 rounded-xl text-xs font-extrabold border ${
                          active
                            ? 'bg-[#0A0A0A] text-white border-[#0A0A0A]'
                            : `${PAPER_CARD} text-[#3F3F46]`
                        } ${APPLE_BTN}`}
                      >
                        {r}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-extrabold text-[#3F3F46] mb-1">
                    Full Name
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Saad Khan"
                    value={signUpName}
                    onChange={(e) => setSignUpName(e.target.value)}
                    className={`w-full px-3 py-2.5 rounded-xl ${PAPER_CARD} text-[13px] text-[#0A0A0A]`}
                  />
                </div>
                <div>
                  <label className="block text-xs font-extrabold text-[#3F3F46] mb-1">
                    Phone / WhatsApp
                  </label>
                  <input
                    type="tel"
                    required
                    placeholder="+92 300 1234567"
                    value={signUpPhone}
                    onChange={(e) => setSignUpPhone(e.target.value)}
                    className={`w-full px-3 py-2.5 rounded-xl ${PAPER_CARD} text-[13px] text-[#0A0A0A]`}
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-extrabold text-[#3F3F46] mb-1">
                  {signUpRole === 'OWNER'
                    ? 'Project / Estate Name'
                    : signUpRole === 'CONTRACTOR'
                    ? 'Construction Firm Name'
                    : 'Depot / Storefront Name'}
                </label>
                <input
                  type="text"
                  required
                  placeholder={
                    signUpRole === 'SUPPLIER'
                      ? 'e.g. Chenab Steel & Cement Depot'
                      : 'e.g. Niazi Developers'
                  }
                  value={signUpBusiness}
                  onChange={(e) => setSignUpBusiness(e.target.value)}
                  className={`w-full px-3 py-2.5 rounded-xl ${PAPER_CARD} text-[13px] text-[#0A0A0A]`}
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-extrabold text-[#3F3F46] mb-1">
                    City
                  </label>
                  <input
                    type="text"
                    required
                    value={signUpCity}
                    onChange={(e) => setSignUpCity(e.target.value)}
                    className={`w-full px-3 py-2.5 rounded-xl ${PAPER_CARD} text-[13px] text-[#0A0A0A]`}
                  />
                </div>
                <div>
                  <label className="block text-xs font-extrabold text-[#3F3F46] mb-1">
                    Area / Sector
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. DHA Phase 6"
                    value={signUpArea}
                    onChange={(e) => setSignUpArea(e.target.value)}
                    className={`w-full px-3 py-2.5 rounded-xl ${PAPER_CARD} text-[13px] text-[#0A0A0A]`}
                  />
                </div>
              </div>

              {signUpRole === 'CONTRACTOR' && (
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-xs font-extrabold text-[#3F3F46] mb-1">
                      Specialty
                    </label>
                    <input
                      type="text"
                      placeholder="Grey Structure & MEP"
                      value={signUpSpecialty}
                      onChange={(e) => setSignUpSpecialty(e.target.value)}
                      className={`w-full px-3 py-2.5 rounded-xl ${PAPER_CARD} text-[13px] text-[#0A0A0A]`}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-extrabold text-[#3F3F46] mb-1">
                      PEC Category
                    </label>
                    <select
                      value={signUpPec}
                      onChange={(e) => setSignUpPec(e.target.value)}
                      className={`w-full px-3 py-2.5 rounded-xl ${PAPER_CARD} text-[13px] text-[#0A0A0A]`}
                    >
                      <option value="PEC C-3">PEC C-3</option>
                      <option value="PEC C-4">PEC C-4</option>
                      <option value="PEC C-5">PEC C-5</option>
                      <option value="PEC C-6">PEC C-6</option>
                    </select>
                  </div>
                </div>
              )}

              <button
                type="submit"
                disabled={busy}
                className={`w-full py-3.5 rounded-2xl bg-[#0A0A0A] text-white font-extrabold text-[13px] shadow-md ${APPLE_BTN}`}
              >
                {busy ? 'Creating Account...' : 'Create Account & Enter Workspace'}
              </button>
            </form>
          )}
        </div>

        <p className="mt-5 text-center text-xs text-[#52525B]">
          Safari → Share → Add to Home Screen for full-screen iOS app mode.
        </p>
      </div>
    );
  }

  if (activeContractorPage) {
    const c = activeContractorPage;
    const isAssigned = activeProj?.assigned_contractor_id === c.id;
    const completedDeliveries = effectiveOrders.filter(
      (o) => o.contractor_id === c.id && o.status === 'PAID'
    ).length;

    return (
      <div className="min-h-dvh w-full max-w-md mx-auto bg-[#F5F5F7] text-[#0A0A0A] flex flex-col">
        <header
          className={`sticky top-0 z-30 ${GLASS_CHROME} border-b px-4 pt-[max(0.85rem,env(safe-area-inset-top))] pb-3 flex items-center justify-between gap-2`}
        >
          <button
            type="button"
            onClick={() => {
              notifyFeedback('tap');
              setActiveContractorPage(null);
            }}
            className={`px-3 py-2 rounded-xl ${SMOKED_WELL} text-[#0A0A0A] text-xs font-extrabold flex items-center gap-1.5 ${APPLE_BTN}`}
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back</span>
          </button>
          <span className="text-xs font-black uppercase tracking-wider text-[#3F3F46]">
            Contractor Portfolio
          </span>
          <span className="px-2.5 py-1 rounded-md text-[11px] font-extrabold bg-[#0A0A0A] text-white">
            {c.pec_category || 'PEC C-4'}
          </span>
        </header>

        <main className="flex-1 px-4 pt-4 pb-28 space-y-5">
          <div className={`rounded-3xl overflow-hidden ${PAPER_CARD}`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={getContractorCoverSvg(c)}
              alt={c.business_name}
              className="w-full h-36 object-cover"
            />
            <div className="p-4 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="w-13 h-13 rounded-2xl krm-icon-tile flex items-center justify-center shrink-0">
                    <HardHat className="w-6 h-6 text-[#3B82F6]" />
                  </div>
                  <div className="min-w-0">
                    <h1 className="text-lg font-black text-[#0A0A0A] leading-tight">
                      {c.business_name}
                    </h1>
                    <p className="text-[13px] text-[#3F3F46] font-semibold mt-0.5">
                      {c.full_name} • {c.area || 'Lahore'}, {c.city || 'Lahore'}
                    </p>
                  </div>
                </div>
                <div className="px-2.5 py-1.5 rounded-xl bg-[#0A0A0A] text-white text-xs font-black flex items-center gap-1 shrink-0">
                  <Star className="w-3.5 h-3.5 fill-white" />
                  <span>{c.rating || 4.9}</span>
                </div>
              </div>

              <p className="text-[13px] text-[#27272A] leading-relaxed">
                {c.specialty_en ||
                  'Turnkey Residential & Commercial Grey Structure with 100% BOQ Rate-Lock and GPS Proof-of-Delivery compliance.'}
              </p>

              <div className="grid grid-cols-3 gap-2 pt-1">
                <div className={`p-3 rounded-2xl ${SMOKED_WELL}`}>
                  <span className="text-[11px] text-[#52525B] block">Experience</span>
                  <span className="text-sm font-black text-[#0A0A0A]">
                    {c.experience_years || 9}+ Years
                  </span>
                </div>
                <div className={`p-3 rounded-2xl ${SMOKED_WELL}`}>
                  <span className="text-[11px] text-[#52525B] block">Completed</span>
                  <span className="text-sm font-black text-[#0A0A0A]">
                    {14 + completedDeliveries} Sites
                  </span>
                </div>
                <div className={`p-3 rounded-2xl ${SMOKED_WELL}`}>
                  <span className="text-[11px] text-[#52525B] block">BOQ Audit</span>
                  <span className="text-sm font-black text-[#16A34A]">100% Pass</span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <a
                  href={`tel:${c.phone || '+923214490122'}`}
                  className={`py-3 px-3 rounded-2xl ${SMOKED_WELL} text-[#0A0A0A] text-[13px] font-extrabold flex items-center justify-center gap-2 ${APPLE_BTN}`}
                >
                  <Phone className="w-4 h-4" />
                  <span>Call Engineer</span>
                </a>
                <a
                  href={cleanWhatsAppUrl(
                    c.phone,
                    `Assalam-o-Alaikum ${c.full_name} (${c.business_name}), I viewed your portfolio on Kiraman Escrow OS and want to discuss my site.`
                  )}
                  target="_blank"
                  rel="noreferrer"
                  className={`py-3 px-3 rounded-2xl bg-[#16A34A] text-white text-[13px] font-extrabold flex items-center justify-center gap-2 ${APPLE_BTN}`}
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>WhatsApp</span>
                </a>
              </div>
            </div>
          </div>

          <div className="space-y-3">
            <h2 className="text-base font-black text-[#0A0A0A]">
              Past Completed Projects & Site Audits
            </h2>
            {[
              {
                title: '1 Kanal Contemporary Villa — DHA Phase 6',
                badge: 'PKR 14.5M Escrow • Completed in 7 Months',
                note: 'Zero BOQ variance • 28 GPS-verified material deliveries',
              },
              {
                title: '10 Marla Corner Residence — Bahria Town',
                badge: 'PKR 9.2M Escrow • Completed in 5.5 Months',
                note: 'RCC frame & MEP finishing • 4.9★ Owner rating',
              },
            ].map((projItem) => (
              <div
                key={projItem.title}
                className={`rounded-3xl overflow-hidden ${PAPER_CARD}`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={getPortfolioSiteSvg(projItem.title, projItem.badge)}
                  alt={projItem.title}
                  className="w-full h-36 object-cover"
                />
                <div className="p-4">
                  <p className="text-[15px] font-extrabold text-[#0A0A0A]">
                    {projItem.title}
                  </p>
                  <p className="text-[13px] text-[#3F3F46] mt-1">{projItem.note}</p>
                </div>
              </div>
            ))}
          </div>
        </main>

        {isOwner && (
          <div
            className={`fixed bottom-0 inset-x-0 z-40 max-w-md mx-auto ${GLASS_CHROME} border-t p-4 pb-[max(1rem,env(safe-area-inset-bottom))]`}
          >
            <button
              type="button"
              disabled={busy}
              onClick={() => handleHireContractor(c)}
              className={`w-full py-3.5 rounded-2xl text-[13px] font-extrabold ${
                isAssigned
                  ? 'bg-[#16A34A] text-white'
                  : 'bg-[#0A0A0A] text-white'
              } ${APPLE_BTN}`}
            >
              {isAssigned
                ? `Assigned to ${activeProj?.name_en || 'Active Site'} ✓`
                : `Hire & Assign ${c.business_name} to Active Site`}
            </button>
          </div>
        )}
      </div>
    );
  }

  if (activeSupplierStorePage) {
    const sup = activeSupplierStorePage;
    const storeListings = effectiveListings.filter(
      (l) => l.supplier_id === sup.id
    );

    return (
      <div className="min-h-dvh w-full max-w-md mx-auto bg-[#F5F5F7] text-[#0A0A0A] flex flex-col">
        <header
          className={`sticky top-0 z-30 ${GLASS_CHROME} border-b px-4 pt-[max(0.85rem,env(safe-area-inset-top))] pb-3 flex items-center justify-between gap-2`}
        >
          <button
            type="button"
            onClick={() => {
              notifyFeedback('tap');
              setActiveSupplierStorePage(null);
            }}
            className={`px-3 py-2 rounded-xl ${SMOKED_WELL} text-[#0A0A0A] text-xs font-extrabold flex items-center gap-1.5 ${APPLE_BTN}`}
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back</span>
          </button>
          <span className="text-xs font-black uppercase tracking-wider text-[#3F3F46]">
            Verified Supplier Storefront
          </span>
          <span className="px-2.5 py-1 rounded-md text-[11px] font-extrabold bg-[#0A0A0A] text-white">
            BOQ LOCKED
          </span>
        </header>

        <main className="flex-1 px-4 pt-4 pb-12 space-y-5">
          <div className={`rounded-3xl overflow-hidden ${PAPER_CARD}`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={getDepotBannerSvg(sup)}
              alt={sup.business_name}
              className="w-full h-36 object-cover"
            />
            <div className="p-4 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="w-13 h-13 rounded-2xl krm-icon-tile flex items-center justify-center shrink-0">
                    <Store className="w-6 h-6 text-[#F59E0B]" />
                  </div>
                  <div className="min-w-0">
                    <h1 className="text-lg font-black text-[#0A0A0A] leading-tight">
                      {sup.business_name}
                    </h1>
                    <p className="text-[13px] text-[#3F3F46] font-semibold mt-0.5">
                      Proprietor: {sup.full_name} • {sup.area || 'Main Depot'}
                    </p>
                  </div>
                </div>
                <div className="px-2.5 py-1.5 rounded-xl bg-[#0A0A0A] text-white text-xs font-black flex items-center gap-1 shrink-0">
                  <Star className="w-3.5 h-3.5 fill-white" />
                  <span>{sup.rating || 4.9}</span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <a
                  href={`tel:${sup.phone || '+923008421904'}`}
                  className={`py-3 px-3 rounded-2xl ${SMOKED_WELL} text-[#0A0A0A] text-[13px] font-extrabold flex items-center justify-center gap-2 ${APPLE_BTN}`}
                >
                  <Phone className="w-4 h-4" />
                  <span>Call Depot</span>
                </a>
                <a
                  href={cleanWhatsAppUrl(
                    sup.phone,
                    `Assalam-o-Alaikum ${sup.business_name}, viewing your storefront on Kiraman Escrow OS.`
                  )}
                  target="_blank"
                  rel="noreferrer"
                  className={`py-3 px-3 rounded-2xl bg-[#16A34A] text-white text-[13px] font-extrabold flex items-center justify-center gap-2 ${APPLE_BTN}`}
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>WhatsApp</span>
                </a>
              </div>
            </div>
          </div>

          <div className="space-y-3">
            <h2 className="text-base font-black text-[#0A0A0A]">
              Storefront Catalog ({storeListings.length} Materials)
            </h2>
            {storeListings.map((item) => (
              <div
                key={item.id}
                className={`rounded-3xl overflow-hidden ${PAPER_CARD}`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={getMaterialVisualSvg(item.category, item.name_en)}
                  alt={item.name_en}
                  className="w-full h-36 object-cover"
                />
                <div className="p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="text-xs font-extrabold text-[#16A34A]">
                        In Stock: {item.stock_qty} {item.unit_en} • Dispatch in{' '}
                        {item.delivery_hours || 4}h
                      </span>
                      <h3 className="text-base font-black text-[#0A0A0A] mt-0.5">
                        {item.name_en}
                      </h3>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-lg font-black text-[#0A0A0A] tabular-nums">
                        {formatPKR(item.locked_rate)}
                      </p>
                      <p className="text-xs text-[#52525B]">per {item.unit_en}</p>
                    </div>
                  </div>
                  {!isSupplier && (
                    <button
                      type="button"
                      onClick={() => {
                        notifyFeedback('tap');
                        setSelectedListing(item);
                        setOrderQty('50');
                        setProposedRate(String(item.locked_rate));
                        setMarketplaceOpen(true);
                      }}
                      className={`w-full py-3 rounded-2xl bg-[#0A0A0A] text-white text-[13px] font-extrabold ${APPLE_BTN}`}
                    >
                      Order from Storefront via Escrow
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </main>
      </div>
    );
  }

  if (!safeUser) return null;

  const budgetTotal = Number(activeProj?.total_budget || 0);
  const escrowBal = Number(activeProj?.escrow_balance || 0);
  const disbursedBal = Number(activeProj?.disbursed_amount || 0);
  const spentPct =
    budgetTotal > 0 ? Math.min(100, Math.round((disbursedBal / budgetTotal) * 100)) : 0;

  const uq = globalSearchQuery.trim().toLowerCase();
  const matchedContractors = contractorsList.filter(
    (c) =>
      !uq ||
      c.full_name.toLowerCase().includes(uq) ||
      c.business_name.toLowerCase().includes(uq) ||
      (c.specialty_en || '').toLowerCase().includes(uq) ||
      (c.city || '').toLowerCase().includes(uq)
  );
  const matchedSuppliers = suppliersList.filter(
    (s) =>
      !uq ||
      s.full_name.toLowerCase().includes(uq) ||
      s.business_name.toLowerCase().includes(uq) ||
      (s.area || '').toLowerCase().includes(uq) ||
      (s.city || '').toLowerCase().includes(uq)
  );
  const matchedMaterials = effectiveListings.filter(
    (m) =>
      !uq ||
      m.name_en.toLowerCase().includes(uq) ||
      m.category.toLowerCase().includes(uq) ||
      m.supplier_name.toLowerCase().includes(uq)
  );
  const matchedTransactions = effectiveOrders.filter(
    (o) =>
      !uq ||
      o.order_code.toLowerCase().includes(uq) ||
      o.material_name_en.toLowerCase().includes(uq) ||
      (o.supplier_name || '').toLowerCase().includes(uq) ||
      (o.contractor_name || '').toLowerCase().includes(uq) ||
      o.status.toLowerCase().includes(uq)
  );

  return (
    <div className="min-h-dvh w-full max-w-md mx-auto bg-[#F5F5F7] text-[#0A0A0A] flex flex-col relative">
      <input
        ref={podInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={handlePodPhotoSelected}
        className="hidden"
      />

      <header
        className={`sticky top-0 z-30 ${GLASS_CHROME} border-b px-4 pt-[max(0.75rem,env(safe-area-inset-top))] pb-2.5`}
      >
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => {
              notifyFeedback('tap');
              setSidebarSection('menu');
              setSidebarOpen(true);
            }}
            className={`flex items-center gap-2.5 min-w-0 text-left ${APPLE_BTN}`}
          >
            <div className="w-10 h-10 rounded-xl krm-icon-tile flex items-center justify-center text-white font-black text-base shrink-0">
              K
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <p className="text-[13px] font-black text-[#0A0A0A] truncate">
                  {safeUser.full_name}
                </p>
                <span className="px-2 py-0.5 rounded-md text-[10px] font-extrabold bg-[#0A0A0A] text-white">
                  {userRole}
                </span>
              </div>
              <p className="text-xs text-[#3F3F46] truncate">
                {safeUser.business_name}
              </p>
            </div>
          </button>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                notifyFeedback('tap');
                if (syncError) {
                  void pullNow();
                } else {
                  setLiveSyncOn((prev) => !prev);
                }
              }}
              title={
                syncError
                  ? `Sync issue: ${syncError}. Tap to retry.`
                  : isSyncing
                  ? 'Syncing live updates...'
                  : liveSyncOn
                  ? `Live sync active${lastSyncedAt ? ` (${new Date(lastSyncedAt).toLocaleTimeString()})` : ''}`
                  : 'Live sync paused'
              }
              className={`px-2.5 py-2 rounded-xl text-[11px] font-extrabold flex items-center gap-1 border ${
                syncError
                  ? 'bg-[#EF4444]/10 text-[#DC2626] border-[#EF4444]/30'
                  : liveSyncOn
                  ? `${PAPER_CARD} text-[#16A34A]`
                  : `${SMOKED_WELL} text-[#52525B]`
              } ${APPLE_BTN}`}
            >
              <span
                className={`w-2 h-2 rounded-full ${
                  syncError
                    ? 'bg-[#DC2626]'
                    : isSyncing
                    ? 'bg-[#F59E0B] animate-pulse'
                    : liveSyncOn
                    ? 'bg-[#22C55E]'
                    : 'bg-[#71717A]'
                }`}
              />
              <span>{syncError ? 'Retry' : liveSyncOn ? 'Live' : 'Paused'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                notifyFeedback('tap');
                if (!presentationMode) {
                  const demoStart =
                    demoProfiles.find((p) => normalizeRole(p.role) === 'OWNER') ||
                    demoProfiles[0] ||
                    null;
                  setPresentationActor(demoStart);
                  setPresentationMode(true);
                  setPresentationCollapsed(false);
                } else {
                  setPresentationCollapsed((prev) => !prev);
                }
              }}
              className={`px-3 py-2 rounded-xl text-xs font-extrabold flex items-center gap-1 border shrink-0 ${
                presentationMode
                  ? 'bg-[#0A0A0A] text-white border-[#0A0A0A]'
                  : `${PAPER_CARD} text-[#0A0A0A]`
              } ${APPLE_BTN}`}
            >
              <Sparkles className="w-3.5 h-3.5 text-[#22C55E]" />
              <span>Demo</span>
              {presentationMode &&
                (presentationCollapsed ? (
                  <ChevronDown className="w-3.5 h-3.5" />
                ) : (
                  <ChevronUp className="w-3.5 h-3.5" />
                ))}
            </button>
          </div>
        </div>

        {presentationMode && !presentationCollapsed && (
          <div className={`mt-2.5 p-3 rounded-2xl ${PAPER_CARD} space-y-2.5 animate-krm-sheet`}>
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-black uppercase tracking-wider text-[#0A0A0A]">
                Auto Role-Switching Walkthrough
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    notifyFeedback('tap');
                    setPresentationMode(false);
                    setPresentationActor(null);
                    setPresentationCollapsed(false);
                    setActivePresentationStep('');
                  }}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-extrabold bg-[#EF4444]/10 text-[#DC2626] ${APPLE_BTN}`}
                >
                  Exit
                </button>
                <button
                  type="button"
                  onClick={() => {
                    notifyFeedback('tap');
                    setPresentationCollapsed(true);
                  }}
                  className={`p-1 rounded-lg ${SMOKED_WELL} text-[#0A0A0A] ${APPLE_BTN}`}
                >
                  <ChevronUp className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-5 gap-1">
              {[
                { id: 'step_order' as const, label: '1. Order', sub: 'Builder' },
                { id: 'step_escrow' as const, label: '2. Escrow', sub: 'Owner' },
                { id: 'step_dispatch' as const, label: '3. Ship', sub: 'Depot' },
                { id: 'step_pod' as const, label: '4. PoD', sub: 'Builder' },
                { id: 'step_release' as const, label: '5. Paid', sub: 'Owner' },
              ].map((s) => {
                const active = activePresentationStep === s.id;
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => handleRunPresentationAction(s.id)}
                    className={`py-1.5 px-1 rounded-xl text-center border ${
                      active
                        ? 'bg-[#0A0A0A] text-white border-[#0A0A0A]'
                        : `${SMOKED_WELL} text-[#0A0A0A]`
                    } ${APPLE_BTN}`}
                  >
                    <span className="block text-[10px] font-black leading-tight">
                      {s.label}
                    </span>
                    <span
                      className={`block text-[9px] font-semibold mt-0.5 ${
                        active ? 'text-[#22C55E]' : 'text-[#52525B]'
                      }`}
                    >
                      {s.sub}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-3 gap-1.5">
              {[
                { id: 'gate_overbill' as const, label: 'Gate 1: BOQ' },
                { id: 'gate_gps' as const, label: 'Gate 2: GPS' },
                { id: 'gate_duplicate' as const, label: 'Gate 3: dHash' },
              ].map((g) => {
                const active = activePresentationStep === g.id;
                return (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => handleRunPresentationAction(g.id)}
                    className={`py-1.5 px-2 rounded-xl text-[11px] font-extrabold text-center border ${
                      active
                        ? 'bg-[#DC2626] text-white border-[#DC2626]'
                        : `${SMOKED_WELL} text-[#3F3F46]`
                    } ${APPLE_BTN}`}
                  >
                    {g.label}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </header>

      {banner && (
        <div className="px-4 pt-3">
          <div
            className={`p-3.5 rounded-2xl border-2 flex items-start justify-between gap-2.5 bg-white shadow-sm ${
              banner.type === 'success'
                ? 'border-[#22C55E]'
                : 'border-[#EF4444] animate-krm-shake'
            }`}
          >
            <div className="flex items-start gap-2.5 min-w-0">
              {banner.type === 'success' ? (
                <CheckCircle2 className="w-5 h-5 text-[#16A34A] shrink-0 mt-0.5" />
              ) : (
                <AlertTriangle className="w-5 h-5 text-[#DC2626] shrink-0 mt-0.5" />
              )}
              <div className="min-w-0">
                <p
                  className={`text-[13px] font-black ${
                    banner.type === 'success' ? 'text-[#16A34A]' : 'text-[#DC2626]'
                  }`}
                >
                  {banner.title}
                </p>
                <p className="text-xs text-[#27272A] mt-0.5 leading-snug">
                  {banner.detail}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setBanner(null)}
              className={`p-1 rounded-lg ${SMOKED_WELL} text-[#3F3F46] shrink-0 ${APPLE_BTN}`}
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      <main className="flex-1 px-4 pt-4 pb-[calc(6.75rem+env(safe-area-inset-bottom))] space-y-5">
        {activeTab === 'home' && (
          <>
            <div className="flex items-center justify-between">
              <h1 className="text-2xl font-black tracking-tight text-[#0A0A0A]">
                Home
              </h1>
              {isOwner && (
                <button
                  type="button"
                  onClick={() => {
                    notifyFeedback('tap');
                    setNewProjectOpen(true);
                  }}
                  className={`px-3.5 py-2 rounded-full bg-[#0A0A0A] text-white text-xs font-extrabold flex items-center gap-1 ${APPLE_BTN}`}
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>New Site</span>
                </button>
              )}
            </div>

            <div className={`px-4 py-3 rounded-2xl ${PAPER_CARD} flex items-center justify-between gap-3`}>
              <div className="min-w-0">
                <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#52525B]">
                  Active Site • Viewing as {userRole}
                </p>
                <p className="text-sm font-black text-[#0A0A0A] truncate mt-0.5">
                  {activeProj ? activeProj.name_en : 'No Project Selected'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  notifyFeedback('tap');
                  setActiveTab('project');
                }}
                className="text-xs font-black text-[#0A0A0A] underline shrink-0"
              >
                {isOwner ? 'Switch Site' : 'Open Queue'}
              </button>
            </div>

            {!isSupplier && (
              <div className={`p-5 rounded-3xl ${PAPER_CARD} space-y-4`}>
                <div className="flex items-start justify-between gap-3">
                  <div className="w-13 h-13 rounded-2xl krm-icon-tile flex items-center justify-center shrink-0">
                    <Store className="w-6 h-6 text-[#F59E0B]" />
                  </div>
                  <span className={`px-2.5 py-1 rounded-md text-[11px] font-extrabold ${SMOKED_WELL} text-[#0A0A0A]`}>
                    {suppliersList.length} VERIFIED DEPOTS
                  </span>
                </div>

                <div>
                  <h2 className="text-xl font-black text-[#0A0A0A]">
                    Material Marketplace
                  </h2>
                  <p className="mt-1 text-[13px] text-[#3F3F46] leading-relaxed">
                    Open supplier storefronts, compare Cement, Steel & Brick prices with visual specs, and lock BOQ rates in escrow.
                  </p>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {['OPC Cement', 'Grade-60 Rebar', 'Kiln Bricks', 'Crush Bajri'].map(
                    (tag) => (
                      <span
                        key={tag}
                        className={`px-2.5 py-1 rounded-md text-xs font-bold ${SMOKED_WELL} text-[#27272A]`}
                      >
                        {tag}
                      </span>
                    )
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => {
                    notifyFeedback('tap');
                    setPresentationCollapsed(true);
                    setMarketCategory('ALL');
                    setMarketplaceOpen(true);
                  }}
                  className={`w-full py-3.5 px-4 rounded-2xl bg-[#0A0A0A] text-white text-[13px] font-extrabold flex items-center justify-between ${APPLE_BTN}`}
                >
                  <span>Explore {effectiveListings.length} Materials & Storefronts</span>
                  <ArrowUpRight className="w-4 h-4 text-[#F59E0B]" />
                </button>
              </div>
            )}

            <div className="grid grid-cols-2 gap-3.5">
              {isOwner && (
                <button
                  type="button"
                  onClick={() => {
                    notifyFeedback('tap');
                    setPresentationCollapsed(true);
                    setHireContractorOpen(true);
                  }}
                  className={`text-left p-4 rounded-3xl ${PAPER_CARD} hover:border-[#0A0A0A] flex flex-col justify-between min-h-[176px] ${APPLE_BTN}`}
                >
                  <div className="w-11 h-11 rounded-2xl krm-icon-tile flex items-center justify-center">
                    <HardHat className="w-5 h-5 text-[#3B82F6]" />
                  </div>

                  <div className="mt-4">
                    <span className="text-[11px] font-extrabold text-[#3B82F6] uppercase tracking-wider">
                      {contractorsList.length} PEC Builders
                    </span>
                    <h3 className="text-base font-black text-[#0A0A0A] mt-0.5 leading-snug">
                      Hire Contractor
                    </h3>
                    <p className="text-xs text-[#3F3F46] mt-1 line-clamp-2">
                      View past site portfolios, ratings & call directly.
                    </p>
                  </div>
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  notifyFeedback('tap');
                  setActiveTab('project');
                }}
                className={`text-left p-4 rounded-3xl ${PAPER_CARD} hover:border-[#0A0A0A] flex flex-col justify-between min-h-[176px] ${APPLE_BTN}`}
              >
                <div className="w-11 h-11 rounded-2xl krm-icon-tile flex items-center justify-center">
                  {isOwner ? (
                    <Lock className="w-5 h-5 text-[#22C55E]" />
                  ) : (
                    <Wallet className="w-5 h-5 text-[#22C55E]" />
                  )}
                </div>

                <div className="mt-4">
                  <span className="text-[11px] font-extrabold text-[#16A34A] uppercase tracking-wider">
                    {isOwner ? 'Escrow Vault' : 'Settled Wallet'}
                  </span>
                  <h3 className="text-base font-black text-[#0A0A0A] mt-0.5 tabular-nums truncate">
                    {isOwner
                      ? formatPKR(escrowBal)
                      : formatPKR(
                          isContractor
                            ? walletStats.contractorEarnings
                            : walletStats.totalSettled
                        )}
                  </h3>
                  <p className="text-xs text-[#3F3F46] mt-1 line-clamp-2">
                    {isOwner
                      ? 'Add budget, withdraw & inspect deliveries.'
                      : 'View payouts, active orders & receipts.'}
                  </p>
                </div>
              </button>
            </div>

            {(isContractor || isSupplier) && (
              <div className={`p-4 rounded-3xl ${PAPER_CARD} space-y-3`}>
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-base font-black text-[#0A0A0A]">
                      {isContractor ? 'Contractor Payouts' : 'Supplier Settlements'}
                    </h3>
                    <p className="text-xs text-[#3F3F46]">
                      Pipeline in escrow: {formatPKR(walletStats.totalEscrowed)}
                    </p>
                  </div>
                  <span className="px-2.5 py-1 rounded-md text-[11px] font-extrabold bg-[#16A34A]/10 text-[#16A34A]">
                    {walletStats.settledOrders.length} Paid
                  </span>
                </div>

                {walletStats.settledOrders.length === 0 ? (
                  <p className={`text-xs text-[#3F3F46] ${SMOKED_WELL} p-3.5 rounded-2xl`}>
                    No completed payouts yet. Once the Owner verifies a Site PoD photo, your receipt appears here.
                  </p>
                ) : (
                  walletStats.settledOrders.slice(0, 3).map((ord) => (
                    <div
                      key={ord.id}
                      className={`p-3.5 rounded-2xl ${SMOKED_WELL} flex items-center justify-between gap-2`}
                    >
                      <div className="min-w-0">
                        <p className="text-[13px] font-extrabold text-[#0A0A0A] truncate">
                          {ord.order_code} • {ord.material_name_en}
                        </p>
                        <p className="text-xs text-[#16A34A] font-extrabold tabular-nums">
                          +{formatPKR(
                            isContractor
                              ? Math.round(Number(ord.settled_amount ?? ord.total_cost) * 0.12)
                              : ord.settled_amount ?? ord.total_cost
                          )}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          notifyFeedback('tap');
                          setReceiptOrder(ord);
                        }}
                        className={`px-3 py-2 rounded-xl bg-[#0A0A0A] text-white text-xs font-extrabold flex items-center gap-1 shrink-0 ${APPLE_BTN}`}
                      >
                        <Receipt className="w-3.5 h-3.5" />
                        <span>Receipt</span>
                      </button>
                    </div>
                  ))
                )}
              </div>
            )}
          </>
        )}

        {activeTab === 'project' && (
          <>
            <h1 className="text-2xl font-black tracking-tight text-[#0A0A0A]">
              {isContractor
                ? 'Site Operations'
                : isSupplier
                ? 'Depot Dispatch'
                : 'Project'}
            </h1>

            {!activeProj ? (
              <div className={`p-6 rounded-3xl ${PAPER_CARD} text-center space-y-3`}>
                <p className="text-base font-black text-[#0A0A0A]">No Active Project</p>
                <p className="text-[13px] text-[#3F3F46]">
                  {isOwner
                    ? 'Create a project site and fund its escrow vault to begin.'
                    : 'Waiting for Project Owner to initialize an active site.'}
                </p>
                {isOwner && (
                  <button
                    type="button"
                    onClick={() => {
                      notifyFeedback('tap');
                      setNewProjectOpen(true);
                    }}
                    className={`px-5 py-3 rounded-2xl bg-[#0A0A0A] text-white text-[13px] font-extrabold ${APPLE_BTN}`}
                  >
                    + Create Project Vault
                  </button>
                )}
              </div>
            ) : (
              <>
                <div className="flex items-center justify-between gap-2">
                  <select
                    value={activeProj.id}
                    onChange={(e) => {
                      notifyFeedback('tap');
                      selectProject(e.target.value);
                    }}
                    className={`flex-1 ${PAPER_CARD} rounded-2xl px-3.5 py-3 text-[13px] font-extrabold text-[#0A0A0A] focus:outline-none focus:border-[#0A0A0A]`}
                  >
                    {effectiveProjects.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name_en}
                      </option>
                    ))}
                  </select>

                  {isOwner && (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          notifyFeedback('tap');
                          setNewProjectOpen(true);
                        }}
                        title="New Project"
                        className={`p-3 rounded-2xl ${PAPER_CARD} text-[#0A0A0A] ${APPLE_BTN}`}
                      >
                        <Plus className="w-4 h-4" />
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          notifyFeedback('alert');
                          setDeleteProjectConfirm(true);
                        }}
                        title="Remove Project"
                        className={`p-3 rounded-2xl ${PAPER_CARD} text-[#DC2626] ${APPLE_BTN}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </>
                  )}
                </div>

                {isOwner && (
                  <div className="p-5 rounded-3xl bg-[#0A0A0A] text-white border border-black shadow-[0_18px_40px_rgba(0,0,0,0.2)] space-y-4">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#22C55E]">
                          Project Escrow Treasury
                        </span>
                        <h2 className="mt-1 text-3xl font-black tracking-tight text-white tabular-nums">
                          {formatPKR(escrowBal)}
                        </h2>
                        <p className="text-xs text-zinc-300 mt-1">
                          {activeProj.location_label || 'GPS Geofenced Site'}
                        </p>
                      </div>
                      <div className="w-12 h-12 rounded-2xl krm-icon-tile flex items-center justify-center shrink-0">
                        <Lock className="w-6 h-6 text-[#22C55E]" />
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-2">
                      <div className="p-3 rounded-2xl bg-white/[0.08]">
                        <span className="text-[11px] text-zinc-400 block">Total Budget</span>
                        <span className="text-xs font-extrabold text-white mt-0.5 block tabular-nums">
                          {formatPKR(budgetTotal)}
                        </span>
                      </div>
                      <div className="p-3 rounded-2xl bg-white/[0.08]">
                        <span className="text-[11px] text-zinc-400 block">Unlocked</span>
                        <span className="text-xs font-extrabold text-white mt-0.5 block tabular-nums">
                          {formatPKR(withdrawableBalance)}
                        </span>
                      </div>
                      <div className="p-3 rounded-2xl bg-white/[0.08]">
                        <span className="text-[11px] text-zinc-400 block">Disbursed</span>
                        <span className="text-xs font-extrabold text-[#22C55E] mt-0.5 block tabular-nums">
                          {formatPKR(disbursedBal)}
                        </span>
                      </div>
                    </div>

                    <div>
                      <div className="flex justify-between text-xs mb-1.5">
                        <span className="text-zinc-300 font-semibold">
                          Verified Work Disbursed
                        </span>
                        <span className="font-black text-[#22C55E] tabular-nums">
                          {spentPct}%
                        </span>
                      </div>
                      <div className="w-full h-2.5 rounded-full bg-white/15 overflow-hidden">
                        <div
                          className="h-full bg-[#22C55E] rounded-full transition-all duration-300"
                          style={{ width: `${spentPct}%` }}
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2.5 pt-1">
                      <button
                        type="button"
                        onClick={() => {
                          notifyFeedback('tap');
                          setVaultAmountInput('500000');
                          setVaultModalMode('TOP_UP');
                        }}
                        className={`py-3 px-3 rounded-2xl bg-white text-[#0A0A0A] text-[13px] font-black flex items-center justify-center gap-1.5 ${APPLE_BTN}`}
                      >
                        <Plus className="w-4 h-4 text-[#16A34A]" />
                        <span>Add Budget</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          notifyFeedback('tap');
                          setVaultAmountInput(
                            String(Math.min(500000, withdrawableBalance || 500000))
                          );
                          setVaultModalMode('WITHDRAW');
                        }}
                        className={`py-3 px-3 rounded-2xl bg-white/12 border border-white/20 text-white text-[13px] font-extrabold flex items-center justify-center gap-1.5 ${APPLE_BTN}`}
                      >
                        <ArrowDownLeft className="w-4 h-4 text-white" />
                        <span>Withdraw</span>
                      </button>
                    </div>
                  </div>
                )}

                {isContractor && (
                  <div className="p-5 rounded-3xl bg-[#0A0A0A] text-white border border-black shadow-[0_18px_40px_rgba(0,0,0,0.2)] space-y-4">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#3B82F6]">
                          Contractor Milestone & Site Desk
                        </span>
                        <h2 className="mt-1 text-3xl font-black tracking-tight text-white tabular-nums">
                          {formatPKR(walletStats.contractorEarnings)}
                        </h2>
                        <p className="text-xs text-zinc-300 mt-1">
                          {activeProj.location_label || 'GPS Geofenced Site'} •{' '}
                          {activeProj.geofence_radius_m || 150}m Pin
                        </p>
                      </div>
                      <div className="w-12 h-12 rounded-2xl krm-icon-tile flex items-center justify-center shrink-0">
                        <HardHat className="w-6 h-6 text-[#3B82F6]" />
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-2">
                      <div className="p-3 rounded-2xl bg-white/[0.08]">
                        <span className="text-[11px] text-zinc-400 block">Site Orders</span>
                        <span className="text-xs font-extrabold text-white mt-0.5 block tabular-nums">
                          {projectOrders.length} Active
                        </span>
                      </div>
                      <div className="p-3 rounded-2xl bg-white/[0.08]">
                        <span className="text-[11px] text-zinc-400 block">Awaiting PoD</span>
                        <span className="text-xs font-extrabold text-[#3B82F6] mt-0.5 block tabular-nums">
                          {projectOrders.filter((o) => o.status === 'DISPATCHED').length} Trucks
                        </span>
                      </div>
                      <div className="p-3 rounded-2xl bg-white/[0.08]">
                        <span className="text-[11px] text-zinc-400 block">Verified</span>
                        <span className="text-xs font-extrabold text-[#22C55E] mt-0.5 block tabular-nums">
                          {projectOrders.filter((o) => o.status === 'PAID').length} Paid
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        notifyFeedback('tap');
                        setPresentationCollapsed(true);
                        setMarketplaceOpen(true);
                      }}
                      className={`w-full py-3 px-4 rounded-2xl bg-white text-[#0A0A0A] text-[13px] font-black flex items-center justify-center gap-1.5 ${APPLE_BTN}`}
                    >
                      <Plus className="w-4 h-4 text-[#3B82F6]" />
                      <span>Request BOQ Material from Marketplace</span>
                    </button>
                  </div>
                )}

                {isSupplier && (
                  <div className="p-5 rounded-3xl bg-[#0A0A0A] text-white border border-black shadow-[0_18px_40px_rgba(0,0,0,0.2)] space-y-4">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#F59E0B]">
                          Escrow-Guaranteed Dispatch Pipeline
                        </span>
                        <h2 className="mt-1 text-3xl font-black tracking-tight text-white tabular-nums">
                          {formatPKR(walletStats.totalEscrowed)}
                        </h2>
                        <p className="text-xs text-zinc-300 mt-1">
                          100% ring-fenced before truck dispatch • {safeUser.area || 'Main Depot'}
                        </p>
                      </div>
                      <div className="w-12 h-12 rounded-2xl krm-icon-tile flex items-center justify-center shrink-0">
                        <Truck className="w-6 h-6 text-[#F59E0B]" />
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-2">
                      <div className="p-3 rounded-2xl bg-white/[0.08]">
                        <span className="text-[11px] text-zinc-400 block">Ready to Ship</span>
                        <span className="text-xs font-extrabold text-[#F59E0B] mt-0.5 block tabular-nums">
                          {supplierOrders.filter((o) => o.status === 'IN_ESCROW').length} Orders
                        </span>
                      </div>
                      <div className="p-3 rounded-2xl bg-white/[0.08]">
                        <span className="text-[11px] text-zinc-400 block">In Transit</span>
                        <span className="text-xs font-extrabold text-white mt-0.5 block tabular-nums">
                          {supplierOrders.filter((o) => o.status === 'DISPATCHED').length} Trucks
                        </span>
                      </div>
                      <div className="p-3 rounded-2xl bg-white/[0.08]">
                        <span className="text-[11px] text-zinc-400 block">Settled</span>
                        <span className="text-xs font-extrabold text-[#22C55E] mt-0.5 block tabular-nums">
                          {formatPKR(walletStats.totalSettled)}
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        notifyFeedback('tap');
                        setActiveSupplierStorePage(safeUser);
                      }}
                      className={`w-full py-3 px-4 rounded-2xl bg-white text-[#0A0A0A] text-[13px] font-black flex items-center justify-center gap-1.5 ${APPLE_BTN}`}
                    >
                      <Store className="w-4 h-4 text-[#F59E0B]" />
                      <span>Open My Depot Storefront</span>
                    </button>
                  </div>
                )}

                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-base font-black text-[#0A0A0A]">
                      {isSupplier
                        ? `Dispatch Queue (${supplierOrders.length})`
                        : `Order Requests (${projectOrders.length})`}
                    </h3>
                    {!isSupplier && (
                      <button
                        type="button"
                        onClick={() => {
                          notifyFeedback('tap');
                          setPresentationCollapsed(true);
                          setMarketplaceOpen(true);
                        }}
                        className={`px-3.5 py-2 rounded-full bg-[#0A0A0A] text-white text-xs font-extrabold ${APPLE_BTN}`}
                      >
                        + Order Material
                      </button>
                    )}
                  </div>

                  {(isSupplier ? supplierOrders : projectOrders).length === 0 ? (
                    <div className={`p-5 rounded-3xl ${PAPER_CARD} text-center text-[13px] text-[#3F3F46]`}>
                      {isSupplier
                        ? 'No orders assigned to this supplier depot yet.'
                        : 'No material orders yet. Tap + Order Material to requisition supplies.'}
                    </div>
                  ) : (
                    (isSupplier ? supplierOrders : projectOrders).map((order) => {
                      const step = getOrderStep(order.status);
                      const photoUrl =
                        podPhotoMap[order.id] || podPhotoMap[order.order_code];
                      const isFlagged = order.status === 'FLAGGED';
                      const isPaid = order.status === 'PAID';

                      return (
                        <div
                          key={order.id}
                          className={`p-4 rounded-3xl border-2 space-y-3.5 bg-white ${
                            isFlagged
                              ? 'border-[#EF4444]'
                              : isPaid
                              ? 'border-[#22C55E]'
                              : 'border-[#D4D4D8]'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0">
                              <div className="flex items-center gap-2">
                                <span className="text-xs font-black text-[#0A0A0A]">
                                  {order.order_code}
                                </span>
                                <span
                                  className={`px-2 py-0.5 rounded-md text-[10px] font-extrabold ${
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
                              <p className="text-xs text-[#3F3F46] mt-0.5 tabular-nums">
                                {order.supplier_name} •{' '}
                                <strong className="text-[#0A0A0A]">
                                  {formatPKR(order.total_cost)}
                                </strong>
                              </p>
                            </div>

                            {(photoUrl ||
                              order.status === 'POD_UPLOADED' ||
                              order.status === 'PAID' ||
                              isFlagged) && (
                              <button
                                type="button"
                                onClick={() => {
                                  notifyFeedback('tap');
                                  setPresentationCollapsed(true);
                                  setShowFlagForm(false);
                                  setInspectOrder(order);
                                }}
                                className={`w-15 h-15 rounded-2xl overflow-hidden ${SMOKED_WELL} flex flex-col items-center justify-center shrink-0 ${APPLE_BTN}`}
                              >
                                {photoUrl ? (
                                  // eslint-disable-next-line @next/next/no-img-element
                                  <img
                                    src={photoUrl}
                                    alt="Site PoD"
                                    className="w-full h-full object-cover"
                                  />
                                ) : (
                                  <>
                                    <Camera className="w-4 h-4 text-[#0A0A0A]" />
                                    <span className="text-[10px] text-[#0A0A0A] font-extrabold mt-0.5">
                                      Photo
                                    </span>
                                  </>
                                )}
                              </button>
                            )}
                          </div>

                          {!isFlagged && (
                            <div className="grid grid-cols-4 gap-1.5">
                              {['Approved', 'Escrow', 'Transit', 'Paid'].map(
                                (label, idx) => (
                                  <div key={label} className="space-y-1">
                                    <div
                                      className={`h-2 rounded-full ${
                                        step > idx
                                          ? 'bg-[#22C55E]'
                                          : step === idx
                                          ? 'bg-[#0A0A0A]'
                                          : 'bg-[#E4E4E7]'
                                      }`}
                                    />
                                    <p className="text-[11px] text-[#3F3F46] text-center font-bold">
                                      {label}
                                    </p>
                                  </div>
                                )
                              )}
                            </div>
                          )}

                          <div className="flex flex-wrap gap-2 pt-0.5">
                            {isOwner && order.status === 'PENDING_APPROVAL' && (
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => handleOwnerApproveEscrow(order)}
                                className={`flex-1 py-3 px-4 rounded-2xl bg-[#0A0A0A] text-white text-[13px] font-extrabold ${APPLE_BTN}`}
                              >
                                Approve & Lock Escrow ({formatPKR(order.total_cost)})
                              </button>
                            )}

                            {isSupplier && order.status === 'IN_ESCROW' && (
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => handleSupplierDispatch(order)}
                                className={`flex-1 py-3 px-4 rounded-2xl bg-[#0A0A0A] text-white text-[13px] font-extrabold ${APPLE_BTN}`}
                              >
                                Dispatch Material & Issue Waybill
                              </button>
                            )}

                            {isContractor && order.status === 'DISPATCHED' && (
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => triggerPodCamera(order)}
                                className={`flex-1 py-3 px-4 rounded-2xl bg-[#0A0A0A] text-white text-[13px] font-extrabold flex items-center justify-center gap-2 ${APPLE_BTN}`}
                              >
                                <Camera className="w-4 h-4 text-[#3B82F6]" />
                                <span>Capture Site PoD Photo</span>
                              </button>
                            )}

                            {order.status === 'POD_UPLOADED' && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => {
                                    notifyFeedback('tap');
                                    setPresentationCollapsed(true);
                                    setShowFlagForm(false);
                                    setInspectOrder(order);
                                  }}
                                  className={`flex-1 py-3 px-4 rounded-2xl bg-[#16A34A] text-white text-[13px] font-extrabold flex items-center justify-center gap-1.5 ${APPLE_BTN}`}
                                >
                                  <Eye className="w-4 h-4" />
                                  <span>
                                    {isOwner ? 'Inspect Photo & Verify' : 'View Submitted PoD'}
                                  </span>
                                </button>
                                {isOwner && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      notifyFeedback('alert');
                                      setPresentationCollapsed(true);
                                      setShowFlagForm(true);
                                      setInspectOrder(order);
                                    }}
                                    className={`py-3 px-3.5 rounded-2xl bg-[#EF4444]/10 border border-[#EF4444]/40 text-[#DC2626] text-xs font-extrabold flex items-center gap-1 ${APPLE_BTN}`}
                                  >
                                    <Flag className="w-4 h-4" />
                                    <span>Flag</span>
                                  </button>
                                )}
                              </>
                            )}

                            {(order.status === 'PAID' ||
                              order.status === 'IN_ESCROW' ||
                              order.status === 'DISPATCHED') && (
                              <button
                                type="button"
                                onClick={() => {
                                  notifyFeedback('tap');
                                  setPresentationCollapsed(true);
                                  setReceiptOrder(order);
                                }}
                                className={`py-2.5 px-3.5 rounded-2xl ${SMOKED_WELL} text-[#0A0A0A] text-xs font-extrabold flex items-center gap-1.5 ${APPLE_BTN}`}
                              >
                                <Receipt className="w-4 h-4" />
                                <span>Receipt</span>
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>

                {isSupplier && (
                  <div className="space-y-2.5 pt-1">
                    <div className="flex items-center justify-between">
                      <h3 className="text-base font-black text-[#0A0A0A]">
                        Depot Inventory & BOQ Rates ({supplierCatalog.length})
                      </h3>
                      {supplierCatalog.length === 0 && (
                        <button
                          type="button"
                          onClick={handleSeedSupplierStarterSku}
                          className={`px-3 py-1.5 rounded-xl bg-[#0A0A0A] text-white text-xs font-extrabold ${APPLE_BTN}`}
                        >
                          + Add Starter SKU
                        </button>
                      )}
                    </div>
                    {supplierCatalog.map((item) => (
                      <div
                        key={item.id}
                        className={`p-4 rounded-2xl ${PAPER_CARD} flex items-center justify-between gap-2.5`}
                      >
                        <div className="min-w-0">
                          <p className="text-[14px] font-extrabold text-[#0A0A0A] truncate">
                            {item.name_en}
                          </p>
                          <p className="text-xs text-[#3F3F46] tabular-nums">
                            {formatPKR(item.locked_rate)} / {item.unit_en} • Stock:{' '}
                            <strong className="text-[#0A0A0A]">
                              {item.stock_qty} {item.unit_en}
                            </strong>
                          </p>
                        </div>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleSupplierRestock(item, 100)}
                          className={`px-3 py-2 rounded-xl bg-[#0A0A0A] text-white text-xs font-extrabold shrink-0 ${APPLE_BTN}`}
                        >
                          +100 Stock
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </>
            )}
          </>
        )}

        {activeTab === 'history' && (
          <>
            <div className="flex items-center justify-between">
              <h1 className="text-2xl font-black tracking-tight text-[#0A0A0A]">
                History
              </h1>
              <button
                type="button"
                onClick={() => {
                  notifyFeedback('tap');
                  void refresh();
                  void pullNow();
                }}
                className={`p-2.5 rounded-full ${PAPER_CARD} text-[#0A0A0A] ${APPLE_BTN}`}
              >
                <RefreshCw className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2.5">
              <h2 className="text-base font-black text-[#0A0A0A]">
                Contractor Site Photos (
                {
                  effectiveOrders.filter(
                    (o) =>
                      podPhotoMap[o.id] ||
                      podPhotoMap[o.order_code] ||
                      o.status === 'POD_UPLOADED' ||
                      o.status === 'PAID' ||
                      o.status === 'FLAGGED'
                  ).length
                }
                )
              </h2>

              {effectiveOrders.filter(
                (o) =>
                  podPhotoMap[o.id] ||
                  podPhotoMap[o.order_code] ||
                  o.status === 'POD_UPLOADED' ||
                  o.status === 'PAID' ||
                  o.status === 'FLAGGED'
              ).length === 0 ? (
                <div className={`p-4 rounded-2xl ${PAPER_CARD} text-[13px] text-[#3F3F46]`}>
                  No site delivery photos uploaded yet.
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-3">
                  {effectiveOrders
                    .filter(
                      (o) =>
                        podPhotoMap[o.id] ||
                        podPhotoMap[o.order_code] ||
                        o.status === 'POD_UPLOADED' ||
                        o.status === 'PAID' ||
                        o.status === 'FLAGGED'
                    )
                    .map((ord) => {
                      const img = podPhotoMap[ord.id] || podPhotoMap[ord.order_code];
                      return (
                        <button
                          key={ord.id}
                          type="button"
                          onClick={() => {
                            notifyFeedback('tap');
                            setShowFlagForm(false);
                            setInspectOrder(ord);
                          }}
                          className={`text-left rounded-2xl overflow-hidden ${PAPER_CARD} flex flex-col ${APPLE_BTN}`}
                        >
                          <div className={`h-28 w-full ${SMOKED_WELL} flex items-center justify-center relative`}>
                            {img ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={img}
                                alt={ord.material_name_en}
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <div className="text-center p-2">
                                <Camera className="w-5 h-5 text-[#0A0A0A] mx-auto" />
                                <span className="text-[11px] text-[#3F3F46] block mt-1 font-bold">
                                  GPS & dHash Proof
                                </span>
                              </div>
                            )}
                            <span
                              className={`absolute top-2 right-2 px-2 py-0.5 rounded-md text-[10px] font-extrabold ${
                                ord.status === 'FLAGGED'
                                  ? 'bg-[#EF4444] text-white'
                                  : ord.status === 'PAID'
                                  ? 'bg-[#16A34A] text-white'
                                  : 'bg-[#0A0A0A] text-white'
                              }`}
                            >
                              {ord.status === 'FLAGGED'
                                ? 'FLAGGED'
                                : ord.status === 'PAID'
                                ? 'VERIFIED'
                                : 'REVIEW'}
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

            {isOwner && combinedVaultEntries.length > 0 && (
              <div className="space-y-2.5">
                <h3 className="text-base font-black text-[#0A0A0A]">
                  Vault Treasury Activity ({combinedVaultEntries.length})
                </h3>
                {combinedVaultEntries.map((v) => (
                  <div
                    key={v.id}
                    className={`p-3.5 rounded-2xl ${PAPER_CARD} flex items-center justify-between gap-2`}
                  >
                    <div className="min-w-0">
                      <p className="text-[13px] font-extrabold text-[#0A0A0A]">
                        {v.type === 'TOP_UP'
                          ? 'Escrow Budget Top-Up'
                          : 'Escrow Funds Withdrawal'}
                      </p>
                      <p className="text-xs text-[#3F3F46] truncate">
                        {v.project_name} • {v.rail}
                      </p>
                    </div>
                    <span
                      className={`text-sm font-black tabular-nums shrink-0 ${
                        v.type === 'TOP_UP' ? 'text-[#16A34A]' : 'text-[#0A0A0A]'
                      }`}
                    >
                      {v.type === 'TOP_UP' ? '+' : '-'}
                      {formatPKR(v.amount)}
                    </span>
                  </div>
                ))}
              </div>
            )}

            <div className="space-y-2.5">
              <h3 className="text-base font-black text-[#0A0A0A]">
                Material Receipts ({effectiveOrders.length})
              </h3>
              {effectiveOrders.length === 0 ? (
                <div className={`p-4 rounded-2xl ${PAPER_CARD} text-[13px] text-[#3F3F46]`}>
                  No material transactions recorded yet.
                </div>
              ) : (
                effectiveOrders.map((ord) => (
                  <div
                    key={ord.id}
                    className={`p-4 rounded-2xl ${PAPER_CARD} flex items-center justify-between gap-2.5`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-black text-[#0A0A0A]">
                          {ord.order_code}
                        </span>
                        <span className="text-xs text-[#52525B]">
                          • {ord.status.replace('_', ' ')}
                        </span>
                      </div>
                      <p className="text-[13px] text-[#27272A] font-semibold truncate mt-0.5">
                        {ord.ordered_qty} {ord.unit_en} {ord.material_name_en}
                      </p>
                      <p className="text-[13px] font-black text-[#16A34A] mt-0.5 tabular-nums">
                        {formatPKR(ord.settled_amount ?? ord.total_cost)}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        notifyFeedback('tap');
                        setReceiptOrder(ord);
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

            {visibleSecurityLogs.length > 0 && (
              <div className="space-y-2.5">
                <h3 className="text-base font-black text-[#DC2626]">
                  Security & Red-Flag Audit ({visibleSecurityLogs.length})
                </h3>
                {visibleSecurityLogs.map((log) => (
                  <div
                    key={log.id}
                    className="p-4 rounded-2xl bg-white border-2 border-[#EF4444] space-y-1"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-black text-[#DC2626] uppercase">
                        {log.violation_code.replace(/_/g, ' ')}
                      </span>
                      <span className="text-xs text-[#52525B] font-semibold">
                        {log.actor_name}
                      </span>
                    </div>
                    <p className="text-[13px] text-[#0A0A0A] leading-snug">
                      {log.summary_en}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </>
        )}

        {activeTab === 'search' && (
          <>
            <h1 className="text-2xl font-black tracking-tight text-[#0A0A0A]">
              Search
            </h1>

            <div className="relative">
              <Search className="w-4 h-4 text-[#52525B] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Contractors, Suppliers, Materials, Receipts..."
                value={globalSearchQuery}
                onChange={(e) => setGlobalSearchQuery(e.target.value)}
                className={`w-full pl-10 pr-9 py-3.5 rounded-2xl ${PAPER_CARD} text-[13px] text-[#0A0A0A] placeholder-[#71717A] focus:outline-none focus:border-[#0A0A0A]`}
              />
              {globalSearchQuery && (
                <button
                  type="button"
                  onClick={() => setGlobalSearchQuery('')}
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
                  { id: 'materials', label: `Materials (${matchedMaterials.length})` },
                  { id: 'suppliers', label: `Suppliers (${matchedSuppliers.length})` },
                  { id: 'contractors', label: `Contractors (${matchedContractors.length})` },
                  { id: 'transactions', label: `Receipts (${matchedTransactions.length})` },
                ] as const
              ).map((chip) => {
                const active = searchScope === chip.id;
                return (
                  <button
                    key={chip.id}
                    type="button"
                    onClick={() => {
                      notifyFeedback('tap');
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

            {(searchScope === 'all' || searchScope === 'materials') &&
              matchedMaterials.length > 0 && (
                <div className="space-y-2.5">
                  <h3 className="text-xs font-black uppercase tracking-wider text-[#52525B]">
                    Materials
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
                          {item.supplier_name} • {formatPKR(item.locked_rate)} / {item.unit_en}
                        </p>
                      </div>
                      {!isSupplier && (
                        <button
                          type="button"
                          onClick={() => {
                            notifyFeedback('tap');
                            setSelectedListing(item);
                            setOrderQty('50');
                            setProposedRate(String(item.locked_rate));
                            setMarketplaceOpen(true);
                          }}
                          className={`px-3.5 py-2 rounded-xl bg-[#0A0A0A] text-white text-xs font-extrabold shrink-0 ${APPLE_BTN}`}
                        >
                          Order
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}

            {(searchScope === 'all' || searchScope === 'suppliers') &&
              matchedSuppliers.length > 0 && (
                <div className="space-y-2.5">
                  <h3 className="text-xs font-black uppercase tracking-wider text-[#52525B]">
                    Supplier Storefronts
                  </h3>
                  {matchedSuppliers.map((sup) => (
                    <div
                      key={sup.id}
                      className={`p-4 rounded-2xl ${PAPER_CARD} flex items-center justify-between gap-2.5`}
                    >
                      <div className="min-w-0">
                        <p className="text-[14px] font-extrabold text-[#0A0A0A] truncate">
                          {sup.business_name}
                        </p>
                        <p className="text-xs text-[#3F3F46] truncate">
                          {sup.full_name} • {sup.area || sup.city || 'Lahore'}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          notifyFeedback('tap');
                          setActiveSupplierStorePage(sup);
                        }}
                        className={`px-3.5 py-2 rounded-xl bg-[#0A0A0A] text-white text-xs font-extrabold shrink-0 ${APPLE_BTN}`}
                      >
                        Open Store
                      </button>
                    </div>
                  ))}
                </div>
              )}

            {(searchScope === 'all' || searchScope === 'contractors') &&
              matchedContractors.length > 0 && (
                <div className="space-y-2.5">
                  <h3 className="text-xs font-black uppercase tracking-wider text-[#52525B]">
                    Contractor Portfolios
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
                          {c.full_name} • {c.pec_category || 'PEC'} • ★ {c.rating || 4.8}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          notifyFeedback('tap');
                          setActiveContractorPage(c);
                        }}
                        className={`px-3.5 py-2 rounded-xl bg-[#0A0A0A] text-white text-xs font-extrabold shrink-0 ${APPLE_BTN}`}
                      >
                        Portfolio
                      </button>
                    </div>
                  ))}
                </div>
              )}

            {(searchScope === 'all' || searchScope === 'transactions') &&
              matchedTransactions.length > 0 && (
                <div className="space-y-2.5">
                  <h3 className="text-xs font-black uppercase tracking-wider text-[#52525B]">
                    Transactions & Receipts
                  </h3>
                  {matchedTransactions.map((ord) => (
                    <div
                      key={ord.id}
                      className={`p-4 rounded-2xl ${PAPER_CARD} flex items-center justify-between gap-2.5`}
                    >
                      <div className="min-w-0">
                        <p className="text-[14px] font-extrabold text-[#0A0A0A] truncate">
                          {ord.order_code} • {ord.material_name_en}
                        </p>
                        <p className="text-xs text-[#16A34A] font-extrabold tabular-nums">
                          {formatPKR(ord.settled_amount ?? ord.total_cost)} • {ord.status}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          notifyFeedback('tap');
                          setReceiptOrder(ord);
                        }}
                        className={`px-3.5 py-2 rounded-xl bg-[#0A0A0A] text-white text-xs font-extrabold shrink-0 ${APPLE_BTN}`}
                      >
                        Receipt
                      </button>
                    </div>
                  ))}
                </div>
              )}
          </>
        )}
      </main>

      <nav
        className={`fixed bottom-0 inset-x-0 z-40 max-w-md mx-auto ${GLASS_CHROME} border-t px-3 pt-2 pb-[max(0.65rem,env(safe-area-inset-bottom))]`}
      >
        <div className="grid grid-cols-4 gap-1.5">
          {[
            { id: 'home' as const, label: 'Home', Icon: HomeIcon },
            { id: 'project' as const, label: 'Project', Icon: FolderKanban },
            { id: 'history' as const, label: 'History', Icon: History },
            { id: 'search' as const, label: 'Search', Icon: Search },
          ].map(({ id, label, Icon }) => {
            const isSelected = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => {
                  notifyFeedback('tap');
                  setActiveTab(id);
                }}
                className={`py-2 px-2 rounded-2xl flex flex-col items-center justify-center gap-1 ${
                  isSelected
                    ? 'bg-[#0A0A0A] text-white font-extrabold shadow-sm'
                    : 'bg-transparent text-[#52525B] hover:text-[#0A0A0A] font-bold'
                } ${APPLE_BTN}`}
              >
                <Icon className="w-4 h-4" />
                <span className="text-[11px] leading-none">{label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex">
          <div
            onClick={() => setSidebarOpen(false)}
            className="fixed inset-0 bg-black/35 backdrop-blur-xs"
          />

          <aside className="relative z-10 w-[85%] max-w-[335px] h-dvh bg-white border-r border-[#D4D4D8] shadow-2xl flex flex-col justify-between p-5 pt-[max(1.25rem,env(safe-area-inset-top))] pb-[max(1.25rem,env(safe-area-inset-bottom))] animate-krm-drawer">
            <div className="space-y-4 overflow-y-auto">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="w-10 h-10 rounded-xl krm-icon-tile flex items-center justify-center text-white font-black text-base">
                    K
                  </div>
                  <div>
                    <p className="text-base font-black text-[#0A0A0A]">Kiraman OS</p>
                    <p className="text-xs text-[#52525B]">Control Center</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSidebarOpen(false)}
                  className={`p-2 rounded-full ${SMOKED_WELL} text-[#0A0A0A] ${APPLE_BTN}`}
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-4 rounded-2xl bg-[#0A0A0A] text-white space-y-1">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                    Signed In As
                  </span>
                  <span className="px-2 py-0.5 rounded text-[10px] font-extrabold bg-white/15 text-[#22C55E]">
                    {userRole}
                  </span>
                </div>
                <p className="text-base font-black">{safeUser.full_name}</p>
                <p className="text-xs text-zinc-300">{safeUser.business_name}</p>
                <p className="text-xs text-zinc-400">{safeUser.phone || '+92 300 8421904'}</p>
              </div>

              {sidebarSection === 'menu' && (
                <div className="space-y-2">
                  {[
                    {
                      id: 'account' as const,
                      title: 'Account Settings',
                      sub: 'Profile, firm details & contact',
                      Icon: UserCog,
                      color: 'text-[#3B82F6]',
                    },
                    {
                      id: 'payments' as const,
                      title: 'Payment & Escrow Rails',
                      sub: 'Raast ID, IBAN & withdrawal account',
                      Icon: CreditCard,
                      color: 'text-[#22C55E]',
                    },
                    {
                      id: 'settings' as const,
                      title: 'App Preferences',
                      sub: 'Language (EN/اردو) & audio feedback',
                      Icon: Settings,
                      color: 'text-[#F59E0B]',
                    },
                  ].map(({ id, title, sub, Icon, color }) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => {
                        notifyFeedback('tap');
                        setSidebarSection(id);
                      }}
                      className={`w-full text-left p-3.5 rounded-2xl ${PAPER_CARD} flex items-center justify-between gap-2.5 ${APPLE_BTN}`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-10 h-10 rounded-xl krm-icon-tile flex items-center justify-center shrink-0">
                          <Icon className={`w-4 h-4 ${color}`} />
                        </div>
                        <div className="min-w-0">
                          <p className="text-[13px] font-extrabold text-[#0A0A0A]">{title}</p>
                          <p className="text-xs text-[#52525B] truncate">{sub}</p>
                        </div>
                      </div>
                      <ChevronRight className="w-4 h-4 text-[#52525B] shrink-0" />
                    </button>
                  ))}

                  <button
                    type="button"
                    onClick={() => {
                      notifyFeedback('tap');
                      setSidebarOpen(false);
                      setActiveTab('history');
                    }}
                    className={`w-full text-left p-3.5 rounded-2xl ${PAPER_CARD} flex items-center justify-between gap-2.5 ${APPLE_BTN}`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-xl krm-icon-tile flex items-center justify-center shrink-0">
                        <ShieldAlert className="w-4 h-4 text-[#EF4444]" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-[13px] font-extrabold text-[#0A0A0A]">
                          Security & Audit Log
                        </p>
                        <p className="text-xs text-[#52525B] truncate">
                          3-Gate blocks & red-flag history
                        </p>
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-[#52525B] shrink-0" />
                  </button>
                </div>
              )}

              {sidebarSection === 'account' && (
                <div className={`p-4 rounded-2xl ${PAPER_CARD} space-y-2.5`}>
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-black text-[#0A0A0A]">Account Details</p>
                    <button
                      type="button"
                      onClick={() => setSidebarSection('menu')}
                      className="text-xs font-extrabold text-[#3F3F46] underline"
                    >
                      Back
                    </button>
                  </div>
                  <div className="space-y-1.5 text-[13px]">
                    <p className="text-[#52525B]">
                      Name: <strong className="text-[#0A0A0A]">{safeUser.full_name}</strong>
                    </p>
                    <p className="text-[#52525B]">
                      Organization: <strong className="text-[#0A0A0A]">{safeUser.business_name}</strong>
                    </p>
                    <p className="text-[#52525B]">
                      Location: <strong className="text-[#0A0A0A]">{safeUser.area || safeUser.city || 'Lahore'}</strong>
                    </p>
                  </div>
                </div>
              )}

              {sidebarSection === 'payments' && (
                <div className={`p-4 rounded-2xl ${PAPER_CARD} space-y-2.5`}>
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-black text-[#0A0A0A]">Escrow & Withdrawal Rail</p>
                    <button
                      type="button"
                      onClick={() => setSidebarSection('menu')}
                      className="text-xs font-extrabold text-[#3F3F46] underline"
                    >
                      Back
                    </button>
                  </div>
                  <div className="space-y-2">
                    {[
                      'Raast ID • PK36HABB000011223344',
                      'UBL Digital Escrow • 0192-8842190',
                      'Easypaisa Merchant • 0300-8421904',
                    ].map((rail) => (
                      <button
                        key={rail}
                        type="button"
                        onClick={() => {
                          notifyFeedback('tap');
                          setPayoutChannel(rail);
                        }}
                        className={`w-full text-left p-3 rounded-xl text-xs font-extrabold flex items-center justify-between border ${
                          payoutChannel === rail
                            ? 'bg-[#0A0A0A] text-white border-[#0A0A0A]'
                            : `${SMOKED_WELL} text-[#0A0A0A]`
                        } ${APPLE_BTN}`}
                      >
                        <span className="truncate">{rail}</span>
                        {payoutChannel === rail && <Check className="w-4 h-4 text-[#22C55E] shrink-0" />}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {sidebarSection === 'settings' && (
                <div className={`p-4 rounded-2xl ${PAPER_CARD} space-y-2.5`}>
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-black text-[#0A0A0A]">App Preferences</p>
                    <button
                      type="button"
                      onClick={() => setSidebarSection('menu')}
                      className="text-xs font-extrabold text-[#3F3F46] underline"
                    >
                      Back
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      notifyFeedback('tap');
                      toggleLang();
                    }}
                    className={`w-full p-3 rounded-xl ${SMOKED_WELL} flex items-center justify-between text-xs font-extrabold text-[#0A0A0A] ${APPLE_BTN}`}
                  >
                    <span>Language</span>
                    <span>{lang === 'en' ? 'English' : 'اردو'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setSoundEnabled((prev) => !prev)}
                    className={`w-full p-3 rounded-xl ${SMOKED_WELL} flex items-center justify-between text-xs font-extrabold text-[#0A0A0A] ${APPLE_BTN}`}
                  >
                    <span>Tactile Audio Alerts</span>
                    <span>{soundEnabled ? 'Enabled' : 'Muted'}</span>
                  </button>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => {
                notifyFeedback('tap');
                setSidebarOpen(false);
                setPresentationMode(false);
                setPresentationActor(null);
                logoutProfile();
              }}
              className={`w-full py-3.5 rounded-2xl bg-[#EF4444]/10 border border-[#EF4444]/30 text-[#DC2626] text-[13px] font-extrabold flex items-center justify-center gap-2 ${APPLE_BTN}`}
            >
              <LogOut className="w-4 h-4" />
              <span>Sign Out / Switch Account</span>
            </button>
          </aside>
        </div>
      )}

      {isOwner && vaultModalMode && activeProj && (
        <div className="fixed inset-0 z-50 bg-black/45 backdrop-blur-md flex items-end sm:items-center justify-center p-3">
          <form
            onSubmit={handleVaultTreasuryAction}
            className={`w-full max-w-md rounded-3xl ${GLASS_MODAL} p-5 space-y-4 animate-krm-sheet`}
          >
            <div className="flex items-center justify-between">
              <div>
                <span className="text-[11px] font-extrabold uppercase text-[#16A34A]">
                  Escrow Vault Treasury
                </span>
                <h3 className="text-lg font-black text-[#0A0A0A]">
                  {vaultModalMode === 'TOP_UP'
                    ? 'Add Budget to Escrow Vault'
                    : 'Withdraw Unlocked Funds'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setVaultModalMode(null)}
                className={`p-2 rounded-full ${SMOKED_WELL} text-[#0A0A0A] ${APPLE_BTN}`}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className={`p-3.5 rounded-2xl ${SMOKED_WELL} space-y-1 text-xs`}>
              <div className="flex justify-between">
                <span className="text-[#3F3F46]">Current Vault Balance:</span>
                <strong className="text-[#0A0A0A] tabular-nums">
                  {formatPKR(escrowBal)}
                </strong>
              </div>
              {vaultModalMode === 'WITHDRAW' && (
                <>
                  <div className="flex justify-between">
                    <span className="text-[#3F3F46]">
                      Guaranteed for Active Orders:
                    </span>
                    <strong className="text-[#DC2626] tabular-nums">
                      -{formatPKR(ringFencedOrderTotal)}
                    </strong>
                  </div>
                  <div className="flex justify-between pt-1 border-t border-[#D4D4D8]">
                    <span className="font-extrabold text-[#0A0A0A]">
                      Max Withdrawable Cash:
                    </span>
                    <strong className="text-[#16A34A] tabular-nums">
                      {formatPKR(withdrawableBalance)}
                    </strong>
                  </div>
                </>
              )}
            </div>

            <div className="grid grid-cols-3 gap-2">
              {[250000, 500000, 1000000].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => {
                    notifyFeedback('tap');
                    setVaultAmountInput(String(preset));
                  }}
                  className={`py-2.5 rounded-xl text-xs font-extrabold border ${
                    Number(vaultAmountInput) === preset
                      ? 'bg-[#0A0A0A] text-white border-[#0A0A0A]'
                      : `${PAPER_CARD} text-[#0A0A0A]`
                  } ${APPLE_BTN}`}
                >
                  {formatPKR(preset)}
                </button>
              ))}
            </div>

            <div>
              <label className="block text-xs font-extrabold text-[#3F3F46] mb-1">
                Amount (PKR)
              </label>
              <input
                type="number"
                required
                min="1000"
                max={vaultModalMode === 'WITHDRAW' ? withdrawableBalance : undefined}
                value={vaultAmountInput}
                onChange={(e) => setVaultAmountInput(e.target.value)}
                className={`w-full px-3.5 py-3 rounded-2xl ${PAPER_CARD} text-base font-black text-[#0A0A0A] tabular-nums`}
              />
              <p className="text-xs text-[#52525B] mt-1.5">
                Rail: <strong className="text-[#0A0A0A]">{payoutChannel}</strong>
              </p>
            </div>

            <button
              type="submit"
              disabled={
                busy ||
                (vaultModalMode === 'WITHDRAW' && withdrawableBalance <= 0)
              }
              className={`w-full py-3.5 rounded-2xl bg-[#0A0A0A] text-white text-[13px] font-extrabold disabled:opacity-40 ${APPLE_BTN}`}
            >
              {busy
                ? 'Processing...'
                : vaultModalMode === 'TOP_UP'
                ? `Confirm Top-Up (+${formatPKR(Number(vaultAmountInput) || 0)})`
                : `Withdraw ${formatPKR(Number(vaultAmountInput) || 0)} to Account`}
            </button>
          </form>
        </div>
      )}

      {marketplaceOpen && (
        <div className="fixed inset-0 z-50 bg-black/45 backdrop-blur-md flex items-end sm:items-center justify-center p-3">
          <div
            className={`w-full max-w-md max-h-[90dvh] overflow-y-auto rounded-3xl ${GLASS_MODAL} p-4 space-y-4 animate-krm-sheet`}
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-black text-[#0A0A0A]">
                  {selectedListing ? 'Confirm Escrow Order' : 'Material Marketplace'}
                </h3>
                <p className="text-xs text-[#3F3F46]">
                  {selectedListing
                    ? 'Protected by Gate 1 BOQ Rate-Lock'
                    : 'Unique Supplier Storefronts & Visual Material Listings'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  notifyFeedback('tap');
                  setSelectedListing(null);
                  setMarketplaceOpen(false);
                }}
                className={`p-2 rounded-full ${SMOKED_WELL} text-[#0A0A0A] ${APPLE_BTN}`}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {selectedListing ? (
              <form onSubmit={handlePlaceOrder} className="space-y-3.5">
                <div className={`rounded-2xl overflow-hidden ${PAPER_CARD}`}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={getMaterialVisualSvg(
                      selectedListing.category,
                      selectedListing.name_en
                    )}
                    alt={selectedListing.name_en}
                    className="w-full h-32 object-cover"
                  />
                  <div className="p-3.5">
                    <p className="text-base font-black text-[#0A0A0A]">
                      {selectedListing.name_en}
                    </p>
                    <p className="text-xs text-[#16A34A] font-extrabold mt-0.5 tabular-nums">
                      Locked BOQ Rate: {formatPKR(selectedListing.locked_rate)} /{' '}
                      {selectedListing.unit_en}
                    </p>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-extrabold text-[#3F3F46] mb-1">
                    Quantity ({selectedListing.unit_en})
                  </label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={orderQty}
                    onChange={(e) => setOrderQty(e.target.value)}
                    className={`w-full px-3.5 py-3 rounded-xl ${PAPER_CARD} text-sm font-black text-[#0A0A0A]`}
                  />
                </div>

                <div>
                  <label className="block text-xs font-extrabold text-[#3F3F46] mb-1">
                    Unit Rate (PKR) — Gate 1 blocks rates above{' '}
                    {formatPKR(selectedListing.locked_rate)}
                  </label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={proposedRate}
                    onChange={(e) => setProposedRate(e.target.value)}
                    className={`w-full px-3.5 py-3 rounded-xl ${PAPER_CARD} text-sm font-black text-[#0A0A0A]`}
                  />
                </div>

                <div className="flex gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setSelectedListing(null)}
                    className={`flex-1 py-3 rounded-2xl ${SMOKED_WELL} text-xs font-extrabold text-[#0A0A0A] ${APPLE_BTN}`}
                  >
                    Back
                  </button>
                  <button
                    type="submit"
                    disabled={busy}
                    className={`flex-1 py-3 rounded-2xl bg-[#0A0A0A] text-white text-xs font-extrabold ${APPLE_BTN}`}
                  >
                    {busy ? 'Submitting...' : 'Confirm Escrow Order'}
                  </button>
                </div>
              </form>
            ) : (
              <>
                <div className="relative">
                  <Search className="w-4 h-4 text-[#52525B] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder="Search cement, steel, bricks, or depot..."
                    value={marketQuery}
                    onChange={(e) => setMarketQuery(e.target.value)}
                    className={`w-full pl-10 pr-3.5 py-2.5 rounded-xl ${PAPER_CARD} text-[13px] text-[#0A0A0A] placeholder-[#71717A] focus:outline-none`}
                  />
                </div>

                <div className="space-y-2">
                  <span className="text-xs font-black uppercase tracking-wider text-[#52525B]">
                    Supplier Storefronts (Tap to Open Full Store)
                  </span>
                  <div className="flex gap-3 overflow-x-auto pb-1">
                    {suppliersList.map((sup) => (
                      <button
                        key={sup.id}
                        type="button"
                        onClick={() => {
                          notifyFeedback('tap');
                          setMarketplaceOpen(false);
                          setActiveSupplierStorePage(sup);
                        }}
                        className={`min-w-[250px] text-left rounded-2xl overflow-hidden ${PAPER_CARD} hover:border-[#0A0A0A] shrink-0 ${APPLE_BTN}`}
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={getDepotBannerSvg(sup)}
                          alt={sup.business_name}
                          className="w-full h-24 object-cover"
                        />
                        <div className="p-3 flex items-center justify-between">
                          <span className="text-xs font-extrabold text-[#0A0A0A]">
                            Open Storefront Catalog
                          </span>
                          <ArrowUpRight className="w-4 h-4 text-[#0A0A0A]" />
                        </div>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex gap-1.5 overflow-x-auto pb-0.5">
                  {marketCategories.map((cat) => {
                    const active = marketCategory === cat;
                    return (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => {
                          notifyFeedback('tap');
                          setMarketCategory(cat);
                        }}
                        className={`px-3.5 py-1.5 rounded-full text-xs font-extrabold shrink-0 ${
                          active
                            ? 'bg-[#0A0A0A] text-white'
                            : `${PAPER_CARD} text-[#3F3F46]`
                        } ${APPLE_BTN}`}
                      >
                        {cat === 'ALL' ? 'All Categories' : cat}
                      </button>
                    );
                  })}
                </div>

                <div className="grid grid-cols-1 gap-3.5">
                  {filteredMarketListings.map((item) => {
                    const supplierObj = suppliersList.find(
                      (s) => s.id === item.supplier_id
                    );
                    return (
                      <div
                        key={item.id}
                        className={`rounded-3xl overflow-hidden ${PAPER_CARD}`}
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={getMaterialVisualSvg(item.category, item.name_en)}
                          alt={item.name_en}
                          className="w-full h-32 object-cover"
                        />
                        <div className="p-4 space-y-3">
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <span className="text-xs font-extrabold text-[#16A34A]">
                                In Stock ({item.stock_qty} {item.unit_en})
                              </span>
                              <h4 className="text-base font-black text-[#0A0A0A] mt-0.5">
                                {item.name_en}
                              </h4>
                              <button
                                type="button"
                                onClick={() => {
                                  if (supplierObj) {
                                    notifyFeedback('tap');
                                    setMarketplaceOpen(false);
                                    setActiveSupplierStorePage(supplierObj);
                                  }
                                }}
                                className="text-xs font-bold text-[#3F3F46] underline mt-0.5 text-left"
                              >
                                {item.supplier_name} → Open Storefront
                              </button>
                            </div>

                            <div className="text-right shrink-0">
                              <p className="text-lg font-black text-[#0A0A0A] tabular-nums">
                                {formatPKR(item.locked_rate)}
                              </p>
                              <p className="text-xs text-[#52525B]">
                                per {item.unit_en}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-2 pt-1">
                            <a
                              href={`tel:${supplierObj?.phone || '+923008421904'}`}
                              className={`px-3 py-2.5 rounded-xl ${SMOKED_WELL} text-[#0A0A0A] text-xs font-extrabold flex items-center gap-1 ${APPLE_BTN}`}
                            >
                              <Phone className="w-3.5 h-3.5" />
                              <span>Call</span>
                            </a>
                            <a
                              href={cleanWhatsAppUrl(
                                supplierObj?.phone,
                                `Hi ${item.supplier_name}, ordering ${item.name_en} via Kiraman.`
                              )}
                              target="_blank"
                              rel="noreferrer"
                              className={`px-3 py-2.5 rounded-xl bg-[#16A34A]/15 text-[#16A34A] text-xs font-extrabold flex items-center gap-1 ${APPLE_BTN}`}
                            >
                              <MessageCircle className="w-3.5 h-3.5" />
                              <span>Chat</span>
                            </a>
                            {!isSupplier && (
                              <button
                                type="button"
                                onClick={() => {
                                  notifyFeedback('tap');
                                  setSelectedListing(item);
                                  setOrderQty('50');
                                  setProposedRate(String(item.locked_rate));
                                }}
                                className={`flex-1 py-2.5 px-3 rounded-xl bg-[#0A0A0A] text-white text-xs font-extrabold ${APPLE_BTN}`}
                              >
                                Order via Escrow
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {hireContractorOpen && (
        <div className="fixed inset-0 z-50 bg-black/45 backdrop-blur-md flex items-end sm:items-center justify-center p-3">
          <div
            className={`w-full max-w-md max-h-[90dvh] overflow-y-auto rounded-3xl ${GLASS_MODAL} p-4 space-y-4 animate-krm-sheet`}
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-black text-[#0A0A0A]">
                  Verified Contractors
                </h3>
                <p className="text-xs text-[#3F3F46]">
                  Tap any builder to open their full project portfolio page
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  notifyFeedback('tap');
                  setHireContractorOpen(false);
                }}
                className={`p-2 rounded-full ${SMOKED_WELL} text-[#0A0A0A] ${APPLE_BTN}`}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex gap-2">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-[#52525B] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search specialty, city, or PEC..."
                  value={contractorQuery}
                  onChange={(e) => setContractorQuery(e.target.value)}
                  className={`w-full pl-9 pr-3 py-2.5 rounded-xl ${PAPER_CARD} text-[13px] text-[#0A0A0A] placeholder-[#71717A] focus:outline-none`}
                />
              </div>
              <button
                type="button"
                onClick={() => {
                  notifyFeedback('tap');
                  setContractorFilter((prev) =>
                    prev === 'ALL' ? 'TOP' : prev === 'TOP' ? 'PEC' : 'ALL'
                  );
                }}
                className={`px-3.5 py-2.5 rounded-xl ${PAPER_CARD} text-xs font-extrabold text-[#0A0A0A] shrink-0 ${APPLE_BTN}`}
              >
                Filter: {contractorFilter}
              </button>
            </div>

            <div className="space-y-4">
              {filteredContractors.map((c) => {
                const isAssigned = activeProj?.assigned_contractor_id === c.id;
                return (
                  <div
                    key={c.id}
                    className={`rounded-3xl overflow-hidden ${PAPER_CARD}`}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={getContractorCoverSvg(c)}
                      alt={c.business_name}
                      className="w-full h-28 object-cover"
                    />
                    <div className="p-4 space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h4 className="text-base font-black text-[#0A0A0A]">
                            {c.business_name}
                          </h4>
                          <p className="text-xs text-[#3F3F46] font-semibold">
                            {c.full_name} • {c.area || c.city || 'Lahore'}
                          </p>
                        </div>
                        <span className="px-2.5 py-1 rounded-lg bg-[#0A0A0A] text-white text-xs font-black flex items-center gap-1 shrink-0">
                          <Star className="w-3.5 h-3.5 fill-white" />
                          {c.rating || 4.9}
                        </span>
                      </div>

                      <p className="text-[13px] text-[#27272A]">
                        {c.specialty_en ||
                          'Turnkey Residential & Commercial Grey Structure'}
                      </p>

                      <div className="flex items-center gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => {
                            notifyFeedback('tap');
                            setHireContractorOpen(false);
                            setActiveContractorPage(c);
                          }}
                          className={`flex-1 py-2.5 px-3 rounded-xl ${SMOKED_WELL} text-[#0A0A0A] text-xs font-extrabold ${APPLE_BTN}`}
                        >
                          Open Portfolio Page
                        </button>
                        {isOwner && (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleHireContractor(c)}
                            className={`flex-1 py-2.5 px-3 rounded-xl text-xs font-extrabold ${
                              isAssigned
                                ? 'bg-[#16A34A] text-white'
                                : 'bg-[#0A0A0A] text-white'
                            } ${APPLE_BTN}`}
                          >
                            {isAssigned ? 'Hired ✓' : 'Hire Builder'}
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {inspectOrder && (
        <div className="fixed inset-0 z-50 bg-black/45 backdrop-blur-md flex items-end sm:items-center justify-center p-3">
          <div
            className={`w-full max-w-md max-h-[90dvh] overflow-y-auto rounded-3xl ${GLASS_MODAL} p-5 space-y-4 animate-krm-sheet`}
          >
            <div className="flex items-center justify-between">
              <div>
                <span className="text-xs font-extrabold uppercase text-[#52525B]">
                  Proof of Delivery Inspection
                </span>
                <h3 className="text-base font-black text-[#0A0A0A]">
                  {inspectOrder.order_code} • {inspectOrder.material_name_en}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => {
                  notifyFeedback('tap');
                  setInspectOrder(null);
                  setShowFlagForm(false);
                }}
                className={`p-2 rounded-full ${SMOKED_WELL} text-[#0A0A0A] ${APPLE_BTN}`}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className={`rounded-2xl overflow-hidden ${SMOKED_WELL} min-h-52 flex items-center justify-center`}>
              {podPhotoMap[inspectOrder.id] ||
              podPhotoMap[inspectOrder.order_code] ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={
                    podPhotoMap[inspectOrder.id] ||
                    podPhotoMap[inspectOrder.order_code]
                  }
                  alt="Contractor Delivery Proof"
                  className="w-full max-h-72 object-contain"
                />
              ) : (
                <div className="p-6 text-center space-y-1.5">
                  <PackageCheck className="w-8 h-8 text-[#16A34A] mx-auto" />
                  <p className="text-sm font-black text-[#0A0A0A]">
                    Telemetry Proof Recorded
                  </p>
                  <p className="text-xs text-[#3F3F46]">
                    dHash: {inspectOrder.photo_dhash || 'Verified'} • GPS Distance:{' '}
                    {inspectOrder.pod_distance_m ?? 14}m
                  </p>
                </div>
              )}
            </div>

            <div className="grid grid-cols-3 gap-2 text-xs">
              <div className={`p-3 rounded-xl ${SMOKED_WELL}`}>
                <span className="text-[#52525B] block">GPS Offset</span>
                <span className="font-extrabold text-[#16A34A]">
                  {inspectOrder.pod_distance_m ?? 14}m from pin
                </span>
              </div>
              <div className={`p-3 rounded-xl ${SMOKED_WELL}`}>
                <span className="text-[#52525B] block">Delivered Qty</span>
                <span className="font-extrabold text-[#0A0A0A]">
                  {inspectOrder.delivered_qty ?? inspectOrder.ordered_qty}{' '}
                  {inspectOrder.unit_en}
                </span>
              </div>
              <div className={`p-3 rounded-xl ${SMOKED_WELL}`}>
                <span className="text-[#52525B] block">Escrow Value</span>
                <span className="font-extrabold text-[#0A0A0A] tabular-nums">
                  {formatPKR(inspectOrder.total_cost)}
                </span>
              </div>
            </div>

            {isOwner &&
              (showFlagForm ? (
                <div className="p-4 rounded-2xl bg-white border-2 border-[#EF4444] space-y-3">
                  <p className="text-xs font-black text-[#DC2626]">
                    Select Red Flag Reason (Freezes Payout)
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {[
                      'Suspicious / staged site photo',
                      'Quantity looks short',
                      'Wrong material grade',
                      'Unrecognizable site background',
                    ].map((reason) => (
                      <button
                        key={reason}
                        type="button"
                        onClick={() => {
                          notifyFeedback('tap');
                          setFlagReason(reason);
                        }}
                        className={`px-3 py-1.5 rounded-xl text-xs font-extrabold border ${
                          flagReason === reason
                            ? 'bg-[#DC2626] text-white border-[#DC2626]'
                            : `${SMOKED_WELL} text-[#0A0A0A]`
                        } ${APPLE_BTN}`}
                      >
                        {reason}
                      </button>
                    ))}
                  </div>
                  <div className="flex gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setShowFlagForm(false)}
                      className={`flex-1 py-2.5 rounded-xl ${SMOKED_WELL} text-xs font-extrabold text-[#0A0A0A] ${APPLE_BTN}`}
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleRedFlagOrder(inspectOrder)}
                      className={`flex-1 py-2.5 rounded-xl bg-[#DC2626] text-white text-xs font-extrabold ${APPLE_BTN}`}
                    >
                      Confirm Red Flag
                    </button>
                  </div>
                </div>
              ) : (
                inspectOrder.status === 'POD_UPLOADED' && (
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        notifyFeedback('alert');
                        setShowFlagForm(true);
                      }}
                      className={`py-3 px-4 rounded-2xl bg-[#EF4444]/10 border border-[#EF4444]/40 text-[#DC2626] text-xs font-extrabold flex items-center gap-1.5 ${APPLE_BTN}`}
                    >
                      <Flag className="w-4 h-4" />
                      <span>Red Flag</span>
                    </button>

                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleVerifyAndRelease(inspectOrder)}
                      className={`flex-1 py-3 px-4 rounded-2xl bg-[#16A34A] text-white text-[13px] font-extrabold flex items-center justify-center gap-1.5 ${APPLE_BTN}`}
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Verify Photo & Release</span>
                    </button>
                  </div>
                )
              ))}
          </div>
        </div>
      )}

      {receiptOrder && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-md flex items-center justify-center p-4">
          <div className="w-full max-w-sm rounded-3xl overflow-hidden bg-white text-[#0A0A0A] shadow-2xl border border-[#D4D4D8] animate-krm-sheet">
            <div className="bg-[#0A0A0A] p-5 text-white text-center relative">
              <button
                type="button"
                onClick={() => {
                  notifyFeedback('tap');
                  setReceiptOrder(null);
                }}
                className={`absolute top-3.5 right-3.5 p-1.5 rounded-full bg-white/15 text-white ${APPLE_BTN}`}
              >
                <X className="w-4 h-4" />
              </button>

              <div className="w-12 h-12 rounded-full bg-[#16A34A] text-white flex items-center justify-center mx-auto shadow-md">
                <CheckCircle2 className="w-7 h-7" />
              </div>
              <p className="mt-2.5 text-[11px] font-bold uppercase tracking-widest text-zinc-400">
                Kiraman Escrow Digital Receipt
              </p>
              <h3 className="mt-1 text-2xl font-black tracking-tight tabular-nums">
                {formatPKR(receiptOrder.settled_amount ?? receiptOrder.total_cost)}
              </h3>
              <span className="inline-block mt-1.5 px-3 py-0.5 rounded-full bg-[#22C55E]/20 text-[#22C55E] text-xs font-extrabold">
                {receiptOrder.status === 'PAID'
                  ? 'Transaction Settled'
                  : receiptOrder.status.replace('_', ' ')}
              </span>
            </div>

            <div className="p-5 space-y-2.5 text-[13px]">
              <div className="flex justify-between py-1.5 border-b border-[#E4E4E7]">
                <span className="text-[#52525B]">Order Reference</span>
                <span className="font-extrabold text-[#0A0A0A]">
                  {receiptOrder.order_code}
                </span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-[#E4E4E7]">
                <span className="text-[#52525B]">Project Site</span>
                <span className="font-bold text-[#0A0A0A] text-right max-w-[180px] truncate">
                  {receiptOrder.project_name || activeProj?.name_en}
                </span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-[#E4E4E7]">
                <span className="text-[#52525B]">Material & Qty</span>
                <span className="font-bold text-[#0A0A0A] text-right">
                  {receiptOrder.ordered_qty} {receiptOrder.unit_en}{' '}
                  {receiptOrder.material_name_en}
                </span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-[#E4E4E7]">
                <span className="text-[#52525B]">Paid To (Supplier)</span>
                <span className="font-bold text-[#0A0A0A] text-right">
                  {receiptOrder.supplier_name}
                </span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-[#E4E4E7]">
                <span className="text-[#52525B]">Verified By</span>
                <span className="font-bold text-[#0A0A0A]">
                  {receiptOrder.contractor_name}
                </span>
              </div>
              <div className="flex justify-between py-1.5">
                <span className="text-[#52525B]">Security Gates</span>
                <span className="font-extrabold text-[#16A34A]">
                  BOQ • GPS ({receiptOrder.pod_distance_m ?? 12}m) • dHash ✓
                </span>
              </div>

              <button
                type="button"
                onClick={() => handleShareReceipt(receiptOrder)}
                className={`mt-3 w-full py-3.5 rounded-2xl bg-[#0A0A0A] text-white font-extrabold text-[13px] flex items-center justify-center gap-2 shadow-md ${APPLE_BTN}`}
              >
                <Share2 className="w-4 h-4" />
                <span>
                  {shareCopied
                    ? 'Receipt Copied to Clipboard!'
                    : 'Share Receipt (WhatsApp / Save)'}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}

      {isOwner && newProjectOpen && (
        <div className="fixed inset-0 z-50 bg-black/45 backdrop-blur-md flex items-end sm:items-center justify-center p-3">
          <form
            onSubmit={handleCreateProject}
            className={`w-full max-w-md rounded-3xl ${GLASS_MODAL} p-5 space-y-3.5 animate-krm-sheet`}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-black text-[#0A0A0A]">
                Create Project Escrow Vault
              </h3>
              <button
                type="button"
                onClick={() => setNewProjectOpen(false)}
                className={`p-2 rounded-full ${SMOKED_WELL} text-[#0A0A0A] ${APPLE_BTN}`}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-extrabold text-[#3F3F46] mb-1">
                Project Title
              </label>
              <input
                type="text"
                required
                placeholder="e.g. 10 Marla House — Johar Town"
                value={projName}
                onChange={(e) => setProjName(e.target.value)}
                className={`w-full px-3.5 py-3 rounded-xl ${PAPER_CARD} text-sm text-[#0A0A0A]`}
              />
            </div>

            <div>
              <label className="block text-xs font-extrabold text-[#3F3F46] mb-1">
                Location / Plot Address
              </label>
              <input
                type="text"
                placeholder="e.g. Block G3, Johar Town, Lahore"
                value={projLocation}
                onChange={(e) => setProjLocation(e.target.value)}
                className={`w-full px-3.5 py-3 rounded-xl ${PAPER_CARD} text-sm text-[#0A0A0A]`}
              />
            </div>

            <div>
              <label className="block text-xs font-extrabold text-[#3F3F46] mb-1">
                Initial Escrow Budget (PKR)
              </label>
              <input
                type="number"
                required
                min="50000"
                value={projBudget}
                onChange={(e) => setProjBudget(e.target.value)}
                className={`w-full px-3.5 py-3 rounded-xl ${PAPER_CARD} text-sm font-black text-[#0A0A0A]`}
              />
            </div>

            <div className="flex items-center justify-between gap-2 pt-1">
              <span className="text-xs text-[#52525B]">
                Pin: {projLat}, {projLng}
              </span>
              <button
                type="button"
                onClick={handlePinCurrentGps}
                className={`px-3 py-2 rounded-xl ${SMOKED_WELL} text-[#0A0A0A] text-xs font-extrabold flex items-center gap-1 ${APPLE_BTN}`}
              >
                <MapPin className="w-3.5 h-3.5 text-[#22C55E]" />
                <span>Pin My iPhone GPS</span>
              </button>
            </div>

            <button
              type="submit"
              disabled={busy}
              className={`w-full py-3.5 rounded-2xl bg-[#0A0A0A] text-white text-[13px] font-extrabold ${APPLE_BTN}`}
            >
              {busy ? 'Creating Vault...' : 'Create & Fund Escrow Vault'}
            </button>
          </form>
        </div>
      )}

      {isOwner && deleteProjectConfirm && activeProj && (
        <div className="fixed inset-0 z-50 bg-black/45 backdrop-blur-md flex items-center justify-center p-4">
          <div className={`w-full max-w-sm rounded-3xl ${GLASS_MODAL} p-5 space-y-4 animate-krm-sheet`}>
            <h3 className="text-lg font-black text-[#0A0A0A]">
              Remove Project?
            </h3>
            <p className="text-[13px] text-[#3F3F46] leading-relaxed">
              This will permanently remove{' '}
              <strong className="text-[#0A0A0A]">{activeProj.name_en}</strong> and its order history from the app.
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setDeleteProjectConfirm(false)}
                className={`flex-1 py-3 rounded-xl ${SMOKED_WELL} text-xs font-extrabold text-[#0A0A0A] ${APPLE_BTN}`}
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={handleDeleteProject}
                className={`flex-1 py-3 rounded-xl bg-[#DC2626] text-white text-xs font-extrabold ${APPLE_BTN}`}
              >
                {busy ? 'Deleting...' : 'Delete Project'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}