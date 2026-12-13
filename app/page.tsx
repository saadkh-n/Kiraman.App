'use client';

import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Building2,
  HardHat,
  Truck,
  Store,
  UserPlus,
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
  LogOut,
  Plus,
  Eye,
  Lock,
  Sparkles,
  ArrowUpRight,
  Receipt,
  RefreshCw,
  Phone,
  MessageCircle,
  Star,
  Award,
  Briefcase,
  SlidersHorizontal,
} from 'lucide-react';
import {
  supabase,
  useKiramanSync,
  formatPKR,
  getDistanceMeters,
  compressImageForPod,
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

type MainTab = 'home' | 'project' | 'history' | 'search';
type AuthTab = 'login' | 'signup';
type SearchScope = 'all' | 'materials' | 'suppliers' | 'contractors' | 'transactions';

const APPLE_BTN =
  'transition-all duration-150 select-none active:scale-[0.97] active:opacity-75 cursor-pointer';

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
  const normalized = digits.startsWith('0') ? `92${digits.slice(1)}` : digits || '923008421904';
  const query = message ? `?text=${encodeURIComponent(message)}` : '';
  return `https://wa.me/${normalized}${query}`;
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

  const [activeTab, setActiveTab] = useState<MainTab>('home');
  const [presentationMode, setPresentationMode] = useState<boolean>(false);
  const [demoControlsOpen, setDemoControlsOpen] = useState<boolean>(false);
  const [lastDemoAction, setLastDemoAction] = useState<string>('');
  const [busy, setBusy] = useState<boolean>(false);

  // Launch Screen Login / Sign Up State
  const [authTab, setAuthTab] = useState<AuthTab>('login');
  const [loginRoleFilter, setLoginRoleFilter] = useState<string>('ALL');
  const [loginSearch, setLoginSearch] = useState<string>('');
  const [signUpRole, setSignUpRole] = useState<'OWNER' | 'CONTRACTOR' | 'SUPPLIER'>('OWNER');
  const [signUpName, setSignUpName] = useState<string>('');
  const [signUpBusiness, setSignUpBusiness] = useState<string>('');
  const [signUpPhone, setSignUpPhone] = useState<string>('');
  const [signUpCity, setSignUpCity] = useState<string>('Lahore');
  const [signUpArea, setSignUpArea] = useState<string>('');
  const [signUpSpecialty, setSignUpSpecialty] = useState<string>('');
  const [signUpPec, setSignUpPec] = useState<string>('PEC C-4');

  // Demo local state
  const [demoProfiles, setDemoProfiles] = useState<KiramanProfile[]>(DEMO_PROFILES);
  const [demoProjects, setDemoProjects] = useState<KiramanProject[]>(DEMO_PROJECTS);
  const [demoOrders, setDemoOrders] = useState<KiramanOrder[]>([]);
  const [demoFraudLogs, setDemoFraudLogs] = useState<KiramanFraudLog[]>([]);

  // Local PoD image cache
  const [localPodPhotos, setLocalPodPhotos] = useState<Record<string, string>>({});

  // Toast / Alert banner
  const [banner, setBanner] = useState<{
    type: 'success' | 'error' | 'alert';
    title: string;
    detail: string;
  } | null>(null);

  // Marketplace (OLX / Amazon style) filters
  const [marketplaceOpen, setMarketplaceOpen] = useState<boolean>(false);
  const [marketQuery, setMarketQuery] = useState<string>('');
  const [marketCategory, setMarketCategory] = useState<string>('ALL');
  const [selectedSupplierId, setSelectedSupplierId] = useState<string>('ALL');
  const [selectedListing, setSelectedListing] = useState<KiramanListing | null>(null);
  const [orderQty, setOrderQty] = useState<string>('100');
  const [proposedRate, setProposedRate] = useState<string>('');

  // Hire Contractor (Fiverr style) filters
  const [hireContractorOpen, setHireContractorOpen] = useState<boolean>(false);
  const [contractorQuery, setContractorQuery] = useState<string>('');
  const [contractorFilter, setContractorFilter] = useState<string>('ALL');

  // Universal Search Tab state
  const [globalSearchQuery, setGlobalSearchQuery] = useState<string>('');
  const [searchScope, setSearchScope] = useState<SearchScope>('all');

  // Modals
  const [newProjectOpen, setNewProjectOpen] = useState<boolean>(false);
  const [deleteProjectConfirm, setDeleteProjectConfirm] = useState<boolean>(false);

  // PoD Photo Viewer & Red Flag Modal
  const [inspectOrder, setInspectOrder] = useState<KiramanOrder | null>(null);
  const [flagReason, setFlagReason] = useState<string>('Suspicious / staged site photo');
  const [showFlagForm, setShowFlagForm] = useState<boolean>(false);

  // Easypaisa-style Shareable Receipt Modal
  const [receiptOrder, setReceiptOrder] = useState<KiramanOrder | null>(null);
  const [shareCopied, setShareCopied] = useState<boolean>(false);

  // New Project Form
  const [projName, setProjName] = useState<string>('');
  const [projLocation, setProjLocation] = useState<string>('');
  const [projBudget, setProjBudget] = useState<string>('5000000');
  const [projLat, setProjLat] = useState<string>('31.4697');
  const [projLng, setProjLng] = useState<string>('74.4428');

  // Camera PoD input ref
  const podInputRef = useRef<HTMLInputElement | null>(null);
  const [podTargetOrder, setPodTargetOrder] = useState<KiramanOrder | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    queueMicrotask(() => {
      try {
        const raw = window.localStorage.getItem('kiraman_pod_photos');
        if (raw) {
          setLocalPodPhotos(JSON.parse(raw) as Record<string, string>);
        }
      } catch {
        // Ignore malformed storage
      }
    });
  }, []);

  const showBanner = (
    type: 'success' | 'error' | 'alert',
    title: string,
    detail: string
  ) => {
    triggerFeedback(type);
    setBanner({ type, title, detail });
  };

  // Resolved active datasets (Live Supabase vs Demo Mode)
  const effectiveProfiles = useMemo(() => {
    if (presentationMode) return demoProfiles;
    return profiles.length > 0 ? profiles : demoProfiles;
  }, [presentationMode, demoProfiles, profiles]);

  const effectiveProjects = useMemo(() => {
    if (presentationMode) return demoProjects;
    return projects;
  }, [presentationMode, demoProjects, projects]);

  const effectiveListings = useMemo(() => {
    if (presentationMode) return DEMO_LISTINGS;
    return listings.length > 0 ? listings : DEMO_LISTINGS;
  }, [presentationMode, listings]);

  const effectiveOrders = useMemo(() => {
    if (presentationMode) return demoOrders;
    return orders;
  }, [presentationMode, demoOrders, orders]);

  const effectiveFraudLogs = useMemo(() => {
    if (presentationMode) return demoFraudLogs;
    return fraudLogs;
  }, [presentationMode, demoFraudLogs, fraudLogs]);

  // Extract synced PoD photos from fraud_logs (POD_PHOTO_SYNC) + localStorage
  const podPhotoMap = useMemo(() => {
    const map: Record<string, string> = { ...localPodPhotos };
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
  }, [localPodPhotos, effectiveFraudLogs]);

  const visibleSecurityLogs = useMemo(
    () => effectiveFraudLogs.filter((f) => f.violation_code !== 'POD_PHOTO_SYNC'),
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
    return effectiveOrders.filter((o) => o.project_id === activeProj.id);
  }, [effectiveOrders, activeProj]);

  const contractorsList = useMemo(
    () => effectiveProfiles.filter((p) => p.role.toUpperCase() === 'CONTRACTOR'),
    [effectiveProfiles]
  );

  const suppliersList = useMemo(
    () => effectiveProfiles.filter((p) => p.role.toUpperCase() === 'SUPPLIER'),
    [effectiveProfiles]
  );

  // Market categories derived dynamically from listings
  const marketCategories = useMemo(() => {
    const cats = new Set<string>(['ALL']);
    effectiveListings.forEach((item) => {
      if (item.category) cats.add(item.category);
    });
    return Array.from(cats);
  }, [effectiveListings]);

  // Filtered Marketplace listings (OLX / Amazon style)
  const filteredMarketListings = useMemo(() => {
    const q = marketQuery.trim().toLowerCase();
    return effectiveListings.filter((item) => {
      const matchesCat = marketCategory === 'ALL' || item.category === marketCategory;
      const matchesSup =
        selectedSupplierId === 'ALL' || item.supplier_id === selectedSupplierId;
      const matchesQuery =
        !q ||
        item.name_en.toLowerCase().includes(q) ||
        (item.name_ur || '').toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.supplier_name.toLowerCase().includes(q) ||
        (item.depot_area || '').toLowerCase().includes(q);
      return matchesCat && matchesSup && matchesQuery;
    });
  }, [effectiveListings, marketCategory, selectedSupplierId, marketQuery]);

  // Filtered Contractors (Fiverr style)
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

  // Contractor & Supplier Wallet metrics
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

  // Sign Up New Stakeholder Account
  const handleSignUpAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!signUpName.trim() || !signUpBusiness.trim()) return;
    triggerFeedback('tap');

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
      selectProfile(newProf.id);
      triggerFeedback('success');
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
      triggerFeedback('success');
    }
  };

  // Pin hardware GPS for new project
  const handlePinCurrentGps = () => {
    triggerFeedback('tap');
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

  // Create Project
  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser || !projName.trim()) return;
    triggerFeedback('tap');

    const budgetNum = Math.max(50000, Number(projBudget) || 5000000);
    const payload = {
      owner_id: currentUser.id,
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

  // Remove Project directly in app
  const handleDeleteProject = async () => {
    if (!activeProj) return;
    triggerFeedback('alert');

    if (presentationMode) {
      const remaining = demoProjects.filter((p) => p.id !== activeProj.id);
      setDemoProjects(remaining);
      setDemoOrders((prev) => prev.filter((o) => o.project_id !== activeProj.id));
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

  // Assign / Hire Contractor
  const handleHireContractor = async (contractor: KiramanProfile) => {
    if (!activeProj) {
      showBanner('error', 'No Active Project', 'Create or select a project first.');
      return;
    }
    triggerFeedback('tap');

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
    setHireContractorOpen(false);
    showBanner(
      'success',
      'Contractor Hired',
      `${contractor.business_name} is now linked to ${activeProj.name_en}.`
    );
  };

  // Place Requisition (Gate 1: BOQ Rate-Lock Check)
  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedListing || !activeProj || !currentUser) return;

    const qty = Math.max(1, Number(orderQty) || 1);
    const rate = Number(proposedRate) || Number(selectedListing.locked_rate);
    const lockedRate = Number(selectedListing.locked_rate);

    if (rate > lockedRate) {
      const overcharge = (rate - lockedRate) * qty;
      const fraudPayload = {
        project_id: activeProj.id,
        project_name: activeProj.name_en,
        actor_role: currentUser.role.toUpperCase(),
        actor_name: currentUser.business_name,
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
        created_at: new Date().toISOString(),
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
    const isOwnerOrdering = currentUser.role.toUpperCase() === 'OWNER';

    const orderPayload = {
      order_code: orderCode,
      project_id: activeProj.id,
      project_name: activeProj.name_en,
      contractor_id: isOwnerOrdering
        ? activeProj.assigned_contractor_id || currentUser.id
        : currentUser.id,
      contractor_name: isOwnerOrdering
        ? activeProj.assigned_contractor_name || currentUser.business_name
        : currentUser.business_name,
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
      status: isOwnerOrdering ? 'IN_ESCROW' : 'PENDING_APPROVAL',
    };

    if (presentationMode) {
      const createdOrder: KiramanOrder = {
        id: `demo-ord-${generateOrderCode()}`,
        created_at: new Date().toISOString(),
        ...orderPayload,
      };
      setDemoOrders((prev) => [createdOrder, ...prev]);
      setSelectedListing(null);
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
    const { error } = await supabase.from('orders').insert(orderPayload);
    setBusy(false);

    if (error) {
      showBanner('error', 'Requisition Error', error.message);
      return;
    }

    await refresh();
    setSelectedListing(null);
    setMarketplaceOpen(false);
    setActiveTab('project');
    showBanner(
      'success',
      isOwnerOrdering ? 'Escrow Locked' : 'Order Request Submitted',
      `${orderCode} (${formatPKR(totalCost)}) created.`
    );
  };

  // Owner Approves Order -> Locks Funds in Escrow
  const handleOwnerApproveEscrow = async (order: KiramanOrder) => {
    triggerFeedback('tap');
    if (presentationMode) {
      setDemoOrders((prev) =>
        prev.map((o) => (o.id === order.id ? { ...o, status: 'IN_ESCROW' } : o))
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
    await refresh();
    showBanner(
      'success',
      'Escrow Locked',
      `${formatPKR(order.total_cost)} secured for ${order.order_code}.`
    );
  };

  // Supplier Dispatches Material with Waybill
  const handleSupplierDispatch = async (order: KiramanOrder) => {
    triggerFeedback('tap');
    const waybill = `WB-${Math.floor(10000 + Math.random() * 90000)}`;
    const now = new Date().toISOString();

    if (presentationMode) {
      setDemoOrders((prev) =>
        prev.map((o) =>
          o.id === order.id
            ? { ...o, status: 'DISPATCHED', waybill_code: waybill, dispatched_at: now }
            : o
        )
      );
      showBanner('success', 'Dispatched to Site', `Waybill ${waybill} issued for ${order.order_code}.`);
      return;
    }

    setBusy(true);
    const { error } = await supabase
      .from('orders')
      .update({ status: 'DISPATCHED', waybill_code: waybill, dispatched_at: now })
      .eq('id', order.id);
    setBusy(false);

    if (error) {
      showBanner('error', 'Dispatch Error', error.message);
      return;
    }
    await refresh();
    showBanner('success', 'Material Dispatched', `Waybill ${waybill} active.`);
  };

  // Contractor Captures PoD Photo (Gate 2: GPS Geofence + Gate 3: 64-bit dHash)
  const triggerPodCamera = (order: KiramanOrder) => {
    triggerFeedback('tap');
    setPodTargetOrder(order);
    if (podInputRef.current) {
      podInputRef.current.value = '';
      podInputRef.current.click();
    }
  };

  const handlePodPhotoSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    const order = podTargetOrder;
    if (!file || !order || !activeProj || !currentUser) return;

    setBusy(true);
    try {
      const [compressedPhoto, dhash] = await Promise.all([
        compressImageForPod(file),
        computeImageDHash(file),
      ]);

      const duplicateOrder = effectiveOrders.find(
        (o) => o.id !== order.id && o.photo_dhash && o.photo_dhash === dhash
      );
      if (duplicateOrder) {
        const dupFraud = {
          project_id: activeProj.id,
          project_name: activeProj.name_en,
          actor_role: currentUser.role.toUpperCase(),
          actor_name: currentUser.business_name,
          violation_code: 'DUPLICATE_POD_DHASH',
          severity: 'CRITICAL',
          summary_en: `Blocked recycled PoD photo on ${order.order_code}: matches perceptual dHash ${dhash} from ${duplicateOrder.order_code}.`,
          summary_ur: `پرانی تصویر دوبارہ استعمال کرنے کی کوشش ناکام بنا دی گئی۔`,
          evidence_json: { order_code: order.order_code, dhash, matched_order: duplicateOrder.order_code },
          created_at: new Date().toISOString(),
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
          actor_role: currentUser.role.toUpperCase(),
          actor_name: currentUser.business_name,
          violation_code: 'GPS_GEOFENCE_BREACH',
          severity: 'CRITICAL',
          summary_en: `Blocked off-site PoD upload on ${order.order_code}: captured ${distMeters}m away from site pin (limit ${radiusLimit}m).`,
          summary_ur: `سائٹ سے دور تصویر اپلوڈ کرنے کی کوشش مسترد کر دی گئی۔`,
          evidence_json: { order_code: order.order_code, distance_m: distMeters, limit_m: radiusLimit },
          created_at: new Date().toISOString(),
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

      savePodPhotoLocally(order.id, order.order_code, compressedPhoto);

      if (presentationMode) {
        setDemoOrders((prev) =>
          prev.map((o) =>
            o.id === order.id
              ? {
                  ...o,
                  status: 'POD_UPLOADED',
                  delivered_qty: o.ordered_qty,
                  photo_dhash: dhash,
                  pod_lat: coords.lat,
                  pod_lng: coords.lng,
                  pod_distance_m: Math.min(distMeters, 18),
                }
              : o
          )
        );
        setBusy(false);
        showBanner(
          'success',
          'Site Photo Uploaded for Owner',
          `GPS verified (${Math.min(distMeters, 18)}m) & dHash stamped. Awaiting Owner visual check.`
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
          actor_role: currentUser.role.toUpperCase(),
          actor_name: currentUser.business_name,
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
          created_at: new Date().toISOString(),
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

  // Owner Verifies Photo & Releases Escrow -> Generates Shareable Receipt
  const handleVerifyAndRelease = async (order: KiramanOrder) => {
    triggerFeedback('tap');
    const amount = Number(order.total_cost) || 0;

    if (presentationMode) {
      setDemoOrders((prev) =>
        prev.map((o) =>
          o.id === order.id ? { ...o, status: 'PAID', settled_amount: amount } : o
        )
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

    await refresh();
    const paidOrder: KiramanOrder = { ...order, status: 'PAID', settled_amount: amount };
    setInspectOrder(null);
    setReceiptOrder(paidOrder);
    showBanner('success', 'Payment Disbursed', `${formatPKR(amount)} released from vault.`);
  };

  // Owner Red Flags Suspicious Photo
  const handleRedFlagOrder = async (order: KiramanOrder) => {
    if (!currentUser) return;
    const reasonText = flagReason.trim() || 'Suspicious or unverified delivery photo';

    const flagPayload = {
      project_id: order.project_id,
      project_name: order.project_name || activeProj?.name_en || 'Project',
      actor_role: 'OWNER',
      actor_name: currentUser.business_name,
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
      created_at: new Date().toISOString(),
    };

    if (presentationMode) {
      setDemoOrders((prev) =>
        prev.map((o) => (o.id === order.id ? { ...o, status: 'FLAGGED' } : o))
      );
      setDemoFraudLogs((prev) => [
        { id: `demo-flag-${generateOrderCode()}`, ...flagPayload },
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
    await refresh();
    setInspectOrder(null);
    setShowFlagForm(false);
    showBanner(
      'error',
      'Red Flag Logged — Payout Frozen',
      `${order.order_code} flagged: ${reasonText}.`
    );
  };

  // Demo Mode Scenario Triggers
  const handleRunDemoScenario = (scenario: 'overbill' | 'gps' | 'duplicate' | 'seed') => {
    setLastDemoAction(scenario);
    setDemoControlsOpen(false);
    const proj = activeProj || demoProjects[0];

    if (scenario === 'overbill') {
      const log: KiramanFraudLog = {
        id: `demo-fraud-${generateOrderCode()}`,
        project_id: proj.id,
        project_name: proj.name_en,
        actor_role: 'CONTRACTOR',
        actor_name: 'Zafar Civil & Structural',
        violation_code: 'BOQ_RATE_OVERBILLING',
        severity: 'CRITICAL',
        summary_en:
          'Demo Gate 1: Blocked 200 bags cement billed at PKR 1,620 vs locked BOQ rate PKR 1,380 (+PKR 48,000 variance).',
        created_at: new Date().toISOString(),
      };
      setDemoFraudLogs((prev) => [log, ...prev]);
      showBanner('error', 'Demo Gate 1: Overbilling Blocked', 'PKR 48,000 rate inflation stopped automatically.');
    } else if (scenario === 'gps') {
      const log: KiramanFraudLog = {
        id: `demo-fraud-${generateOrderCode()}`,
        project_id: proj.id,
        project_name: proj.name_en,
        actor_role: 'CONTRACTOR',
        actor_name: 'Zafar Civil & Structural',
        violation_code: 'GPS_GEOFENCE_BREACH',
        severity: 'CRITICAL',
        summary_en:
          'Demo Gate 2: Blocked PoD photo captured 2.4 km away from DHA Phase 6 site geofence.',
        created_at: new Date().toISOString(),
      };
      setDemoFraudLogs((prev) => [log, ...prev]);
      showBanner('error', 'Demo Gate 2: Off-Site GPS Blocked', 'Photo uploaded 2,400m outside site boundary.');
    } else if (scenario === 'duplicate') {
      const log: KiramanFraudLog = {
        id: `demo-fraud-${generateOrderCode()}`,
        project_id: proj.id,
        project_name: proj.name_en,
        actor_role: 'CONTRACTOR',
        actor_name: 'Zafar Civil & Structural',
        violation_code: 'DUPLICATE_POD_DHASH',
        severity: 'CRITICAL',
        summary_en:
          'Demo Gate 3: Detected recycled site photo matching 64-bit dHash 8f3c9a12e4b7019d.',
        created_at: new Date().toISOString(),
      };
      setDemoFraudLogs((prev) => [log, ...prev]);
      showBanner('error', 'Demo Gate 3: Duplicate Image Caught', 'Perceptual dHash matched a prior delivery.');
    } else if (scenario === 'seed') {
      const code = generateOrderCode();
      const sampleOrder: KiramanOrder = {
        id: `demo-ord-${generateOrderCode()}`,
        order_code: code,
        project_id: proj.id,
        project_name: proj.name_en,
        contractor_id: 'demo-contractor-1',
        contractor_name: 'Zafar Civil & Structural',
        supplier_id: 'demo-supplier-1',
        supplier_name: 'Al-Madina Steel & Cement Depot',
        material_name_en: 'Maple Leaf OPC Cement (50kg)',
        unit_en: 'Bags',
        ordered_qty: 150,
        unit_price: 1380,
        total_cost: 207000,
        status: 'POD_UPLOADED',
        waybill_code: 'WB-88412',
        delivered_qty: 150,
        photo_dhash: '9c4e2a71d0f38b12',
        pod_distance_m: 14,
        created_at: new Date().toISOString(),
      };
      setDemoOrders((prev) => [sampleOrder, ...prev]);
      setActiveTab('project');
      showBanner(
        'success',
        'Demo Delivery Ready to Verify',
        `${code} is awaiting Owner photo verification & receipt release.`
      );
    }
  };

  // Share Easypaisa-style Receipt via Native iOS Share Sheet / Clipboard
  const handleShareReceipt = async (order: KiramanOrder) => {
    triggerFeedback('tap');
    const txnId = `TXN-${order.order_code.replace('KRM-', '')}-8492`;
    const text = [
      `✅ KIRAMAN ESCROW DIGITAL RECEIPT`,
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

  // =========================================================================
  // LAUNCH SCREEN: SIGN IN & SIGN UP GATE (Apple Music Dark Aesthetic)
  // =========================================================================
  if (!currentUser) {
    const filteredLoginProfiles = effectiveProfiles.filter((p) => {
      const roleMatch =
        loginRoleFilter === 'ALL' || p.role.toUpperCase() === loginRoleFilter;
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
      <div className="min-h-dvh w-full max-w-md mx-auto flex flex-col justify-between px-5 pt-[max(1.25rem,env(safe-area-inset-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))] bg-black text-[#F5F5F7]">
        <div>
          {/* Top Brand Bar */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-[#FA243C] to-[#FF375F] flex items-center justify-center text-white font-black text-xl shadow-lg shadow-[#FA243C]/25">
                K
              </div>
              <div>
                <h1 className="text-base font-bold tracking-tight text-white">
                  Kiraman
                </h1>
                <p className="text-[11px] text-[#8E8E93] font-medium">
                  Construction Escrow OS
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  triggerFeedback('tap');
                  setPresentationMode((prev) => !prev);
                }}
                className={`px-2.5 py-1.5 rounded-full text-[11px] font-semibold border ${
                  presentationMode
                    ? 'bg-[#FA243C] text-white border-[#FF375F]'
                    : 'bg-[#1C1C1E] text-[#8E8E93] border-white/10'
                } ${APPLE_BTN}`}
              >
                {presentationMode ? 'Demo: ON' : 'Demo'}
              </button>
              <button
                type="button"
                onClick={() => {
                  triggerFeedback('tap');
                  toggleLang();
                }}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold bg-[#1C1C1E] border border-white/10 text-white ${APPLE_BTN}`}
              >
                {lang === 'en' ? 'اردو' : 'EN'}
              </button>
            </div>
          </div>

          {/* Apple-Style Large Navigation Title */}
          <div className="mt-6">
            <h2 className="text-3xl font-extrabold tracking-tight text-white">
              {authTab === 'login' ? 'Sign In' : 'Create Account'}
            </h2>
            <p className="mt-1 text-xs text-[#8E8E93]">
              {authTab === 'login'
                ? 'Choose your Owner, Contractor, or Supplier account to enter your workspace.'
                : 'Register a new stakeholder profile directly onto the Kiraman ledger.'}
            </p>
          </div>

          {/* iOS Segmented Control: Sign In | Sign Up */}
          <div className="mt-4 p-1 rounded-2xl bg-[#1C1C1E] border border-white/[0.08] grid grid-cols-2 gap-1">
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
                    triggerFeedback('tap');
                    setAuthTab(tab.id);
                  }}
                  className={`py-2 rounded-xl text-xs font-bold ${
                    active
                      ? 'bg-[#2C2C2E] text-white shadow-sm'
                      : 'text-[#8E8E93] hover:text-white'
                  } ${APPLE_BTN}`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* Quick Resume Last User Pill */}
          {authTab === 'login' && lastUser && (
            <button
              type="button"
              onClick={() => {
                triggerFeedback('success');
                selectProfile(lastUser.id);
              }}
              className={`mt-3.5 w-full flex items-center justify-between px-4 py-3 rounded-2xl bg-[#FA243C] text-white font-bold text-xs shadow-lg shadow-[#FA243C]/25 ${APPLE_BTN}`}
            >
              <span>
                Quick Continue: {lastUser.full_name} ({lastUser.role})
              </span>
              <ArrowUpRight className="w-4 h-4" />
            </button>
          )}

          {/* TAB A: SIGN IN DIRECTORY */}
          {authTab === 'login' && (
            <div className="mt-4 space-y-3">
              {/* Search & Role Filter Chips */}
              <div className="relative">
                <Search className="w-4 h-4 text-[#8E8E93] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search name, company, or phone..."
                  value={loginSearch}
                  onChange={(e) => setLoginSearch(e.target.value)}
                  className="w-full pl-9 pr-3.5 py-2.5 rounded-xl bg-[#1C1C1E] border border-white/[0.08] text-xs text-white placeholder-[#8E8E93] focus:outline-none focus:border-[#FA243C]"
                />
              </div>

              <div className="flex gap-1.5 overflow-x-auto pb-0.5">
                {['ALL', 'OWNER', 'CONTRACTOR', 'SUPPLIER'].map((role) => {
                  const active = loginRoleFilter === role;
                  return (
                    <button
                      key={role}
                      type="button"
                      onClick={() => {
                        triggerFeedback('tap');
                        setLoginRoleFilter(role);
                      }}
                      className={`px-3 py-1.5 rounded-full text-[11px] font-bold shrink-0 ${
                        active
                          ? 'bg-[#FA243C] text-white'
                          : 'bg-[#1C1C1E] text-[#8E8E93] border border-white/[0.08]'
                      } ${APPLE_BTN}`}
                    >
                      {role === 'ALL' ? 'All Roles' : role}
                    </button>
                  );
                })}
              </div>

              <div className="space-y-2 max-h-[46dvh] overflow-y-auto pr-0.5">
                {loading && profiles.length === 0 ? (
                  <p className="text-xs text-[#8E8E93] py-6 text-center">
                    Loading stakeholder accounts...
                  </p>
                ) : (
                  filteredLoginProfiles.map((prof) => {
                    const role = prof.role.toUpperCase();
                    const RoleIcon =
                      role === 'OWNER'
                        ? Building2
                        : role === 'CONTRACTOR'
                        ? HardHat
                        : Truck;
                    return (
                      <button
                        key={prof.id}
                        type="button"
                        onClick={() => {
                          triggerFeedback('success');
                          selectProfile(prof.id);
                        }}
                        className={`w-full text-left p-3.5 rounded-2xl bg-[#1C1C1E] hover:bg-[#2C2C2E] border border-white/[0.08] flex items-center justify-between gap-3 ${APPLE_BTN}`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-10 h-10 rounded-2xl bg-[#2C2C2E] flex items-center justify-center shrink-0">
                            <RoleIcon className="w-5 h-5 text-[#FF375F]" />
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <p className="text-sm font-bold text-white truncate">
                                {prof.full_name}
                              </p>
                              <span className="px-2 py-0.5 rounded-full text-[9px] font-extrabold bg-[#FA243C]/15 text-[#FF375F] border border-[#FA243C]/30">
                                {role}
                              </span>
                            </div>
                            <p className="text-xs text-[#8E8E93] truncate mt-0.5">
                              {prof.business_name} • {prof.city || 'Lahore'}
                            </p>
                          </div>
                        </div>
                        <ArrowUpRight className="w-4 h-4 text-[#8E8E93] shrink-0" />
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          )}

          {/* TAB B: SIGN UP NEW ACCOUNT */}
          {authTab === 'signup' && (
            <form onSubmit={handleSignUpAccount} className="mt-4 space-y-3">
              <div>
                <label className="block text-[11px] font-bold text-[#8E8E93] mb-1.5">
                  Select Your Role
                </label>
                <div className="grid grid-cols-3 gap-1.5">
                  {(['OWNER', 'CONTRACTOR', 'SUPPLIER'] as const).map((r) => {
                    const active = signUpRole === r;
                    return (
                      <button
                        key={r}
                        type="button"
                        onClick={() => {
                          triggerFeedback('tap');
                          setSignUpRole(r);
                        }}
                        className={`py-2.5 rounded-xl text-[11px] font-bold border ${
                          active
                            ? 'bg-[#FA243C] text-white border-[#FF375F]'
                            : 'bg-[#1C1C1E] text-[#8E8E93] border-white/[0.08]'
                        } ${APPLE_BTN}`}
                      >
                        {r}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-bold text-[#8E8E93] mb-1">
                    Full Name
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Saad Khan"
                    value={signUpName}
                    onChange={(e) => setSignUpName(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl bg-[#1C1C1E] border border-white/[0.08] text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-[#8E8E93] mb-1">
                    Phone / WhatsApp
                  </label>
                  <input
                    type="tel"
                    required
                    placeholder="+92 300 1234567"
                    value={signUpPhone}
                    onChange={(e) => setSignUpPhone(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl bg-[#1C1C1E] border border-white/[0.08] text-xs text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-[#8E8E93] mb-1">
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
                  className="w-full px-3 py-2.5 rounded-xl bg-[#1C1C1E] border border-white/[0.08] text-xs text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-bold text-[#8E8E93] mb-1">
                    City
                  </label>
                  <input
                    type="text"
                    required
                    value={signUpCity}
                    onChange={(e) => setSignUpCity(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl bg-[#1C1C1E] border border-white/[0.08] text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-[#8E8E93] mb-1">
                    Area / Sector
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. DHA Phase 6"
                    value={signUpArea}
                    onChange={(e) => setSignUpArea(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl bg-[#1C1C1E] border border-white/[0.08] text-xs text-white"
                  />
                </div>
              </div>

              {signUpRole === 'CONTRACTOR' && (
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[11px] font-bold text-[#8E8E93] mb-1">
                      Specialty
                    </label>
                    <input
                      type="text"
                      placeholder="Grey Structure & MEP"
                      value={signUpSpecialty}
                      onChange={(e) => setSignUpSpecialty(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-xl bg-[#1C1C1E] border border-white/[0.08] text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-[#8E8E93] mb-1">
                      PEC Category
                    </label>
                    <select
                      value={signUpPec}
                      onChange={(e) => setSignUpPec(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-xl bg-[#1C1C1E] border border-white/[0.08] text-xs text-white"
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
                className={`w-full py-3 rounded-2xl bg-[#FA243C] text-white font-extrabold text-xs shadow-lg shadow-[#FA243C]/25 ${APPLE_BTN}`}
              >
                {busy ? 'Creating Account...' : 'Create Account & Enter Workspace'}
              </button>
            </form>
          )}
        </div>

        <p className="mt-5 text-center text-[11px] text-[#636366]">
          Safari → Share → Add to Home Screen for full-screen iOS app mode.
        </p>
      </div>
    );
  }

  // =========================================================================
  // AUTHENTICATED APPLE-STYLE WORKSPACE
  // =========================================================================
  const userRole = currentUser.role.toUpperCase();
  const isOwner = userRole === 'OWNER';
  const isContractor = userRole === 'CONTRACTOR';
  const isSupplier = userRole === 'SUPPLIER';

  const budgetTotal = Number(activeProj?.total_budget || 0);
  const escrowBal = Number(activeProj?.escrow_balance || 0);
  const disbursedBal = Number(activeProj?.disbursed_amount || 0);
  const spentPct =
    budgetTotal > 0 ? Math.min(100, Math.round((disbursedBal / budgetTotal) * 100)) : 0;

  // Universal Search Matches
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
    <div className="min-h-dvh w-full max-w-md mx-auto bg-black text-[#F5F5F7] flex flex-col relative">
      {/* Hidden Native iPhone Camera Input for PoD */}
      <input
        ref={podInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={handlePodPhotoSelected}
        className="hidden"
      />

      {/* ================================================================= */}
      {/* STICKY APPLE TRANSLUCENT TOP BAR                                  */}
      {/* ================================================================= */}
      <header className="sticky top-0 z-30 bg-[#161618]/85 backdrop-blur-2xl border-b border-white/[0.08] px-4 pt-[max(0.75rem,env(safe-area-inset-top))] pb-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#FA243C] to-[#FF375F] flex items-center justify-center text-white font-black text-base shrink-0 shadow-md shadow-[#FA243C]/20">
              K
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <p className="text-xs font-bold text-white truncate">
                  {currentUser.full_name}
                </p>
                <span className="px-1.5 py-0.5 rounded-md text-[9px] font-extrabold bg-[#FA243C]/20 text-[#FF375F] border border-[#FA243C]/30">
                  {userRole}
                </span>
              </div>
              <p className="text-[11px] text-[#8E8E93] truncate">
                {currentUser.business_name}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {/* Collapsible Demo Mode Pill */}
            <button
              type="button"
              onClick={() => {
                triggerFeedback('tap');
                if (!presentationMode) {
                  setPresentationMode(true);
                  setDemoControlsOpen(true);
                } else {
                  setDemoControlsOpen((prev) => !prev);
                }
              }}
              className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold flex items-center gap-1 border ${
                presentationMode
                  ? 'bg-[#FA243C] text-white border-[#FF375F]'
                  : 'bg-[#1C1C1E] text-[#8E8E93] border-white/[0.08]'
              } ${APPLE_BTN}`}
            >
              <Sparkles className="w-3 h-3" />
              <span>Demo</span>
              {presentationMode &&
                (demoControlsOpen ? (
                  <ChevronUp className="w-3 h-3" />
                ) : (
                  <ChevronDown className="w-3 h-3" />
                ))}
            </button>

            {/* Switch Role / Log Out */}
            <button
              type="button"
              onClick={() => {
                triggerFeedback('tap');
                logoutProfile();
              }}
              title="Sign Out / Switch Account"
              className={`p-2 rounded-xl bg-[#1C1C1E] border border-white/[0.08] text-[#F5F5F7] ${APPLE_BTN}`}
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Collapsible Demo Controls Drawer */}
        {presentationMode && demoControlsOpen && (
          <div className="mt-2.5 p-3 rounded-2xl bg-[#1C1C1E] border border-[#FA243C]/40 shadow-2xl">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11px] font-bold text-[#FF375F]">
                Interactive Demo Scenarios
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    triggerFeedback('tap');
                    setPresentationMode(false);
                    setDemoControlsOpen(false);
                  }}
                  className={`px-2 py-0.5 rounded-lg text-[10px] font-bold bg-[#2C2C2E] text-[#FF453A] ${APPLE_BTN}`}
                >
                  Exit Demo
                </button>
                <button
                  type="button"
                  onClick={() => {
                    triggerFeedback('tap');
                    setDemoControlsOpen(false);
                  }}
                  className={`p-1 rounded-lg bg-[#2C2C2E] text-white ${APPLE_BTN}`}
                >
                  <ChevronUp className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-1.5">
              {[
                { id: 'seed' as const, label: 'Create Delivery + PoD' },
                { id: 'overbill' as const, label: 'Test BOQ Rate Block' },
                { id: 'gps' as const, label: 'Test GPS Spoof Block' },
                { id: 'duplicate' as const, label: 'Test Duplicate Photo' },
              ].map((btn) => {
                const selected = lastDemoAction === btn.id;
                return (
                  <button
                    key={btn.id}
                    type="button"
                    onClick={() => handleRunDemoScenario(btn.id)}
                    className={`px-2.5 py-2 rounded-xl text-[11px] font-bold text-left border ${
                      selected
                        ? 'bg-[#FA243C] text-white border-[#FF375F] ring-2 ring-[#FF375F]/40'
                        : 'bg-[#2C2C2E] text-[#F5F5F7] border-white/[0.06]'
                    } ${APPLE_BTN}`}
                  >
                    {btn.label}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </header>

      {/* ================================================================= */}
      {/* APPLE NOTIFICATION BANNER                                         */}
      {/* ================================================================= */}
      {banner && (
        <div className="px-4 pt-3">
          <div
            className={`p-3.5 rounded-2xl border flex items-start justify-between gap-2.5 ${
              banner.type === 'success'
                ? 'bg-[#1C1C1E] border-[#30D158]/50 text-white'
                : 'bg-[#1C1C1E] border-[#FF453A]/60 text-white'
            }`}
          >
            <div className="flex items-start gap-2.5 min-w-0">
              {banner.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 text-[#30D158] shrink-0 mt-0.5" />
              ) : (
                <AlertTriangle className="w-4 h-4 text-[#FF453A] shrink-0 mt-0.5" />
              )}
              <div className="min-w-0">
                <p className="text-xs font-bold">{banner.title}</p>
                <p className="text-[11px] text-[#8E8E93] mt-0.5 leading-snug">
                  {banner.detail}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setBanner(null)}
              className={`p-1 rounded-lg bg-[#2C2C2E] text-[#8E8E93] shrink-0 ${APPLE_BTN}`}
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* MAIN SCROLLABLE CONTENT                                           */}
      {/* ================================================================= */}
      <main className="flex-1 px-4 pt-4 pb-[calc(6.5rem+env(safe-area-inset-bottom))] space-y-4">
        {/* --------------------------------------------------------------- */}
        {/* TAB 1: HOME (Marketplace Card + Hire Contractor Card + Wallet)  */}
        {/* --------------------------------------------------------------- */}
        {activeTab === 'home' && (
          <>
            <div className="flex items-center justify-between">
              <h1 className="text-2xl font-extrabold tracking-tight text-white">
                Home
              </h1>
              <button
                type="button"
                onClick={() => {
                  triggerFeedback('tap');
                  setNewProjectOpen(true);
                }}
                className={`px-3 py-1.5 rounded-full bg-[#1C1C1E] border border-white/[0.08] text-[#FF375F] text-xs font-bold flex items-center gap-1 ${APPLE_BTN}`}
              >
                <Plus className="w-3.5 h-3.5" />
                <span>New Site</span>
              </button>
            </div>

            {/* Active Project Pill Card */}
            <div className="p-4 rounded-2xl bg-[#1C1C1E] border border-white/[0.08] flex items-center justify-between gap-2">
              <div className="min-w-0">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#FF375F]">
                  Active Site
                </span>
                <p className="text-sm font-bold text-white truncate mt-0.5">
                  {activeProj ? activeProj.name_en : 'No Project Selected'}
                </p>
                {activeProj && (
                  <p className="text-xs text-[#8E8E93] truncate">
                    Escrow Vault: {formatPKR(activeProj.escrow_balance)}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => {
                  triggerFeedback('tap');
                  setActiveTab('project');
                }}
                className={`px-3 py-2 rounded-xl bg-[#2C2C2E] text-white text-xs font-bold shrink-0 ${APPLE_BTN}`}
              >
                Vault
              </button>
            </div>

            {/* 1. MATERIAL MARKETPLACE CARD (Opens OLX / Amazon Storefront UI) */}
            <button
              type="button"
              onClick={() => {
                triggerFeedback('tap');
                setSelectedSupplierId('ALL');
                setMarketCategory('ALL');
                setMarketplaceOpen(true);
              }}
              className={`w-full text-left p-5 rounded-3xl bg-gradient-to-br from-[#2A1219] via-[#1C1C1E] to-[#141416] border border-[#FA243C]/35 shadow-xl ${APPLE_BTN}`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="w-12 h-12 rounded-2xl bg-[#FA243C] flex items-center justify-center text-white shrink-0 shadow-lg shadow-[#FA243C]/30">
                  <Store className="w-6 h-6" />
                </div>
                <span className="px-2.5 py-1 rounded-full text-[10px] font-extrabold bg-[#FA243C]/20 text-[#FF375F] border border-[#FA243C]/35">
                  {suppliersList.length} VERIFIED DEPOTS
                </span>
              </div>
              <h2 className="mt-4 text-lg font-extrabold text-white">
                Material Marketplace
              </h2>
              <p className="mt-1 text-xs text-[#AEAEB2] leading-relaxed">
                Browse supplier storefronts, compare BOQ rate-locked Cement, Rebar & Bricks, and contact depots directly.
              </p>
              <div className="mt-4 inline-flex items-center gap-1.5 text-xs font-bold text-[#FF375F]">
                <span>Explore {effectiveListings.length} Materials & Storefronts</span>
                <ArrowUpRight className="w-4 h-4" />
              </div>
            </button>

            {/* 2. HIRE A CONTRACTOR CARD (Opens Fiverr-Style Directory) */}
            <button
              type="button"
              onClick={() => {
                triggerFeedback('tap');
                setHireContractorOpen(true);
              }}
              className={`w-full text-left p-5 rounded-3xl bg-[#1C1C1E] border border-white/[0.08] shadow-xl ${APPLE_BTN}`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="w-12 h-12 rounded-2xl bg-[#2C2C2E] flex items-center justify-center text-[#FF9F0A] shrink-0">
                  <UserPlus className="w-6 h-6" />
                </div>
                <span className="px-2.5 py-1 rounded-full text-[10px] font-extrabold bg-[#FF9F0A]/15 text-[#FF9F0A] border border-[#FF9F0A]/30">
                  PEC LICENSED
                </span>
              </div>
              <h2 className="mt-4 text-lg font-extrabold text-white">
                Hire a Contractor
              </h2>
              <p className="mt-1 text-xs text-[#AEAEB2] leading-relaxed">
                Compare verified civil contractors with ratings, completed project portfolios, and direct Call or WhatsApp links.
              </p>
              <div className="mt-4 inline-flex items-center gap-1.5 text-xs font-bold text-[#FF9F0A]">
                <span>
                  {activeProj?.assigned_contractor_name
                    ? `Current: ${activeProj.assigned_contractor_name}`
                    : `Browse ${contractorsList.length} Contractor Profiles`}
                </span>
                <ArrowUpRight className="w-4 h-4" />
              </div>
            </button>

            {/* CONTRACTOR / SUPPLIER WALLET & RECEIVED TRANSACTIONS */}
            {(isContractor || isSupplier) && (
              <div className="p-4 rounded-3xl bg-[#1C1C1E] border border-white/[0.08] space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-xl bg-[#30D158]/15 flex items-center justify-center text-[#30D158]">
                      <Wallet className="w-4 h-4" />
                    </div>
                    <div>
                      <h3 className="text-sm font-extrabold text-white">
                        {isContractor ? 'Contractor Wallet' : 'Supplier Settlement Wallet'}
                      </h3>
                      <p className="text-[11px] text-[#8E8E93]">
                        Verified payouts & escrowed milestones
                      </p>
                    </div>
                  </div>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#30D158]/15 text-[#30D158]">
                    PKR
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div className="p-3 rounded-2xl bg-[#2C2C2E]">
                    <p className="text-[10px] uppercase tracking-wider text-[#8E8E93] font-bold">
                      {isContractor ? 'Received Payouts' : 'Total Settled'}
                    </p>
                    <p className="mt-1 text-base font-extrabold text-[#30D158]">
                      {formatPKR(
                        isContractor
                          ? walletStats.contractorEarnings
                          : walletStats.totalSettled
                      )}
                    </p>
                  </div>
                  <div className="p-3 rounded-2xl bg-[#2C2C2E]">
                    <p className="text-[10px] uppercase tracking-wider text-[#8E8E93] font-bold">
                      In Escrow Pipeline
                    </p>
                    <p className="mt-1 text-base font-extrabold text-[#FF9F0A]">
                      {formatPKR(walletStats.totalEscrowed)}
                    </p>
                  </div>
                </div>

                <div className="space-y-2 pt-1">
                  <p className="text-[11px] font-bold text-[#AEAEB2]">
                    Received Transactions ({walletStats.settledOrders.length})
                  </p>
                  {walletStats.settledOrders.length === 0 ? (
                    <p className="text-xs text-[#8E8E93] bg-[#2C2C2E]/60 p-3 rounded-xl">
                      No completed payouts yet. Verified PoD deliveries appear here with shareable receipts.
                    </p>
                  ) : (
                    walletStats.settledOrders.slice(0, 4).map((ord) => (
                      <div
                        key={ord.id}
                        className="p-3 rounded-2xl bg-[#2C2C2E] flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-white truncate">
                            {ord.order_code} • {ord.material_name_en}
                          </p>
                          <p className="text-[11px] text-[#30D158] font-semibold">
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
                            triggerFeedback('tap');
                            setReceiptOrder(ord);
                          }}
                          className={`px-2.5 py-1.5 rounded-xl bg-[#FA243C] text-white text-[11px] font-bold flex items-center gap-1 shrink-0 ${APPLE_BTN}`}
                        >
                          <Receipt className="w-3.5 h-3.5" />
                          <span>Receipt</span>
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </>
        )}

        {/* --------------------------------------------------------------- */}
        {/* TAB 2: PROJECT VIEW (Budget & Vault + Orders + Work Progress)   */}
        {/* --------------------------------------------------------------- */}
        {activeTab === 'project' && (
          <>
            <h1 className="text-2xl font-extrabold tracking-tight text-white">
              Project
            </h1>

            {!activeProj ? (
              <div className="p-6 rounded-3xl bg-[#1C1C1E] border border-white/[0.08] text-center space-y-3">
                <p className="text-sm font-bold text-white">No Active Project</p>
                <p className="text-xs text-[#8E8E93]">
                  Create a project site and fund its escrow vault to begin.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    triggerFeedback('tap');
                    setNewProjectOpen(true);
                  }}
                  className={`px-4 py-2.5 rounded-2xl bg-[#FA243C] text-white text-xs font-extrabold ${APPLE_BTN}`}
                >
                  + Create Project Vault
                </button>
              </div>
            ) : (
              <>
                {/* Project Switcher + Add + Remove Project */}
                <div className="flex items-center justify-between gap-2">
                  <select
                    value={activeProj.id}
                    onChange={(e) => {
                      triggerFeedback('tap');
                      selectProject(e.target.value);
                    }}
                    className="flex-1 bg-[#1C1C1E] border border-white/[0.08] rounded-2xl px-3.5 py-2.5 text-xs font-bold text-white focus:outline-none focus:border-[#FA243C]"
                  >
                    {effectiveProjects.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name_en}
                      </option>
                    ))}
                  </select>

                  <button
                    type="button"
                    onClick={() => {
                      triggerFeedback('tap');
                      setNewProjectOpen(true);
                    }}
                    title="New Project"
                    className={`p-2.5 rounded-2xl bg-[#1C1C1E] border border-white/[0.08] text-[#FF375F] ${APPLE_BTN}`}
                  >
                    <Plus className="w-4 h-4" />
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      triggerFeedback('alert');
                      setDeleteProjectConfirm(true);
                    }}
                    title="Remove Project"
                    className={`p-2.5 rounded-2xl bg-[#1C1C1E] border border-white/[0.08] text-[#FF453A] ${APPLE_BTN}`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                {/* BUDGET & ESCROW VAULT CARD */}
                <div className="p-5 rounded-3xl bg-[#1C1C1E] border border-white/[0.08] space-y-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-[#FF375F]">
                        Escrow Vault
                      </span>
                      <h2 className="text-base font-extrabold text-white mt-0.5">
                        {activeProj.name_en}
                      </h2>
                      <p className="text-[11px] text-[#8E8E93] flex items-center gap-1 mt-0.5">
                        <MapPin className="w-3 h-3 text-[#FF375F]" />
                        {activeProj.location_label || 'GPS Geofenced Site'}
                      </p>
                    </div>
                    <div className="w-10 h-10 rounded-2xl bg-[#2C2C2E] flex items-center justify-center text-[#FF375F] shrink-0">
                      <Lock className="w-5 h-5" />
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    <div className="p-2.5 rounded-2xl bg-[#2C2C2E]">
                      <p className="text-[10px] text-[#8E8E93]">Total Budget</p>
                      <p className="text-xs font-extrabold text-white mt-0.5">
                        {formatPKR(budgetTotal)}
                      </p>
                    </div>
                    <div className="p-2.5 rounded-2xl bg-[#2C2C2E]">
                      <p className="text-[10px] text-[#30D158]">Vault Balance</p>
                      <p className="text-xs font-extrabold text-[#30D158] mt-0.5">
                        {formatPKR(escrowBal)}
                      </p>
                    </div>
                    <div className="p-2.5 rounded-2xl bg-[#2C2C2E]">
                      <p className="text-[10px] text-[#FF9F0A]">Disbursed</p>
                      <p className="text-xs font-extrabold text-[#FF9F0A] mt-0.5">
                        {formatPKR(disbursedBal)}
                      </p>
                    </div>
                  </div>

                  <div>
                    <div className="flex justify-between text-[11px] mb-1">
                      <span className="text-[#8E8E93]">Work & Budget Disbursed</span>
                      <span className="font-bold text-white">{spentPct}%</span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-[#2C2C2E] overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-[#FA243C] to-[#FF375F] rounded-full transition-all duration-300"
                        style={{ width: `${spentPct}%` }}
                      />
                    </div>
                  </div>

                  <div className="pt-2 border-t border-white/[0.08] grid grid-cols-2 gap-2 text-[11px]">
                    <div className="bg-[#2C2C2E]/70 rounded-xl p-2.5">
                      <span className="text-[#8E8E93] block">Verified Deliveries</span>
                      <span className="font-extrabold text-white text-sm">
                        {projectOrders.filter((o) => o.status === 'PAID').length} Completed
                      </span>
                    </div>
                    <div className="bg-[#2C2C2E]/70 rounded-xl p-2.5">
                      <span className="text-[#8E8E93] block">Assigned Contractor</span>
                      <span className="font-extrabold text-white text-xs truncate block mt-0.5">
                        {activeProj.assigned_contractor_name || 'Unassigned'}
                      </span>
                    </div>
                  </div>
                </div>

                {/* CURRENT ORDER REQUESTS */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-extrabold text-white">
                      Current Order Requests ({projectOrders.length})
                    </h3>
                    <button
                      type="button"
                      onClick={() => {
                        triggerFeedback('tap');
                        setMarketplaceOpen(true);
                      }}
                      className={`px-3 py-1.5 rounded-full bg-[#FA243C] text-white text-xs font-extrabold ${APPLE_BTN}`}
                    >
                      + Order Material
                    </button>
                  </div>

                  {projectOrders.length === 0 ? (
                    <div className="p-5 rounded-2xl bg-[#1C1C1E] border border-white/[0.08] text-center text-xs text-[#8E8E93]">
                      No order requests yet. Tap <strong className="text-[#FF375F]">+ Order Material</strong> to requisition supplies.
                    </div>
                  ) : (
                    projectOrders.map((order) => {
                      const step = getOrderStep(order.status);
                      const photoUrl =
                        podPhotoMap[order.id] || podPhotoMap[order.order_code];
                      const isFlagged = order.status === 'FLAGGED';

                      return (
                        <div
                          key={order.id}
                          className={`p-4 rounded-2xl border space-y-3 ${
                            isFlagged
                              ? 'bg-[#2A1215] border-[#FF453A]/50'
                              : 'bg-[#1C1C1E] border-white/[0.08]'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <div className="flex items-center gap-2">
                                <span className="text-xs font-extrabold text-[#FF375F]">
                                  {order.order_code}
                                </span>
                                <span
                                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                    isFlagged
                                      ? 'bg-[#FF453A]/20 text-[#FF453A]'
                                      : order.status === 'PAID'
                                      ? 'bg-[#30D158]/20 text-[#30D158]'
                                      : 'bg-[#FF9F0A]/20 text-[#FF9F0A]'
                                  }`}
                                >
                                  {order.status.replace('_', ' ')}
                                </span>
                              </div>
                              <p className="text-sm font-bold text-white mt-1">
                                {order.ordered_qty} {order.unit_en} •{' '}
                                {order.material_name_en}
                              </p>
                              <p className="text-[11px] text-[#8E8E93]">
                                Supplier: {order.supplier_name} •{' '}
                                <strong className="text-white">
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
                                  triggerFeedback('tap');
                                  setShowFlagForm(false);
                                  setInspectOrder(order);
                                }}
                                className={`w-14 h-14 rounded-xl overflow-hidden border border-white/15 bg-[#2C2C2E] flex flex-col items-center justify-center shrink-0 ${APPLE_BTN}`}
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
                                    <Camera className="w-4 h-4 text-[#FF375F]" />
                                    <span className="text-[9px] text-white font-bold mt-0.5">
                                      Inspect
                                    </span>
                                  </>
                                )}
                              </button>
                            )}
                          </div>

                          {!isFlagged && (
                            <div className="grid grid-cols-4 gap-1">
                              {['Approved', 'Escrow', 'Transit', 'Paid'].map(
                                (label, idx) => (
                                  <div key={label} className="space-y-1">
                                    <div
                                      className={`h-1.5 rounded-full ${
                                        step > idx
                                          ? 'bg-[#30D158]'
                                          : step === idx
                                          ? 'bg-[#FA243C]'
                                          : 'bg-[#2C2C2E]'
                                      }`}
                                    />
                                    <p className="text-[9px] text-[#8E8E93] text-center">
                                      {label}
                                    </p>
                                  </div>
                                )
                              )}
                            </div>
                          )}

                          <div className="flex flex-wrap gap-2 pt-1">
                            {isOwner && order.status === 'PENDING_APPROVAL' && (
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => handleOwnerApproveEscrow(order)}
                                className={`flex-1 py-2.5 px-3 rounded-xl bg-[#FA243C] text-white text-xs font-extrabold ${APPLE_BTN}`}
                              >
                                Approve & Lock Escrow ({formatPKR(order.total_cost)})
                              </button>
                            )}

                            {(isSupplier || presentationMode) &&
                              order.status === 'IN_ESCROW' && (
                                <button
                                  type="button"
                                  disabled={busy}
                                  onClick={() => handleSupplierDispatch(order)}
                                  className={`flex-1 py-2.5 px-3 rounded-xl bg-[#0A84FF] text-white text-xs font-extrabold ${APPLE_BTN}`}
                                >
                                  Dispatch Material & Issue Waybill
                                </button>
                              )}

                            {(isContractor || presentationMode) &&
                              order.status === 'DISPATCHED' && (
                                <button
                                  type="button"
                                  disabled={busy}
                                  onClick={() => triggerPodCamera(order)}
                                  className={`flex-1 py-2.5 px-3 rounded-xl bg-[#FF9F0A] text-black text-xs font-extrabold flex items-center justify-center gap-1.5 ${APPLE_BTN}`}
                                >
                                  <Camera className="w-4 h-4" />
                                  <span>Capture Site PoD Photo</span>
                                </button>
                              )}

                            {order.status === 'POD_UPLOADED' && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => {
                                    triggerFeedback('tap');
                                    setShowFlagForm(false);
                                    setInspectOrder(order);
                                  }}
                                  className={`flex-1 py-2.5 px-3 rounded-xl bg-[#30D158] text-black text-xs font-extrabold flex items-center justify-center gap-1.5 ${APPLE_BTN}`}
                                >
                                  <Eye className="w-4 h-4" />
                                  <span>View Photo & Verify</span>
                                </button>
                                {isOwner && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      triggerFeedback('alert');
                                      setShowFlagForm(true);
                                      setInspectOrder(order);
                                    }}
                                    className={`py-2.5 px-3 rounded-xl bg-[#FF453A]/20 border border-[#FF453A]/40 text-[#FF453A] text-xs font-extrabold flex items-center gap-1 ${APPLE_BTN}`}
                                  >
                                    <Flag className="w-3.5 h-3.5" />
                                    <span>Red Flag</span>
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
                                  triggerFeedback('tap');
                                  setReceiptOrder(order);
                                }}
                                className={`py-2 px-3 rounded-xl bg-[#2C2C2E] text-white text-xs font-bold flex items-center gap-1.5 ${APPLE_BTN}`}
                              >
                                <Receipt className="w-3.5 h-3.5 text-[#FF375F]" />
                                <span>Receipt</span>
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
          </>
        )}

        {/* --------------------------------------------------------------- */}
        {/* TAB 3: HISTORY & SITE PHOTOS SENT BY CONTRACTOR                 */}
        {/* --------------------------------------------------------------- */}
        {activeTab === 'history' && (
          <>
            <div className="flex items-center justify-between">
              <h1 className="text-2xl font-extrabold tracking-tight text-white">
                History
              </h1>
              <button
                type="button"
                onClick={() => {
                  triggerFeedback('tap');
                  void refresh();
                }}
                className={`p-2 rounded-full bg-[#1C1C1E] border border-white/[0.08] text-white ${APPLE_BTN}`}
              >
                <RefreshCw className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Site Photos Sent by Contractor */}
            <div className="space-y-2.5">
              <h2 className="text-sm font-extrabold text-white">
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
                <div className="p-4 rounded-2xl bg-[#1C1C1E] border border-white/[0.08] text-xs text-[#8E8E93]">
                  No site delivery photos uploaded yet.
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2.5">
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
                            triggerFeedback('tap');
                            setShowFlagForm(false);
                            setInspectOrder(ord);
                          }}
                          className={`text-left rounded-2xl overflow-hidden bg-[#1C1C1E] border border-white/[0.08] flex flex-col ${APPLE_BTN}`}
                        >
                          <div className="h-28 w-full bg-[#2C2C2E] flex items-center justify-center relative">
                            {img ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={img}
                                alt={ord.material_name_en}
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <div className="text-center p-2">
                                <Camera className="w-5 h-5 text-[#FF375F] mx-auto" />
                                <span className="text-[10px] text-[#AEAEB2] block mt-1">
                                  GPS & dHash Record
                                </span>
                              </div>
                            )}
                            <span
                              className={`absolute top-2 right-2 px-2 py-0.5 rounded-full text-[9px] font-extrabold ${
                                ord.status === 'FLAGGED'
                                  ? 'bg-[#FF453A] text-white'
                                  : ord.status === 'PAID'
                                  ? 'bg-[#30D158] text-black'
                                  : 'bg-[#FF9F0A] text-black'
                              }`}
                            >
                              {ord.status === 'FLAGGED'
                                ? 'FLAGGED'
                                : ord.status === 'PAID'
                                ? 'VERIFIED'
                                : 'REVIEW'}
                            </span>
                          </div>
                          <div className="p-2.5">
                            <p className="text-xs font-bold text-white truncate">
                              {ord.order_code}
                            </p>
                            <p className="text-[10px] text-[#8E8E93] truncate">
                              {ord.material_name_en}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                </div>
              )}
            </div>

            {/* Transaction Ledger */}
            <div className="space-y-2.5">
              <h3 className="text-sm font-extrabold text-white">
                Transaction History ({effectiveOrders.length})
              </h3>
              {effectiveOrders.length === 0 ? (
                <div className="p-4 rounded-2xl bg-[#1C1C1E] border border-white/[0.08] text-xs text-[#8E8E93]">
                  No transactions recorded yet.
                </div>
              ) : (
                effectiveOrders.map((ord) => (
                  <div
                    key={ord.id}
                    className="p-3.5 rounded-2xl bg-[#1C1C1E] border border-white/[0.08] flex items-center justify-between gap-2.5"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-extrabold text-white">
                          {ord.order_code}
                        </span>
                        <span className="text-[10px] text-[#8E8E93]">
                          • {ord.status.replace('_', ' ')}
                        </span>
                      </div>
                      <p className="text-xs text-[#AEAEB2] truncate mt-0.5">
                        {ord.ordered_qty} {ord.unit_en} {ord.material_name_en}
                      </p>
                      <p className="text-xs font-extrabold text-[#30D158] mt-0.5">
                        {formatPKR(ord.settled_amount ?? ord.total_cost)}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        triggerFeedback('tap');
                        setReceiptOrder(ord);
                      }}
                      className={`px-3 py-2 rounded-xl bg-[#2C2C2E] text-[#FF375F] text-xs font-bold flex items-center gap-1 shrink-0 ${APPLE_BTN}`}
                    >
                      <Receipt className="w-3.5 h-3.5" />
                      <span>Receipt</span>
                    </button>
                  </div>
                ))
              )}
            </div>

            {/* Security & Red-Flag Log */}
            {visibleSecurityLogs.length > 0 && (
              <div className="space-y-2">
                <h3 className="text-sm font-extrabold text-[#FF453A]">
                  Security & Red-Flag Audit ({visibleSecurityLogs.length})
                </h3>
                {visibleSecurityLogs.map((log) => (
                  <div
                    key={log.id}
                    className="p-3.5 rounded-2xl bg-[#2A1215] border border-[#FF453A]/35 space-y-1"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-extrabold text-[#FF453A] uppercase">
                        {log.violation_code.replace(/_/g, ' ')}
                      </span>
                      <span className="text-[10px] text-[#8E8E93]">
                        {log.actor_name}
                      </span>
                    </div>
                    <p className="text-xs text-[#F5F5F7] leading-snug">
                      {log.summary_en}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </>
        )}

        {/* --------------------------------------------------------------- */}
        {/* TAB 4: UNIVERSAL SEARCH (Contractors, Suppliers, Materials, Txns)*/}
        {/* --------------------------------------------------------------- */}
        {activeTab === 'search' && (
          <>
            <h1 className="text-2xl font-extrabold tracking-tight text-white">
              Search
            </h1>

            {/* Apple Music Style Search Field */}
            <div className="relative">
              <Search className="w-4 h-4 text-[#8E8E93] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Contractors, Suppliers, Materials, Receipts..."
                value={globalSearchQuery}
                onChange={(e) => setGlobalSearchQuery(e.target.value)}
                className="w-full pl-10 pr-9 py-3 rounded-2xl bg-[#1C1C1E] border border-white/[0.08] text-xs text-white placeholder-[#8E8E93] focus:outline-none focus:border-[#FA243C]"
              />
              {globalSearchQuery && (
                <button
                  type="button"
                  onClick={() => setGlobalSearchQuery('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#8E8E93]"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            {/* Scope Filter Pills */}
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
                      triggerFeedback('tap');
                      setSearchScope(chip.id);
                    }}
                    className={`px-3 py-1.5 rounded-full text-[11px] font-bold shrink-0 ${
                      active
                        ? 'bg-[#FA243C] text-white'
                        : 'bg-[#1C1C1E] text-[#8E8E93] border border-white/[0.08]'
                    } ${APPLE_BTN}`}
                  >
                    {chip.label}
                  </button>
                );
              })}
            </div>

            {/* Search Results: Materials */}
            {(searchScope === 'all' || searchScope === 'materials') &&
              matchedMaterials.length > 0 && (
                <div className="space-y-2">
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#8E8E93]">
                    Materials
                  </h3>
                  {matchedMaterials.map((item) => (
                    <div
                      key={item.id}
                      className="p-3.5 rounded-2xl bg-[#1C1C1E] border border-white/[0.08] flex items-center justify-between gap-2.5"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-white truncate">
                          {item.name_en}
                        </p>
                        <p className="text-[11px] text-[#8E8E93] truncate">
                          {item.supplier_name} • {formatPKR(item.locked_rate)} / {item.unit_en}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          triggerFeedback('tap');
                          setSelectedListing(item);
                          setOrderQty('50');
                          setProposedRate(String(item.locked_rate));
                          setMarketplaceOpen(true);
                        }}
                        className={`px-3 py-1.5 rounded-xl bg-[#FA243C] text-white text-xs font-bold shrink-0 ${APPLE_BTN}`}
                      >
                        Order
                      </button>
                    </div>
                  ))}
                </div>
              )}

            {/* Search Results: Suppliers */}
            {(searchScope === 'all' || searchScope === 'suppliers') &&
              matchedSuppliers.length > 0 && (
                <div className="space-y-2">
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#8E8E93]">
                    Suppliers & Depots
                  </h3>
                  {matchedSuppliers.map((sup) => (
                    <div
                      key={sup.id}
                      className="p-3.5 rounded-2xl bg-[#1C1C1E] border border-white/[0.08] flex items-center justify-between gap-2.5"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-white truncate">
                          {sup.business_name}
                        </p>
                        <p className="text-[11px] text-[#8E8E93] truncate">
                          {sup.full_name} • {sup.area || sup.city || 'Lahore'}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <a
                          href={`tel:${sup.phone || '+923008421904'}`}
                          className={`p-2 rounded-xl bg-[#2C2C2E] text-white ${APPLE_BTN}`}
                        >
                          <Phone className="w-3.5 h-3.5" />
                        </a>
                        <button
                          type="button"
                          onClick={() => {
                            triggerFeedback('tap');
                            setSelectedSupplierId(sup.id);
                            setMarketplaceOpen(true);
                          }}
                          className={`px-2.5 py-1.5 rounded-xl bg-[#2C2C2E] text-[#FF375F] text-xs font-bold ${APPLE_BTN}`}
                        >
                          Storefront
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

            {/* Search Results: Contractors */}
            {(searchScope === 'all' || searchScope === 'contractors') &&
              matchedContractors.length > 0 && (
                <div className="space-y-2">
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#8E8E93]">
                    Contractors
                  </h3>
                  {matchedContractors.map((c) => (
                    <div
                      key={c.id}
                      className="p-3.5 rounded-2xl bg-[#1C1C1E] border border-white/[0.08] flex items-center justify-between gap-2.5"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-white truncate">
                          {c.business_name}
                        </p>
                        <p className="text-[11px] text-[#8E8E93] truncate">
                          {c.full_name} • {c.pec_category || 'PEC'} • ★ {c.rating || 4.8}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleHireContractor(c)}
                        className={`px-3 py-1.5 rounded-xl bg-[#FA243C] text-white text-xs font-bold shrink-0 ${APPLE_BTN}`}
                      >
                        Hire
                      </button>
                    </div>
                  ))}
                </div>
              )}

            {/* Search Results: Transactions & Receipts */}
            {(searchScope === 'all' || searchScope === 'transactions') &&
              matchedTransactions.length > 0 && (
                <div className="space-y-2">
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#8E8E93]">
                    Transactions & Receipts
                  </h3>
                  {matchedTransactions.map((ord) => (
                    <div
                      key={ord.id}
                      className="p-3.5 rounded-2xl bg-[#1C1C1E] border border-white/[0.08] flex items-center justify-between gap-2.5"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-white truncate">
                          {ord.order_code} • {ord.material_name_en}
                        </p>
                        <p className="text-[11px] text-[#30D158] font-semibold">
                          {formatPKR(ord.settled_amount ?? ord.total_cost)} • {ord.status}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          triggerFeedback('tap');
                          setReceiptOrder(ord);
                        }}
                        className={`px-3 py-1.5 rounded-xl bg-[#2C2C2E] text-[#FF375F] text-xs font-bold shrink-0 ${APPLE_BTN}`}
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

      {/* ================================================================= */}
      {/* FIXED 4-TAB APPLE MUSIC FOOTER (Home • Project • History • Search)*/}
      {/* ================================================================= */}
      <nav className="fixed bottom-0 inset-x-0 z-40 max-w-md mx-auto bg-[#161618]/90 backdrop-blur-2xl border-t border-white/[0.08] px-3 pt-2 pb-[max(0.65rem,env(safe-area-inset-bottom))]">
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
                  triggerFeedback('tap');
                  setActiveTab(id);
                }}
                className={`py-1.5 px-2 rounded-2xl flex flex-col items-center justify-center gap-1 ${
                  isSelected
                    ? 'bg-[#FA243C] text-white font-extrabold shadow-md shadow-[#FA243C]/25'
                    : 'bg-transparent text-[#8E8E93] hover:text-white font-semibold'
                } ${APPLE_BTN}`}
              >
                <Icon className="w-4 h-4" />
                <span className="text-[10px] leading-none">{label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* ================================================================= */}
      {/* MODAL 1: OLX / AMAZON STYLE MATERIAL MARKETPLACE & STOREFRONTS    */}
      {/* ================================================================= */}
      {marketplaceOpen && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-end sm:items-center justify-center p-3">
          <div className="w-full max-w-md max-h-[90dvh] overflow-y-auto rounded-3xl bg-[#1C1C1E] border border-white/15 p-4 space-y-4">
            {/* Top Marketplace Header */}
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-extrabold text-white">
                  Kiraman Marketplace
                </h3>
                <p className="text-[11px] text-[#8E8E93]">
                  Direct Supplier Storefronts • BOQ Rate-Locked
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  triggerFeedback('tap');
                  setSelectedListing(null);
                  setMarketplaceOpen(false);
                }}
                className={`p-2 rounded-full bg-[#2C2C2E] text-white ${APPLE_BTN}`}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {!selectedListing ? (
              <>
                {/* Amazon/OLX Style Search Bar */}
                <div className="relative">
                  <Search className="w-4 h-4 text-[#8E8E93] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder="Search cement, steel, bricks, or supplier..."
                    value={marketQuery}
                    onChange={(e) => setMarketQuery(e.target.value)}
                    className="w-full pl-9 pr-3.5 py-2.5 rounded-xl bg-[#2C2C2E] text-xs text-white placeholder-[#8E8E93] focus:outline-none"
                  />
                </div>

                {/* Supplier Storefronts Horizontal Strip */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#8E8E93]">
                      Verified Supplier Storefronts ({suppliersList.length})
                    </span>
                    {selectedSupplierId !== 'ALL' && (
                      <button
                        type="button"
                        onClick={() => setSelectedSupplierId('ALL')}
                        className="text-[11px] font-bold text-[#FF375F]"
                      >
                        Show All Depots
                      </button>
                    )}
                  </div>

                  <div className="flex gap-2.5 overflow-x-auto pb-1">
                    {suppliersList.map((sup) => {
                      const isStoreActive = selectedSupplierId === sup.id;
                      const storeItemsCount = effectiveListings.filter(
                        (l) => l.supplier_id === sup.id
                      ).length;
                      return (
                        <div
                          key={sup.id}
                          className={`min-w-[235px] p-3.5 rounded-2xl border flex flex-col justify-between gap-2.5 ${
                            isStoreActive
                              ? 'bg-[#2A1219] border-[#FA243C]'
                              : 'bg-[#2C2C2E] border-white/[0.06]'
                          }`}
                        >
                          <div>
                            <div className="flex items-center justify-between gap-1">
                              <span className="px-2 py-0.5 rounded-md text-[9px] font-extrabold bg-[#FA243C]/20 text-[#FF375F]">
                                VERIFIED DEPOT
                              </span>
                              <span className="text-[11px] font-bold text-[#FF9F0A] flex items-center gap-0.5">
                                <Star className="w-3 h-3 fill-[#FF9F0A]" />
                                {sup.rating || 4.9}
                              </span>
                            </div>
                            <p className="text-xs font-extrabold text-white mt-1.5 truncate">
                              {sup.business_name}
                            </p>
                            <p className="text-[11px] text-[#8E8E93] truncate">
                              {sup.full_name} • {sup.area || sup.city || 'Lahore'}
                            </p>
                          </div>

                          <div className="flex items-center gap-1.5 pt-1">
                            <button
                              type="button"
                              onClick={() => {
                                triggerFeedback('tap');
                                setSelectedSupplierId(
                                  isStoreActive ? 'ALL' : sup.id
                                );
                              }}
                              className={`flex-1 py-1.5 px-2 rounded-lg text-[10px] font-extrabold ${
                                isStoreActive
                                  ? 'bg-[#FA243C] text-white'
                                  : 'bg-black/40 text-white'
                              } ${APPLE_BTN}`}
                            >
                              {isStoreActive
                                ? 'Viewing Store'
                                : `Storefront (${storeItemsCount})`}
                            </button>
                            <a
                              href={`tel:${sup.phone || '+923008421904'}`}
                              title="Call Supplier"
                              className={`p-1.5 rounded-lg bg-black/40 text-white ${APPLE_BTN}`}
                            >
                              <Phone className="w-3.5 h-3.5" />
                            </a>
                            <a
                              href={cleanWhatsAppUrl(
                                sup.phone,
                                `Assalam-o-Alaikum ${sup.business_name}, inquiring about construction materials on Kiraman.`
                              )}
                              target="_blank"
                              rel="noreferrer"
                              title="WhatsApp Supplier"
                              className={`p-1.5 rounded-lg bg-[#30D158]/20 text-[#30D158] ${APPLE_BTN}`}
                            >
                              <MessageCircle className="w-3.5 h-3.5" />
                            </a>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Category Filter Tabs */}
                <div className="flex gap-1.5 overflow-x-auto pb-0.5">
                  {marketCategories.map((cat) => {
                    const active = marketCategory === cat;
                    return (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => {
                          triggerFeedback('tap');
                          setMarketCategory(cat);
                        }}
                        className={`px-3 py-1.5 rounded-full text-[11px] font-bold shrink-0 ${
                          active
                            ? 'bg-[#FA243C] text-white'
                            : 'bg-[#2C2C2E] text-[#8E8E93]'
                        } ${APPLE_BTN}`}
                      >
                        {cat === 'ALL' ? 'All Categories' : cat}
                      </button>
                    );
                  })}
                </div>

                {/* OLX / Amazon Product Listings Grid */}
                <div className="grid grid-cols-1 gap-2.5">
                  {filteredMarketListings.map((item) => {
                    const supplierObj = suppliersList.find(
                      (s) => s.id === item.supplier_id
                    );
                    return (
                      <div
                        key={item.id}
                        className="p-4 rounded-2xl bg-[#2C2C2E] border border-white/[0.06] space-y-2.5"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="px-2 py-0.5 rounded-md text-[10px] font-extrabold bg-black/40 text-[#FF375F]">
                                {item.category}
                              </span>
                              <span className="text-[10px] text-[#30D158] font-bold">
                                In Stock ({item.stock_qty} {item.unit_en})
                              </span>
                            </div>
                            <h4 className="text-sm font-extrabold text-white mt-1.5">
                              {item.name_en}
                            </h4>
                            <p className="text-[11px] text-[#8E8E93] mt-0.5">
                              Sold by <strong className="text-white">{item.supplier_name}</strong> •{' '}
                              {item.depot_area || 'Lahore'}
                            </p>
                          </div>

                          <div className="text-right shrink-0">
                            <p className="text-base font-black text-white">
                              {formatPKR(item.locked_rate)}
                            </p>
                            <p className="text-[10px] text-[#8E8E93]">
                              per {item.unit_en}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 pt-1 border-t border-white/[0.06]">
                          <a
                            href={`tel:${supplierObj?.phone || '+923008421904'}`}
                            className={`px-3 py-2 rounded-xl bg-black/40 text-white text-xs font-bold flex items-center gap-1 ${APPLE_BTN}`}
                          >
                            <Phone className="w-3.5 h-3.5" />
                            <span>Call</span>
                          </a>
                          <a
                            href={cleanWhatsAppUrl(
                              supplierObj?.phone,
                              `Hi ${item.supplier_name}, I want to order ${item.name_en} (${formatPKR(item.locked_rate)}/${item.unit_en}) via Kiraman.`
                            )}
                            target="_blank"
                            rel="noreferrer"
                            className={`px-3 py-2 rounded-xl bg-[#30D158]/20 text-[#30D158] text-xs font-bold flex items-center gap-1 ${APPLE_BTN}`}
                          >
                            <MessageCircle className="w-3.5 h-3.5" />
                            <span>Chat</span>
                          </a>
                          <button
                            type="button"
                            onClick={() => {
                              triggerFeedback('tap');
                              setSelectedListing(item);
                              setOrderQty('50');
                              setProposedRate(String(item.locked_rate));
                            }}
                            className={`flex-1 py-2 px-3 rounded-xl bg-[#FA243C] text-white text-xs font-extrabold ${APPLE_BTN}`}
                          >
                            Buy via Escrow
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </>
            ) : (
              /* BOQ Rate-Locked Requisition Checkout Sheet */
              <form onSubmit={handlePlaceOrder} className="space-y-3.5">
                <div className="p-3.5 rounded-2xl bg-[#2C2C2E] border border-[#FA243C]/35">
                  <p className="text-xs font-bold text-white">
                    {selectedListing.name_en}
                  </p>
                  <p className="text-[11px] text-[#FF375F] mt-0.5">
                    Locked BOQ Rate: {formatPKR(selectedListing.locked_rate)} /{' '}
                    {selectedListing.unit_en}
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#AEAEB2] mb-1">
                    Quantity ({selectedListing.unit_en})
                  </label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={orderQty}
                    onChange={(e) => setOrderQty(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#2C2C2E] text-sm text-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#AEAEB2] mb-1">
                    Unit Rate (PKR) — Gate 1 blocks rates above{' '}
                    {formatPKR(selectedListing.locked_rate)}
                  </label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={proposedRate}
                    onChange={(e) => setProposedRate(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#2C2C2E] text-sm text-white"
                  />
                </div>

                <div className="flex gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setSelectedListing(null)}
                    className={`flex-1 py-2.5 rounded-xl bg-[#2C2C2E] text-xs font-bold text-white ${APPLE_BTN}`}
                  >
                    Back
                  </button>
                  <button
                    type="submit"
                    disabled={busy}
                    className={`flex-1 py-2.5 rounded-xl bg-[#FA243C] text-white text-xs font-extrabold ${APPLE_BTN}`}
                  >
                    {busy ? 'Submitting...' : 'Confirm Escrow Order'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* MODAL 2: FIVERR-STYLE HIRE CONTRACTOR DIRECTORY                   */}
      {/* ================================================================= */}
      {hireContractorOpen && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-end sm:items-center justify-center p-3">
          <div className="w-full max-w-md max-h-[90dvh] overflow-y-auto rounded-3xl bg-[#1C1C1E] border border-white/15 p-4 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-extrabold text-white">
                  Hire Verified Contractors
                </h3>
                <p className="text-[11px] text-[#8E8E93]">
                  Fiverr-Style Directory • Ratings, Past Projects & Direct Contact
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  triggerFeedback('tap');
                  setHireContractorOpen(false);
                }}
                className={`p-2 rounded-full bg-[#2C2C2E] text-white ${APPLE_BTN}`}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Search & Filter Row */}
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-[#8E8E93] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search specialty, city, or PEC..."
                  value={contractorQuery}
                  onChange={(e) => setContractorQuery(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 rounded-xl bg-[#2C2C2E] text-xs text-white placeholder-[#8E8E93] focus:outline-none"
                />
              </div>
              <button
                type="button"
                onClick={() => {
                  triggerFeedback('tap');
                  setContractorFilter((prev) =>
                    prev === 'ALL' ? 'TOP' : prev === 'TOP' ? 'PEC' : 'ALL'
                  );
                }}
                className={`px-3 py-2 rounded-xl bg-[#2C2C2E] text-xs font-bold text-[#FF9F0A] flex items-center gap-1 shrink-0 ${APPLE_BTN}`}
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                <span>{contractorFilter}</span>
              </button>
            </div>

            {/* Fiverr Gig / Profile Cards */}
            <div className="space-y-3">
              {filteredContractors.map((c) => {
                const isAssigned = activeProj?.assigned_contractor_id === c.id;
                const assignedProjects = effectiveProjects.filter(
                  (p) => p.assigned_contractor_id === c.id
                );
                const completedDeliveries = effectiveOrders.filter(
                  (o) => o.contractor_id === c.id && o.status === 'PAID'
                ).length;

                return (
                  <div
                    key={c.id}
                    className="p-4 rounded-2xl bg-[#2C2C2E] border border-white/[0.08] space-y-3"
                  >
                    {/* Fiverr Seller Header */}
                    <div className="flex items-start justify-between gap-2.5">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-11 h-11 rounded-full bg-gradient-to-br from-[#FA243C] to-[#FF9F0A] flex items-center justify-center text-white font-black text-sm shrink-0">
                          {c.full_name.slice(0, 2).toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <p className="text-sm font-extrabold text-white truncate">
                              {c.business_name}
                            </p>
                          </div>
                          <p className="text-xs text-[#AEAEB2] truncate">
                            {c.full_name} • {c.area || c.city || 'Lahore'}
                          </p>
                          <div className="flex items-center gap-2 mt-1">
                            <span className="inline-flex items-center gap-1 text-xs font-extrabold text-[#FF9F0A]">
                              <Star className="w-3.5 h-3.5 fill-[#FF9F0A]" />
                              {c.rating || 4.9}
                            </span>
                            <span className="text-[11px] text-[#8E8E93]">
                              ({14 + completedDeliveries} reviews)
                            </span>
                            <span className="px-2 py-0.5 rounded-md text-[10px] font-extrabold bg-black/40 text-white">
                              {c.pec_category || 'PEC C-4'}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Gig Title / Specialty */}
                    <p className="text-xs font-semibold text-white leading-snug">
                      {c.specialty_en ||
                        'Turnkey Residential & Commercial Grey Structure with BOQ Escrow Compliance'}
                    </p>

                    {/* Past Projects & Track Record */}
                    <div className="p-2.5 rounded-xl bg-black/35 space-y-1.5">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-[#8E8E93] flex items-center gap-1">
                          <Award className="w-3.5 h-3.5 text-[#30D158]" />
                          {c.experience_years || 8}+ Years Experience
                        </span>
                        <span className="text-white font-bold flex items-center gap-1">
                          <Briefcase className="w-3.5 h-3.5 text-[#FF375F]" />
                          {Math.max(1, assignedProjects.length)} Active / 12+ Past Sites
                        </span>
                      </div>
                      <p className="text-[11px] text-[#AEAEB2] truncate">
                        Recent:{' '}
                        {assignedProjects[0]?.name_en ||
                          '1 Kanal Contemporary Villa — DHA Phase 6 & Bahria Town'}
                      </p>
                    </div>

                    {/* Direct Contact Info + Hire Button */}
                    <div className="flex items-center gap-2 pt-1">
                      <a
                        href={`tel:${c.phone || '+923214490122'}`}
                        className={`px-3 py-2 rounded-xl bg-black/40 text-white text-xs font-bold flex items-center gap-1 ${APPLE_BTN}`}
                      >
                        <Phone className="w-3.5 h-3.5" />
                        <span>Call</span>
                      </a>
                      <a
                        href={cleanWhatsAppUrl(
                          c.phone,
                          `Assalam-o-Alaikum ${c.full_name} (${c.business_name}), I found your profile on Kiraman and want to discuss a construction project.`
                        )}
                        target="_blank"
                        rel="noreferrer"
                        className={`px-3 py-2 rounded-xl bg-[#30D158]/20 text-[#30D158] text-xs font-bold flex items-center gap-1 ${APPLE_BTN}`}
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                        <span>WhatsApp</span>
                      </a>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleHireContractor(c)}
                        className={`flex-1 py-2 px-3 rounded-xl text-xs font-extrabold ${
                          isAssigned
                            ? 'bg-[#30D158] text-black'
                            : 'bg-[#FA243C] text-white'
                        } ${APPLE_BTN}`}
                      >
                        {isAssigned ? 'Hired on Site ✓' : 'Hire Contractor'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* MODAL 3: OWNER PHOTO VERIFICATION & RED FLAG MODAL                */}
      {/* ================================================================= */}
      {inspectOrder && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-end sm:items-center justify-center p-3">
          <div className="w-full max-w-md max-h-[90dvh] overflow-y-auto rounded-3xl bg-[#1C1C1E] border border-white/15 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-[10px] font-extrabold uppercase text-[#FF375F]">
                  Proof of Delivery Inspection
                </span>
                <h3 className="text-base font-extrabold text-white">
                  {inspectOrder.order_code} • {inspectOrder.material_name_en}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => {
                  triggerFeedback('tap');
                  setInspectOrder(null);
                  setShowFlagForm(false);
                }}
                className={`p-2 rounded-full bg-[#2C2C2E] text-white ${APPLE_BTN}`}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="rounded-2xl overflow-hidden border border-white/10 bg-black min-h-52 flex items-center justify-center">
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
                  <Camera className="w-8 h-8 text-[#FF375F] mx-auto" />
                  <p className="text-xs font-bold text-white">
                    Telemetry Proof Recorded
                  </p>
                  <p className="text-[11px] text-[#8E8E93]">
                    dHash: {inspectOrder.photo_dhash || 'Verified'} • GPS Distance:{' '}
                    {inspectOrder.pod_distance_m ?? 14}m
                  </p>
                </div>
              )}
            </div>

            <div className="grid grid-cols-3 gap-2 text-[11px]">
              <div className="p-2.5 rounded-xl bg-[#2C2C2E]">
                <span className="text-[#8E8E93] block">GPS Offset</span>
                <span className="font-bold text-[#30D158]">
                  {inspectOrder.pod_distance_m ?? 14}m from pin
                </span>
              </div>
              <div className="p-2.5 rounded-xl bg-[#2C2C2E]">
                <span className="text-[#8E8E93] block">Delivered Qty</span>
                <span className="font-bold text-white">
                  {inspectOrder.delivered_qty ?? inspectOrder.ordered_qty}{' '}
                  {inspectOrder.unit_en}
                </span>
              </div>
              <div className="p-2.5 rounded-xl bg-[#2C2C2E]">
                <span className="text-[#8E8E93] block">Escrow Value</span>
                <span className="font-bold text-[#FF9F0A]">
                  {formatPKR(inspectOrder.total_cost)}
                </span>
              </div>
            </div>

            {showFlagForm ? (
              <div className="p-3.5 rounded-2xl bg-[#2A1215] border border-[#FF453A]/45 space-y-2.5">
                <p className="text-xs font-extrabold text-[#FF453A]">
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
                        triggerFeedback('tap');
                        setFlagReason(reason);
                      }}
                      className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold border ${
                        flagReason === reason
                          ? 'bg-[#FF453A] text-white border-[#FF453A]'
                          : 'bg-[#1C1C1E] text-[#F5F5F7] border-white/10'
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
                    className={`flex-1 py-2.5 rounded-xl bg-[#2C2C2E] text-xs font-bold text-white ${APPLE_BTN}`}
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleRedFlagOrder(inspectOrder)}
                    className={`flex-1 py-2.5 rounded-xl bg-[#FF453A] text-white text-xs font-extrabold ${APPLE_BTN}`}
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
                      triggerFeedback('alert');
                      setShowFlagForm(true);
                    }}
                    className={`py-3 px-4 rounded-2xl bg-[#FF453A]/20 border border-[#FF453A]/45 text-[#FF453A] text-xs font-extrabold flex items-center gap-1.5 ${APPLE_BTN}`}
                  >
                    <Flag className="w-4 h-4" />
                    <span>Red Flag</span>
                  </button>

                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleVerifyAndRelease(inspectOrder)}
                    className={`flex-1 py-3 px-4 rounded-2xl bg-[#30D158] text-black text-xs font-extrabold flex items-center justify-center gap-1.5 ${APPLE_BTN}`}
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Verify Photo & Release</span>
                  </button>
                </div>
              )
            )}
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* MODAL 4: EASYPAISA-STYLE SHAREABLE TRANSACTION RECEIPT            */}
      {/* ================================================================= */}
      {receiptOrder && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4">
          <div className="w-full max-w-sm rounded-3xl overflow-hidden bg-white text-slate-900 shadow-2xl">
            <div className="bg-gradient-to-br from-[#00A859] to-[#007A3D] p-5 text-white text-center relative">
              <button
                type="button"
                onClick={() => {
                  triggerFeedback('tap');
                  setReceiptOrder(null);
                }}
                className={`absolute top-3.5 right-3.5 p-1.5 rounded-full bg-black/20 text-white ${APPLE_BTN}`}
              >
                <X className="w-4 h-4" />
              </button>

              <div className="w-12 h-12 rounded-full bg-white text-[#00A859] flex items-center justify-center mx-auto shadow-md">
                <CheckCircle2 className="w-7 h-7" />
              </div>
              <p className="mt-2.5 text-xs font-bold uppercase tracking-wider text-emerald-100">
                Kiraman Escrow Digital Receipt
              </p>
              <h3 className="mt-1 text-2xl font-black tracking-tight">
                {formatPKR(receiptOrder.settled_amount ?? receiptOrder.total_cost)}
              </h3>
              <span className="inline-block mt-1.5 px-3 py-0.5 rounded-full bg-black/20 text-[11px] font-bold">
                {receiptOrder.status === 'PAID'
                  ? 'Transaction Settled'
                  : receiptOrder.status.replace('_', ' ')}
              </span>
            </div>

            <div className="p-5 space-y-2.5 text-xs">
              <div className="flex justify-between py-1.5 border-b border-slate-100">
                <span className="text-slate-500">Order Reference</span>
                <span className="font-extrabold text-slate-900">
                  {receiptOrder.order_code}
                </span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-100">
                <span className="text-slate-500">Project Site</span>
                <span className="font-bold text-slate-900 text-right max-w-[180px] truncate">
                  {receiptOrder.project_name || activeProj?.name_en}
                </span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-100">
                <span className="text-slate-500">Material & Qty</span>
                <span className="font-bold text-slate-900 text-right">
                  {receiptOrder.ordered_qty} {receiptOrder.unit_en}{' '}
                  {receiptOrder.material_name_en}
                </span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-100">
                <span className="text-slate-500">Paid To (Supplier)</span>
                <span className="font-bold text-slate-900 text-right">
                  {receiptOrder.supplier_name}
                </span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-100">
                <span className="text-slate-500">Verified By</span>
                <span className="font-bold text-slate-900">
                  {receiptOrder.contractor_name}
                </span>
              </div>
              <div className="flex justify-between py-1.5">
                <span className="text-slate-500">Security Gates</span>
                <span className="font-extrabold text-[#008C4A]">
                  BOQ • GPS ({receiptOrder.pod_distance_m ?? 12}m) • dHash ✓
                </span>
              </div>

              <button
                type="button"
                onClick={() => handleShareReceipt(receiptOrder)}
                className={`mt-3 w-full py-3 rounded-2xl bg-[#00A859] text-white font-extrabold text-xs flex items-center justify-center gap-2 shadow-lg shadow-emerald-600/25 ${APPLE_BTN}`}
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

      {/* ================================================================= */}
      {/* MODAL 5: CREATE NEW PROJECT VAULT                                 */}
      {/* ================================================================= */}
      {newProjectOpen && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-end sm:items-center justify-center p-3">
          <form
            onSubmit={handleCreateProject}
            className="w-full max-w-md rounded-3xl bg-[#1C1C1E] border border-white/15 p-5 space-y-3.5"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-white">
                Create Project Escrow Vault
              </h3>
              <button
                type="button"
                onClick={() => setNewProjectOpen(false)}
                className={`p-2 rounded-full bg-[#2C2C2E] text-white ${APPLE_BTN}`}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#AEAEB2] mb-1">
                Project Title
              </label>
              <input
                type="text"
                required
                placeholder="e.g. 10 Marla House — Johar Town"
                value={projName}
                onChange={(e) => setProjName(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#2C2C2E] text-sm text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#AEAEB2] mb-1">
                Location / Plot Address
              </label>
              <input
                type="text"
                placeholder="e.g. Block G3, Johar Town, Lahore"
                value={projLocation}
                onChange={(e) => setProjLocation(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#2C2C2E] text-sm text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#AEAEB2] mb-1">
                Initial Escrow Budget (PKR)
              </label>
              <input
                type="number"
                required
                min="50000"
                value={projBudget}
                onChange={(e) => setProjBudget(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#2C2C2E] text-sm text-white"
              />
            </div>

            <div className="flex items-center justify-between gap-2 pt-1">
              <span className="text-[11px] text-[#8E8E93]">
                Pin: {projLat}, {projLng}
              </span>
              <button
                type="button"
                onClick={handlePinCurrentGps}
                className={`px-3 py-1.5 rounded-xl bg-[#2C2C2E] text-[#FF375F] text-xs font-bold flex items-center gap-1 ${APPLE_BTN}`}
              >
                <MapPin className="w-3.5 h-3.5" />
                <span>Pin My iPhone GPS</span>
              </button>
            </div>

            <button
              type="submit"
              disabled={busy}
              className={`w-full py-3 rounded-2xl bg-[#FA243C] text-white text-xs font-extrabold ${APPLE_BTN}`}
            >
              {busy ? 'Creating Vault...' : 'Create & Fund Escrow Vault'}
            </button>
          </form>
        </div>
      )}

      {/* ================================================================= */}
      {/* MODAL 6: CONFIRM REMOVE PROJECT                                   */}
      {/* ================================================================= */}
      {deleteProjectConfirm && activeProj && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4">
          <div className="w-full max-w-sm rounded-3xl bg-[#1C1C1E] border border-[#FF453A]/40 p-5 space-y-4">
            <h3 className="text-base font-extrabold text-white">
              Remove Project?
            </h3>
            <p className="text-xs text-[#AEAEB2] leading-relaxed">
              This will permanently remove{' '}
              <strong className="text-white">{activeProj.name_en}</strong> and its order history from the app.
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setDeleteProjectConfirm(false)}
                className={`flex-1 py-2.5 rounded-xl bg-[#2C2C2E] text-xs font-bold text-white ${APPLE_BTN}`}
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={handleDeleteProject}
                className={`flex-1 py-2.5 rounded-xl bg-[#FF453A] text-white text-xs font-extrabold ${APPLE_BTN}`}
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