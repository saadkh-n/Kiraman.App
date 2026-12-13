'use client';

import React, { useState, useMemo } from 'react';
import {
  ShieldCheck, ShieldAlert, Lock, MapPin, Camera, Truck,
  Plus, CheckCircle2, Building2, HardHat, Warehouse,
  Globe, AlertTriangle, Navigation, ChevronDown, Wallet,
  Receipt, FileCheck2, UserPlus, Search, Store, Clock,
  ArrowUpRight, X, Star, Phone, MessageSquare, Award,
  Briefcase, Copy, Check, Send, ExternalLink,
  Presentation, RotateCcw, Radio, LogOut, Sparkles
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
} from '@/lib/kiraman';

type RoleType = 'OWNER' | 'CONTRACTOR' | 'SUPPLIER';
type SortOption = 'NEWEST' | 'PRICE_ASC' | 'FASTEST';

interface Profile {
  id: string;
  role: RoleType | string;
  full_name: string;
  business_name: string;
  phone?: string | null;
  city?: string | null;
  area?: string | null;
  specialty_en?: string | null;
  specialty_ur?: string | null;
  pec_category?: string | null;
  rating?: number | null;
  experience_years?: number | null;
}

interface Project {
  id: string;
  owner_id: string;
  sector?: string | null;
  name_en: string;
  name_ur?: string | null;
  location_label?: string | null;
  site_lat: number;
  site_lng: number;
  geofence_radius_m?: number | null;
  total_budget?: number | null;
  escrow_balance?: number | null;
  disbursed_amount?: number | null;
  assigned_contractor_id?: string | null;
  assigned_contractor_name?: string | null;
  status?: string | null;
}

interface MaterialListing {
  id: string;
  supplier_id: string;
  supplier_name: string;
  depot_area?: string | null;
  category: string;
  name_en: string;
  name_ur?: string | null;
  unit_en: string;
  unit_ur?: string | null;
  locked_rate: number;
  stock_qty: number;
  delivery_hours?: number | null;
}

interface EscrowOrder {
  id: string;
  order_code: string;
  project_id: string;
  project_name?: string | null;
  contractor_id: string;
  contractor_name?: string | null;
  supplier_id: string;
  supplier_name?: string | null;
  listing_id?: string | null;
  material_name_en: string;
  material_name_ur?: string | null;
  unit_en: string;
  unit_ur?: string | null;
  ordered_qty: number;
  unit_price: number;
  total_cost: number;
  status: string;
  waybill_code?: string | null;
  dispatched_at?: string | null;
  delivered_qty?: number | null;
  photo_dhash?: string | null;
  pod_lat?: number | null;
  pod_lng?: number | null;
  pod_distance_m?: number | null;
  settled_amount?: number | null;
}

interface FraudLog {
  id: string;
  project_id?: string | null;
  project_name?: string | null;
  actor_role: string;
  actor_name: string;
  violation_code: string;
  severity?: string | null;
  summary_en: string;
  summary_ur?: string | null;
  evidence_json?: Record<string, unknown> | null;
  created_at: string;
}

const MATERIAL_CATEGORIES = [
  'All',
  'Structural',
  'Steel & Rebar',
  'Aggregates & Sand',
  'Masonry & Blocks',
  'Electrical & Plumbing',
  'Finishing',
];

function hammingDistanceHex(hashA: string, hashB: string): number {
  if (!hashA || !hashB || hashA.length !== hashB.length) return 64;
  let dist = 0;
  for (let i = 0; i < hashA.length; i++) {
    const xor = parseInt(hashA[i], 16) ^ parseInt(hashB[i], 16);
    dist += xor.toString(2).split('1').length - 1;
  }
  return dist;
}

function generateWaybillCode(): string {
  return `WB-${Math.floor(100000 + Math.random() * 900000)}`;
}

function nextClientId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`;
}

function generateDemoDHash(): string {
  return (
    Math.random().toString(16).slice(2, 10).padEnd(8, 'a') +
    Math.random().toString(16).slice(2, 10).padEnd(8, '4')
  );
}

function getContractorShowcase(contractor: Profile) {
  const city = contractor.city || 'Lahore';
  const area = contractor.area || 'Main Sector';
  const exp = Number(contractor.experience_years || 10);
  const rating = Number(contractor.rating || 4.8).toFixed(1);
  const completedCount = Math.max(6, exp * 2 + 3);
  const reviewCount = Math.max(12, exp * 4 + 7);

  const portfolio = [
    {
      title: `${area} Commercial Plaza & Basement`,
      scope: contractor.specialty_en || 'Grey Structure & RCC Frame',
      value: 'PKR 48.5M',
      year: '2025',
      status: 'Escrow Verified • 100% On-Time',
    },
    {
      title: `${city} Modern 1-Kanal Smart Residence`,
      scope: 'Turnkey Structural & MEP Execution',
      value: 'PKR 26.0M',
      year: '2024',
      status: 'Zero BOQ Variance',
    },
    {
      title: `${city} Industrial Warehouse Complex`,
      scope: 'Deep Piling, Truss & Industrial Flooring',
      value: 'PKR 72.0M',
      year: '2023',
      status: 'PEC Certified Handover',
    },
  ];

  const tags = [
    contractor.pec_category ? `PEC ${contractor.pec_category}` : 'PEC Licensed',
    'BOQ Rate-Locked',
    'GPS PoD Verified',
    `${exp}+ Yrs Exp`,
  ];

  return { rating, completedCount, reviewCount, portfolio, tags };
}

function buildPresentationSeed(): {
  profiles: Profile[];
  projects: Project[];
  listings: MaterialListing[];
  orders: EscrowOrder[];
  fraudLogs: FraudLog[];
} {
  const profiles: Profile[] = [
    {
      id: 'demo-owner-1',
      role: 'OWNER',
      full_name: 'Saad Khan Niazi',
      business_name: 'Niazi Developments',
      phone: '+92 300 9401122',
      city: 'Lahore',
      area: 'DHA Phase 6',
      specialty_en: 'Commercial & High-Rise Real Estate Developer',
      specialty_ur: 'کمرشل اور ہائی رائز ڈیولپر',
      rating: 5.0,
      experience_years: 9,
    },
    {
      id: 'demo-con-1',
      role: 'CONTRACTOR',
      full_name: 'Tariq Mahmood',
      business_name: 'Chenab Infrastructure Builders',
      phone: '+92 300 8412290',
      city: 'Lahore',
      area: 'DHA Phase 6',
      specialty_en: 'Commercial & High-Rise Grey Structure',
      specialty_ur: 'کمرشل اور ہائی رائز گرے اسٹرکچر',
      pec_category: 'C-1',
      rating: 4.9,
      experience_years: 14,
    },
    {
      id: 'demo-con-2',
      role: 'CONTRACTOR',
      full_name: 'Usman Farooq',
      business_name: 'Niazi & Sons Civil Works',
      phone: '+92 321 9451102',
      city: 'Faisalabad',
      area: 'Canal Road',
      specialty_en: 'Turnkey Residential & Industrial Villas',
      specialty_ur: 'ٹرن کی رہائشی اور انڈسٹریل تعمیرات',
      pec_category: 'C-2',
      rating: 4.8,
      experience_years: 11,
    },
    {
      id: 'demo-con-3',
      role: 'CONTRACTOR',
      full_name: 'Kamran Siddiqui',
      business_name: 'Ravi Piling & Concrete Co.',
      phone: '+92 333 4109821',
      city: 'Lahore',
      area: 'Johar Town',
      specialty_en: 'Deep Foundations, Raft & RCC Frames',
      specialty_ur: 'بنیادیں اور آر سی سی اسٹرکچر',
      pec_category: 'C-A',
      rating: 4.9,
      experience_years: 18,
    },
    {
      id: 'demo-con-4',
      role: 'CONTRACTOR',
      full_name: 'Bilal Ahmed',
      business_name: 'Margalla MEP & Finishing',
      phone: '+92 301 5520934',
      city: 'Islamabad',
      area: 'Sector I-9',
      specialty_en: 'Electrical, Plumbing & Interior Finishing',
      specialty_ur: 'الیکٹریکل، پلمبنگ اور فنشنگ',
      pec_category: 'C-4',
      rating: 4.7,
      experience_years: 8,
    },
    {
      id: 'demo-sup-1',
      role: 'SUPPLIER',
      full_name: 'Haji Muhammad Akram',
      business_name: 'Lahore Cement & Masonry Depot',
      phone: '+92 300 4221908',
      city: 'Lahore',
      area: 'Raiwind Road Depot',
      specialty_en: 'Authorized OPC/SRC Cement & Kiln Bricks',
      specialty_ur: 'سیمنٹ اور اول اینٹوں کا مجاز ڈپو',
      rating: 4.9,
      experience_years: 16,
    },
    {
      id: 'demo-sup-2',
      role: 'SUPPLIER',
      full_name: 'Sheikh Zafar Iqbal',
      business_name: 'Badami Bagh Steel & Rebar Yard',
      phone: '+92 321 8840123',
      city: 'Lahore',
      area: 'Badami Bagh Yard',
      specialty_en: 'Grade-60 Deformed Billet Steel & Binding Wire',
      specialty_ur: 'گریڈ 60 سریا اور بائنڈنگ وائر',
      rating: 4.8,
      experience_years: 20,
    },
    {
      id: 'demo-sup-3',
      role: 'SUPPLIER',
      full_name: 'Malik Nasir Abbas',
      business_name: 'Sargodha Crush & Ravi Sand Co.',
      phone: '+92 302 7719044',
      city: 'Lahore',
      area: 'Thokar Niaz Baig',
      specialty_en: 'Margalla Crush, Lawrencepur Sand & Sub-base',
      specialty_ur: 'مارگلہ کرش اور لارنس پور ریت',
      rating: 4.7,
      experience_years: 12,
    },
    {
      id: 'demo-sup-4',
      role: 'SUPPLIER',
      full_name: 'Adeel Raza',
      business_name: 'Shahdara MEP & Paint Supply',
      phone: '+92 334 6190288',
      city: 'Lahore',
      area: 'Shahdara Industrial Zone',
      specialty_en: 'PPRC Pipes, Copper Cables & Exterior Finishes',
      specialty_ur: 'پی پی آر سی پائپ، کاپر کیبل اور پینٹ',
      rating: 4.8,
      experience_years: 9,
    },
  ];

  const projects: Project[] = [
    {
      id: 'demo-proj-1',
      owner_id: 'demo-owner-1',
      sector: 'COMMERCIAL',
      name_en: 'Al-Kabir Commercial Tower (DHA Phase 6)',
      name_ur: 'الکبیر کمرشل ٹاور (ڈی ایچ اے فیز 6)',
      location_label: 'Main Boulevard, DHA Phase 6, Lahore',
      site_lat: 31.4697,
      site_lng: 74.2728,
      geofence_radius_m: 150,
      total_budget: 15000000,
      escrow_balance: 13200000,
      disbursed_amount: 1800000,
      assigned_contractor_id: 'demo-con-1',
      assigned_contractor_name: 'Chenab Infrastructure Builders',
      status: 'ACTIVE',
    },
  ];

  const listings: MaterialListing[] = [
    {
      id: 'demo-list-1',
      supplier_id: 'demo-sup-1',
      supplier_name: 'Lahore Cement & Masonry Depot',
      depot_area: 'Raiwind Road Depot',
      category: 'Structural',
      name_en: 'OPC Grade-53 Cement (50kg Bag)',
      name_ur: 'او پی سی گریڈ 53 سیمنٹ (50 کلو بوری)',
      unit_en: 'Bag (50kg)',
      unit_ur: 'بوری (50 کلو)',
      locked_rate: 1560,
      stock_qty: 2500,
      delivery_hours: 4,
    },
    {
      id: 'demo-list-2',
      supplier_id: 'demo-sup-1',
      supplier_name: 'Lahore Cement & Masonry Depot',
      depot_area: 'Raiwind Road Depot',
      category: 'Masonry & Blocks',
      name_en: 'First-Class Awwal Clay Bricks',
      name_ur: 'اول پکی اینٹیں (فی ہزار)',
      unit_en: '1,000 Bricks',
      unit_ur: 'ہزار اینٹیں',
      locked_rate: 18500,
      stock_qty: 150,
      delivery_hours: 8,
    },
    {
      id: 'demo-list-3',
      supplier_id: 'demo-sup-2',
      supplier_name: 'Badami Bagh Steel & Rebar Yard',
      depot_area: 'Badami Bagh Yard',
      category: 'Steel & Rebar',
      name_en: 'Grade-60 Deformed Steel Rebar (12mm/16mm)',
      name_ur: 'گریڈ 60 سریا (12 اور 16 ملی میٹر)',
      unit_en: 'Metric Ton',
      unit_ur: 'میٹرک ٹن',
      locked_rate: 258000,
      stock_qty: 85,
      delivery_hours: 6,
    },
    {
      id: 'demo-list-4',
      supplier_id: 'demo-sup-2',
      supplier_name: 'Badami Bagh Steel & Rebar Yard',
      depot_area: 'Badami Bagh Yard',
      category: 'Steel & Rebar',
      name_en: '18-Gauge Annealed Binding Wire',
      name_ur: 'بائنڈنگ وائر (18 گیج)',
      unit_en: 'kg',
      unit_ur: 'کلوگرام',
      locked_rate: 340,
      stock_qty: 1500,
      delivery_hours: 4,
    },
    {
      id: 'demo-list-5',
      supplier_id: 'demo-sup-3',
      supplier_name: 'Sargodha Crush & Ravi Sand Co.',
      depot_area: 'Thokar Niaz Baig',
      category: 'Aggregates & Sand',
      name_en: 'Sargodha Plant Crush (1/2" - 3/4")',
      name_ur: 'سرگودھا پلانٹ کرش بجری',
      unit_en: 'CFT',
      unit_ur: 'مکعب فٹ',
      locked_rate: 165,
      stock_qty: 18000,
      delivery_hours: 5,
    },
    {
      id: 'demo-list-6',
      supplier_id: 'demo-sup-3',
      supplier_name: 'Sargodha Crush & Ravi Sand Co.',
      depot_area: 'Thokar Niaz Baig',
      category: 'Aggregates & Sand',
      name_en: 'Lawrencepur Coarse River Sand',
      name_ur: 'لارنس پور موٹی ریت',
      unit_en: 'CFT',
      unit_ur: 'مکعب فٹ',
      locked_rate: 95,
      stock_qty: 22000,
      delivery_hours: 5,
    },
    {
      id: 'demo-list-7',
      supplier_id: 'demo-sup-4',
      supplier_name: 'Shahdara MEP & Paint Supply',
      depot_area: 'Shahdara Industrial Zone',
      category: 'Electrical & Plumbing',
      name_en: 'PPRC Hot/Cold Pipe 32mm PN-20 (13ft)',
      name_ur: 'پی پی آر سی پائپ 32 ملی میٹر',
      unit_en: 'Length (13ft)',
      unit_ur: 'لینتھ (13 فٹ)',
      locked_rate: 480,
      stock_qty: 900,
      delivery_hours: 6,
    },
    {
      id: 'demo-list-8',
      supplier_id: 'demo-sup-4',
      supplier_name: 'Shahdara MEP & Paint Supply',
      depot_area: 'Shahdara Industrial Zone',
      category: 'Finishing',
      name_en: 'WeatherShield Exterior Emulsion (16L Drum)',
      name_ur: 'ایکسٹیریئر ویدر شیلڈ پینٹ (16 لیٹر)',
      unit_en: 'Drum (16L)',
      unit_ur: 'ڈرم (16 لیٹر)',
      locked_rate: 16200,
      stock_qty: 95,
      delivery_hours: 6,
    },
  ];

  const orders: EscrowOrder[] = [
    {
      id: 'demo-ord-1',
      order_code: 'KRM-8412',
      project_id: 'demo-proj-1',
      project_name: 'Al-Kabir Commercial Tower (DHA Phase 6)',
      contractor_id: 'demo-con-1',
      contractor_name: 'Chenab Infrastructure Builders',
      supplier_id: 'demo-sup-1',
      supplier_name: 'Lahore Cement & Masonry Depot',
      listing_id: 'demo-list-1',
      material_name_en: 'OPC Grade-53 Cement (50kg Bag)',
      material_name_ur: 'او پی سی گریڈ 53 سیمنٹ (50 کلو بوری)',
      unit_en: 'Bag (50kg)',
      unit_ur: 'بوری (50 کلو)',
      ordered_qty: 400,
      unit_price: 1560,
      total_cost: 624000,
      status: 'DISPATCHED',
      waybill_code: 'WB-509241',
    },
    {
      id: 'demo-ord-2',
      order_code: 'KRM-8419',
      project_id: 'demo-proj-1',
      project_name: 'Al-Kabir Commercial Tower (DHA Phase 6)',
      contractor_id: 'demo-con-1',
      contractor_name: 'Chenab Infrastructure Builders',
      supplier_id: 'demo-sup-2',
      supplier_name: 'Badami Bagh Steel & Rebar Yard',
      listing_id: 'demo-list-3',
      material_name_en: 'Grade-60 Deformed Steel Rebar (12mm/16mm)',
      material_name_ur: 'گریڈ 60 سریا (12 اور 16 ملی میٹر)',
      unit_en: 'Metric Ton',
      unit_ur: 'میٹرک ٹن',
      ordered_qty: 5,
      unit_price: 258000,
      total_cost: 1290000,
      status: 'IN_ESCROW',
    },
    {
      id: 'demo-ord-3',
      order_code: 'KRM-8425',
      project_id: 'demo-proj-1',
      project_name: 'Al-Kabir Commercial Tower (DHA Phase 6)',
      contractor_id: 'demo-con-1',
      contractor_name: 'Chenab Infrastructure Builders',
      supplier_id: 'demo-sup-3',
      supplier_name: 'Sargodha Crush & Ravi Sand Co.',
      listing_id: 'demo-list-5',
      material_name_en: 'Sargodha Plant Crush (1/2" - 3/4")',
      material_name_ur: 'سرگودھا پلانٹ کرش بجری',
      unit_en: 'CFT',
      unit_ur: 'مکعب فٹ',
      ordered_qty: 2000,
      unit_price: 165,
      total_cost: 330000,
      status: 'PENDING_APPROVAL',
    },
  ];

  const fraudLogs: FraudLog[] = [
    {
      id: 'demo-log-1',
      project_id: 'demo-proj-1',
      project_name: 'Al-Kabir Commercial Tower (DHA Phase 6)',
      actor_role: 'CONTRACTOR',
      actor_name: 'Chenab Infrastructure Builders',
      violation_code: 'BOQ_RATE_OVERBILLING',
      severity: 'CRITICAL',
      summary_en:
        'Blocked inflated requisition for OPC Grade-53 Cement (50kg Bag): billed PKR 1,850 vs locked BOQ rate PKR 1,560 (+18.6%, +PKR 116,000 variance).',
      summary_ur:
        'او پی سی گریڈ 53 سیمنٹ کے لیے زائد نرخ (PKR 1,850 بمقابلہ مقررہ نرخ PKR 1,560) کا بل مسترد کر دیا گیا۔',
      evidence_json: {
        material: 'OPC Grade-53 Cement (50kg Bag)',
        supplier: 'Lahore Cement & Masonry Depot',
        locked_rate: 1560,
        attempted_rate: 1850,
        quantity: 400,
        blocked_overcharge_pkr: 116000,
      },
      created_at: '2026-12-13T10:45:00.000Z',
    },
  ];

  return { profiles, projects, listings, orders, fraudLogs };
}

export default function KiramanCleanSlateApp() {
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
    selectProfile,
    currentProject,
    selectProject,
    refresh,
  } = useKiramanSync();

  const isUr = lang === 'ur';

  // Presentation Safe Mode & First-Time Launch Screen Controls
  const [forceLaunchScreen, setForceLaunchScreen] = useState(false);
  const [presentationMode, setPresentationMode] = useState(false);
  const [demoProfiles, setDemoProfiles] = useState<Profile[]>([]);
  const [demoProjects, setDemoProjects] = useState<Project[]>([]);
  const [demoListings, setDemoListings] = useState<MaterialListing[]>([]);
  const [demoOrders, setDemoOrders] = useState<EscrowOrder[]>([]);
  const [demoFraudLogs, setDemoFraudLogs] = useState<FraudLog[]>([]);
  const [demoUserId, setDemoUserId] = useState<string>('');
  const [demoProjectId, setDemoProjectId] = useState<string>('');

  // Unified Data Sources (Live Supabase vs Presentation Safe Mode)
  const activeProfiles: Profile[] = presentationMode
    ? demoProfiles
    : (profiles as Profile[]);
  const activeProjects: Project[] = presentationMode
    ? demoProjects
    : (projects as Project[]);
  const activeListings: MaterialListing[] = presentationMode
    ? demoListings
    : (listings as MaterialListing[]);
  const activeOrders: EscrowOrder[] = presentationMode
    ? demoOrders
    : (orders as EscrowOrder[]);
  const activeFraudLogs: FraudLog[] = presentationMode
    ? demoFraudLogs
    : (fraudLogs as FraudLog[]);

  const activeUser = useMemo<Profile | null>(() => {
    if (forceLaunchScreen) return null;
    if (!presentationMode) return (currentUser as Profile | null) || null;
    return (
      demoProfiles.find((p) => p.id === demoUserId) ||
      demoProfiles[0] ||
      null
    );
  }, [forceLaunchScreen, presentationMode, currentUser, demoProfiles, demoUserId]);

  const switchStakeholder = (id: string) => {
    setForceLaunchScreen(false);
    if (presentationMode) {
      setDemoUserId(id);
    } else {
      selectProfile(id);
    }
  };

  const switchProject = (id: string) => {
    if (presentationMode) {
      setDemoProjectId(id);
    } else {
      selectProject(id);
    }
  };

  // Return to First-Time App Launch Screen
  const returnToFirstLaunch = (cleanSandbox = false) => {
    setShowRoleMenu(false);
    setActiveTab('WORKSPACE');
    setBanner(null);

    if (cleanSandbox) {
      const seed = buildPresentationSeed();
      setDemoProfiles(seed.profiles.filter((p) => p.role !== 'OWNER'));
      setDemoProjects([]);
      setDemoListings(seed.listings);
      setDemoOrders([]);
      setDemoFraudLogs([]);
      setDemoUserId('');
      setDemoProjectId('');
      setPresentationMode(true);
    }

    setForceLaunchScreen(true);
    triggerFeedback?.('success');
  };

  const enterPresentationMode = () => {
    const seed = buildPresentationSeed();
    setDemoProfiles(seed.profiles);
    setDemoProjects(seed.projects);
    setDemoListings(seed.listings);
    setDemoOrders(seed.orders);
    setDemoFraudLogs(seed.fraudLogs);
    setDemoUserId('demo-owner-1');
    setDemoProjectId('demo-proj-1');
    setPresentationMode(true);
    setForceLaunchScreen(false);
    setActiveTab('WORKSPACE');
    triggerFeedback?.('success');
    setBanner({
      type: 'success',
      title: isUr
        ? 'پریزنٹیشن سیف موڈ فعال ہو گیا'
        : 'Presentation Safe Mode Active',
      detail: isUr
        ? 'آف لائن اور انڈور ڈیمو کے لیے مکمل ڈیٹا، GPS اور کیمرہ سمیولیٹرز تیار ہیں۔'
        : 'Zero-latency sandbox loaded with Owner vault, 4 contractors, 4 supplier stores, and 1-click GPS/Camera simulators.',
    });
  };

  const togglePresentationMode = () => {
    if (!presentationMode) {
      enterPresentationMode();
    } else {
      setPresentationMode(false);
      setForceLaunchScreen(false);
      setBanner({
        type: 'warning',
        title: isUr ? 'لائیو ڈیٹا بیس موڈ بحال' : 'Returned to Live Supabase Mode',
        detail: isUr
          ? 'اب تمام تبدیلیاں براہِ راست لائیو ڈیٹا بیس میں محفوظ ہوں گی۔'
          : 'Connected back to live Supabase database and hardware sensors.',
      });
    }
  };

  // Navigation & Marketplace States
  const [activeTab, setActiveTab] = useState<'WORKSPACE' | 'MARKETPLACE' | 'LEDGER'>('WORKSPACE');
  const [marketSubTab, setMarketSubTab] = useState<'CONTRACTORS' | 'SUPPLIERS' | 'MATERIALS'>('CONTRACTORS');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [sortBy, setSortBy] = useState<SortOption>('NEWEST');

  // Rich Profile Inspection Modals
  const [inspectContractor, setInspectContractor] = useState<Profile | null>(null);
  const [inspectSupplier, setInspectSupplier] = useState<Profile | null>(null);
  const [copiedPhone, setCopiedPhone] = useState<string | null>(null);
  const [inquiryMessage, setInquiryMessage] = useState('');
  const [inquirySentTo, setInquirySentTo] = useState<string | null>(null);

  // Action Modals
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [showProjectModal, setShowProjectModal] = useState(false);
  const [showTopUpModal, setShowTopUpModal] = useState(false);
  const [showRoleMenu, setShowRoleMenu] = useState(false);
  const [busy, setBusy] = useState(false);
  const [banner, setBanner] = useState<{
    type: 'success' | 'error' | 'warning';
    title: string;
    detail: string;
  } | null>(null);

  // Registration Form State
  const [regRole, setRegRole] = useState<RoleType>('OWNER');
  const [regFullName, setRegFullName] = useState('');
  const [regBusinessName, setRegBusinessName] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regCity, setRegCity] = useState('Lahore');
  const [regArea, setRegArea] = useState('');
  const [regPec, setRegPec] = useState('C-4');

  // Quick-Fill Helper for Stage Rehearsals
  const fillStagePersona = () => {
    setRegRole('OWNER');
    setRegFullName('Saad Khan Niazi');
    setRegBusinessName('Niazi Developments');
    setRegPhone('+92 300 9401122');
    setRegCity('Lahore');
    setRegArea('DHA Phase 6');
    setRegPec('C-1');
    triggerFeedback?.('success');
  };

  // New Project Form State
  const [projNameEn, setProjNameEn] = useState('');
  const [projNameUr, setProjNameUr] = useState('');
  const [projLocation, setProjLocation] = useState('');
  const [projLat, setProjLat] = useState('');
  const [projLng, setProjLng] = useState('');
  const [projRadius, setProjRadius] = useState('150');
  const [projBudget, setProjBudget] = useState('');
  const [projContractorId, setProjContractorId] = useState('');
  const [topUpAmount, setTopUpAmount] = useState('');

  // Supplier Listing Form State
  const [matCategory, setMatCategory] = useState('Structural');
  const [matNameEn, setMatNameEn] = useState('');
  const [matNameUr, setMatNameUr] = useState('');
  const [matUnitEn, setMatUnitEn] = useState('Bag (50kg)');
  const [matUnitUr, setMatUnitUr] = useState('بوری (50 کلو)');
  const [matRate, setMatRate] = useState('');
  const [matStock, setMatStock] = useState('');
  const [matHours, setMatHours] = useState('6');

  // Contractor Requisition Form State
  const [selectedListingId, setSelectedListingId] = useState('');
  const [reqQty, setReqQty] = useState('');
  const [reqProposedRate, setReqProposedRate] = useState('');

  // Derived Collections
  const contractors = useMemo(
    () => activeProfiles.filter((p) => p.role === 'CONTRACTOR'),
    [activeProfiles]
  );

  const suppliers = useMemo(
    () => activeProfiles.filter((p) => p.role === 'SUPPLIER'),
    [activeProfiles]
  );

  const visibleProjects = useMemo(() => {
    if (!activeUser) return activeProjects;
    if (activeUser.role === 'OWNER') {
      return activeProjects.filter((p) => p.owner_id === activeUser.id);
    }
    if (activeUser.role === 'CONTRACTOR') {
      const assigned = activeProjects.filter(
        (p) => p.assigned_contractor_id === activeUser.id
      );
      return assigned.length > 0 ? assigned : activeProjects;
    }
    return activeProjects;
  }, [activeProjects, activeUser]);

  const activeProj = useMemo<Project | null>(() => {
    const selectedId = presentationMode ? demoProjectId : currentProject?.id;
    if (selectedId && visibleProjects.some((p) => p.id === selectedId)) {
      return visibleProjects.find((p) => p.id === selectedId) || null;
    }
    return visibleProjects[0] || null;
  }, [presentationMode, demoProjectId, currentProject, visibleProjects]);

  const projectOrders = useMemo(() => {
    if (!activeUser) return activeOrders;
    if (activeUser.role === 'SUPPLIER') {
      return activeOrders.filter((o) => o.supplier_id === activeUser.id);
    }
    if (activeProj) {
      return activeOrders.filter((o) => o.project_id === activeProj.id);
    }
    return [];
  }, [activeOrders, activeUser, activeProj]);

  const myListings = useMemo(() => {
    if (!activeUser || activeUser.role !== 'SUPPLIER') return activeListings;
    return activeListings.filter((l) => l.supplier_id === activeUser.id);
  }, [activeListings, activeUser]);

  // Filtered & Searched Marketplace Items
  const filteredListings = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = activeListings.filter((item) => {
      const matchesCat =
        selectedCategory === 'All' || item.category === selectedCategory;
      if (!matchesCat) return false;
      if (!q) return true;
      return (
        item.name_en?.toLowerCase().includes(q) ||
        item.name_ur?.toLowerCase().includes(q) ||
        item.supplier_name?.toLowerCase().includes(q) ||
        item.depot_area?.toLowerCase().includes(q) ||
        item.category?.toLowerCase().includes(q)
      );
    });

    if (sortBy === 'PRICE_ASC') {
      return [...list].sort(
        (a, b) => Number(a.locked_rate) - Number(b.locked_rate)
      );
    }
    if (sortBy === 'FASTEST') {
      return [...list].sort(
        (a, b) => Number(a.delivery_hours || 6) - Number(b.delivery_hours || 6)
      );
    }
    return list;
  }, [activeListings, searchQuery, selectedCategory, sortBy]);

  const filteredContractors = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return contractors;
    return contractors.filter(
      (c) =>
        c.business_name?.toLowerCase().includes(q) ||
        c.full_name?.toLowerCase().includes(q) ||
        c.city?.toLowerCase().includes(q) ||
        c.area?.toLowerCase().includes(q) ||
        c.specialty_en?.toLowerCase().includes(q) ||
        c.pec_category?.toLowerCase().includes(q)
    );
  }, [contractors, searchQuery]);

  const filteredSuppliers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return suppliers;
    return suppliers.filter((s) => {
      const sItems = activeListings.filter((l) => l.supplier_id === s.id);
      const matchesItem = sItems.some(
        (i) =>
          i.name_en?.toLowerCase().includes(q) ||
          i.category?.toLowerCase().includes(q)
      );
      return (
        matchesItem ||
        s.business_name?.toLowerCase().includes(q) ||
        s.full_name?.toLowerCase().includes(q) ||
        s.city?.toLowerCase().includes(q) ||
        s.area?.toLowerCase().includes(q) ||
        s.specialty_en?.toLowerCase().includes(q)
      );
    });
  }, [suppliers, activeListings, searchQuery]);

  const escrowMetrics = useMemo(() => {
    if (!activeProj) {
      return { total: 0, locked: 0, available: 0, disbursed: 0 };
    }
    const locked = activeOrders
      .filter(
        (o) =>
          o.project_id === activeProj.id &&
          ['PENDING_APPROVAL', 'IN_ESCROW', 'DISPATCHED', 'POD_UPLOADED'].includes(
            o.status
          )
      )
      .reduce((sum, o) => sum + Number(o.total_cost || 0), 0);

    const balance = Number(activeProj.escrow_balance || 0);
    const disbursed = Number(activeProj.disbursed_amount || 0);
    const total = Number(activeProj.total_budget || 0);
    const available = Math.max(0, balance - locked);

    return { total, locked, available, disbursed };
  }, [activeProj, activeOrders]);

  // Helper: Copy Phone & Send Direct Inquiry
  const handleCopyPhone = (phone: string) => {
    navigator.clipboard?.writeText(phone);
    setCopiedPhone(phone);
    triggerFeedback?.('success');
    setTimeout(() => setCopiedPhone(null), 2000);
  };

  const handleSendDirectInquiry = (e: React.FormEvent, recipientName: string) => {
    e.preventDefault();
    if (!inquiryMessage.trim()) return;
    setInquirySentTo(recipientName);
    setInquiryMessage('');
    triggerFeedback?.('success');
    setBanner({
      type: 'success',
      title: isUr
        ? `پیغام ${recipientName} کو بھیج دیا گیا`
        : `Direct Inquiry Dispatched to ${recipientName}`,
      detail: isUr
        ? 'آپ کا پروجیکٹ پیغام اور رابطہ تفصیلات شیئر کر دی گئی ہیں۔'
        : 'Your project brief and verified Kiraman workspace ID have been shared.',
    });
  };

  // Helper: Capture Hardware GPS (or Instant Site Pin in Presentation Mode)
  const captureDeviceGPS = (onSuccess: (lat: number, lng: number) => void) => {
    if (presentationMode) {
      onSuccess(31.4697, 74.2728);
      triggerFeedback?.('success');
      return;
    }

    if (!navigator.geolocation) {
      setBanner({
        type: 'error',
        title: isUr ? 'جی پی ایس دستیاب نہیں' : 'Geolocation Unavailable',
        detail: isUr
          ? 'آپ کا براؤزر لوکیشن سروسز کو سپورٹ نہیں کرتا۔'
          : 'Your browser does not support hardware geolocation.',
      });
      return;
    }
    setBusy(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setBusy(false);
        onSuccess(
          Number(pos.coords.latitude.toFixed(6)),
          Number(pos.coords.longitude.toFixed(6))
        );
        triggerFeedback?.('success');
      },
      (err) => {
        setBusy(false);
        setBanner({
          type: 'error',
          title: isUr ? 'لوکیشن تک رسائی مسترد' : 'GPS Permission Denied',
          detail: err.message,
        });
      },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 0 }
    );
  };

  // Action 1: Register Stakeholder Profile
  const handleRegisterProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!regFullName.trim() || !regBusinessName.trim()) return;

    const payload = {
      role: regRole,
      full_name: regFullName.trim(),
      business_name: regBusinessName.trim(),
      phone: regPhone.trim() || '+92 300 0000000',
      city: regCity.trim() || 'Lahore',
      area: regArea.trim() || null,
      specialty_en:
        regRole === 'OWNER'
          ? 'Real Estate & Infrastructure Developer'
          : regRole === 'CONTRACTOR'
          ? 'Civil & Structural Execution'
          : 'Tier-1 Building Materials Depot',
      specialty_ur:
        regRole === 'OWNER'
          ? 'تعمیراتی منصوبہ مالک'
          : regRole === 'CONTRACTOR'
          ? 'سول اینڈ اسٹرکچرل ٹھیکیدار'
          : 'تعمیراتی میٹریل سپلائر',
      pec_category: regRole === 'CONTRACTOR' ? regPec : null,
      rating: 4.9,
      experience_years: 10,
    };

    if (presentationMode) {
      const newProfile: Profile = { id: nextClientId('demo-prof'), ...payload };
      setDemoProfiles((prev) => [newProfile, ...prev]);
      setDemoUserId(newProfile.id);
      setForceLaunchScreen(false);
      setRegFullName('');
      setRegBusinessName('');
      setRegPhone('');
      setRegArea('');
      setShowProfileModal(false);
      triggerFeedback?.('success');
      setBanner({
        type: 'success',
        title: isUr ? 'پروفائل فعال ہو گیا' : 'New Workspace Created',
        detail: `${newProfile.business_name} (${newProfile.role}) initialized from zero.`,
      });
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
      setBanner({
        type: 'error',
        title: 'Registration Failed',
        detail: error.message,
      });
      return;
    }

    await refresh();
    if (data) selectProfile(data.id);
    setForceLaunchScreen(false);
    setRegFullName('');
    setRegBusinessName('');
    setRegPhone('');
    setRegArea('');
    setShowProfileModal(false);
    triggerFeedback?.('success');
    setBanner({
      type: 'success',
      title: isUr ? 'پروفائل فعال ہو گیا' : 'Workspace Activated',
      detail: `${data.business_name} (${data.role})`,
    });
  };

  // Action 2: Create Geofenced Escrow Project (Owner)
  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeUser || !projNameEn.trim() || !projLat || !projLng) return;

    const latNum = parseFloat(projLat);
    const lngNum = parseFloat(projLng);
    const budgetNum = parseFloat(projBudget) || 0;
    const radiusNum = parseInt(projRadius, 10) || 150;

    if (Number.isNaN(latNum) || Number.isNaN(lngNum)) {
      setBanner({
        type: 'error',
        title: 'Invalid Coordinates',
        detail: 'Enter valid numeric latitude and longitude values.',
      });
      return;
    }

    const assignedContractor = contractors.find(
      (c) => c.id === projContractorId
    );

    const newProjPayload = {
      owner_id: activeUser.id,
      sector: 'COMMERCIAL',
      name_en: projNameEn.trim(),
      name_ur: projNameUr.trim() || projNameEn.trim(),
      location_label: projLocation.trim() || `${latNum}, ${lngNum}`,
      site_lat: latNum,
      site_lng: lngNum,
      geofence_radius_m: radiusNum,
      total_budget: budgetNum,
      escrow_balance: budgetNum,
      disbursed_amount: 0,
      assigned_contractor_id: assignedContractor?.id || null,
      assigned_contractor_name: assignedContractor?.business_name || null,
      status: 'ACTIVE',
    };

    if (presentationMode) {
      const created: Project = { id: nextClientId('demo-proj'), ...newProjPayload };
      setDemoProjects((prev) => [created, ...prev]);
      setDemoProjectId(created.id);
      setProjNameEn('');
      setProjNameUr('');
      setProjLocation('');
      setProjBudget('');
      setShowProjectModal(false);
      triggerFeedback?.('success');
      setBanner({
        type: 'success',
        title: isUr ? 'منصوبہ اور ایسکرو والٹ تیار' : 'Site Anchored & Escrow Funded',
        detail: `${created.name_en} — ${radiusNum}m GPS Geofence`,
      });
      return;
    }

    setBusy(true);
    const { data, error } = await supabase
      .from('projects')
      .insert(newProjPayload)
      .select()
      .single();

    setBusy(false);
    if (error) {
      setBanner({
        type: 'error',
        title: 'Project Creation Error',
        detail: error.message,
      });
      return;
    }

    await refresh();
    if (data) selectProject(data.id);
    setProjNameEn('');
    setProjNameUr('');
    setProjLocation('');
    setProjBudget('');
    setShowProjectModal(false);
    triggerFeedback?.('success');
    setBanner({
      type: 'success',
      title: isUr ? 'منصوبہ اور ایسکرو والٹ تیار' : 'Site Anchored & Escrow Funded',
      detail: `${data.name_en} — ${radiusNum}m GPS Geofence`,
    });
  };

  // Action 3: Top Up Project Escrow Vault
  const handleTopUpEscrow = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeProj) return;
    const addAmt = parseFloat(topUpAmount);
    if (!addAmt || addAmt <= 0) return;

    if (presentationMode) {
      setDemoProjects((prev) =>
        prev.map((p) =>
          p.id === activeProj.id
            ? {
                ...p,
                total_budget: Number(p.total_budget || 0) + addAmt,
                escrow_balance: Number(p.escrow_balance || 0) + addAmt,
              }
            : p
        )
      );
      setTopUpAmount('');
      setShowTopUpModal(false);
      triggerFeedback?.('success');
      setBanner({
        type: 'success',
        title: isUr ? 'ایسکرو فنڈز شامل کر دیے گئے' : 'Escrow Vault Funded',
        detail: `+${formatPKR(addAmt)} added to ${activeProj.name_en}`,
      });
      return;
    }

    setBusy(true);
    const { error } = await supabase
      .from('projects')
      .update({
        total_budget: Number(activeProj.total_budget || 0) + addAmt,
        escrow_balance: Number(activeProj.escrow_balance || 0) + addAmt,
      })
      .eq('id', activeProj.id);

    setBusy(false);
    if (!error) {
      await refresh();
      setTopUpAmount('');
      setShowTopUpModal(false);
      triggerFeedback?.('success');
      setBanner({
        type: 'success',
        title: isUr ? 'ایسکرو فنڈز شامل کر دیے گئے' : 'Escrow Vault Funded',
        detail: `+${formatPKR(addAmt)} added to ${activeProj.name_en}`,
      });
    }
  };

  // Action 4: Assign Contractor to Project
  const handleAssignContractor = async (contractorId: string) => {
    if (!activeProj || !contractorId) return;
    const contractor = contractors.find((c) => c.id === contractorId);
    if (!contractor) return;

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
      triggerFeedback?.('success');
      setBanner({
        type: 'success',
        title: isUr ? 'ٹھیکیدار تفویض کر دیا گیا' : 'Contractor Hired & Assigned',
        detail: `${contractor.business_name} assigned to ${activeProj.name_en}`,
      });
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
    if (!error) {
      await refresh();
      triggerFeedback?.('success');
      setBanner({
        type: 'success',
        title: isUr ? 'ٹھیکیدار تفویض کر دیا گیا' : 'Contractor Hired & Assigned',
        detail: `${contractor.business_name} assigned to ${activeProj.name_en}`,
      });
    }
  };

  // Action 5: Publish Supplier BOQ Listing
  const handleCreateListing = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeUser || !matNameEn.trim() || !matRate || !matStock) return;

    const rateNum = parseFloat(matRate);
    const stockNum = parseFloat(matStock);
    if (rateNum <= 0 || stockNum <= 0) return;

    const payload = {
      supplier_id: activeUser.id,
      supplier_name: activeUser.business_name,
      depot_area: activeUser.area || activeUser.city || 'Main Depot',
      category: matCategory,
      name_en: matNameEn.trim(),
      name_ur: matNameUr.trim() || matNameEn.trim(),
      unit_en: matUnitEn.trim(),
      unit_ur: matUnitUr.trim() || matUnitEn.trim(),
      locked_rate: rateNum,
      stock_qty: stockNum,
      delivery_hours: parseInt(matHours, 10) || 6,
    };

    if (presentationMode) {
      setDemoListings((prev) => [
        { id: nextClientId('demo-list'), ...payload },
        ...prev,
      ]);
      setMatNameEn('');
      setMatNameUr('');
      setMatRate('');
      setMatStock('');
      triggerFeedback?.('success');
      setBanner({
        type: 'success',
        title: isUr ? 'مواد کی فہرست شائع ہو گئی' : 'BOQ Rate Published to Storefront',
        detail: `${matNameEn} @ ${formatPKR(rateNum)} / ${matUnitEn}`,
      });
      return;
    }

    setBusy(true);
    const { error } = await supabase.from('supplier_listings').insert(payload);

    setBusy(false);
    if (error) {
      setBanner({
        type: 'error',
        title: 'Catalog Error',
        detail: error.message,
      });
      return;
    }

    await refresh();
    setMatNameEn('');
    setMatNameUr('');
    setMatRate('');
    setMatStock('');
    triggerFeedback?.('success');
    setBanner({
      type: 'success',
      title: isUr ? 'مواد کی فہرست شائع ہو گئی' : 'BOQ Rate Published to Storefront',
      detail: `${matNameEn} @ ${formatPKR(rateNum)} / ${matUnitEn}`,
    });
  };

  // Action 6: Submit Contractor BOQ Requisition (Security Gate #1: Rate-Lock Overbilling)
  const handleCreateRequisition = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeUser || !activeProj || !selectedListingId) return;

    const listing = activeListings.find((l) => l.id === selectedListingId);
    if (!listing) return;

    const qty = parseFloat(reqQty);
    const proposedRate = parseFloat(reqProposedRate);
    if (!qty || qty <= 0 || !proposedRate || proposedRate <= 0) return;

    if (qty > Number(listing.stock_qty)) {
      setBanner({
        type: 'warning',
        title: isUr ? 'اسٹاک ناکافی ہے' : 'Insufficient Depot Stock',
        detail: `Available: ${listing.stock_qty} ${listing.unit_en}`,
      });
      return;
    }

    const lockedRate = Number(listing.locked_rate);
    if (proposedRate > lockedRate) {
      const inflationDelta = (proposedRate - lockedRate) * qty;
      const pctOver = (((proposedRate - lockedRate) / lockedRate) * 100).toFixed(1);

      const fraudEntry: FraudLog = {
        id: nextClientId('fraud'),
        project_id: activeProj.id,
        project_name: activeProj.name_en,
        actor_role: 'CONTRACTOR',
        actor_name: activeUser.business_name,
        violation_code: 'BOQ_RATE_OVERBILLING',
        severity: 'CRITICAL',
        summary_en: `Blocked inflated requisition for ${listing.name_en}: billed ${formatPKR(proposedRate)} vs locked BOQ rate ${formatPKR(lockedRate)} (+${pctOver}%, +${formatPKR(inflationDelta)} variance).`,
        summary_ur: `${listing.name_ur} کے لیے زائد نرخ (${formatPKR(proposedRate)} بمقابلہ مقررہ نرخ ${formatPKR(lockedRate)}) کا بل مسترد کر دیا گیا۔`,
        evidence_json: {
          material: listing.name_en,
          supplier: listing.supplier_name,
          locked_rate: lockedRate,
          attempted_rate: proposedRate,
          quantity: qty,
          blocked_overcharge_pkr: inflationDelta,
        },
        created_at: new Date().toISOString(),
      };

      if (presentationMode) {
        setDemoFraudLogs((prev) => [fraudEntry, ...prev]);
      } else {
        await supabase.from('fraud_logs').insert(Object.fromEntries(Object.entries(fraudEntry).filter(([k]) => k !== 'id')));
        await refresh();
      }

      triggerFeedback?.('alert');
      setBanner({
        type: 'error',
        title: isUr
          ? 'سیکیورٹی بلاک: مقررہ نرخ سے زائد بلنگ'
          : 'SECURITY INTERCEPT: BOQ Overbilling Blocked',
        detail: isUr
          ? `منظور شدہ نرخ ${formatPKR(lockedRate)} ہے، آپ نے ${formatPKR(proposedRate)} درج کیا۔ واقعہ آڈٹ لیجر میں درج ہو گیا۔`
          : `Attempted ${formatPKR(proposedRate)} against locked rate ${formatPKR(lockedRate)} (+${formatPKR(inflationDelta)}). Logged to Owner Audit Ledger.`,
      });
      return;
    }

    const totalCost = qty * proposedRate;
    const orderCode = generateOrderCode();
    const newOrder: EscrowOrder = {
      id: nextClientId('ord'),
      order_code: orderCode,
      project_id: activeProj.id,
      project_name: activeProj.name_en,
      contractor_id: activeUser.id,
      contractor_name: activeUser.business_name,
      supplier_id: listing.supplier_id,
      supplier_name: listing.supplier_name,
      listing_id: listing.id,
      material_name_en: listing.name_en,
      material_name_ur: listing.name_ur,
      unit_en: listing.unit_en,
      unit_ur: listing.unit_ur,
      ordered_qty: qty,
      unit_price: proposedRate,
      total_cost: totalCost,
      status: 'PENDING_APPROVAL',
    };

    if (presentationMode) {
      setDemoOrders((prev) => [newOrder, ...prev]);
      setReqQty('');
      triggerFeedback?.('success');
      setBanner({
        type: 'success',
        title: isUr ? 'مطالبہ ایسکرو منظوری کے لیے بھیج دیا گیا' : `Requisition ${orderCode} Submitted`,
        detail: `${qty} ${listing.unit_en} ${listing.name_en} (${formatPKR(totalCost)}) awaiting Owner lock.`,
      });
      return;
    }

    setBusy(true);
    const { error } = await supabase.from('orders').insert(Object.fromEntries(Object.entries(newOrder).filter(([k]) => k !== 'id')));

    setBusy(false);
    if (error) {
      setBanner({
        type: 'error',
        title: 'Requisition Error',
        detail: error.message,
      });
      return;
    }

    await refresh();
    setReqQty('');
    triggerFeedback?.('success');
    setBanner({
      type: 'success',
      title: isUr ? 'مطالبہ ایسکرو منظوری کے لیے بھیج دیا گیا' : `Requisition ${orderCode} Submitted`,
      detail: `${qty} ${listing.unit_en} ${listing.name_en} (${formatPKR(totalCost)}) awaiting Owner lock.`,
    });
  };

  // Action 7: Owner Approves & Locks Funds in Escrow
  const handleApproveAndLockOrder = async (order: EscrowOrder) => {
    if (!activeProj) return;
    const cost = Number(order.total_cost || 0);
    if (escrowMetrics.available < cost) {
      triggerFeedback?.('alert');
      setBanner({
        type: 'error',
        title: isUr ? 'ایسکرو بیلنس ناکافی ہے' : 'Insufficient Unallocated Escrow',
        detail: isUr
          ? `دستیاب بیلنس ${formatPKR(escrowMetrics.available)} ہے جبکہ آرڈر ${formatPKR(cost)} کا ہے۔`
          : `Available vault balance is ${formatPKR(escrowMetrics.available)}, but order requires ${formatPKR(cost)}. Top up escrow first.`,
      });
      return;
    }

    if (presentationMode) {
      setDemoOrders((prev) =>
        prev.map((o) => (o.id === order.id ? { ...o, status: 'IN_ESCROW' } : o))
      );
      triggerFeedback?.('success');
      setBanner({
        type: 'success',
        title: isUr ? 'رقم ایسکرو والٹ میں مقفل ہو گئی' : `${order.order_code} Funds Locked in Escrow`,
        detail: `${formatPKR(cost)} ring-fenced for ${order.supplier_name}.`,
      });
      return;
    }

    setBusy(true);
    const { error } = await supabase
      .from('orders')
      .update({ status: 'IN_ESCROW' })
      .eq('id', order.id);

    setBusy(false);
    if (!error) {
      await refresh();
      triggerFeedback?.('success');
      setBanner({
        type: 'success',
        title: isUr ? 'رقم ایسکرو والٹ میں مقفل ہو گئی' : `${order.order_code} Funds Locked in Escrow`,
        detail: `${formatPKR(cost)} ring-fenced for ${order.supplier_name}.`,
      });
    }
  };

  // Action 8: Supplier Dispatches & Generates Waybill
  const handleDispatchOrder = async (order: EscrowOrder) => {
    const waybill = generateWaybillCode();

    if (presentationMode) {
      setDemoOrders((prev) =>
        prev.map((o) =>
          o.id === order.id
            ? {
                ...o,
                status: 'DISPATCHED',
                waybill_code: waybill,
                dispatched_at: new Date().toISOString(),
              }
            : o
        )
      );
      if (order.listing_id) {
        setDemoListings((prev) =>
          prev.map((l) =>
            l.id === order.listing_id
              ? {
                  ...l,
                  stock_qty: Math.max(
                    0,
                    Number(l.stock_qty) - Number(order.ordered_qty)
                  ),
                }
              : l
          )
        );
      }
      triggerFeedback?.('success');
      setBanner({
        type: 'success',
        title: isUr ? 'ترسیل کی تصدیق ہو گئی' : `Dispatched — Waybill ${waybill}`,
        detail: `${order.material_name_en} en route to ${order.project_name}.`,
      });
      return;
    }

    setBusy(true);
    const { error } = await supabase
      .from('orders')
      .update({
        status: 'DISPATCHED',
        waybill_code: waybill,
        dispatched_at: new Date().toISOString(),
      })
      .eq('id', order.id);

    if (!error && order.listing_id) {
      const listing = (listings as MaterialListing[]).find(
        (l) => l.id === order.listing_id
      );
      if (listing) {
        const nextStock = Math.max(
          0,
          Number(listing.stock_qty) - Number(order.ordered_qty)
        );
        await supabase
          .from('supplier_listings')
          .update({ stock_qty: nextStock })
          .eq('id', listing.id);
      }
    }

    setBusy(false);
    if (!error) {
      await refresh();
      triggerFeedback?.('success');
      setBanner({
        type: 'success',
        title: isUr ? 'ترسیل کی تصدیق ہو گئی' : `Dispatched — Waybill ${waybill}`,
        detail: `${order.material_name_en} en route to ${order.project_name}.`,
      });
    }
  };

  // Presentation Mode: 1-Click Camera & GPS Simulator (Valid / GPS Breach / Duplicate dHash)
  const handleSimulatePresentationPoD = (
    order: EscrowOrder,
    scenario: 'VALID' | 'GPS_BREACH' | 'DUPLICATE_HASH'
  ) => {
    const project =
      activeProjects.find((p) => p.id === order.project_id) || activeProj;
    if (!project || !activeUser) return;

    if (scenario === 'GPS_BREACH') {
      const breachEntry: FraudLog = {
        id: nextClientId('fraud-gps'),
        project_id: project.id,
        project_name: project.name_en,
        actor_role: 'CONTRACTOR',
        actor_name: activeUser.business_name,
        violation_code: 'GEOFENCE_BREACH',
        severity: 'CRITICAL',
        summary_en: `Rejected PoD for ${order.order_code}: uploaded 840m away from site center (max allowed ${project.geofence_radius_m || 150}m).`,
        summary_ur: `آرڈر ${order.order_code} کی ترسیل مسترد: تصویر سائٹ سے 840 میٹر دور سے اپ لوڈ کی گئی۔`,
        evidence_json: {
          order_code: order.order_code,
          device_lat: 31.47721,
          device_lng: 74.27412,
          site_lat: project.site_lat,
          site_lng: project.site_lng,
          measured_distance_m: 840,
          allowed_radius_m: project.geofence_radius_m || 150,
        },
        created_at: new Date().toISOString(),
      };
      setDemoFraudLogs((prev) => [breachEntry, ...prev]);
      triggerFeedback?.('alert');
      setBanner({
        type: 'error',
        title: isUr
          ? 'جیو فینس خلاف ورزی: سائٹ سے 840 میٹر دور'
          : 'GEOFENCE REJECTED: 840m Outside Site Perimeter',
        detail: `Device GPS (31.47721, 74.27412) exceeds ${project.geofence_radius_m || 150}m site geofence. Incident logged.`,
      });
      return;
    }

    if (scenario === 'DUPLICATE_HASH') {
      const dupEntry: FraudLog = {
        id: nextClientId('fraud-hash'),
        project_id: project.id,
        project_name: project.name_en,
        actor_role: 'CONTRACTOR',
        actor_name: activeUser.business_name,
        violation_code: 'DUPLICATE_POD_DHASH',
        severity: 'CRITICAL',
        summary_en: `Rejected recycled PoD photo on ${order.order_code}: 64-bit dHash (9c4e1b72a80f3d51) matched prior order KRM-8390 (Hamming distance 2/64).`,
        summary_ur: `آرڈر ${order.order_code} پر پرانی تصویر کا دوبارہ استعمال پکڑا گیا (پچھلا آرڈر: KRM-8390)۔`,
        evidence_json: {
          order_code: order.order_code,
          matched_order_code: 'KRM-8390',
          new_dhash: '9c4e1b72a80f3d51',
          existing_dhash: '9c4e1b72a80f3d53',
          hamming_distance: 2,
        },
        created_at: new Date().toISOString(),
      };
      setDemoFraudLogs((prev) => [dupEntry, ...prev]);
      triggerFeedback?.('alert');
      setBanner({
        type: 'error',
        title: isUr
          ? 'ڈپلیکیٹ تصویر مسترد (dHash میچ)'
          : 'RECYCLED PHOTO BLOCKED: Perceptual dHash Match',
        detail:
          '64-bit fingerprint (9c4e1b72a80f3d51) matches KRM-8390 (Hamming distance 2). Fresh site photo required.',
      });
      return;
    }

    // Valid On-Site Camera + GPS Verification
    const generatedHash = generateDemoDHash();
    setDemoOrders((prev) =>
      prev.map((o) =>
        o.id === order.id
          ? {
              ...o,
              status: 'POD_UPLOADED',
              delivered_qty: order.ordered_qty,
              photo_dhash: generatedHash,
              pod_lat: Number((project.site_lat + 0.00002).toFixed(5)),
              pod_lng: Number((project.site_lng + 0.00002).toFixed(5)),
              pod_distance_m: 4,
            }
          : o
      )
    );
    triggerFeedback?.('success');
    setBanner({
      type: 'success',
      title: isUr
        ? 'ترسیل کی تصدیق مکمل — ادائیگی کے لیے تیار'
        : 'PoD Cryptographically Verified (4m from Pin)',
      detail: `dHash ${generatedHash} • Waybill ${order.waybill_code} ready for Owner settlement.`,
    });
  };

  // Action 9: Contractor Site Proof-of-Delivery (Security Gates #2 GPS Geofence + #3 64-bit dHash)
  const handleVerifyAndUploadPoD = async (order: EscrowOrder, file: File) => {
    const project =
      activeProjects.find((p) => p.id === order.project_id) || activeProj;
    if (!project || !activeUser) return;

    if (presentationMode) {
      handleSimulatePresentationPoD(order, 'VALID');
      return;
    }

    if (!navigator.geolocation) {
      setBanner({
        type: 'error',
        title: 'Hardware GPS Required',
        detail: 'Device geolocation is required for Proof-of-Delivery verification.',
      });
      return;
    }

    setBusy(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const liveLat = pos.coords.latitude;
          const liveLng = pos.coords.longitude;
          const distanceM = Math.round(
            getDistanceMeters(liveLat, liveLng, project.site_lat, project.site_lng)
          );
          const maxRadius = Number(project.geofence_radius_m || 150);

          if (distanceM > maxRadius) {
            await supabase.from('fraud_logs').insert({
              project_id: project.id,
              project_name: project.name_en,
              actor_role: 'CONTRACTOR',
              actor_name: activeUser.business_name,
              violation_code: 'GEOFENCE_BREACH',
              severity: 'CRITICAL',
              summary_en: `Rejected PoD for ${order.order_code}: uploaded ${distanceM}m away from site center (max allowed ${maxRadius}m).`,
              summary_ur: `آرڈر ${order.order_code} کی ترسیل مسترد: تصویر سائٹ سے ${distanceM} میٹر دور سے اپ لوڈ کی گئی (حد ${maxRadius} میٹر)۔`,
              evidence_json: {
                order_code: order.order_code,
                device_lat: liveLat,
                device_lng: liveLng,
                site_lat: project.site_lat,
                site_lng: project.site_lng,
                measured_distance_m: distanceM,
                allowed_radius_m: maxRadius,
              },
            });

            await refresh();
            setBusy(false);
            triggerFeedback?.('alert');
            setBanner({
              type: 'error',
              title: isUr
                ? `جیو فینس خلاف ورزی: سائٹ سے ${distanceM} میٹر دور`
                : `GEOFENCE REJECTED: ${distanceM}m Outside Site Perimeter`,
              detail: isUr
                ? `تصدیق کے لیے سائٹ کے ${maxRadius} میٹر کے اندر ہونا لازمی ہے۔ واقعہ ریکارڈ کر لیا گیا۔`
                : `Device GPS (${liveLat.toFixed(5)}, ${liveLng.toFixed(5)}) exceeds ${maxRadius}m site geofence. Incident logged.`,
            });
            return;
          }

          const dhash = await computeImageDHash(file);
          const duplicateOrder = (orders as EscrowOrder[]).find(
            (existing) =>
              existing.id !== order.id &&
              Boolean(existing.photo_dhash) &&
              hammingDistanceHex(existing.photo_dhash as string, dhash) <= 5
          );

          if (duplicateOrder && duplicateOrder.photo_dhash) {
            const hDist = hammingDistanceHex(duplicateOrder.photo_dhash, dhash);
            await supabase.from('fraud_logs').insert({
              project_id: project.id,
              project_name: project.name_en,
              actor_role: 'CONTRACTOR',
              actor_name: activeUser.business_name,
              violation_code: 'DUPLICATE_POD_DHASH',
              severity: 'CRITICAL',
              summary_en: `Rejected recycled PoD photo on ${order.order_code}: 64-bit dHash (${dhash}) matched prior order ${duplicateOrder.order_code} (Hamming distance ${hDist}/64).`,
              summary_ur: `آرڈر ${order.order_code} پر پرانی تصویر کا دوبارہ استعمال پکڑا گیا (پچھلا آرڈر: ${duplicateOrder.order_code})۔`,
              evidence_json: {
                order_code: order.order_code,
                matched_order_code: duplicateOrder.order_code,
                new_dhash: dhash,
                existing_dhash: duplicateOrder.photo_dhash,
                hamming_distance: hDist,
              },
            });

            await refresh();
            setBusy(false);
            triggerFeedback?.('alert');
            setBanner({
              type: 'error',
              title: isUr
                ? 'ڈپلیکیٹ تصویر مسترد (dHash میچ)'
                : 'RECYCLED PHOTO BLOCKED: Perceptual dHash Match',
              detail: isUr
                ? `یہ تصویر پہلے آرڈر ${duplicateOrder.order_code} میں استعمال ہو چکی ہے۔`
                : `64-bit fingerprint (${dhash}) matches ${duplicateOrder.order_code} (Hamming distance ${hDist}). Fresh site photo required.`,
            });
            return;
          }

          const { error } = await supabase
            .from('orders')
            .update({
              status: 'POD_UPLOADED',
              delivered_qty: order.ordered_qty,
              photo_dhash: dhash,
              pod_lat: liveLat,
              pod_lng: liveLng,
              pod_distance_m: distanceM,
            })
            .eq('id', order.id);

          await refresh();
          setBusy(false);
          if (!error) {
            triggerFeedback?.('success');
            setBanner({
              type: 'success',
              title: isUr
                ? 'ترسیل کی تصدیق مکمل — ادائیگی کے لیے تیار'
                : `PoD Cryptographically Verified (${distanceM}m from Pin)`,
              detail: `dHash ${dhash} • Waybill ${order.waybill_code} ready for Owner settlement.`,
            });
          }
        } catch (err: unknown) {
          setBusy(false);
          const detailMsg =
            err instanceof Error ? err.message : 'Failed to hash delivery image.';
          setBanner({
            type: 'error',
            title: 'Verification Error',
            detail: detailMsg,
          });
        }
      },
      (geoErr) => {
        setBusy(false);
        setBanner({
          type: 'error',
          title: 'GPS Signal Required',
          detail: geoErr.message,
        });
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }
    );
  };

  // Action 10: Owner Releases Escrow Funds to Supplier
  const handleReleaseSettlement = async (order: EscrowOrder) => {
    const project =
      activeProjects.find((p) => p.id === order.project_id) || activeProj;
    if (!project) return;

    const amount = Number(order.total_cost || 0);

    if (presentationMode) {
      setDemoOrders((prev) =>
        prev.map((o) =>
          o.id === order.id ? { ...o, status: 'PAID', settled_amount: amount } : o
        )
      );
      setDemoProjects((prev) =>
        prev.map((p) =>
          p.id === project.id
            ? {
                ...p,
                escrow_balance: Math.max(0, Number(p.escrow_balance || 0) - amount),
                disbursed_amount: Number(p.disbursed_amount || 0) + amount,
              }
            : p
        )
      );
      triggerFeedback?.('success');
      setBanner({
        type: 'success',
        title: isUr ? 'ادائیگی سپلائر کو جاری کر دی گئی' : `Settled ${formatPKR(amount)} to ${order.supplier_name}`,
        detail: `${order.order_code} closed loop complete.`,
      });
      return;
    }

    setBusy(true);
    const { error: orderErr } = await supabase
      .from('orders')
      .update({
        status: 'PAID',
        settled_amount: amount,
      })
      .eq('id', order.id);

    if (!orderErr) {
      await supabase
        .from('projects')
        .update({
          escrow_balance: Math.max(0, Number(project.escrow_balance || 0) - amount),
          disbursed_amount: Number(project.disbursed_amount || 0) + amount,
        })
        .eq('id', project.id);
    }

    await refresh();
    setBusy(false);
    if (!orderErr) {
      triggerFeedback?.('success');
      setBanner({
        type: 'success',
        title: isUr ? 'ادائیگی سپلائر کو جاری کر دی گئی' : `Settled ${formatPKR(amount)} to ${order.supplier_name}`,
        detail: `${order.order_code} closed loop complete.`,
      });
    }
  };

  // Presenter Dock Helper: Instant BOQ Overbilling Demo Trigger
  const triggerOverbillingDemo = () => {
    const targetProject = activeProj || {
      id: 'demo-proj-1',
      name_en: 'Al-Kabir Commercial Tower (DHA Phase 6)',
    };
    const fraudEntry: FraudLog = {
      id: nextClientId('fraud-demo'),
      project_id: targetProject.id,
      project_name: targetProject.name_en,
      actor_role: 'CONTRACTOR',
      actor_name: 'Chenab Infrastructure Builders',
      violation_code: 'BOQ_RATE_OVERBILLING',
      severity: 'CRITICAL',
      summary_en:
        'Blocked inflated requisition for Grade-60 Deformed Steel Rebar: billed PKR 282,000/ton vs locked BOQ rate PKR 258,000/ton (+9.3%, +PKR 120,000 variance).',
      summary_ur:
        'گریڈ 60 سریا کے لیے زائد نرخ (PKR 282,000 بمقابلہ مقررہ نرخ PKR 258,000) کا بل مسترد کر دیا گیا۔',
      evidence_json: {
        material: 'Grade-60 Deformed Steel Rebar (12mm/16mm)',
        supplier: 'Badami Bagh Steel & Rebar Yard',
        locked_rate: 258000,
        attempted_rate: 282000,
        quantity: 5,
        blocked_overcharge_pkr: 120000,
      },
      created_at: new Date().toISOString(),
    };
    setDemoFraudLogs((prev) => [fraudEntry, ...prev]);
    triggerFeedback?.('alert');
    setBanner({
      type: 'error',
      title: isUr
        ? 'سیکیورٹی بلاک: مقررہ نرخ سے زائد بلنگ'
        : 'SECURITY INTERCEPT: BOQ Overbilling Blocked (+PKR 120,000)',
      detail:
        'Attempted PKR 282,000/ton against locked rate PKR 258,000/ton. Blocked before escrow lock and written to Audit Ledger.',
    });
  };

  const renderStatusBadge = (status: string) => {
    const map: Record<string, { en: string; ur: string; cls: string }> = {
      PENDING_APPROVAL: {
        en: 'Awaiting Owner Lock',
        ur: 'مالک کی منظوری درکار',
        cls: 'bg-amber-500/10 text-amber-700 border-amber-500/20',
      },
      IN_ESCROW: {
        en: 'Locked in Escrow',
        ur: 'ایسکرو میں محفوظ',
        cls: 'bg-blue-500/10 text-blue-700 border-blue-500/20',
      },
      DISPATCHED: {
        en: 'Dispatched • In Transit',
        ur: 'روانہ کر دیا گیا',
        cls: 'bg-indigo-500/10 text-indigo-700 border-indigo-500/20',
      },
      POD_UPLOADED: {
        en: 'PoD Verified • Ready to Settle',
        ur: 'تصدیق شدہ • ادائیگی باقی',
        cls: 'bg-emerald-500/10 text-emerald-700 border-emerald-500/20',
      },
      PAID: {
        en: 'Settled & Paid',
        ur: 'ادائیگی مکمل',
        cls: 'bg-slate-900 text-white border-slate-900',
      },
    };
    const item = map[status] || {
      en: status,
      ur: status,
      cls: 'bg-slate-100 text-slate-700 border-slate-200',
    };
    return (
      <span
        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border ${item.cls}`}
      >
        {isUr ? item.ur : item.en}
      </span>
    );
  };

  if (loading && !presentationMode && !forceLaunchScreen) {
    return (
      <div className="min-h-screen bg-[#F5F5F7] flex items-center justify-center p-4">
        <div className="flex flex-col items-center gap-4 text-center">
          <div className="w-11 h-11 rounded-2xl bg-[#0B0F17] flex items-center justify-center text-white font-semibold shadow-sm">
            ک
          </div>
          <div>
            <p className="text-sm text-slate-700 font-semibold tracking-tight">
              Initializing Kiraman Escrow Engine...
            </p>
            <p className="text-xs text-slate-400 mt-0.5">
              Syncing live Supabase vaults &amp; BOQ ledgers
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2 mt-1">
            <button
              onClick={() => returnToFirstLaunch(true)}
              className="h-9 px-4 rounded-full bg-white border border-slate-200 hover:border-slate-300 text-xs font-semibold text-slate-800 shadow-sm flex items-center gap-1.5 transition"
            >
              <LogOut className="w-3.5 h-3.5 text-slate-600" />
              <span>Open First-Time Launch Screen</span>
            </button>
            <button
              onClick={enterPresentationMode}
              className="h-9 px-4 rounded-full bg-[#0B0F17] text-white text-xs font-semibold shadow-sm flex items-center gap-1.5 transition"
            >
              <Presentation className="w-3.5 h-3.5 text-emerald-400" />
              <span>Pre-Loaded Demo</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      dir={isUr ? 'rtl' : 'ltr'}
      className={`min-h-screen bg-[#F5F5F7] text-[#1D1D1F] selection:bg-slate-900 selection:text-white ${
        presentationMode ? 'pb-36' : 'pb-20'
      }`}
    >
      {/* Top Navigation Bar */}
      <header className="sticky top-0 z-30 bg-white/85 backdrop-blur-xl border-b border-black/[0.06]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <button
              onClick={() => returnToFirstLaunch(false)}
              title="Return to First-Time App Launch Screen"
              className="w-9 h-9 rounded-xl bg-[#0B0F17] text-white flex items-center justify-center font-semibold shadow-sm hover:bg-slate-800 transition"
            >
              ک
            </button>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-semibold tracking-tight text-base">
                  {isUr ? 'کراماً' : 'Kiraman'}
                </span>
                <span className="hidden lg:inline-block text-[11px] font-medium px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                  {isUr ? 'ایسکرو پروٹوکول' : 'ESCROW OS'}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2.5">
            {/* Workspace / Marketplace / Audit Ledger Switcher */}
            {activeUser && (
              <div className="hidden md:flex items-center bg-slate-100 p-1 rounded-full">
                <button
                  onClick={() => setActiveTab('WORKSPACE')}
                  className={`px-3.5 py-1 rounded-full text-xs font-medium transition ${
                    activeTab === 'WORKSPACE'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {isUr ? 'ورک اسپیس' : 'Workspace'}
                </button>
                <button
                  onClick={() => setActiveTab('MARKETPLACE')}
                  className={`px-3.5 py-1 rounded-full text-xs font-medium transition flex items-center gap-1.5 ${
                    activeTab === 'MARKETPLACE'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Store className="w-3.5 h-3.5" />
                  <span>{isUr ? 'مارکیٹ پلیس' : 'Marketplace'}</span>
                  <span className="px-1.5 py-0.2 bg-slate-200 text-slate-700 rounded-full text-[10px]">
                    {contractors.length + suppliers.length}
                  </span>
                </button>
                <button
                  onClick={() => setActiveTab('LEDGER')}
                  className={`px-3.5 py-1 rounded-full text-xs font-medium transition flex items-center gap-1.5 ${
                    activeTab === 'LEDGER'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <span>{isUr ? 'سیکیورٹی لیجر' : 'Audit Ledger'}</span>
                  {activeFraudLogs.length > 0 && (
                    <span className="px-1.5 py-0.2 bg-rose-600 text-white rounded-full text-[10px]">
                      {activeFraudLogs.length}
                    </span>
                  )}
                </button>
              </div>
            )}

            {/* Presentation Safe Mode Toggle */}
            <button
              onClick={togglePresentationMode}
              title="Toggle offline-ready Presentation Safe Mode with 1-click GPS & Camera simulators"
              className={`h-9 px-3 rounded-full border text-xs font-semibold flex items-center gap-1.5 transition ${
                presentationMode
                  ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
                  : 'bg-white text-slate-700 border-black/[0.08] hover:bg-slate-50'
              }`}
            >
              <Presentation className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">
                {presentationMode
                  ? isUr
                    ? 'ڈیمو موڈ آن'
                    : 'Demo Safe Mode'
                  : isUr
                  ? 'پریزنٹیشن'
                  : 'Present'}
              </span>
            </button>

            {/* Bilingual Toggle */}
            <button
              onClick={toggleLang}
              className="h-9 px-2.5 sm:px-3 rounded-full border border-black/[0.08] bg-white hover:bg-slate-50 text-xs font-medium flex items-center gap-1.5 transition"
            >
              <Globe className="w-3.5 h-3.5 text-slate-500" />
              <span>{isUr ? 'English' : 'اردو'}</span>
            </button>

            {/* Stakeholder Workspace Pill */}
            <div className="relative">
              <button
                onClick={() => setShowRoleMenu((v) => !v)}
                className="h-9 pl-3 pr-2.5 rounded-full bg-[#0B0F17] text-white text-xs font-medium flex items-center gap-2 shadow-sm hover:bg-slate-800 transition"
              >
                <span className="truncate max-w-[110px] sm:max-w-[170px]">
                  {activeUser
                    ? `${activeUser.business_name} (${activeUser.role})`
                    : isUr
                    ? 'پہلا آغاز • اکاؤنٹ بنائیں'
                    : 'First Launch • Onboarding'}
                </span>
                <ChevronDown className="w-3.5 h-3.5 opacity-70" />
              </button>

              {showRoleMenu && (
                <div className="absolute right-0 mt-2 w-72 rounded-2xl bg-white shadow-xl border border-black/[0.08] p-2 z-50">
                  <div className="px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    {presentationMode
                      ? 'Presentation Sandbox Profiles'
                      : isUr
                      ? 'رجسٹرڈ اسٹیک ہولڈرز'
                      : 'Registered Stakeholders'}
                  </div>
                  {activeProfiles.length === 0 ? (
                    <div className="px-3 py-3 text-xs text-slate-500">
                      {isUr
                        ? 'ابھی کوئی پروفائل موجود نہیں۔'
                        : 'No stakeholder profiles yet.'}
                    </div>
                  ) : (
                    <div className="max-h-56 overflow-y-auto space-y-1">
                      {activeProfiles.map((p) => (
                        <button
                          key={p.id}
                          onClick={() => {
                            switchStakeholder(p.id);
                            setShowRoleMenu(false);
                          }}
                          className={`w-full text-start px-3 py-2 rounded-xl text-xs flex items-center justify-between transition ${
                            activeUser?.id === p.id
                              ? 'bg-slate-900 text-white'
                              : 'hover:bg-slate-100 text-slate-800'
                          }`}
                        >
                          <div>
                            <div className="font-semibold">{p.business_name}</div>
                            <div className="text-[11px] opacity-75">
                              {p.full_name} • {p.city}
                            </div>
                          </div>
                          <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-black/10">
                            {p.role}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}

                  <div className="border-t border-slate-100 mt-1.5 pt-1.5 space-y-1">
                    <button
                      onClick={() => {
                        setShowRoleMenu(false);
                        setShowProfileModal(true);
                      }}
                      className="w-full px-3 py-2 rounded-xl text-xs font-semibold text-blue-600 hover:bg-blue-50 flex items-center gap-2 transition"
                    >
                      <UserPlus className="w-3.5 h-3.5" />
                      <span>
                        {isUr
                          ? 'نیا اسٹیک ہولڈر رجسٹر کریں'
                          : 'Register New Stakeholder'}
                      </span>
                    </button>

                    <button
                      onClick={() => returnToFirstLaunch(false)}
                      className="w-full px-3 py-2 rounded-xl text-xs font-semibold text-slate-700 hover:bg-slate-100 flex items-center gap-2 transition"
                    >
                      <LogOut className="w-3.5 h-3.5 text-slate-500" />
                      <span>
                        {isUr
                          ? 'پہلی لانچ اسکرین پر واپس جائیں'
                          : 'First-Time Launch Screen (Sign Out)'}
                      </span>
                    </button>

                    <button
                      onClick={() => returnToFirstLaunch(true)}
                      className="w-full px-3 py-2 rounded-xl text-xs font-semibold text-emerald-700 hover:bg-emerald-50 flex items-center gap-2 transition"
                    >
                      <RotateCcw className="w-3.5 h-3.5 text-emerald-600" />
                      <span>
                        {isUr
                          ? 'صفر سے ریہرسل شروع کریں (صاف ڈیمو)'
                          : 'Rehearse from Zero (Clean Sandbox)'}
                      </span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 pt-6 space-y-6">
        {/* Real-Time Security & Status Alert Banner */}
        {banner && (
          <div
            className={`rounded-2xl p-4 border flex items-start justify-between gap-4 shadow-sm ${
              banner.type === 'error'
                ? 'bg-rose-50 border-rose-200 text-rose-950'
                : banner.type === 'warning'
                ? 'bg-amber-50 border-amber-200 text-amber-950'
                : 'bg-emerald-50 border-emerald-200 text-emerald-950'
            }`}
          >
            <div className="flex items-start gap-3">
              {banner.type === 'error' ? (
                <ShieldAlert className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
              ) : banner.type === 'warning' ? (
                <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
              ) : (
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
              )}
              <div>
                <div className="text-sm font-semibold">{banner.title}</div>
                <div className="text-xs opacity-85 mt-0.5">{banner.detail}</div>
              </div>
            </div>
            <button
              onClick={() => setBanner(null)}
              className="text-xs font-medium opacity-60 hover:opacity-100"
            >
              ✕
            </button>
          </div>
        )}

        {/* Mobile Tab Switcher */}
        {activeUser && (
          <div className="grid grid-cols-3 md:hidden bg-white p-1 rounded-2xl border border-slate-200 gap-1">
            <button
              onClick={() => setActiveTab('WORKSPACE')}
              className={`py-2 rounded-xl text-xs font-semibold ${
                activeTab === 'WORKSPACE'
                  ? 'bg-[#0B0F17] text-white'
                  : 'text-slate-600'
              }`}
            >
              {isUr ? 'ورک اسپیس' : 'Workspace'}
            </button>
            <button
              onClick={() => setActiveTab('MARKETPLACE')}
              className={`py-2 rounded-xl text-xs font-semibold ${
                activeTab === 'MARKETPLACE'
                  ? 'bg-[#0B0F17] text-white'
                  : 'text-slate-600'
              }`}
            >
              {isUr ? 'مارکیٹ پلیس' : 'Marketplace'}
            </button>
            <button
              onClick={() => setActiveTab('LEDGER')}
              className={`py-2 rounded-xl text-xs font-semibold ${
                activeTab === 'LEDGER'
                  ? 'bg-[#0B0F17] text-white'
                  : 'text-slate-600'
              }`}
            >
              {isUr ? 'آڈٹ لیجر' : `Audit (${activeFraudLogs.length})`}
            </button>
          </div>
        )}

        {/* INITIAL FIRST-TIME LAUNCH / ZERO-STATE ONBOARDING SCREEN */}
        {!activeUser ? (
          <div className="max-w-xl mx-auto bg-white rounded-3xl p-6 sm:p-8 border border-black/[0.06] shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
                <ShieldCheck className="w-4 h-4 text-slate-900" />
                <span>
                  {presentationMode
                    ? isUr
                      ? 'پریزنٹیشن ریہرسل • صفر سے آغاز'
                      : 'Stage Rehearsal Sandbox • Zero-State'
                    : isUr
                    ? 'صاف آغاز • لائیو ڈیٹا بیس'
                    : 'Clean Slate • Live Supabase'}
                </span>
              </div>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={fillStagePersona}
                  className="text-xs font-semibold text-blue-600 hover:underline flex items-center gap-1"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Quick-Fill Stage Persona</span>
                </button>
              </div>
            </div>

            <h1 className="text-2xl font-semibold tracking-tight">
              {isUr
                ? 'اپنا تعمیراتی ورک اسپیس رجسٹر کریں'
                : 'Register Your Construction Workspace'}
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              {isUr
                ? 'پروجیکٹ اونر، کنٹریکٹر، یا میٹریل سپلائر کے طور پر آغاز کریں۔'
                : 'Onboard as a Project Owner, Contractor, or Tier-1 Material Supplier to begin programmable escrow operations.'}
            </p>

            {/* Rehearsal Storage Mode Pill */}
            <div className="mt-4 p-3 rounded-2xl bg-slate-50 border border-slate-200/80 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="text-slate-600">
                {presentationMode ? (
                  <span>
                    <strong className="text-emerald-700">Rehearsal Sandbox Active:</strong>{' '}
                    New account starts with 0 projects &amp; won&apos;t clutter live DB.
                  </span>
                ) : (
                  <span>
                    <strong className="text-slate-900">Live Database Mode:</strong>{' '}
                    Account saves permanently to Supabase.
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={() =>
                  presentationMode
                    ? setPresentationMode(false)
                    : returnToFirstLaunch(true)
                }
                className="font-semibold text-slate-900 underline hover:opacity-75"
              >
                {presentationMode ? 'Switch to Live DB' : 'Switch to Clean Sandbox'}
              </button>
            </div>

            <form onSubmit={handleRegisterProfile} className="mt-5 space-y-4">
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    {
                      role: 'OWNER',
                      en: 'Project Owner',
                      ur: 'پروجیکٹ اونر',
                      icon: Building2,
                    },
                    {
                      role: 'CONTRACTOR',
                      en: 'Contractor',
                      ur: 'ٹھیکیدار',
                      icon: HardHat,
                    },
                    {
                      role: 'SUPPLIER',
                      en: 'Supplier',
                      ur: 'سپلائر',
                      icon: Warehouse,
                    },
                  ] as const
                ).map((item) => {
                  const Icon = item.icon;
                  const active = regRole === item.role;
                  return (
                    <button
                      type="button"
                      key={item.role}
                      onClick={() => setRegRole(item.role)}
                      className={`p-3 rounded-2xl border text-start transition ${
                        active
                          ? 'bg-[#0B0F17] text-white border-[#0B0F17]'
                          : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      <Icon className="w-4 h-4 mb-1.5" />
                      <div className="text-xs font-semibold">
                        {isUr ? item.ur : item.en}
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    {isUr ? 'پورا نام' : 'Full Name *'}
                  </label>
                  <input
                    required
                    value={regFullName}
                    onChange={(e) => setRegFullName(e.target.value)}
                    placeholder="e.g. Saad Khan"
                    className="w-full h-10 px-3.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    {isUr ? 'کمپنی / ادارے کا نام' : 'Business / Entity Name *'}
                  </label>
                  <input
                    required
                    value={regBusinessName}
                    onChange={(e) => setRegBusinessName(e.target.value)}
                    placeholder="e.g. Niazi Developments"
                    className="w-full h-10 px-3.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-slate-900"
                  />
                </div>
              </div>

              <div className="grid sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    {isUr ? 'فون نمبر' : 'Phone'}
                  </label>
                  <input
                    value={regPhone}
                    onChange={(e) => setRegPhone(e.target.value)}
                    placeholder="+92 300 0000000"
                    className="w-full h-10 px-3.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    {isUr ? 'شہر' : 'City'}
                  </label>
                  <input
                    value={regCity}
                    onChange={(e) => setRegCity(e.target.value)}
                    placeholder="Lahore"
                    className="w-full h-10 px-3.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    {isUr ? 'علاقہ / ڈپو' : 'Area / Zone'}
                  </label>
                  <input
                    value={regArea}
                    onChange={(e) => setRegArea(e.target.value)}
                    placeholder="DHA / Raiwind Rd"
                    className="w-full h-10 px-3.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-slate-900"
                  />
                </div>
              </div>

              {regRole === 'CONTRACTOR' && (
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    {isUr ? 'PEC لائسنس کیٹیگری' : 'PEC Engineering License Category'}
                  </label>
                  <select
                    value={regPec}
                    onChange={(e) => setRegPec(e.target.value)}
                    className="w-full h-10 px-3.5 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:border-slate-900"
                  >
                    {['C-A', 'C-B', 'C-1', 'C-2', 'C-3', 'C-4', 'C-5', 'C-6'].map(
                      (cat) => (
                        <option key={cat} value={cat}>
                          PEC Category {cat}
                        </option>
                      )
                    )}
                  </select>
                </div>
              )}

              <button
                type="submit"
                disabled={busy}
                className="w-full h-11 rounded-2xl bg-[#0B0F17] text-white text-sm font-semibold hover:bg-slate-800 transition disabled:opacity-50"
              >
                {busy
                  ? 'Creating Workspace...'
                  : presentationMode
                  ? isUr
                    ? 'ریہرسل ورک اسپیس شروع کریں'
                    : 'Launch Fresh Rehearsal Workspace'
                  : isUr
                  ? 'ورک اسپیس بنائیں'
                  : 'Create Live Stakeholder Account'}
              </button>
            </form>

            <div className="mt-4 pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
              <span>Want to skip onboarding and jump to active orders?</span>
              <button
                type="button"
                onClick={enterPresentationMode}
                className="font-semibold text-emerald-700 hover:underline flex items-center gap-1"
              >
                <Presentation className="w-3.5 h-3.5" />
                <span>Load Pre-Populated Demo</span>
              </button>
            </div>
          </div>
        ) : activeTab === 'MARKETPLACE' ? (
          /* LIVE FIVERR-STYLE CONTRACTOR DIRECTORY & SUPPLIER STOREFRONT MARKETPLACE */
          <section className="space-y-5">
            <div className="bg-white rounded-3xl p-6 border border-black/[0.06] shadow-sm space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
                    <Store className="w-4 h-4 text-slate-900" />
                    <span>
                      {isUr
                        ? 'تصدیق شدہ ٹھیکیدار اور سپلائر اسٹورز'
                        : 'Verified Builders & BOQ Supplier Storefronts'}
                    </span>
                  </div>
                  <h2 className="text-xl font-semibold tracking-tight mt-0.5">
                    {isUr
                      ? 'تعمیراتی مارکیٹ پلیس اور پروفائلز'
                      : 'Kiraman Marketplace & Verified Profiles'}
                  </h2>
                </div>

                {/* 3-Way Marketplace Switcher */}
                <div className="flex flex-wrap items-center bg-slate-100 p-1 rounded-xl gap-1">
                  <button
                    onClick={() => setMarketSubTab('CONTRACTORS')}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition flex items-center gap-1.5 ${
                      marketSubTab === 'CONTRACTORS'
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <HardHat className="w-3.5 h-3.5" />
                    <span>
                      {isUr
                        ? `ٹھیکیدار (${contractors.length})`
                        : `Contractors (${contractors.length})`}
                    </span>
                  </button>
                  <button
                    onClick={() => setMarketSubTab('SUPPLIERS')}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition flex items-center gap-1.5 ${
                      marketSubTab === 'SUPPLIERS'
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <Warehouse className="w-3.5 h-3.5" />
                    <span>
                      {isUr
                        ? `سپلائر اسٹورز (${suppliers.length})`
                        : `Supplier Stores (${suppliers.length})`}
                    </span>
                  </button>
                  <button
                    onClick={() => setMarketSubTab('MATERIALS')}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition flex items-center gap-1.5 ${
                      marketSubTab === 'MATERIALS'
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <Receipt className="w-3.5 h-3.5" />
                    <span>
                      {isUr
                        ? `تمام مواد (${activeListings.length})`
                        : `All Materials (${activeListings.length})`}
                    </span>
                  </button>
                </div>
              </div>

              {/* Search Input & Sort Bar */}
              <div className="flex flex-col sm:flex-row gap-3">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={
                      marketSubTab === 'CONTRACTORS'
                        ? isUr
                          ? 'ٹھیکیدار کا نام، مہارت، شہر یا PEC کیٹیگری تلاش کریں...'
                          : 'Search contractors by specialty, city, firm name, or PEC license...'
                        : marketSubTab === 'SUPPLIERS'
                        ? isUr
                          ? 'سپلائر ڈپو، شہر یا مواد تلاش کریں...'
                          : 'Search supplier depots by name, zone, or stocked materials...'
                        : isUr
                        ? 'سیمنٹ، سریا، سپلائر یا علاقہ تلاش کریں...'
                        : 'Search cement, steel, supplier name, or depot area...'
                    }
                    className="w-full h-11 pl-10 pr-9 rounded-2xl border border-slate-200 bg-slate-50/70 focus:bg-white text-sm focus:outline-none focus:border-slate-900 transition"
                  />
                  {searchQuery && (
                    <button
                      onClick={() => setSearchQuery('')}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>

                {marketSubTab === 'MATERIALS' && (
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as SortOption)}
                    className="h-11 px-3.5 rounded-2xl border border-slate-200 bg-white text-xs font-medium text-slate-700 focus:outline-none"
                  >
                    <option value="NEWEST">
                      {isUr ? 'ترتیب: تازہ ترین' : 'Sort: Newest Listed'}
                    </option>
                    <option value="PRICE_ASC">
                      {isUr ? 'ترتیب: کم ترین نرخ' : 'Sort: Lowest Rate'}
                    </option>
                    <option value="FASTEST">
                      {isUr ? 'ترتیب: تیز ترین ترسیل' : 'Sort: Fastest Dispatch'}
                    </option>
                  </select>
                )}
              </div>

              {/* Category Filter Pills (Materials) */}
              {marketSubTab === 'MATERIALS' && (
                <div className="flex items-center gap-2 overflow-x-auto pb-1">
                  {MATERIAL_CATEGORIES.map((cat) => (
                    <button
                      key={cat}
                      onClick={() => setSelectedCategory(cat)}
                      className={`px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition border ${
                        selectedCategory === cat
                          ? 'bg-[#0B0F17] text-white border-[#0B0F17]'
                          : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* TAB 1: FIVERR-STYLE CONTRACTOR PROFILES */}
            {marketSubTab === 'CONTRACTORS' &&
              (filteredContractors.length === 0 ? (
                <div className="bg-white rounded-3xl p-10 text-center border border-black/[0.06]">
                  <HardHat className="w-8 h-8 text-slate-400 mx-auto mb-2" />
                  <div className="text-sm font-semibold">
                    {isUr
                      ? 'کوئی ٹھیکیدار نہیں ملا'
                      : 'No Registered Contractors Found'}
                  </div>
                  <p className="text-xs text-slate-500 mt-1">
                    Register a Contractor profile or turn on Presentation Mode to populate demo builders.
                  </p>
                </div>
              ) : (
                <div className="grid md:grid-cols-2 gap-5">
                  {filteredContractors.map((c) => {
                    const showcase = getContractorShowcase(c);
                    const liveAssignedCount = activeProjects.filter(
                      (p) => p.assigned_contractor_id === c.id
                    ).length;

                    return (
                      <div
                        key={c.id}
                        className="bg-white rounded-3xl border border-black/[0.07] shadow-sm overflow-hidden flex flex-col justify-between hover:border-slate-300 hover:shadow-md transition"
                      >
                        <div>
                          <div className="bg-gradient-to-r from-[#0B0F17] via-slate-900 to-slate-800 px-5 py-4 text-white flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 flex items-center gap-1">
                                <Award className="w-3 h-3" />
                                PEC {c.pec_category || 'C-4'}
                              </span>
                              <span className="text-[11px] text-slate-300">
                                {c.city} {c.area ? `• ${c.area}` : ''}
                              </span>
                            </div>

                            <div className="flex items-center gap-1 bg-white/10 px-2.5 py-1 rounded-full text-xs font-semibold">
                              <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
                              <span>{showcase.rating}</span>
                              <span className="text-slate-400 font-normal">
                                ({showcase.reviewCount})
                              </span>
                            </div>
                          </div>

                          <div className="p-5 space-y-4">
                            <div className="flex items-start justify-between gap-3">
                              <div className="flex items-center gap-3.5">
                                <div className="relative">
                                  <div className="w-12 h-12 rounded-2xl bg-slate-900 text-white flex items-center justify-center font-semibold text-lg">
                                    {c.business_name?.slice(0, 1) || 'C'}
                                  </div>
                                  <span
                                    title="Verified Escrow Builder"
                                    className="w-3.5 h-3.5 rounded-full bg-emerald-500 border-2 border-white absolute -bottom-0.5 -right-0.5"
                                  />
                                </div>
                                <div>
                                  <button
                                    onClick={() => setInspectContractor(c)}
                                    className="text-base font-semibold text-start hover:underline tracking-tight"
                                  >
                                    {c.business_name}
                                  </button>
                                  <div className="text-xs text-slate-500">
                                    Lead Engineer:{' '}
                                    <strong className="text-slate-700">{c.full_name}</strong>
                                  </div>
                                </div>
                              </div>
                            </div>

                            <p className="text-sm text-slate-700 leading-relaxed">
                              {isUr ? c.specialty_ur : c.specialty_en}
                            </p>

                            <div className="flex flex-wrap gap-1.5">
                              {showcase.tags.map((tag) => (
                                <span
                                  key={tag}
                                  className="text-[11px] font-medium px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700"
                                >
                                  {tag}
                                </span>
                              ))}
                            </div>

                            <div className="grid grid-cols-3 gap-2 p-3 rounded-2xl bg-slate-50 border border-slate-100 text-center">
                              <div>
                                <div className="text-xs text-slate-400">
                                  {isUr ? 'مکمل منصوبے' : 'Completed'}
                                </div>
                                <div className="text-sm font-semibold tabular-nums mt-0.5">
                                  {showcase.completedCount + liveAssignedCount} Projects
                                </div>
                              </div>
                              <div className="border-x border-slate-200/80">
                                <div className="text-xs text-slate-400">
                                  {isUr ? 'تجربہ' : 'Experience'}
                                </div>
                                <div className="text-sm font-semibold tabular-nums mt-0.5">
                                  {c.experience_years || 10} Years
                                </div>
                              </div>
                              <div>
                                <div className="text-xs text-slate-400">
                                  {isUr ? 'ایسکرو اسکور' : 'BOQ Compliance'}
                                </div>
                                <div className="text-sm font-semibold text-emerald-700 mt-0.5">
                                  100% Locked
                                </div>
                              </div>
                            </div>

                            <div className="rounded-2xl border border-slate-200/80 p-3 bg-white">
                              <div className="flex items-center justify-between text-[11px] text-slate-400 font-semibold uppercase tracking-wider mb-1">
                                <span>
                                  {isUr ? 'حالیہ مکمل منصوبہ' : 'Featured Past Project'}
                                </span>
                                <span className="text-emerald-600">
                                  {showcase.portfolio[0].year}
                                </span>
                              </div>
                              <div className="text-xs font-semibold text-slate-900">
                                {showcase.portfolio[0].title}
                              </div>
                              <div className="text-[11px] text-slate-500 flex items-center justify-between mt-0.5">
                                <span>{showcase.portfolio[0].scope}</span>
                                <span className="font-semibold text-slate-700">
                                  {showcase.portfolio[0].value}
                                </span>
                              </div>
                            </div>
                          </div>
                        </div>

                        <div className="px-5 py-3.5 bg-slate-50/80 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <button
                              onClick={() => setInspectContractor(c)}
                              className="h-9 px-3.5 rounded-xl bg-white border border-slate-200 hover:border-slate-300 text-xs font-semibold text-slate-800 transition"
                            >
                              {isUr ? 'مکمل پروفائل' : 'View Portfolio'}
                            </button>
                            <button
                              onClick={() => setInspectContractor(c)}
                              className="h-9 px-3.5 rounded-xl bg-white border border-slate-200 hover:border-slate-300 text-xs font-semibold text-slate-800 flex items-center gap-1.5 transition"
                            >
                              <MessageSquare className="w-3.5 h-3.5 text-slate-500" />
                              <span>{isUr ? 'رابطہ' : 'Contact'}</span>
                            </button>
                          </div>

                          {activeUser.role === 'OWNER' && activeProj ? (
                            <button
                              onClick={() => {
                                handleAssignContractor(c.id);
                                setActiveTab('WORKSPACE');
                              }}
                              disabled={activeProj.assigned_contractor_id === c.id}
                              className="h-9 px-4 rounded-xl bg-[#0B0F17] text-white text-xs font-semibold hover:bg-slate-800 disabled:opacity-40 transition"
                            >
                              {activeProj.assigned_contractor_id === c.id
                                ? isUr
                                  ? 'تفویض شدہ'
                                  : 'Hired'
                                : isUr
                                ? 'منتخب کریں'
                                : 'Hire Builder'}
                            </button>
                          ) : (
                            <button
                              onClick={() => setInspectContractor(c)}
                              className="h-9 px-3.5 rounded-xl bg-[#0B0F17] text-white text-xs font-semibold hover:bg-slate-800 flex items-center gap-1 transition"
                            >
                              <span>{isUr ? 'تفصیلات' : 'Inspect'}</span>
                              <ArrowUpRight className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              ))}

            {/* TAB 2: COMPLETE SUPPLIER STOREFRONTS */}
            {marketSubTab === 'SUPPLIERS' &&
              (filteredSuppliers.length === 0 ? (
                <div className="bg-white rounded-3xl p-10 text-center border border-black/[0.06]">
                  <Warehouse className="w-8 h-8 text-slate-400 mx-auto mb-2" />
                  <div className="text-sm font-semibold">
                    {isUr
                      ? 'کوئی سپلائر اسٹور نہیں ملا'
                      : 'No Supplier Storefronts Found'}
                  </div>
                  <p className="text-xs text-slate-500 mt-1">
                    Register a Supplier profile or turn on Presentation Mode to populate demo depots.
                  </p>
                </div>
              ) : (
                <div className="grid md:grid-cols-2 gap-5">
                  {filteredSuppliers.map((sup) => {
                    const storeItems = activeListings.filter(
                      (l) => l.supplier_id === sup.id
                    );
                    const rating = Number(sup.rating || 4.8).toFixed(1);

                    return (
                      <div
                        key={sup.id}
                        className="bg-white rounded-3xl border border-black/[0.07] shadow-sm overflow-hidden flex flex-col justify-between hover:border-slate-300 hover:shadow-md transition"
                      >
                        <div>
                          <div className="bg-slate-900 px-5 py-4 text-white flex items-center justify-between">
                            <div className="flex items-center gap-2 text-xs">
                              <span className="px-2.5 py-0.5 rounded-full bg-blue-500/20 text-blue-300 border border-blue-400/30 font-semibold">
                                {isUr ? 'تصدیق شدہ ڈپو' : 'Verified BOQ Depot'}
                              </span>
                              <span className="text-slate-300">
                                {sup.area || sup.city}
                              </span>
                            </div>
                            <div className="flex items-center gap-1 bg-white/10 px-2.5 py-1 rounded-full text-xs font-semibold">
                              <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
                              <span>{rating}</span>
                            </div>
                          </div>

                          <div className="p-5 space-y-4">
                            <div className="flex items-start justify-between gap-3">
                              <div className="flex items-center gap-3.5">
                                <div className="w-12 h-12 rounded-2xl bg-slate-100 border border-slate-200 text-slate-900 flex items-center justify-center font-semibold">
                                  <Warehouse className="w-5 h-5" />
                                </div>
                                <div>
                                  <button
                                    onClick={() => setInspectSupplier(sup)}
                                    className="text-base font-semibold text-start hover:underline tracking-tight"
                                  >
                                    {sup.business_name}
                                  </button>
                                  <div className="text-xs text-slate-500">
                                    Proprietor:{' '}
                                    <strong className="text-slate-700">{sup.full_name}</strong> •{' '}
                                    {sup.experience_years || 12} yrs
                                  </div>
                                </div>
                              </div>
                            </div>

                            <p className="text-xs text-slate-600">
                              {isUr ? sup.specialty_ur : sup.specialty_en}
                            </p>

                            <div className="rounded-2xl border border-slate-200/80 overflow-hidden">
                              <div className="bg-slate-50 px-3.5 py-2 text-[11px] font-semibold text-slate-500 flex items-center justify-between">
                                <span>
                                  {isUr
                                    ? `دستیاب اسٹاک (${storeItems.length} آئٹمز)`
                                    : `Live Inventory & Locked Rates (${storeItems.length} SKUs)`}
                                </span>
                                <span className="text-emerald-700">BOQ Guaranteed</span>
                              </div>
                              {storeItems.length === 0 ? (
                                <div className="p-3.5 text-xs text-slate-400">
                                  No items listed in this depot yet.
                                </div>
                              ) : (
                                <div className="divide-y divide-slate-100">
                                  {storeItems.slice(0, 3).map((item) => (
                                    <div
                                      key={item.id}
                                      className="px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs"
                                    >
                                      <div className="truncate">
                                        <div className="font-medium text-slate-900 truncate">
                                          {isUr ? item.name_ur : item.name_en}
                                        </div>
                                        <div className="text-[11px] text-slate-400">
                                          Stock: {item.stock_qty} {item.unit_en} •{' '}
                                          {item.delivery_hours}h
                                        </div>
                                      </div>
                                      <div className="text-end shrink-0">
                                        <div className="font-semibold tabular-nums text-slate-900">
                                          {formatPKR(item.locked_rate)}
                                        </div>
                                        <div className="text-[10px] text-slate-400">
                                          / {item.unit_en}
                                        </div>
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="px-5 py-3.5 bg-slate-50/80 border-t border-slate-100 flex items-center justify-between gap-2">
                          <button
                            onClick={() => setInspectSupplier(sup)}
                            className="h-9 px-3.5 rounded-xl bg-white border border-slate-200 hover:border-slate-300 text-xs font-semibold text-slate-800 flex items-center gap-1.5 transition"
                          >
                            <Phone className="w-3.5 h-3.5 text-slate-500" />
                            <span>{isUr ? 'ڈپو سے رابطہ' : 'Contact Depot'}</span>
                          </button>

                          <button
                            onClick={() => setInspectSupplier(sup)}
                            className="h-9 px-4 rounded-xl bg-[#0B0F17] text-white text-xs font-semibold hover:bg-slate-800 flex items-center gap-1.5 transition"
                          >
                            <span>
                              {isUr
                                ? `مکمل اسٹور دیکھیں (${storeItems.length})`
                                : `Open Full Store (${storeItems.length})`}
                            </span>
                            <ArrowUpRight className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ))}

            {/* TAB 3: ALL BOQ MATERIALS CATALOG */}
            {marketSubTab === 'MATERIALS' &&
              (filteredListings.length === 0 ? (
                <div className="bg-white rounded-3xl p-10 text-center border border-black/[0.06] space-y-2">
                  <Store className="w-8 h-8 text-slate-400 mx-auto" />
                  <div className="text-sm font-semibold">
                    {isUr
                      ? 'کوئی میٹریل نہیں ملا'
                      : 'No Matching BOQ Materials Found'}
                  </div>
                  <p className="text-xs text-slate-500 max-w-md mx-auto">
                    Try clearing your search term or switching back to &quot;All&quot; categories.
                  </p>
                </div>
              ) : (
                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {filteredListings.map((item) => {
                    const parentSupplier = suppliers.find(
                      (s) => s.id === item.supplier_id
                    );
                    return (
                      <div
                        key={item.id}
                        className="bg-white rounded-3xl p-5 border border-black/[0.06] shadow-sm flex flex-col justify-between gap-4 hover:border-slate-300 transition"
                      >
                        <div className="space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700">
                              {item.category}
                            </span>
                            <span className="inline-flex items-center gap-1 text-[11px] text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full font-medium">
                              <Lock className="w-3 h-3" />
                              {isUr ? 'مقررہ نرخ' : 'BOQ Locked'}
                            </span>
                          </div>

                          <h3 className="text-base font-semibold tracking-tight pt-1">
                            {isUr ? item.name_ur : item.name_en}
                          </h3>

                          <div className="text-xs text-slate-500 space-y-1">
                            <div className="flex items-center gap-1.5">
                              <Warehouse className="w-3.5 h-3.5 text-slate-400" />
                              {parentSupplier ? (
                                <button
                                  onClick={() => setInspectSupplier(parentSupplier)}
                                  className="font-semibold text-blue-600 hover:underline text-start"
                                >
                                  {item.supplier_name}
                                </button>
                              ) : (
                                <span className="font-medium text-slate-700">
                                  {item.supplier_name}
                                </span>
                              )}
                            </div>
                            <div className="flex items-center gap-1.5">
                              <MapPin className="w-3.5 h-3.5 text-slate-400" />
                              <span>{item.depot_area}</span>
                            </div>
                            <div className="flex items-center gap-1.5">
                              <Clock className="w-3.5 h-3.5 text-slate-400" />
                              <span>
                                {item.delivery_hours}h dispatch •{' '}
                                <strong className="text-slate-700 tabular-nums">
                                  {item.stock_qty}
                                </strong>{' '}
                                {item.unit_en} in stock
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                          <div>
                            <div className="text-lg font-semibold tabular-nums">
                              {formatPKR(item.locked_rate)}
                            </div>
                            <div className="text-[11px] text-slate-500">
                              per {isUr ? item.unit_ur : item.unit_en}
                            </div>
                          </div>

                          {activeUser.role === 'CONTRACTOR' ? (
                            <button
                              onClick={() => {
                                setSelectedListingId(item.id);
                                setReqProposedRate(String(item.locked_rate));
                                setActiveTab('WORKSPACE');
                              }}
                              className="h-9 px-3.5 rounded-xl bg-[#0B0F17] text-white text-xs font-semibold hover:bg-slate-800 flex items-center gap-1 transition"
                            >
                              <span>{isUr ? 'آرڈر کریں' : 'Order'}</span>
                              <ArrowUpRight className="w-3.5 h-3.5" />
                            </button>
                          ) : parentSupplier ? (
                            <button
                              onClick={() => setInspectSupplier(parentSupplier)}
                              className="h-9 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-800 transition"
                            >
                              {isUr ? 'اسٹور دیکھیں' : 'View Store'}
                            </button>
                          ) : null}
                        </div>
                      </div>
                    );
                  })}
                </div>
              ))}
          </section>
        ) : activeTab === 'LEDGER' ? (
          /* IMMUTABLE SECURITY & FRAUD INTERCEPTION LEDGER */
          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-xl font-semibold tracking-tight">
                  {isUr
                    ? 'ناقابلِ تبدیلی سیکیورٹی اور آڈٹ لیجر'
                    : 'Immutable Security & Fraud Interception Ledger'}
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  {isUr
                    ? 'تمام مسترد شدہ بلنگ، جیو فینس خلاف ورزیاں، اور ڈپلیکیٹ تصاویر یہاں محفوظ ہیں۔'
                    : 'Live cryptographic log of blocked BOQ overbilling, GPS geofence breaches, and duplicate perceptual hashes.'}
                </p>
              </div>
              <button
                onClick={() => setActiveTab('WORKSPACE')}
                className="px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-xs font-medium hover:bg-slate-50"
              >
                {isUr ? 'واپس ورک اسپیس' : 'Back to Workspace'}
              </button>
            </div>

            {activeFraudLogs.length === 0 ? (
              <div className="bg-white rounded-3xl p-10 text-center border border-black/[0.06]">
                <ShieldCheck className="w-9 h-9 text-emerald-600 mx-auto mb-2" />
                <div className="text-sm font-semibold">
                  {isUr
                    ? 'کوئی سیکیورٹی خلاف ورزی ریکارڈ نہیں ہوئی'
                    : 'Zero Security Violations Recorded'}
                </div>
                <p className="text-xs text-slate-500 mt-1">
                  All BOQ rates, GPS coordinates, and delivery hashes are compliant.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {activeFraudLogs.map((log) => (
                  <div
                    key={log.id}
                    className="bg-white rounded-2xl p-5 border border-rose-200/80 shadow-sm space-y-2.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-rose-600 text-white">
                          {log.violation_code}
                        </span>
                        <span className="text-xs font-semibold text-slate-900">
                          {log.actor_name} ({log.actor_role})
                        </span>
                        {log.project_name && (
                          <span className="text-xs text-slate-500">
                            • {log.project_name}
                          </span>
                        )}
                      </div>
                      <span className="text-[11px] text-slate-400 tabular-nums">
                        {new Date(log.created_at).toLocaleString()}
                      </span>
                    </div>
                    <p className="text-sm text-slate-800">
                      {isUr ? log.summary_ur : log.summary_en}
                    </p>
                    {log.evidence_json && (
                      <pre className="text-[11px] bg-slate-950 text-slate-200 p-3 rounded-xl overflow-x-auto font-mono">
                        {JSON.stringify(log.evidence_json, null, 2)}
                      </pre>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>
        ) : (
          /* ACTIVE STAKEHOLDER WORKSPACE */
          <div className="space-y-6">
            {/* OBSIDIAN APPLE WALLET ESCROW VAULT CARD */}
            {activeUser.role !== 'SUPPLIER' && (
              <section className="rounded-3xl bg-[#0B0F17] text-white p-6 sm:p-7 shadow-xl border border-white/10">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2 text-xs text-slate-400">
                      <Lock className="w-3.5 h-3.5 text-emerald-400" />
                      <span>
                        {isUr
                          ? 'کرامـاً پروگرام ایبل ایسکرو والٹ'
                          : 'KIRAMAN PROGRAMMABLE ESCROW VAULT'}
                      </span>
                    </div>

                    {visibleProjects.length > 0 ? (
                      <div className="mt-2 flex flex-wrap items-center gap-2.5">
                        <select
                          value={activeProj?.id || ''}
                          onChange={(e) => switchProject(e.target.value)}
                          className="bg-white/10 text-white text-lg font-semibold rounded-xl px-3 py-1.5 border border-white/10 focus:outline-none"
                        >
                          {visibleProjects.map((p) => (
                            <option
                              key={p.id}
                              value={p.id}
                              className="text-slate-900"
                            >
                              {isUr ? p.name_ur : p.name_en}
                            </option>
                          ))}
                        </select>
                        {activeProj && (
                          <span className="inline-flex items-center gap-1 text-xs text-slate-300 bg-white/5 px-2.5 py-1 rounded-full">
                            <MapPin className="w-3 h-3 text-emerald-400" />
                            {Number(activeProj.site_lat).toFixed(4)},{' '}
                            {Number(activeProj.site_lng).toFixed(4)} (
                            {activeProj.geofence_radius_m}m)
                          </span>
                        )}
                      </div>
                    ) : (
                      <h2 className="text-xl font-semibold mt-2">
                        {isUr
                          ? 'ابھی کوئی منصوبہ فعال نہیں'
                          : 'No Active Project Anchored'}
                      </h2>
                    )}
                  </div>

                  {activeUser.role === 'OWNER' && (
                    <div className="flex items-center gap-2">
                      {activeProj && (
                        <button
                          onClick={() => setShowTopUpModal(true)}
                          className="h-9 px-3.5 rounded-full bg-white/10 hover:bg-white/15 text-xs font-medium flex items-center gap-1.5 transition"
                        >
                          <Wallet className="w-3.5 h-3.5" />
                          <span>{isUr ? 'فنڈز شامل کریں' : 'Fund Vault'}</span>
                        </button>
                      )}
                      <button
                        onClick={() => setShowProjectModal(true)}
                        className="h-9 px-4 rounded-full bg-white text-[#0B0F17] hover:bg-slate-100 text-xs font-semibold flex items-center gap-1.5 transition"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>{isUr ? 'نیا منصوبہ' : 'New Project'}</span>
                      </button>
                    </div>
                  )}
                </div>

                {activeProj ? (
                  <>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-6 pt-6 border-t border-white/10">
                      <div>
                        <div className="text-[11px] text-slate-400">
                          {isUr ? 'کل بجٹ' : 'Total Escrow Budget'}
                        </div>
                        <div className="text-lg sm:text-xl font-semibold tabular-nums mt-0.5">
                          {formatPKR(escrowMetrics.total)}
                        </div>
                      </div>
                      <div>
                        <div className="text-[11px] text-slate-400">
                          {isUr ? 'دستیاب بیلنس' : 'Available to Lock'}
                        </div>
                        <div className="text-lg sm:text-xl font-semibold tabular-nums text-emerald-400 mt-0.5">
                          {formatPKR(escrowMetrics.available)}
                        </div>
                      </div>
                      <div>
                        <div className="text-[11px] text-slate-400">
                          {isUr ? 'آرڈرز میں مقفل' : 'Ring-Fenced in Orders'}
                        </div>
                        <div className="text-lg sm:text-xl font-semibold tabular-nums text-amber-300 mt-0.5">
                          {formatPKR(escrowMetrics.locked)}
                        </div>
                      </div>
                      <div>
                        <div className="text-[11px] text-slate-400">
                          {isUr ? 'ادا شدہ رقم' : 'Settled & Disbursed'}
                        </div>
                        <div className="text-lg sm:text-xl font-semibold tabular-nums text-slate-200 mt-0.5">
                          {formatPKR(escrowMetrics.disbursed)}
                        </div>
                      </div>
                    </div>

                    <div className="mt-5 pt-4 border-t border-white/10 flex flex-wrap items-center justify-between gap-3 text-xs">
                      <div className="flex items-center gap-2 text-slate-300">
                        <HardHat className="w-4 h-4 text-slate-400" />
                        <span>
                          {isUr ? 'تفویض کردہ ٹھیکیدار:' : 'Assigned Contractor:'}{' '}
                          <strong className="text-white">
                            {activeProj.assigned_contractor_name ||
                              (isUr ? 'کوئی نہیں' : 'Unassigned')}
                          </strong>
                        </span>
                      </div>

                      {activeUser.role === 'OWNER' && contractors.length > 0 && (
                        <div className="flex items-center gap-2">
                          <select
                            value={activeProj.assigned_contractor_id || ''}
                            onChange={(e) =>
                              handleAssignContractor(e.target.value)
                            }
                            className="bg-white/10 text-white text-xs rounded-lg px-2.5 py-1.5 border border-white/10"
                          >
                            <option value="" className="text-slate-900">
                              {isUr
                                ? 'ٹھیکیدار منتخب کریں...'
                                : 'Assign Contractor...'}
                            </option>
                            {contractors.map((c) => (
                              <option
                                key={c.id}
                                value={c.id}
                                className="text-slate-900"
                              >
                                {c.business_name} ({c.full_name})
                              </option>
                            ))}
                          </select>
                          <button
                            type="button"
                            onClick={() => {
                              setMarketSubTab('CONTRACTORS');
                              setActiveTab('MARKETPLACE');
                            }}
                            className="text-xs text-emerald-400 hover:underline font-medium"
                          >
                            {isUr ? 'پروفائلز دیکھیں' : 'Browse Profiles'}
                          </button>
                        </div>
                      )}
                    </div>
                  </>
                ) : (
                  <p className="text-xs text-slate-400 mt-3">
                    {activeUser.role === 'OWNER'
                      ? isUr
                        ? 'اوپر "نیا منصوبہ" پر کلک کر کے سائٹ کے GPS نقاط اور بجٹ شامل کریں۔'
                        : 'Click "New Project" above to pin your construction site coordinates and fund the vault.'
                      : isUr
                      ? 'پروجیکٹ اونر کی جانب سے منصوبہ تفویض ہونے کا انتظار ہے۔'
                      : 'Waiting for a Project Owner to create a project and assign your firm.'}
                  </p>
                )}
              </section>
            )}

            {/* SUPPLIER ACTION PANEL */}
            {activeUser.role === 'SUPPLIER' && (
              <div className="grid lg:grid-cols-12 gap-6">
                <div className="lg:col-span-5 bg-white rounded-3xl p-6 border border-black/[0.06] shadow-sm h-fit">
                  <div className="flex items-center gap-2 text-xs font-semibold text-slate-400 uppercase tracking-wider">
                    <Warehouse className="w-4 h-4 text-slate-900" />
                    <span>{isUr ? 'ڈپو کیٹلاگ' : 'Depot BOQ Catalog'}</span>
                  </div>
                  <h3 className="text-lg font-semibold mt-1">
                    {isUr
                      ? 'نیا مواد اور مقررہ نرخ شامل کریں'
                      : 'Publish Locked Material Rate'}
                  </h3>

                  <form onSubmit={handleCreateListing} className="mt-4 space-y-3">
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">
                        {isUr ? 'کیٹیگری' : 'Category'}
                      </label>
                      <select
                        value={matCategory}
                        onChange={(e) => setMatCategory(e.target.value)}
                        className="w-full h-10 px-3 rounded-xl border border-slate-200 text-sm bg-white"
                      >
                        {MATERIAL_CATEGORIES.filter((c) => c !== 'All').map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">
                        {isUr ? 'مواد کا نام (انگریزی)' : 'Material Name (EN) *'}
                      </label>
                      <input
                        required
                        value={matNameEn}
                        onChange={(e) => setMatNameEn(e.target.value)}
                        placeholder="e.g. OPC Grade-53 Cement 50kg"
                        className="w-full h-10 px-3 rounded-xl border border-slate-200 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">
                        {isUr ? 'مواد کا نام (اردو)' : 'Material Name (UR)'}
                      </label>
                      <input
                        value={matNameUr}
                        onChange={(e) => setMatNameUr(e.target.value)}
                        placeholder="سیمنٹ 50 کلو بوری"
                        className="w-full h-10 px-3 rounded-xl border border-slate-200 text-sm"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-2.5">
                      <div>
                        <label className="block text-xs font-medium text-slate-600 mb-1">
                          {isUr ? 'اکائی (انگریزی)' : 'Unit (EN) *'}
                        </label>
                        <input
                          required
                          value={matUnitEn}
                          onChange={(e) => setMatUnitEn(e.target.value)}
                          placeholder="Bag / Ton / CFT"
                          className="w-full h-10 px-3 rounded-xl border border-slate-200 text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-600 mb-1">
                          {isUr ? 'اکائی (اردو)' : 'Unit (UR)'}
                        </label>
                        <input
                          value={matUnitUr}
                          onChange={(e) => setMatUnitUr(e.target.value)}
                          placeholder="بوری / ٹن"
                          className="w-full h-10 px-3 rounded-xl border border-slate-200 text-sm"
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      <div>
                        <label className="block text-xs font-medium text-slate-600 mb-1">
                          {isUr ? 'مقررہ نرخ' : 'Locked Rate *'}
                        </label>
                        <input
                          required
                          type="number"
                          min="1"
                          step="any"
                          value={matRate}
                          onChange={(e) => setMatRate(e.target.value)}
                          placeholder="1560"
                          className="w-full h-10 px-2.5 rounded-xl border border-slate-200 text-sm tabular-nums"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-600 mb-1">
                          {isUr ? 'اسٹاک' : 'Stock *'}
                        </label>
                        <input
                          required
                          type="number"
                          min="1"
                          value={matStock}
                          onChange={(e) => setMatStock(e.target.value)}
                          placeholder="500"
                          className="w-full h-10 px-2.5 rounded-xl border border-slate-200 text-sm tabular-nums"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-600 mb-1">
                          {isUr ? 'گھنٹے' : 'Hours'}
                        </label>
                        <input
                          type="number"
                          min="1"
                          value={matHours}
                          onChange={(e) => setMatHours(e.target.value)}
                          className="w-full h-10 px-2.5 rounded-xl border border-slate-200 text-sm tabular-nums"
                        />
                      </div>
                    </div>
                    <button
                      type="submit"
                      disabled={busy}
                      className="w-full h-10 rounded-xl bg-[#0B0F17] text-white text-xs font-semibold hover:bg-slate-800 transition"
                    >
                      {isUr ? 'اسٹور فرنٹ میں شائع کریں' : 'Publish to Storefront'}
                    </button>
                  </form>
                </div>

                {/* Live Depot Listings */}
                <div className="lg:col-span-7 bg-white rounded-3xl p-6 border border-black/[0.06] shadow-sm">
                  <div className="flex items-center justify-between">
                    <h3 className="text-lg font-semibold">
                      {isUr ? 'آپ کا فعال اسٹاک' : 'Your Live Locked Inventory'}
                    </h3>
                    <button
                      onClick={() => setInspectSupplier(activeUser)}
                      className="text-xs font-semibold text-blue-600 hover:underline"
                    >
                      {isUr ? 'عوامی اسٹور دیکھیں' : 'Preview Public Storefront'}
                    </button>
                  </div>
                  {myListings.length === 0 ? (
                    <p className="text-xs text-slate-500 mt-4">
                      {isUr
                        ? 'ابھی تک کوئی مواد شائع نہیں کیا گیا۔'
                        : 'No materials listed yet. Add your first BOQ rate on the left.'}
                    </p>
                  ) : (
                    <div className="mt-4 divide-y divide-slate-100">
                      {myListings.map((item) => (
                        <div
                          key={item.id}
                          className="py-3.5 flex items-center justify-between gap-4"
                        >
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="text-sm font-semibold">
                                {isUr ? item.name_ur : item.name_en}
                              </span>
                              <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                                {item.category}
                              </span>
                            </div>
                            <div className="text-xs text-slate-500 mt-0.5">
                              {isUr ? 'اسٹاک:' : 'Stock:'}{' '}
                              <span className="font-medium text-slate-800 tabular-nums">
                                {item.stock_qty} {item.unit_en}
                              </span>{' '}
                              • {item.delivery_hours}h dispatch
                            </div>
                          </div>
                          <div className="text-end">
                            <div className="text-sm font-semibold tabular-nums">
                              {formatPKR(item.locked_rate)}
                            </div>
                            <div className="text-[11px] text-emerald-600 font-medium">
                              per {item.unit_en}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* CONTRACTOR BOQ REQUISITION BUILDER */}
            {activeUser.role === 'CONTRACTOR' && activeProj && (
              <section className="bg-white rounded-3xl p-6 border border-black/[0.06] shadow-sm">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <div>
                    <div className="flex items-center gap-2 text-xs font-semibold text-slate-400 uppercase tracking-wider">
                      <Receipt className="w-4 h-4 text-slate-900" />
                      <span>
                        {isUr
                          ? 'ایسکرو میٹریل ڈیمانڈ'
                          : 'BOQ Rate-Locked Requisition'}
                      </span>
                    </div>
                    <h3 className="text-lg font-semibold mt-0.5">
                      {isUr
                        ? 'سپلائر سے مواد طلب کریں'
                        : 'Request Material Against Locked BOQ Rate'}
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setMarketSubTab('SUPPLIERS');
                      setActiveTab('MARKETPLACE');
                    }}
                    className="text-xs font-semibold text-blue-600 hover:underline flex items-center gap-1"
                  >
                    <Store className="w-3.5 h-3.5" />
                    <span>
                      {isUr
                        ? 'سپلائر اسٹورز دیکھیں'
                        : 'Browse Supplier Storefronts'}
                    </span>
                  </button>
                </div>

                {activeListings.length === 0 ? (
                  <p className="text-xs text-slate-500 mt-4">
                    {isUr
                      ? 'ابھی کسی سپلائر نے کیٹلاگ شائع نہیں کیا۔ سپلائر اکاؤنٹ سے مواد شامل کریں۔'
                      : 'No supplier BOQ listings available yet. Switch to a Supplier account to publish materials.'}
                  </p>
                ) : (
                  <form
                    onSubmit={handleCreateRequisition}
                    className="mt-4 grid sm:grid-cols-12 gap-3 items-end"
                  >
                    <div className="sm:col-span-5">
                      <label className="block text-xs font-medium text-slate-600 mb-1">
                        {isUr ? 'مواد منتخب کریں' : 'Supplier Material Listing'}
                      </label>
                      <select
                        required
                        value={selectedListingId}
                        onChange={(e) => {
                          const id = e.target.value;
                          setSelectedListingId(id);
                          const found = activeListings.find((l) => l.id === id);
                          if (found) setReqProposedRate(String(found.locked_rate));
                        }}
                        className="w-full h-10 px-3 rounded-xl border border-slate-200 text-sm bg-white"
                      >
                        <option value="">
                          {isUr ? 'منتخب کریں...' : 'Select BOQ item...'}
                        </option>
                        {activeListings.map((l) => (
                          <option key={l.id} value={l.id}>
                            {isUr ? l.name_ur : l.name_en} — {formatPKR(l.locked_rate)} / {l.unit_en} ({l.supplier_name})
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="sm:col-span-2">
                      <label className="block text-xs font-medium text-slate-600 mb-1">
                        {isUr ? 'مقدار' : 'Quantity'}
                      </label>
                      <input
                        required
                        type="number"
                        min="1"
                        step="any"
                        value={reqQty}
                        onChange={(e) => setReqQty(e.target.value)}
                        placeholder="50"
                        className="w-full h-10 px-3 rounded-xl border border-slate-200 text-sm tabular-nums"
                      />
                    </div>

                    <div className="sm:col-span-3">
                      <label className="block text-xs font-medium text-slate-600 mb-1">
                        {isUr ? 'فی یونٹ نرخ (PKR)' : 'Billed Unit Rate (PKR)'}
                      </label>
                      <input
                        required
                        type="number"
                        min="1"
                        step="any"
                        value={reqProposedRate}
                        onChange={(e) => setReqProposedRate(e.target.value)}
                        placeholder="1560"
                        className="w-full h-10 px-3 rounded-xl border border-slate-200 text-sm tabular-nums"
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <button
                        type="submit"
                        disabled={busy}
                        className="w-full h-10 rounded-xl bg-[#0B0F17] text-white text-xs font-semibold hover:bg-slate-800 transition"
                      >
                        {isUr ? 'مطالبہ بھیجیں' : 'Submit Order'}
                      </button>
                    </div>
                  </form>
                )}
              </section>
            )}

            {/* LIVE CHAIN-OF-CUSTODY ESCROW ORDERS */}
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold tracking-tight">
                  {isUr
                    ? 'ایسکرو آرڈرز اور ترسیل کا ریکارڈ'
                    : 'Live Escrow Orders & Chain of Custody'}
                </h3>
                <span className="text-xs text-slate-500">
                  {projectOrders.length}{' '}
                  {isUr ? 'آرڈرز' : projectOrders.length === 1 ? 'order' : 'orders'}
                </span>
              </div>

              {projectOrders.length === 0 ? (
                <div className="bg-white rounded-3xl p-8 text-center border border-black/[0.06] text-xs text-slate-500">
                  {isUr
                    ? 'اس ورک اسپیس میں ابھی کوئی ایسکرو آرڈر موجود نہیں۔'
                    : 'No escrow requisitions in this workspace yet.'}
                </div>
              ) : (
                <div className="space-y-3">
                  {projectOrders.map((order) => {
                    const step = getOrderStep(order.status);
                    return (
                      <div
                        key={order.id}
                        className="bg-white rounded-3xl p-5 sm:p-6 border border-black/[0.06] shadow-sm space-y-4"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-xs font-mono font-semibold px-2.5 py-0.5 rounded-lg bg-slate-100 text-slate-800">
                                {order.order_code}
                              </span>
                              {renderStatusBadge(order.status)}
                              {order.waybill_code && (
                                <span className="text-xs font-mono text-indigo-700 bg-indigo-50 px-2.5 py-0.5 rounded-lg">
                                  Waybill: {order.waybill_code}
                                </span>
                              )}
                            </div>
                            <h4 className="text-base font-semibold mt-2">
                              {order.ordered_qty}{' '}
                              {isUr ? order.unit_ur : order.unit_en} •{' '}
                              {isUr
                                ? order.material_name_ur
                                : order.material_name_en}
                            </h4>
                            <p className="text-xs text-slate-500 mt-0.5">
                              {order.project_name} • {isUr ? 'سپلائر:' : 'Supplier:'}{' '}
                              {order.supplier_name} • {isUr ? 'ٹھیکیدار:' : 'Contractor:'}{' '}
                              {order.contractor_name}
                            </p>
                          </div>

                          <div className="text-end">
                            <div className="text-lg font-semibold tabular-nums">
                              {formatPKR(order.total_cost)}
                            </div>
                            <div className="text-xs text-slate-500 tabular-nums">
                              @ {formatPKR(order.unit_price)} / {order.unit_en}
                            </div>
                          </div>
                        </div>

                        {/* 5-Stage Progress Bar */}
                        <div className="grid grid-cols-5 gap-1.5">
                          {[0, 1, 2, 3, 4].map((idx) => (
                            <div
                              key={idx}
                              className={`h-1.5 rounded-full transition-all ${
                                idx <= step ? 'bg-[#0B0F17]' : 'bg-slate-100'
                              }`}
                            />
                          ))}
                        </div>

                        {/* Cryptographic PoD Telemetry Strip */}
                        {order.photo_dhash && (
                          <div className="rounded-2xl bg-emerald-50/70 border border-emerald-200/80 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-emerald-950">
                            <div className="flex items-center gap-2">
                              <FileCheck2 className="w-4 h-4 text-emerald-600 shrink-0" />
                              <span>
                                <strong>GPS Verified:</strong>{' '}
                                {order.pod_distance_m}m from site pin (
                                {Number(order.pod_lat).toFixed(5)},{' '}
                                {Number(order.pod_lng).toFixed(5)})
                              </span>
                            </div>
                            <span className="font-mono text-[11px] bg-white px-2 py-0.5 rounded border border-emerald-200">
                              dHash: {order.photo_dhash}
                            </span>
                          </div>
                        )}

                        {/* Role-Specific Action Triggers */}
                        <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                          {activeUser.role === 'OWNER' &&
                            order.status === 'PENDING_APPROVAL' && (
                              <button
                                onClick={() => handleApproveAndLockOrder(order)}
                                disabled={busy}
                                className="h-9 px-4 rounded-xl bg-[#0B0F17] text-white text-xs font-semibold hover:bg-slate-800 flex items-center gap-1.5 transition"
                              >
                                <Lock className="w-3.5 h-3.5" />
                                <span>
                                  {isUr
                                    ? 'منظور کریں اور ایسکرو میں لاک کریں'
                                    : 'Approve & Lock Funds in Escrow'}
                                </span>
                              </button>
                            )}

                          {activeUser.role === 'SUPPLIER' &&
                            order.status === 'IN_ESCROW' && (
                              <button
                                onClick={() => handleDispatchOrder(order)}
                                disabled={busy}
                                className="h-9 px-4 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 flex items-center gap-1.5 transition"
                              >
                                <Truck className="w-3.5 h-3.5" />
                                <span>
                                  {isUr
                                    ? 'ترسیل کی تصدیق اور وے بل جاری کریں'
                                    : 'Confirm Dispatch & Issue Waybill'}
                                </span>
                              </button>
                            )}

                          {activeUser.role === 'CONTRACTOR' &&
                            order.status === 'DISPATCHED' && (
                              <div className="flex flex-wrap items-center justify-end gap-2">
                                {presentationMode && (
                                  <>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        handleSimulatePresentationPoD(order, 'VALID')
                                      }
                                      className="h-9 px-3 rounded-xl bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 flex items-center gap-1.5 transition"
                                    >
                                      <Camera className="w-3.5 h-3.5" />
                                      <span>Simulate Valid PoD (4m)</span>
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        handleSimulatePresentationPoD(order, 'GPS_BREACH')
                                      }
                                      className="h-9 px-3 rounded-xl bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100 text-xs font-semibold transition"
                                    >
                                      Test GPS Spoof (840m)
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        handleSimulatePresentationPoD(order, 'DUPLICATE_HASH')
                                      }
                                      className="h-9 px-3 rounded-xl bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100 text-xs font-semibold transition"
                                    >
                                      Test Recycled Photo
                                    </button>
                                  </>
                                )}

                                <label className="h-9 px-4 rounded-xl bg-[#0B0F17] text-white text-xs font-semibold hover:bg-slate-800 flex items-center gap-1.5 cursor-pointer transition">
                                  <Camera className="w-3.5 h-3.5" />
                                  <span>
                                    {busy
                                      ? isUr
                                        ? 'تصدیق ہو رہی ہے...'
                                        : 'Verifying GPS & dHash...'
                                      : isUr
                                      ? 'سائٹ تصویر اپ لوڈ کریں (GPS + dHash)'
                                      : 'Upload Site PoD Photo (GPS + dHash)'}
                                  </span>
                                  <input
                                    type="file"
                                    accept="image/*"
                                    capture="environment"
                                    disabled={busy}
                                    className="hidden"
                                    onChange={(e) => {
                                      const file = e.target.files?.[0];
                                      if (file) {
                                        handleVerifyAndUploadPoD(order, file);
                                        e.target.value = '';
                                      }
                                    }}
                                  />
                                </label>
                              </div>
                            )}

                          {activeUser.role === 'OWNER' &&
                            order.status === 'POD_UPLOADED' && (
                              <button
                                onClick={() => handleReleaseSettlement(order)}
                                disabled={busy}
                                className="h-9 px-4 rounded-xl bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 flex items-center gap-1.5 transition"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                <span>
                                  {isUr
                                    ? `ادائیگی جاری کریں (${formatPKR(order.total_cost)})`
                                    : `Release Settlement (${formatPKR(order.total_cost)})`}
                                </span>
                              </button>
                            )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          </div>
        )}
      </main>

      {/* FLOATING PRESENTER CONTROL DOCK (VISIBLE WHEN PRESENTATION SAFE MODE IS ACTIVE) */}
      {presentationMode && (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-40 w-[96%] max-w-6xl">
          <div className="rounded-2xl bg-[#0B0F17]/95 backdrop-blur-xl text-white border border-white/15 shadow-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 font-semibold">
                <Radio className="w-3 h-3 animate-pulse" />
                <span>STAGE DEMO</span>
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                onClick={() => returnToFirstLaunch(true)}
                className="px-2.5 py-1.5 rounded-xl bg-emerald-600/90 hover:bg-emerald-600 text-xs font-semibold flex items-center gap-1 transition"
              >
                <LogOut className="w-3 h-3" />
                <span>0. First Launch</span>
              </button>
              <button
                onClick={() => {
                  setForceLaunchScreen(false);
                  setDemoUserId('demo-owner-1');
                  setActiveTab('WORKSPACE');
                }}
                className="px-2.5 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-medium transition"
              >
                1. Owner Vault
              </button>
              <button
                onClick={() => {
                  setForceLaunchScreen(false);
                  setMarketSubTab('CONTRACTORS');
                  setActiveTab('MARKETPLACE');
                }}
                className="px-2.5 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-medium transition"
              >
                2. Marketplace
              </button>
              <button
                onClick={() => {
                  setForceLaunchScreen(false);
                  setDemoUserId('demo-con-1');
                  setActiveTab('WORKSPACE');
                }}
                className="px-2.5 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-medium transition"
              >
                3. Contractor PoD
              </button>
              <button
                onClick={triggerOverbillingDemo}
                className="px-2.5 py-1.5 rounded-xl bg-rose-600/90 hover:bg-rose-600 text-xs font-semibold transition"
              >
                4. Block Overbilling
              </button>
              <button
                onClick={() => {
                  setForceLaunchScreen(false);
                  setDemoUserId('demo-sup-2');
                  setActiveTab('WORKSPACE');
                }}
                className="px-2.5 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-medium transition"
              >
                5. Supplier Dispatch
              </button>
              <button
                onClick={() => {
                  setForceLaunchScreen(false);
                  setActiveTab('LEDGER');
                }}
                className="px-2.5 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-medium transition"
              >
                6. Audit Ledger ({activeFraudLogs.length})
              </button>
              <button
                onClick={enterPresentationMode}
                title="Load Full Pre-Populated Demo Scenario"
                className="px-2.5 py-1.5 rounded-xl bg-white text-slate-900 hover:bg-slate-200 text-xs font-semibold flex items-center gap-1 transition"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Full Demo</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: FULL FIVERR-STYLE CONTRACTOR PROFILE, PORTFOLIO & CONTACT */}
      {inspectContractor && (() => {
        const c = inspectContractor;
        const showcase = getContractorShowcase(c);
        const liveProjects = activeProjects.filter(
          (p) => p.assigned_contractor_id === c.id
        );
        const phoneStr = c.phone || '+92 300 8412290';
        const cleanDigits = phoneStr.replace(/[^0-9]/g, '');

        return (
          <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-white rounded-3xl max-w-2xl w-full shadow-2xl border border-black/[0.08] max-h-[90vh] overflow-y-auto">
              <div className="bg-[#0B0F17] text-white p-6 flex items-start justify-between gap-4">
                <div className="flex items-center gap-4">
                  <div className="w-14 h-14 rounded-2xl bg-white/10 border border-white/15 flex items-center justify-center text-xl font-semibold">
                    {c.business_name?.slice(0, 1) || 'C'}
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-500/20 text-emerald-300 border border-emerald-400/30">
                        PEC {c.pec_category || 'C-4'} Licensed
                      </span>
                      <span className="flex items-center gap-1 text-xs font-semibold text-amber-400">
                        <Star className="w-3.5 h-3.5 fill-amber-400" />
                        {showcase.rating} ({showcase.reviewCount} reviews)
                      </span>
                    </div>
                    <h3 className="text-xl font-semibold mt-1">
                      {c.business_name}
                    </h3>
                    <p className="text-xs text-slate-300">
                      {c.full_name} • {c.city} {c.area ? `(${c.area})` : ''} •{' '}
                      {c.experience_years || 10} Years Experience
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => {
                    setInspectContractor(null);
                    setInquirySentTo(null);
                  }}
                  className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-sm"
                >
                  ✕
                </button>
              </div>

              <div className="p-6 space-y-6">
                <div className="grid sm:grid-cols-12 gap-4">
                  <div className="sm:col-span-7 space-y-2">
                    <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                      {isUr ? 'مہارت اور تعارف' : 'About & Core Specialization'}
                    </h4>
                    <p className="text-sm text-slate-700 leading-relaxed">
                      {isUr ? c.specialty_ur : c.specialty_en}. Verified under
                      Kiraman Programmable Escrow Protocol with mandatory GPS
                      site-geofenced Proof-of-Delivery and locked BOQ material
                      compliance.
                    </p>
                  </div>
                  <div className="sm:col-span-5 rounded-2xl bg-slate-50 p-3.5 border border-slate-100 space-y-2 text-xs">
                    <div className="flex justify-between">
                      <span className="text-slate-500">BOQ Rate Compliance</span>
                      <span className="font-semibold text-emerald-700">100%</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">On-Time Milestones</span>
                      <span className="font-semibold">4.9 / 5.0</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Completed Projects</span>
                      <span className="font-semibold">
                        {showcase.completedCount + liveProjects.length}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="space-y-2.5">
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                    <Briefcase className="w-3.5 h-3.5 text-slate-700" />
                    <span>
                      {isUr
                        ? 'مکمل شدہ منصوبوں کا پورٹ فولیو'
                        : 'Verified Past Projects & Portfolio'}
                    </span>
                  </h4>

                  <div className="grid sm:grid-cols-3 gap-3">
                    {showcase.portfolio.map((proj, idx) => (
                      <div
                        key={idx}
                        className="rounded-2xl border border-slate-200 p-3.5 bg-white space-y-1.5"
                      >
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
                            {proj.year}
                          </span>
                          <span className="font-semibold text-slate-800">
                            {proj.value}
                          </span>
                        </div>
                        <div className="text-xs font-semibold text-slate-900 pt-1">
                          {proj.title}
                        </div>
                        <div className="text-[11px] text-slate-500">{proj.scope}</div>
                        <div className="text-[10px] font-medium text-slate-400 pt-1 border-t border-slate-100">
                          ✓ {proj.status}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="rounded-2xl bg-slate-50 border border-slate-200/80 p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                        {isUr
                          ? 'براہِ راست رابطہ کریں'
                          : 'Direct Builder Contact & Inquiry'}
                      </h4>
                      <div className="text-sm font-semibold text-slate-900 mt-0.5">
                        {phoneStr}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <a
                        href={`tel:${phoneStr}`}
                        className="h-9 px-3 rounded-xl bg-white border border-slate-200 hover:bg-slate-100 text-xs font-semibold flex items-center gap-1.5"
                      >
                        <Phone className="w-3.5 h-3.5 text-slate-700" />
                        <span>Call</span>
                      </a>
                      <button
                        type="button"
                        onClick={() => handleCopyPhone(phoneStr)}
                        className="h-9 px-3 rounded-xl bg-white border border-slate-200 hover:bg-slate-100 text-xs font-semibold flex items-center gap-1.5"
                      >
                        {copiedPhone === phoneStr ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-emerald-600" />
                            <span className="text-emerald-700">Copied</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5 text-slate-700" />
                            <span>Copy</span>
                          </>
                        )}
                      </button>
                      <a
                        href={`https://wa.me/${cleanDigits}`}
                        target="_blank"
                        rel="noreferrer"
                        className="h-9 px-3 rounded-xl bg-emerald-600 text-white hover:bg-emerald-700 text-xs font-semibold flex items-center gap-1.5"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        <span>WhatsApp</span>
                      </a>
                    </div>
                  </div>

                  <form
                    onSubmit={(e) => handleSendDirectInquiry(e, c.business_name)}
                    className="flex gap-2"
                  >
                    <input
                      value={inquiryMessage}
                      onChange={(e) => setInquiryMessage(e.target.value)}
                      placeholder={
                        isUr
                          ? `${c.business_name} کو اپنے پروجیکٹ کی تفصیل لکھیں...`
                          : `Message ${c.business_name} with your plot size, BOQ scope, or timeline...`
                      }
                      className="flex-1 h-10 px-3.5 rounded-xl border border-slate-200 bg-white text-xs focus:outline-none focus:border-slate-900"
                    />
                    <button
                      type="submit"
                      className="h-10 px-4 rounded-xl bg-[#0B0F17] text-white text-xs font-semibold hover:bg-slate-800 flex items-center gap-1.5 shrink-0"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>{isUr ? 'بھیجیں' : 'Send Brief'}</span>
                    </button>
                  </form>

                  {inquirySentTo === c.business_name && (
                    <div className="text-xs text-emerald-700 font-medium">
                      ✓ Inquiry sent to {c.business_name}. They can now review your
                      scope.
                    </div>
                  )}
                </div>

                {activeUser?.role === 'OWNER' && (
                  <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                    {activeProj ? (
                      <button
                        onClick={() => {
                          handleAssignContractor(c.id);
                          setInspectContractor(null);
                          setActiveTab('WORKSPACE');
                        }}
                        className="w-full sm:w-auto h-11 px-6 rounded-2xl bg-[#0B0F17] text-white text-xs font-semibold hover:bg-slate-800 transition"
                      >
                        {isUr
                          ? `اس ٹھیکیدار کو "${activeProj.name_en}" پر مقرر کریں`
                          : `Hire & Assign to "${activeProj.name_en}"`}
                      </button>
                    ) : (
                      <button
                        onClick={() => {
                          setProjContractorId(c.id);
                          setInspectContractor(null);
                          setShowProjectModal(true);
                        }}
                        className="w-full sm:w-auto h-11 px-6 rounded-2xl bg-[#0B0F17] text-white text-xs font-semibold hover:bg-slate-800 transition"
                      >
                        {isUr
                          ? 'اس ٹھیکیدار کے ساتھ نیا منصوبہ شروع کریں'
                          : `Start New Escrow Project with ${c.business_name}`}
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        );
      })()}

      {/* MODAL: COMPLETE SUPPLIER STOREFRONT, INVENTORY & CONTACT */}
      {inspectSupplier && (() => {
        const sup = inspectSupplier;
        const storeInventory = activeListings.filter(
          (l) => l.supplier_id === sup.id
        );
        const phoneStr = sup.phone || '+92 300 4221908';
        const cleanDigits = phoneStr.replace(/[^0-9]/g, '');

        return (
          <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-white rounded-3xl max-w-2xl w-full shadow-2xl border border-black/[0.08] max-h-[90vh] overflow-y-auto">
              <div className="bg-[#0B0F17] text-white p-6 flex items-start justify-between gap-4">
                <div className="flex items-center gap-4">
                  <div className="w-14 h-14 rounded-2xl bg-white/10 border border-white/15 flex items-center justify-center">
                    <Warehouse className="w-6 h-6 text-emerald-400" />
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-blue-500/20 text-blue-300 border border-blue-400/30">
                        Verified Material Depot
                      </span>
                      <span className="flex items-center gap-1 text-xs font-semibold text-amber-400">
                        <Star className="w-3.5 h-3.5 fill-amber-400" />
                        {Number(sup.rating || 4.8).toFixed(1)}
                      </span>
                    </div>
                    <h3 className="text-xl font-semibold mt-1">
                      {sup.business_name}
                    </h3>
                    <p className="text-xs text-slate-300">
                      Proprietor: {sup.full_name} • {sup.area || sup.city} ({sup.city}) •{' '}
                      {sup.experience_years || 12} Yrs Operating
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => {
                    setInspectSupplier(null);
                    setInquirySentTo(null);
                  }}
                  className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-sm"
                >
                  ✕
                </button>
              </div>

              <div className="p-6 space-y-6">
                <div className="rounded-2xl bg-slate-50 border border-slate-200/80 p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                        {isUr
                          ? 'ڈپو ڈسپیچ اور رابطہ'
                          : 'Depot Dispatch Desk & Contact'}
                      </div>
                      <div className="text-sm font-semibold text-slate-900 mt-0.5">
                        {phoneStr} • {sup.area || sup.city}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <a
                        href={`tel:${phoneStr}`}
                        className="h-9 px-3 rounded-xl bg-white border border-slate-200 hover:bg-slate-100 text-xs font-semibold flex items-center gap-1.5"
                      >
                        <Phone className="w-3.5 h-3.5 text-slate-700" />
                        <span>Call Depot</span>
                      </a>
                      <button
                        type="button"
                        onClick={() => handleCopyPhone(phoneStr)}
                        className="h-9 px-3 rounded-xl bg-white border border-slate-200 hover:bg-slate-100 text-xs font-semibold flex items-center gap-1.5"
                      >
                        {copiedPhone === phoneStr ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-emerald-600" />
                            <span className="text-emerald-700">Copied</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5 text-slate-700" />
                            <span>Copy</span>
                          </>
                        )}
                      </button>
                      <a
                        href={`https://wa.me/${cleanDigits}`}
                        target="_blank"
                        rel="noreferrer"
                        className="h-9 px-3 rounded-xl bg-emerald-600 text-white hover:bg-emerald-700 text-xs font-semibold flex items-center gap-1.5"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        <span>WhatsApp</span>
                      </a>
                    </div>
                  </div>

                  <form
                    onSubmit={(e) => handleSendDirectInquiry(e, sup.business_name)}
                    className="flex gap-2"
                  >
                    <input
                      value={inquiryMessage}
                      onChange={(e) => setInquiryMessage(e.target.value)}
                      placeholder={
                        isUr
                          ? 'بلک آرڈر یا ترسیل کے وقت کے بارے میں پوچھیں...'
                          : 'Ask depot about bulk stock availability or custom delivery slots...'
                      }
                      className="flex-1 h-10 px-3.5 rounded-xl border border-slate-200 bg-white text-xs focus:outline-none focus:border-slate-900"
                    />
                    <button
                      type="submit"
                      className="h-10 px-4 rounded-xl bg-[#0B0F17] text-white text-xs font-semibold hover:bg-slate-800 flex items-center gap-1.5 shrink-0"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>{isUr ? 'پوچھیں' : 'Ask Depot'}</span>
                    </button>
                  </form>
                </div>

                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                      {isUr
                        ? `مکمل انوینٹری اور مقررہ نرخ (${storeInventory.length})`
                        : `Complete Store Inventory & Locked BOQ Rates (${storeInventory.length})`}
                    </h4>
                    <span className="text-[11px] font-medium text-emerald-700">
                      ✓ Escrow Rate-Lock Protected
                    </span>
                  </div>

                  {storeInventory.length === 0 ? (
                    <div className="rounded-2xl border border-slate-200 p-6 text-center text-xs text-slate-500">
                      This supplier has not published any inventory items yet.
                    </div>
                  ) : (
                    <div className="divide-y divide-slate-100 border border-slate-200 rounded-2xl overflow-hidden">
                      {storeInventory.map((item) => (
                        <div
                          key={item.id}
                          className="p-4 bg-white flex flex-wrap items-center justify-between gap-3 hover:bg-slate-50/70 transition"
                        >
                          <div className="space-y-0.5">
                            <div className="flex items-center gap-2">
                              <span className="text-sm font-semibold text-slate-900">
                                {isUr ? item.name_ur : item.name_en}
                              </span>
                              <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                                {item.category}
                              </span>
                            </div>
                            <div className="text-xs text-slate-500">
                              Available Stock:{' '}
                              <strong className="text-slate-800 tabular-nums">
                                {item.stock_qty} {item.unit_en}
                              </strong>{' '}
                              • Dispatch in {item.delivery_hours}h
                            </div>
                          </div>

                          <div className="flex items-center gap-3">
                            <div className="text-end">
                              <div className="text-base font-semibold tabular-nums">
                                {formatPKR(item.locked_rate)}
                              </div>
                              <div className="text-[11px] text-slate-500">
                                per {isUr ? item.unit_ur : item.unit_en}
                              </div>
                            </div>

                            {activeUser?.role === 'CONTRACTOR' && (
                              <button
                                onClick={() => {
                                  setSelectedListingId(item.id);
                                  setReqProposedRate(String(item.locked_rate));
                                  setInspectSupplier(null);
                                  setActiveTab('WORKSPACE');
                                }}
                                className="h-9 px-3.5 rounded-xl bg-[#0B0F17] text-white text-xs font-semibold hover:bg-slate-800 transition"
                              >
                                {isUr ? 'آرڈر کریں' : 'Order'}
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* MODAL: REGISTER NEW STAKEHOLDER */}
      {showProfileModal && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-black/[0.08]">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold">
                {isUr ? 'نیا اسٹیک ہولڈر رجسٹر کریں' : 'Register Stakeholder'}
              </h3>
              <button
                onClick={() => setShowProfileModal(false)}
                className="text-slate-400 hover:text-slate-700 text-sm"
              >
                ✕
              </button>
            </div>
            <form onSubmit={handleRegisterProfile} className="space-y-3">
              <div className="grid grid-cols-3 gap-2">
                {(['OWNER', 'CONTRACTOR', 'SUPPLIER'] as const).map((r) => (
                  <button
                    type="button"
                    key={r}
                    onClick={() => setRegRole(r)}
                    className={`py-2 rounded-xl text-xs font-semibold border ${
                      regRole === r
                        ? 'bg-[#0B0F17] text-white border-[#0B0F17]'
                        : 'bg-slate-50 text-slate-700 border-slate-200'
                    }`}
                  >
                    {r}
                  </button>
                ))}
              </div>
              <input
                required
                value={regFullName}
                onChange={(e) => setRegFullName(e.target.value)}
                placeholder={isUr ? 'پورا نام *' : 'Full Name *'}
                className="w-full h-10 px-3.5 rounded-xl border border-slate-200 text-sm"
              />
              <input
                required
                value={regBusinessName}
                onChange={(e) => setRegBusinessName(e.target.value)}
                placeholder={isUr ? 'کمپنی کا نام *' : 'Business / Firm Name *'}
                className="w-full h-10 px-3.5 rounded-xl border border-slate-200 text-sm"
              />
              <input
                value={regPhone}
                onChange={(e) => setRegPhone(e.target.value)}
                placeholder={isUr ? 'فون نمبر' : 'Phone (+92 300 0000000)'}
                className="w-full h-10 px-3.5 rounded-xl border border-slate-200 text-sm"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  value={regCity}
                  onChange={(e) => setRegCity(e.target.value)}
                  placeholder="City"
                  className="w-full h-10 px-3.5 rounded-xl border border-slate-200 text-sm"
                />
                <input
                  value={regArea}
                  onChange={(e) => setRegArea(e.target.value)}
                  placeholder="Area / Depot"
                  className="w-full h-10 px-3.5 rounded-xl border border-slate-200 text-sm"
                />
              </div>
              <button
                type="submit"
                disabled={busy}
                className="w-full h-10 rounded-xl bg-[#0B0F17] text-white text-xs font-semibold"
              >
                {isUr ? 'محفوظ کریں' : 'Save & Switch Workspace'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: CREATE NEW GEOFENCED PROJECT */}
      {showProjectModal && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-black/[0.08] max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold">
                {isUr
                  ? 'نیا ایسکرو منصوبہ بنائیں'
                  : 'Create Geofenced Escrow Project'}
              </h3>
              <button
                onClick={() => setShowProjectModal(false)}
                className="text-slate-400 hover:text-slate-700 text-sm"
              >
                ✕
              </button>
            </div>
            <form onSubmit={handleCreateProject} className="space-y-3">
              <div className="grid sm:grid-cols-2 gap-2.5">
                <input
                  required
                  value={projNameEn}
                  onChange={(e) => setProjNameEn(e.target.value)}
                  placeholder="Project Name (EN) *"
                  className="w-full h-10 px-3.5 rounded-xl border border-slate-200 text-sm"
                />
                <input
                  value={projNameUr}
                  onChange={(e) => setProjNameUr(e.target.value)}
                  placeholder="منصوبے کا نام (اردو)"
                  className="w-full h-10 px-3.5 rounded-xl border border-slate-200 text-sm"
                />
              </div>

              <input
                value={projLocation}
                onChange={(e) => setProjLocation(e.target.value)}
                placeholder="Site Address / Sector Label"
                className="w-full h-10 px-3.5 rounded-xl border border-slate-200 text-sm"
              />

              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-700">
                    {isUr ? 'سائٹ GPS نقاط' : 'Site GPS Anchor Coordinates *'}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      captureDeviceGPS((lat, lng) => {
                        setProjLat(String(lat));
                        setProjLng(String(lng));
                      })
                    }
                    className="px-2.5 py-1 rounded-lg bg-[#0B0F17] text-white text-[11px] font-medium flex items-center gap-1"
                  >
                    <Navigation className="w-3 h-3" />
                    <span>
                      {presentationMode
                        ? 'Fill Demo Site GPS'
                        : isUr
                        ? 'موجودہ GPS لیں'
                        : 'Use Device GPS'}
                    </span>
                  </button>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <input
                    required
                    value={projLat}
                    onChange={(e) => setProjLat(e.target.value)}
                    placeholder="Latitude"
                    className="h-9 px-2.5 rounded-lg border border-slate-200 bg-white text-xs tabular-nums"
                  />
                  <input
                    required
                    value={projLng}
                    onChange={(e) => setProjLng(e.target.value)}
                    placeholder="Longitude"
                    className="h-9 px-2.5 rounded-lg border border-slate-200 bg-white text-xs tabular-nums"
                  />
                  <input
                    type="number"
                    min="25"
                    value={projRadius}
                    onChange={(e) => setProjRadius(e.target.value)}
                    placeholder="Radius (m)"
                    className="h-9 px-2.5 rounded-lg border border-slate-200 bg-white text-xs tabular-nums"
                  />
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    {isUr
                      ? 'ابتدائی ایسکرو بجٹ (PKR)'
                      : 'Initial Escrow Deposit (PKR) *'}
                  </label>
                  <input
                    required
                    type="number"
                    min="1000"
                    value={projBudget}
                    onChange={(e) => setProjBudget(e.target.value)}
                    placeholder="5000000"
                    className="w-full h-10 px-3.5 rounded-xl border border-slate-200 text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    {isUr ? 'ٹھیکیدار تفویض کریں' : 'Assign Contractor'}
                  </label>
                  <select
                    value={projContractorId}
                    onChange={(e) => setProjContractorId(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl border border-slate-200 text-sm bg-white"
                  >
                    <option value="">Assign later...</option>
                    {contractors.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.business_name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <button
                type="submit"
                disabled={busy}
                className="w-full h-11 rounded-xl bg-[#0B0F17] text-white text-xs font-semibold"
              >
                {isUr ? 'منصوبہ لانچ کریں' : 'Anchor Site & Fund Escrow Vault'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: TOP UP ESCROW VAULT */}
      {showTopUpModal && activeProj && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-sm w-full p-6 shadow-2xl border border-black/[0.08]">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-base font-semibold">
                {isUr ? 'ایسکرو والٹ میں رقم شامل کریں' : 'Top Up Escrow Vault'}
              </h3>
              <button
                onClick={() => setShowTopUpModal(false)}
                className="text-slate-400 hover:text-slate-700 text-sm"
              >
                ✕
              </button>
            </div>
            <form onSubmit={handleTopUpEscrow} className="space-y-3">
              <input
                required
                type="number"
                min="1000"
                value={topUpAmount}
                onChange={(e) => setTopUpAmount(e.target.value)}
                placeholder="Amount in PKR (e.g. 1000000)"
                className="w-full h-10 px-3.5 rounded-xl border border-slate-200 text-sm tabular-nums"
              />
              <button
                type="submit"
                disabled={busy}
                className="w-full h-10 rounded-xl bg-[#0B0F17] text-white text-xs font-semibold"
              >
                {isUr ? 'فنڈز منتقل کریں' : 'Deposit into Escrow'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}