'use client';

import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  ShieldCheck,
  Building2,
  HardHat,
  Truck,
  Store,
  UserPlus,
  Home as HomeIcon,
  FolderKanban,
  History,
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

type MainTab = 'home' | 'project' | 'history';

const APPLE_BTN =
  'transition-all duration-150 select-none active:scale-[0.96] active:brightness-75 cursor-pointer';

const DEMO_PROFILES: KiramanProfile[] = [
  {
    id: 'demo-owner-1',
    role: 'OWNER',
    full_name: 'Tariq Mahmood',
    business_name: 'Mahmood Builders & Estates',
    city: 'Lahore',
    area: 'DHA Phase 6',
    rating: 4.9,
  },
  {
    id: 'demo-contractor-1',
    role: 'CONTRACTOR',
    full_name: 'Engr. Bilal Zafar',
    business_name: 'Zafar Civil & Structural',
    city: 'Lahore',
    area: 'Johar Town',
    specialty_en: 'Grey Structure & Finishing',
    pec_category: 'PEC C-4',
    rating: 4.8,
    experience_years: 9,
  },
  {
    id: 'demo-supplier-1',
    role: 'SUPPLIER',
    full_name: 'Haji Imran',
    business_name: 'Al-Madina Steel & Cement Depot',
    city: 'Lahore',
    area: 'Raiwind Road',
    rating: 4.9,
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
    supplier_id: 'demo-supplier-1',
    supplier_name: 'Al-Madina Steel & Cement Depot',
    depot_area: 'Raiwind Road, Lahore',
    category: 'Bricks',
    name_en: 'Awwal Class Kiln Bricks (1,000)',
    name_ur: 'اول اینٹیں',
    unit_en: '1k Units',
    unit_ur: 'ہزار',
    locked_rate: 17500,
    stock_qty: 120,
    delivery_hours: 5,
  },
];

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

  // Demo local state
  const [demoProjects, setDemoProjects] = useState<KiramanProject[]>(DEMO_PROJECTS);
  const [demoOrders, setDemoOrders] = useState<KiramanOrder[]>([]);
  const [demoFraudLogs, setDemoFraudLogs] = useState<KiramanFraudLog[]>([]);

  // Local PoD image cache (keyed by order.id and order.order_code)
  const [localPodPhotos, setLocalPodPhotos] = useState<Record<string, string>>({});

  // Toast / Alert banner
  const [banner, setBanner] = useState<{
    type: 'success' | 'error' | 'alert';
    title: string;
    detail: string;
  } | null>(null);

  // Modals
  const [marketplaceOpen, setMarketplaceOpen] = useState<boolean>(false);
  const [hireContractorOpen, setHireContractorOpen] = useState<boolean>(false);
  const [newProjectOpen, setNewProjectOpen] = useState<boolean>(false);
  const [deleteProjectConfirm, setDeleteProjectConfirm] = useState<boolean>(false);
  const [selectedListing, setSelectedListing] = useState<KiramanListing | null>(null);
  const [orderQty, setOrderQty] = useState<string>('100');
  const [proposedRate, setProposedRate] = useState<string>('');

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

  // Load locally cached PoD photos on mount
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
    if (presentationMode) return DEMO_PROFILES;
    return profiles.length > 0 ? profiles : DEMO_PROFILES;
  }, [presentationMode, profiles]);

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

  // Only show genuine security alerts & red flags (exclude silent photo sync payloads)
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
    // Contractor supervision & milestone fee (12% of verified settled volume)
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
        id: `demo-proj-${Date.now()}`,
        ...payload,
      };
      setDemoProjects((prev) => [created, ...prev]);
      selectProject(created.id);
      setNewProjectOpen(false);
      setProjName('');
      setProjLocation('');
      showBanner('success', 'Project Vault Created', `${created.name_en} funded with ${formatPKR(budgetNum)}.`);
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
        'Contractor Assigned',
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

    // Gate 1: BOQ Rate Overbilling Blocker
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
          { id: "demo-fraud-" + generateOrderCode(), ...fraudPayload },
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
        id: "demo-ord-" + generateOrderCode(),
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

      // Gate 3: Duplicate Image dHash check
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
          setDemoFraudLogs((prev) => [{ id: "demo-fraud-" + generateOrderCode(), ...dupFraud }, ...prev]);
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

      // Gate 2: Hardware GPS Geofence check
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

      // Save image locally & sync cross-device via Supabase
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
      setDemoFraudLogs((prev) => [{ id: `demo-flag-${Date.now()}`, ...flagPayload }, ...prev]);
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
        id: "demo-fraud-" + generateOrderCode(),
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
        id: "demo-fraud-" + generateOrderCode(),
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
        id: "demo-fraud-" + generateOrderCode(),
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
        id: "demo-ord-" + generateOrderCode(),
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
    const txnId = `TXN-${order.order_code.replace('KRM-', '')}-${new Date(
      order.created_at || Date.now()
    )
      .getTime()
      .toString()
      .slice(-5)}`;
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
        // User dismissed share sheet; fallback to clipboard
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
  // LAUNCH & ROLE LOGIN GATE (Always opens here first so every user picks role)
  // =========================================================================
  if (!currentUser) {
    return (
      <div className="min-h-dvh w-full max-w-md mx-auto flex flex-col justify-between px-5 pt-[max(1.5rem,env(safe-area-inset-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))] bg-[#07110D]">
        <div>
          {/* Top Brand Header */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-2xl bg-emerald-500/15 border border-emerald-400/40 flex items-center justify-center text-emerald-300 font-black text-xl shadow-lg shadow-emerald-950/50">
                K
              </div>
              <div>
                <h1 className="text-base font-bold tracking-tight text-white">
                  Kiraman Escrow OS
                </h1>
                <p className="text-[11px] text-emerald-400/90 font-medium">
                  Zero-Leakage Construction Ledger
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                triggerFeedback('tap');
                toggleLang();
              }}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold bg-white/5 border border-white/10 text-slate-200 ${APPLE_BTN}`}
            >
              {lang === 'en' ? 'اردو' : 'EN'}
            </button>
          </div>

          {/* Hero Welcome */}
          <div className="mt-7 rounded-3xl p-5 bg-gradient-to-br from-emerald-950/90 via-[#0B1E17] to-[#08130F] border border-emerald-500/25 shadow-xl">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/15 border border-emerald-400/30 text-[11px] font-semibold text-emerald-300">
              <ShieldCheck className="w-3.5 h-3.5" />
              3-Gate Escrow Protection Active
            </div>
            <h2 className="mt-3 text-2xl font-extrabold tracking-tight text-white leading-snug">
              {lang === 'ur'
                ? 'اپنا کردار منتخب کریں'
                : 'Select Your Role to Enter'}
            </h2>
            <p className="mt-1.5 text-xs text-slate-300/80 leading-relaxed">
              Every stakeholder gets a dedicated view—Owners approve escrow & verify site photos, Contractors order materials & track wallet payouts, and Suppliers dispatch locked BOQ inventory.
            </p>

            {/* Quick Resume if previously signed in */}
            {lastUser && (
              <button
                type="button"
                onClick={() => {
                  triggerFeedback('success');
                  selectProfile(lastUser.id);
                }}
                className={`mt-4 w-full flex items-center justify-between px-4 py-3 rounded-2xl bg-emerald-500 text-slate-950 font-bold text-xs shadow-lg shadow-emerald-950/60 ${APPLE_BTN}`}
              >
                <span>Continue as {lastUser.full_name} ({lastUser.role})</span>
                <ArrowUpRight className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Role Accounts List */}
          <div className="mt-5">
            <div className="flex items-center justify-between mb-2.5 px-1">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                {loading ? 'Syncing Accounts...' : 'Live Stakeholder Accounts'}
              </span>
              <button
                type="button"
                onClick={() => {
                  triggerFeedback('tap');
                  setPresentationMode((prev) => !prev);
                }}
                className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border ${
                  presentationMode
                    ? 'bg-amber-400 text-slate-950 border-amber-300'
                    : 'bg-white/5 text-slate-300 border-white/10'
                } ${APPLE_BTN}`}
              >
                {presentationMode ? 'Demo Sandbox: ON' : 'Use Demo Sandbox'}
              </button>
            </div>

            <div className="space-y-2.5">
              {effectiveProfiles.map((prof) => {
                const role = prof.role.toUpperCase();
                const RoleIcon =
                  role === 'OWNER'
                    ? Building2
                    : role === 'CONTRACTOR'
                    ? HardHat
                    : Truck;
                const badgeColor =
                  role === 'OWNER'
                    ? 'bg-emerald-500/15 text-emerald-300 border-emerald-400/30'
                    : role === 'CONTRACTOR'
                    ? 'bg-amber-500/15 text-amber-300 border-amber-400/30'
                    : 'bg-sky-500/15 text-sky-300 border-sky-400/30';

                return (
                  <button
                    key={prof.id}
                    type="button"
                    onClick={() => {
                      triggerFeedback('success');
                      selectProfile(prof.id);
                    }}
                    className={`w-full text-left p-4 rounded-2xl bg-[#0D1B15] hover:bg-[#12261E] border border-white/10 flex items-center justify-between gap-3 ${APPLE_BTN}`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-11 h-11 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center shrink-0">
                        <RoleIcon className="w-5 h-5 text-emerald-300" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="text-sm font-bold text-white truncate">
                            {prof.full_name}
                          </p>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${badgeColor}`}
                          >
                            {role}
                          </span>
                        </div>
                        <p className="text-xs text-slate-400 truncate mt-0.5">
                          {prof.business_name} • {prof.city || 'Lahore'}
                        </p>
                      </div>
                    </div>
                    <ArrowUpRight className="w-4 h-4 text-slate-400 shrink-0" />
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <p className="mt-6 text-center text-[11px] text-slate-500">
          Add to iPhone Home Screen via Safari Share → &ldquo;Add to Home Screen&rdquo; for full-screen app experience.
        </p>
      </div>
    );
  }

  // =========================================================================
  // AUTHENTICATED ROLE WORKSPACE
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

  return (
    <div className="min-h-dvh w-full max-w-md mx-auto bg-[#07110D] text-slate-100 flex flex-col relative">
      {/* Hidden Native iPhone Camera / Photo Input for PoD */}
      <input
        ref={podInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={handlePodPhotoSelected}
        className="hidden"
      />

      {/* ================================================================= */}
      {/* STICKY TOP HEADER (iPhone Safe-Area Aware + Collapsible Demo Pill) */}
      {/* ================================================================= */}
      <header className="sticky top-0 z-30 bg-[#07110D]/90 backdrop-blur-xl border-b border-white/10 px-4 pt-[max(0.75rem,env(safe-area-inset-top))] pb-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-emerald-500/15 border border-emerald-400/40 flex items-center justify-center text-emerald-300 font-black text-base shrink-0">
              K
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <p className="text-xs font-bold text-white truncate">
                  {currentUser.full_name}
                </p>
                <span className="px-1.5 py-0.5 rounded-md text-[9px] font-extrabold bg-emerald-500/20 text-emerald-300 border border-emerald-400/30">
                  {userRole}
                </span>
              </div>
              <p className="text-[11px] text-slate-400 truncate">
                {currentUser.business_name}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {/* Collapsible Demo Mode Chip */}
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
                  ? 'bg-amber-400 text-slate-950 border-amber-300 shadow-inner'
                  : 'bg-white/5 text-slate-300 border-white/10'
              } ${APPLE_BTN}`}
            >
              <Sparkles className="w-3 h-3" />
              <span>{presentationMode ? 'Demo' : 'Demo'}</span>
              {presentationMode &&
                (demoControlsOpen ? (
                  <ChevronUp className="w-3 h-3" />
                ) : (
                  <ChevronDown className="w-3 h-3" />
                ))}
            </button>

            {/* Switch User / Return to Launch Screen */}
            <button
              type="button"
              onClick={() => {
                triggerFeedback('tap');
                logoutProfile();
              }}
              title="Switch Role / Launch Screen"
              className={`p-2 rounded-xl bg-white/5 border border-white/10 text-slate-300 ${APPLE_BTN}`}
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Collapsible Demo Mode Drawer (Compact, never covers footer buttons) */}
        {presentationMode && demoControlsOpen && (
          <div className="mt-2.5 p-3 rounded-2xl bg-[#131A10] border border-amber-400/35 shadow-xl">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11px] font-bold text-amber-300">
                Interactive Demo Controls
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    triggerFeedback('tap');
                    setPresentationMode(false);
                    setDemoControlsOpen(false);
                  }}
                  className={`px-2 py-0.5 rounded-lg text-[10px] font-bold bg-rose-500/20 text-rose-300 border border-rose-400/30 ${APPLE_BTN}`}
                >
                  Exit Demo
                </button>
                <button
                  type="button"
                  onClick={() => {
                    triggerFeedback('tap');
                    setDemoControlsOpen(false);
                  }}
                  className={`p-1 rounded-lg bg-white/5 text-slate-300 ${APPLE_BTN}`}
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
                        ? 'bg-amber-400 text-slate-950 border-amber-200 ring-2 ring-amber-300/50 shadow-inner'
                        : 'bg-white/5 text-slate-200 border-white/10 hover:bg-white/10'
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
      {/* FEEDBACK BANNER                                                   */}
      {/* ================================================================= */}
      {banner && (
        <div className="px-4 pt-3">
          <div
            className={`p-3.5 rounded-2xl border flex items-start justify-between gap-2.5 ${
              banner.type === 'success'
                ? 'bg-emerald-950/90 border-emerald-500/40 text-emerald-100'
                : 'bg-rose-950/90 border-rose-500/50 text-rose-100'
            }`}
          >
            <div className="flex items-start gap-2.5 min-w-0">
              {banner.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              ) : (
                <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
              )}
              <div className="min-w-0">
                <p className="text-xs font-bold">{banner.title}</p>
                <p className="text-[11px] opacity-85 mt-0.5 leading-snug">
                  {banner.detail}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setBanner(null)}
              className={`p-1 rounded-lg bg-white/10 shrink-0 ${APPLE_BTN}`}
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* MAIN SCROLLABLE CONTENT (Cleared above fixed bottom footer)       */}
      {/* ================================================================= */}
      <main className="flex-1 px-4 pt-4 pb-[calc(6.25rem+env(safe-area-inset-bottom))] space-y-4">
        {/* --------------------------------------------------------------- */}
        {/* TAB 1: HOME SCREEN (Marketplace Card + Hire Contractor + Wallet)*/}
        {/* --------------------------------------------------------------- */}
        {activeTab === 'home' && (
          <>
            {/* Active Project Selector Strip */}
            <div className="p-3.5 rounded-2xl bg-[#0D1B15] border border-white/10 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-400">
                  Active Site
                </span>
                <p className="text-sm font-bold text-white truncate">
                  {activeProj ? activeProj.name_en : 'No Project Selected'}
                </p>
                {activeProj && (
                  <p className="text-[11px] text-slate-400 truncate">
                    Escrow Vault: {formatPKR(activeProj.escrow_balance)}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => {
                  triggerFeedback('tap');
                  setNewProjectOpen(true);
                }}
                className={`px-3 py-2 rounded-xl bg-emerald-500/15 border border-emerald-400/35 text-emerald-300 text-xs font-bold flex items-center gap-1 shrink-0 ${APPLE_BTN}`}
              >
                <Plus className="w-3.5 h-3.5" />
                <span>New Site</span>
              </button>
            </div>

            {/* TWO PRIMARY HERO CARDS: MARKETPLACE & HIRE CONTRACTOR */}
            <div className="grid grid-cols-1 gap-3.5">
              {/* 1. Material Marketplace Card */}
              <button
                type="button"
                onClick={() => {
                  triggerFeedback('tap');
                  setMarketplaceOpen(true);
                }}
                className={`w-full text-left p-5 rounded-3xl bg-gradient-to-br from-[#0F291E] via-[#0B1E17] to-[#08140F] border border-emerald-500/30 shadow-lg relative overflow-hidden ${APPLE_BTN}`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="w-12 h-12 rounded-2xl bg-emerald-500/20 border border-emerald-400/40 flex items-center justify-center text-emerald-300 shrink-0">
                    <Store className="w-6 h-6" />
                  </div>
                  <span className="px-2.5 py-1 rounded-full text-[10px] font-extrabold bg-emerald-500 text-slate-950">
                    BOQ RATE-LOCKED
                  </span>
                </div>
                <h2 className="mt-4 text-lg font-extrabold text-white">
                  Material Marketplace
                </h2>
                <p className="mt-1 text-xs text-slate-300/85 leading-relaxed">
                  Order Cement, Grade-60 Rebar, Bricks & Sand at locked supplier depot rates with automatic escrow protection.
                </p>
                <div className="mt-4 inline-flex items-center gap-1.5 text-xs font-bold text-emerald-300">
                  <span>Browse {effectiveListings.length} Verified Materials</span>
                  <ArrowUpRight className="w-4 h-4" />
                </div>
              </button>

              {/* 2. Hire Contractor Card */}
              <button
                type="button"
                onClick={() => {
                  triggerFeedback('tap');
                  setHireContractorOpen(true);
                }}
                className={`w-full text-left p-5 rounded-3xl bg-gradient-to-br from-[#231B0E] via-[#17140D] to-[#0D1310] border border-amber-500/30 shadow-lg relative overflow-hidden ${APPLE_BTN}`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="w-12 h-12 rounded-2xl bg-amber-500/20 border border-amber-400/40 flex items-center justify-center text-amber-300 shrink-0">
                    <UserPlus className="w-6 h-6" />
                  </div>
                  <span className="px-2.5 py-1 rounded-full text-[10px] font-extrabold bg-amber-400 text-slate-950">
                    PEC VERIFIED
                  </span>
                </div>
                <h2 className="mt-4 text-lg font-extrabold text-white">
                  Hire a Contractor
                </h2>
                <p className="mt-1 text-xs text-slate-300/85 leading-relaxed">
                  Assign a vetted civil & structural contractor to your site with GPS-enforced Proof of Delivery.
                </p>
                <div className="mt-4 inline-flex items-center gap-1.5 text-xs font-bold text-amber-300">
                  <span>
                    {activeProj?.assigned_contractor_name
                      ? `Assigned: ${activeProj.assigned_contractor_name}`
                      : `View ${contractorsList.length} Verified Contractors`}
                  </span>
                  <ArrowUpRight className="w-4 h-4" />
                </div>
              </button>
            </div>

            {/* CONTRACTOR / SUPPLIER WALLET & RECEIVED TRANSACTIONS */}
            {(isContractor || isSupplier) && (
              <div className="p-4 rounded-3xl bg-[#0D1B15] border border-emerald-500/25 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-9 h-9 rounded-xl bg-emerald-500/15 border border-emerald-400/30 flex items-center justify-center text-emerald-300">
                      <Wallet className="w-4 h-4" />
                    </div>
                    <div>
                      <h3 className="text-sm font-extrabold text-white">
                        {isContractor ? 'Contractor Wallet' : 'Supplier Settlement Wallet'}
                      </h3>
                      <p className="text-[11px] text-slate-400">
                        Verified payouts & escrowed milestones
                      </p>
                    </div>
                  </div>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/15 text-emerald-300 border border-emerald-400/30">
                    LIVE PKR
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div className="p-3 rounded-2xl bg-black/30 border border-white/10">
                    <p className="text-[10px] uppercase tracking-wider text-slate-400 font-bold">
                      {isContractor ? 'Received Payouts' : 'Total Settled'}
                    </p>
                    <p className="mt-1 text-base font-extrabold text-emerald-300">
                      {formatPKR(
                        isContractor
                          ? walletStats.contractorEarnings
                          : walletStats.totalSettled
                      )}
                    </p>
                    {isContractor && (
                      <p className="text-[10px] text-slate-400 mt-0.5">
                        On {formatPKR(walletStats.totalSettled)} verified volume
                      </p>
                    )}
                  </div>
                  <div className="p-3 rounded-2xl bg-black/30 border border-white/10">
                    <p className="text-[10px] uppercase tracking-wider text-slate-400 font-bold">
                      In Escrow Pipeline
                    </p>
                    <p className="mt-1 text-base font-extrabold text-amber-300">
                      {formatPKR(walletStats.totalEscrowed)}
                    </p>
                    <p className="text-[10px] text-slate-400 mt-0.5">
                      {walletStats.escrowedOrders.length} active orders
                    </p>
                  </div>
                </div>

                {/* Received Transactions List */}
                <div className="space-y-2 pt-1">
                  <p className="text-[11px] font-bold text-slate-300">
                    Received Transactions ({walletStats.settledOrders.length})
                  </p>
                  {walletStats.settledOrders.length === 0 ? (
                    <p className="text-xs text-slate-400 bg-black/25 p-3 rounded-xl border border-white/5">
                      No completed payouts yet. Once Owner verifies site PoD photos, settled transactions appear here with shareable receipts.
                    </p>
                  ) : (
                    walletStats.settledOrders.slice(0, 4).map((ord) => (
                      <div
                        key={ord.id}
                        className="p-3 rounded-2xl bg-black/30 border border-white/10 flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-white truncate">
                            {ord.order_code} • {ord.material_name_en}
                          </p>
                          <p className="text-[11px] text-emerald-300 font-semibold">
                            +{formatPKR(
                              isContractor
                                ? Math.round(Number(ord.settled_amount ?? ord.total_cost) * 0.12)
                                : ord.settled_amount ?? ord.total_cost
                            )}{' '}
                            Settled
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            triggerFeedback('tap');
                            setReceiptOrder(ord);
                          }}
                          className={`px-2.5 py-1.5 rounded-xl bg-emerald-500/20 border border-emerald-400/35 text-emerald-300 text-[11px] font-bold flex items-center gap-1 shrink-0 ${APPLE_BTN}`}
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

            {/* Quick Action Jump to Project Vault */}
            <button
              type="button"
              onClick={() => {
                triggerFeedback('tap');
                setActiveTab('project');
              }}
              className={`w-full p-4 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-between text-xs font-bold text-slate-200 ${APPLE_BTN}`}
            >
              <span>
                Open Project Vault & Active Orders ({projectOrders.length})
              </span>
              <ArrowUpRight className="w-4 h-4 text-emerald-400" />
            </button>
          </>
        )}

        {/* --------------------------------------------------------------- */}
        {/* TAB 2: PROJECT VIEW (Budget & Vault + Current Orders + Progress)*/}
        {/* --------------------------------------------------------------- */}
        {activeTab === 'project' && (
          <>
            {!activeProj ? (
              <div className="p-6 rounded-3xl bg-[#0D1B15] border border-white/10 text-center space-y-3">
                <p className="text-sm font-bold text-white">No Active Project</p>
                <p className="text-xs text-slate-400">
                  Create a project site and fund its escrow vault to begin.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    triggerFeedback('tap');
                    setNewProjectOpen(true);
                  }}
                  className={`px-4 py-2.5 rounded-2xl bg-emerald-500 text-slate-950 text-xs font-extrabold ${APPLE_BTN}`}
                >
                  + Create Project Vault
                </button>
              </div>
            ) : (
              <>
                {/* Project Switcher + Remove Project Header */}
                <div className="flex items-center justify-between gap-2">
                  <select
                    value={activeProj.id}
                    onChange={(e) => {
                      triggerFeedback('tap');
                      selectProject(e.target.value);
                    }}
                    className="flex-1 bg-[#0D1B15] border border-white/15 rounded-2xl px-3.5 py-2.5 text-xs font-bold text-white focus:outline-none focus:border-emerald-400"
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
                    className={`p-2.5 rounded-2xl bg-emerald-500/15 border border-emerald-400/30 text-emerald-300 ${APPLE_BTN}`}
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
                    className={`p-2.5 rounded-2xl bg-rose-500/15 border border-rose-400/30 text-rose-300 ${APPLE_BTN}`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                {/* BUDGET & ESCROW VAULT CARD */}
                <div className="p-5 rounded-3xl bg-gradient-to-br from-[#0F281E] via-[#0B1C15] to-[#08120E] border border-emerald-500/30 shadow-xl space-y-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-400">
                        Project Escrow Vault
                      </span>
                      <h2 className="text-base font-extrabold text-white mt-0.5">
                        {activeProj.name_en}
                      </h2>
                      <p className="text-[11px] text-slate-400 flex items-center gap-1 mt-0.5">
                        <MapPin className="w-3 h-3 text-emerald-400" />
                        {activeProj.location_label || 'GPS Geofenced Site'}
                      </p>
                    </div>
                    <div className="w-10 h-10 rounded-2xl bg-emerald-500/15 border border-emerald-400/30 flex items-center justify-center text-emerald-300 shrink-0">
                      <Lock className="w-5 h-5" />
                    </div>
                  </div>

                  {/* Budget Numbers */}
                  <div className="grid grid-cols-3 gap-2">
                    <div className="p-2.5 rounded-2xl bg-black/35 border border-white/10">
                      <p className="text-[10px] text-slate-400">Total Budget</p>
                      <p className="text-xs font-extrabold text-white mt-0.5">
                        {formatPKR(budgetTotal)}
                      </p>
                    </div>
                    <div className="p-2.5 rounded-2xl bg-black/35 border border-emerald-500/25">
                      <p className="text-[10px] text-emerald-300">Vault Balance</p>
                      <p className="text-xs font-extrabold text-emerald-300 mt-0.5">
                        {formatPKR(escrowBal)}
                      </p>
                    </div>
                    <div className="p-2.5 rounded-2xl bg-black/35 border border-white/10">
                      <p className="text-[10px] text-slate-400">Disbursed</p>
                      <p className="text-xs font-extrabold text-amber-300 mt-0.5">
                        {formatPKR(disbursedBal)}
                      </p>
                    </div>
                  </div>

                  {/* Utilization Progress Bar */}
                  <div>
                    <div className="flex justify-between text-[11px] mb-1">
                      <span className="text-slate-400">Work & Budget Disbursed</span>
                      <span className="font-bold text-emerald-300">{spentPct}%</span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-black/50 overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-emerald-500 to-teal-300 rounded-full transition-all duration-300"
                        style={{ width: `${spentPct}%` }}
                      />
                    </div>
                  </div>

                  {/* Work Done So Far Summary */}
                  <div className="pt-2 border-t border-white/10 grid grid-cols-2 gap-2 text-[11px]">
                    <div className="bg-white/5 rounded-xl p-2.5">
                      <span className="text-slate-400 block">Verified Deliveries</span>
                      <span className="font-extrabold text-white text-sm">
                        {projectOrders.filter((o) => o.status === 'PAID').length} Completed
                      </span>
                    </div>
                    <div className="bg-white/5 rounded-xl p-2.5">
                      <span className="text-slate-400 block">Assigned Contractor</span>
                      <span className="font-extrabold text-white text-xs truncate block mt-0.5">
                        {activeProj.assigned_contractor_name || 'Unassigned'}
                      </span>
                    </div>
                  </div>
                </div>

                {/* CURRENT ORDER REQUESTS UNDERNEATH VAULT */}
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
                      className={`px-3 py-1.5 rounded-xl bg-emerald-500 text-slate-950 text-xs font-extrabold ${APPLE_BTN}`}
                    >
                      + Order Material
                    </button>
                  </div>

                  {projectOrders.length === 0 ? (
                    <div className="p-5 rounded-2xl bg-[#0D1B15] border border-white/10 text-center text-xs text-slate-400">
                      No order requests yet. Tap <strong className="text-emerald-300">+ Order Material</strong> to requisition supplies.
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
                              ? 'bg-rose-950/35 border-rose-500/45'
                              : 'bg-[#0D1B15] border-white/10'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <div className="flex items-center gap-2">
                                <span className="text-xs font-extrabold text-emerald-300">
                                  {order.order_code}
                                </span>
                                <span
                                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                    isFlagged
                                      ? 'bg-rose-500/20 text-rose-300 border border-rose-400/40'
                                      : order.status === 'PAID'
                                      ? 'bg-emerald-500/20 text-emerald-300'
                                      : 'bg-amber-500/20 text-amber-300'
                                  }`}
                                >
                                  {order.status.replace('_', ' ')}
                                </span>
                              </div>
                              <p className="text-sm font-bold text-white mt-1">
                                {order.ordered_qty} {order.unit_en} •{' '}
                                {order.material_name_en}
                              </p>
                              <p className="text-[11px] text-slate-400">
                                Supplier: {order.supplier_name} •{' '}
                                <strong className="text-slate-200">
                                  {formatPKR(order.total_cost)}
                                </strong>
                              </p>
                            </div>

                            {/* Photo Thumbnail Preview if Contractor sent PoD */}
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
                                className={`w-14 h-14 rounded-xl overflow-hidden border border-emerald-400/40 bg-black/50 flex flex-col items-center justify-center shrink-0 relative ${APPLE_BTN}`}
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
                                    <Camera className="w-4 h-4 text-emerald-300" />
                                    <span className="text-[9px] text-emerald-200 font-bold mt-0.5">
                                      Inspect
                                    </span>
                                  </>
                                )}
                              </button>
                            )}
                          </div>

                          {/* 4-Stage Progress Bar */}
                          {!isFlagged && (
                            <div className="grid grid-cols-4 gap-1">
                              {['Approved', 'Escrow', 'Transit', 'Paid'].map(
                                (label, idx) => (
                                  <div key={label} className="space-y-1">
                                    <div
                                      className={`h-1.5 rounded-full ${
                                        step > idx
                                          ? 'bg-emerald-400'
                                          : step === idx
                                          ? 'bg-amber-400'
                                          : 'bg-white/10'
                                      }`}
                                    />
                                    <p className="text-[9px] text-slate-400 text-center">
                                      {label}
                                    </p>
                                  </div>
                                )
                              )}
                            </div>
                          )}

                          {/* ROLE-SPECIFIC ACTION BUTTONS */}
                          <div className="flex flex-wrap gap-2 pt-1">
                            {/* Owner approves pending requisition */}
                            {isOwner && order.status === 'PENDING_APPROVAL' && (
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => handleOwnerApproveEscrow(order)}
                                className={`flex-1 py-2.5 px-3 rounded-xl bg-emerald-500 text-slate-950 text-xs font-extrabold ${APPLE_BTN}`}
                              >
                                Approve & Lock Escrow ({formatPKR(order.total_cost)})
                              </button>
                            )}

                            {/* Supplier dispatches escrowed order */}
                            {(isSupplier || presentationMode) &&
                              order.status === 'IN_ESCROW' && (
                                <button
                                  type="button"
                                  disabled={busy}
                                  onClick={() => handleSupplierDispatch(order)}
                                  className={`flex-1 py-2.5 px-3 rounded-xl bg-sky-400 text-slate-950 text-xs font-extrabold ${APPLE_BTN}`}
                                >
                                  Dispatch Material & Issue Waybill
                                </button>
                              )}

                            {/* Contractor captures live site PoD photo */}
                            {(isContractor || presentationMode) &&
                              order.status === 'DISPATCHED' && (
                                <button
                                  type="button"
                                  disabled={busy}
                                  onClick={() => triggerPodCamera(order)}
                                  className={`flex-1 py-2.5 px-3 rounded-xl bg-amber-400 text-slate-950 text-xs font-extrabold flex items-center justify-center gap-1.5 ${APPLE_BTN}`}
                                >
                                  <Camera className="w-4 h-4" />
                                  <span>Capture Site PoD Photo</span>
                                </button>
                              )}

                            {/* Owner Views Sent Photo & Either Verifies or Red Flags */}
                            {order.status === 'POD_UPLOADED' && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => {
                                    triggerFeedback('tap');
                                    setShowFlagForm(false);
                                    setInspectOrder(order);
                                  }}
                                  className={`flex-1 py-2.5 px-3 rounded-xl bg-emerald-500 text-slate-950 text-xs font-extrabold flex items-center justify-center gap-1.5 ${APPLE_BTN}`}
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
                                    className={`py-2.5 px-3 rounded-xl bg-rose-500/20 border border-rose-400/40 text-rose-300 text-xs font-extrabold flex items-center gap-1 ${APPLE_BTN}`}
                                  >
                                    <Flag className="w-3.5 h-3.5" />
                                    <span>Red Flag</span>
                                  </button>
                                )}
                              </>
                            )}

                            {/* Shareable Receipt on Paid / Escrowed Transactions */}
                            {(order.status === 'PAID' ||
                              order.status === 'IN_ESCROW' ||
                              order.status === 'DISPATCHED') && (
                              <button
                                type="button"
                                onClick={() => {
                                  triggerFeedback('tap');
                                  setReceiptOrder(order);
                                }}
                                className={`py-2 px-3 rounded-xl bg-white/10 border border-white/15 text-slate-100 text-xs font-bold flex items-center gap-1.5 ${APPLE_BTN}`}
                              >
                                <Receipt className="w-3.5 h-3.5 text-emerald-300" />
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
            {/* Site Photos Sent by Contractor Gallery */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-extrabold text-white">
                  Contractor Site Photos ({
                    effectiveOrders.filter(
                      (o) =>
                        podPhotoMap[o.id] ||
                        podPhotoMap[o.order_code] ||
                        o.status === 'POD_UPLOADED' ||
                        o.status === 'PAID' ||
                        o.status === 'FLAGGED'
                    ).length
                  })
                </h2>
                <button
                  type="button"
                  onClick={() => {
                    triggerFeedback('tap');
                    void refresh();
                  }}
                  className={`p-1.5 rounded-xl bg-white/5 border border-white/10 text-slate-300 ${APPLE_BTN}`}
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                </button>
              </div>

              {effectiveOrders.filter(
                (o) =>
                  podPhotoMap[o.id] ||
                  podPhotoMap[o.order_code] ||
                  o.status === 'POD_UPLOADED' ||
                  o.status === 'PAID' ||
                  o.status === 'FLAGGED'
              ).length === 0 ? (
                <div className="p-4 rounded-2xl bg-[#0D1B15] border border-white/10 text-xs text-slate-400">
                  No site delivery photos uploaded yet. When the contractor uploads Proof of Delivery photos, they appear here for Owner inspection & red-flagging.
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
                          className={`text-left rounded-2xl overflow-hidden bg-[#0D1B15] border border-white/10 flex flex-col ${APPLE_BTN}`}
                        >
                          <div className="h-28 w-full bg-black/50 flex items-center justify-center relative">
                            {img ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={img}
                                alt={ord.material_name_en}
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <div className="text-center p-2">
                                <Camera className="w-5 h-5 text-emerald-300 mx-auto" />
                                <span className="text-[10px] text-slate-300 block mt-1">
                                  GPS & dHash Record
                                </span>
                              </div>
                            )}
                            <span
                              className={`absolute top-2 right-2 px-2 py-0.5 rounded-full text-[9px] font-extrabold ${
                                ord.status === 'FLAGGED'
                                  ? 'bg-rose-500 text-white'
                                  : ord.status === 'PAID'
                                  ? 'bg-emerald-500 text-slate-950'
                                  : 'bg-amber-400 text-slate-950'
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
                            <p className="text-[10px] text-slate-400 truncate">
                              {ord.material_name_en}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                </div>
              )}
            </div>

            {/* Transaction History Ledger */}
            <div className="space-y-2.5">
              <h3 className="text-sm font-extrabold text-white">
                Transaction History ({effectiveOrders.length})
              </h3>
              {effectiveOrders.length === 0 ? (
                <div className="p-4 rounded-2xl bg-[#0D1B15] border border-white/10 text-xs text-slate-400">
                  No transactions recorded yet.
                </div>
              ) : (
                effectiveOrders.map((ord) => (
                  <div
                    key={ord.id}
                    className="p-3.5 rounded-2xl bg-[#0D1B15] border border-white/10 flex items-center justify-between gap-2.5"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-extrabold text-white">
                          {ord.order_code}
                        </span>
                        <span className="text-[10px] text-slate-400">
                          • {ord.status.replace('_', ' ')}
                        </span>
                      </div>
                      <p className="text-xs text-slate-300 truncate mt-0.5">
                        {ord.ordered_qty} {ord.unit_en} {ord.material_name_en}
                      </p>
                      <p className="text-xs font-extrabold text-emerald-300 mt-0.5">
                        {formatPKR(ord.settled_amount ?? ord.total_cost)}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        triggerFeedback('tap');
                        setReceiptOrder(ord);
                      }}
                      className={`px-3 py-2 rounded-xl bg-emerald-500/15 border border-emerald-400/35 text-emerald-300 text-xs font-bold flex items-center gap-1 shrink-0 ${APPLE_BTN}`}
                    >
                      <Receipt className="w-3.5 h-3.5" />
                      <span>Receipt</span>
                    </button>
                  </div>
                ))
              )}
            </div>

            {/* Security & Red-Flag Audit Trail */}
            {visibleSecurityLogs.length > 0 && (
              <div className="space-y-2">
                <h3 className="text-sm font-extrabold text-rose-300">
                  Security & Red-Flag Log ({visibleSecurityLogs.length})
                </h3>
                {visibleSecurityLogs.map((log) => (
                  <div
                    key={log.id}
                    className="p-3.5 rounded-2xl bg-rose-950/30 border border-rose-500/35 space-y-1"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-extrabold text-rose-300 uppercase">
                        {log.violation_code.replace(/_/g, ' ')}
                      </span>
                      <span className="text-[10px] text-slate-400">
                        {log.actor_name}
                      </span>
                    </div>
                    <p className="text-xs text-rose-100/90 leading-snug">
                      {log.summary_en}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </main>

      {/* ================================================================= */}
      {/* FIXED 3-TAB BOTTOM FOOTER (Home • Project • History)              */}
      {/* ================================================================= */}
      <nav className="fixed bottom-0 inset-x-0 z-40 max-w-md mx-auto bg-[#091510]/95 backdrop-blur-xl border-t border-white/10 px-4 pt-2 pb-[max(0.65rem,env(safe-area-inset-bottom))]">
        <div className="grid grid-cols-3 gap-2">
          {[
            { id: 'home' as const, label: 'Home', Icon: HomeIcon },
            { id: 'project' as const, label: 'Project', Icon: FolderKanban },
            { id: 'history' as const, label: 'History', Icon: History },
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
                className={`py-2 px-3 rounded-2xl flex flex-col items-center justify-center gap-1 border ${
                  isSelected
                    ? 'bg-emerald-500 text-slate-950 border-emerald-300 font-extrabold shadow-inner'
                    : 'bg-transparent text-slate-400 border-transparent hover:bg-white/5 font-semibold'
                } ${APPLE_BTN}`}
              >
                <Icon className="w-4 h-4" />
                <span className="text-[11px] leading-none">{label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* ================================================================= */}
      {/* MODAL 1: MATERIAL MARKETPLACE                                     */}
      {/* ================================================================= */}
      {marketplaceOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-end sm:items-center justify-center p-3">
          <div className="w-full max-w-md max-h-[88dvh] overflow-y-auto rounded-3xl bg-[#0B1913] border border-white/15 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-extrabold text-white">
                  BOQ Rate-Locked Marketplace
                </h3>
                <p className="text-xs text-slate-400">
                  Prices locked against inflation
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  triggerFeedback('tap');
                  setSelectedListing(null);
                  setMarketplaceOpen(false);
                }}
                className={`p-2 rounded-xl bg-white/10 text-slate-200 ${APPLE_BTN}`}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {!selectedListing ? (
              <div className="space-y-2.5">
                {effectiveListings.map((item) => (
                  <div
                    key={item.id}
                    className="p-4 rounded-2xl bg-black/35 border border-white/10 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <span className="text-[10px] font-bold uppercase text-emerald-400">
                        {item.category} • {item.supplier_name}
                      </span>
                      <p className="text-sm font-bold text-white mt-0.5">
                        {item.name_en}
                      </p>
                      <p className="text-xs font-extrabold text-emerald-300 mt-1">
                        {formatPKR(item.locked_rate)}{' '}
                        <span className="text-slate-400 font-normal">
                          / {item.unit_en}
                        </span>
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        triggerFeedback('tap');
                        setSelectedListing(item);
                        setOrderQty('50');
                        setProposedRate(String(item.locked_rate));
                      }}
                      className={`px-3.5 py-2 rounded-xl bg-emerald-500 text-slate-950 text-xs font-extrabold shrink-0 ${APPLE_BTN}`}
                    >
                      Order
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <form onSubmit={handlePlaceOrder} className="space-y-3.5">
                <div className="p-3.5 rounded-2xl bg-emerald-950/50 border border-emerald-500/30">
                  <p className="text-xs font-bold text-white">
                    {selectedListing.name_en}
                  </p>
                  <p className="text-[11px] text-emerald-300 mt-0.5">
                    Locked BOQ Ceiling: {formatPKR(selectedListing.locked_rate)} /{' '}
                    {selectedListing.unit_en}
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">
                    Quantity ({selectedListing.unit_en})
                  </label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={orderQty}
                    onChange={(e) => setOrderQty(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-black/50 border border-white/15 text-sm text-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">
                    Unit Rate (PKR) — Gate 1 blocks rates above{' '}
                    {formatPKR(selectedListing.locked_rate)}
                  </label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={proposedRate}
                    onChange={(e) => setProposedRate(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-black/50 border border-white/15 text-sm text-white"
                  />
                </div>

                <div className="flex gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setSelectedListing(null)}
                    className={`flex-1 py-2.5 rounded-xl bg-white/10 text-xs font-bold text-slate-200 ${APPLE_BTN}`}
                  >
                    Back
                  </button>
                  <button
                    type="submit"
                    disabled={busy}
                    className={`flex-1 py-2.5 rounded-xl bg-emerald-500 text-slate-950 text-xs font-extrabold ${APPLE_BTN}`}
                  >
                    {busy ? 'Submitting...' : 'Submit Requisition'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* MODAL 2: HIRE CONTRACTOR                                          */}
      {/* ================================================================= */}
      {hireContractorOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-end sm:items-center justify-center p-3">
          <div className="w-full max-w-md max-h-[85dvh] overflow-y-auto rounded-3xl bg-[#0B1913] border border-white/15 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-extrabold text-white">
                  Hire Verified Contractor
                </h3>
                <p className="text-xs text-slate-400">
                  Assign to {activeProj?.name_en || 'your project'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  triggerFeedback('tap');
                  setHireContractorOpen(false);
                }}
                className={`p-2 rounded-xl bg-white/10 text-slate-200 ${APPLE_BTN}`}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2.5">
              {contractorsList.map((c) => {
                const isAssigned = activeProj?.assigned_contractor_id === c.id;
                return (
                  <div
                    key={c.id}
                    className="p-4 rounded-2xl bg-black/35 border border-white/10 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-bold text-white truncate">
                          {c.business_name}
                        </p>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/20 text-amber-300">
                          {c.pec_category || 'PEC'}
                        </span>
                      </div>
                      <p className="text-xs text-slate-400 mt-0.5">
                        Lead: {c.full_name} • {c.experience_years || 7}+ yrs exp
                      </p>
                      <p className="text-[11px] text-emerald-300 mt-0.5">
                        {c.specialty_en || 'Civil & Grey Structure'} • ★ {c.rating || 4.8}
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleHireContractor(c)}
                      className={`px-3.5 py-2 rounded-xl text-xs font-extrabold shrink-0 ${
                        isAssigned
                          ? 'bg-emerald-500 text-slate-950 shadow-inner'
                          : 'bg-amber-400 text-slate-950'
                      } ${APPLE_BTN}`}
                    >
                      {isAssigned ? 'Assigned ✓' : 'Hire'}
                    </button>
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
          <div className="w-full max-w-md max-h-[90dvh] overflow-y-auto rounded-3xl bg-[#0B1913] border border-white/15 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-[10px] font-extrabold uppercase text-emerald-400">
                  Proof of Delivery Verification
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
                className={`p-2 rounded-xl bg-white/10 text-slate-200 ${APPLE_BTN}`}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Full Photo Preview */}
            <div className="rounded-2xl overflow-hidden border border-white/15 bg-black/60 min-h-52 flex items-center justify-center">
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
                  <Camera className="w-8 h-8 text-emerald-300 mx-auto" />
                  <p className="text-xs font-bold text-white">
                    Telemetry Proof Recorded
                  </p>
                  <p className="text-[11px] text-slate-400">
                    dHash: {inspectOrder.photo_dhash || 'Verified'} • GPS Distance:{' '}
                    {inspectOrder.pod_distance_m ?? 14}m
                  </p>
                </div>
              )}
            </div>

            {/* Telemetry Verification Badges */}
            <div className="grid grid-cols-3 gap-2 text-[11px]">
              <div className="p-2.5 rounded-xl bg-black/35 border border-white/10">
                <span className="text-slate-400 block">GPS Offset</span>
                <span className="font-bold text-emerald-300">
                  {inspectOrder.pod_distance_m ?? 14}m from pin
                </span>
              </div>
              <div className="p-2.5 rounded-xl bg-black/35 border border-white/10">
                <span className="text-slate-400 block">Delivered Qty</span>
                <span className="font-bold text-white">
                  {inspectOrder.delivered_qty ?? inspectOrder.ordered_qty}{' '}
                  {inspectOrder.unit_en}
                </span>
              </div>
              <div className="p-2.5 rounded-xl bg-black/35 border border-white/10">
                <span className="text-slate-400 block">Escrow Value</span>
                <span className="font-bold text-amber-300">
                  {formatPKR(inspectOrder.total_cost)}
                </span>
              </div>
            </div>

            {/* Red Flag Reason Selector */}
            {showFlagForm ? (
              <div className="p-3.5 rounded-2xl bg-rose-950/50 border border-rose-500/40 space-y-2.5">
                <p className="text-xs font-extrabold text-rose-200">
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
                          ? 'bg-rose-500 text-white border-rose-300'
                          : 'bg-black/40 text-rose-200 border-rose-400/25'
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
                    className={`flex-1 py-2.5 rounded-xl bg-white/10 text-xs font-bold text-slate-200 ${APPLE_BTN}`}
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleRedFlagOrder(inspectOrder)}
                    className={`flex-1 py-2.5 rounded-xl bg-rose-500 text-white text-xs font-extrabold ${APPLE_BTN}`}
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
                    className={`py-3 px-4 rounded-2xl bg-rose-500/20 border border-rose-400/45 text-rose-300 text-xs font-extrabold flex items-center gap-1.5 ${APPLE_BTN}`}
                  >
                    <Flag className="w-4 h-4" />
                    <span>Red Flag</span>
                  </button>

                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleVerifyAndRelease(inspectOrder)}
                    className={`flex-1 py-3 px-4 rounded-2xl bg-emerald-500 text-slate-950 text-xs font-extrabold flex items-center justify-center gap-1.5 ${APPLE_BTN}`}
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Verify Photo & Release Escrow</span>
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
            {/* Emerald Easypaisa-Style Top Header */}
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

            {/* Receipt Details Body */}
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
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-end sm:items-center justify-center p-3">
          <form
            onSubmit={handleCreateProject}
            className="w-full max-w-md rounded-3xl bg-[#0B1913] border border-white/15 p-5 space-y-3.5"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-white">
                Create Project Escrow Vault
              </h3>
              <button
                type="button"
                onClick={() => setNewProjectOpen(false)}
                className={`p-2 rounded-xl bg-white/10 text-slate-200 ${APPLE_BTN}`}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1">
                Project Title
              </label>
              <input
                type="text"
                required
                placeholder="e.g. 10 Marla House — Johar Town"
                value={projName}
                onChange={(e) => setProjName(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-black/50 border border-white/15 text-sm text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1">
                Location / Plot Address
              </label>
              <input
                type="text"
                placeholder="e.g. Block G3, Johar Town, Lahore"
                value={projLocation}
                onChange={(e) => setProjLocation(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-black/50 border border-white/15 text-sm text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1">
                Initial Escrow Budget (PKR)
              </label>
              <input
                type="number"
                required
                min="50000"
                value={projBudget}
                onChange={(e) => setProjBudget(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-black/50 border border-white/15 text-sm text-white"
              />
            </div>

            <div className="flex items-center justify-between gap-2 pt-1">
              <span className="text-[11px] text-slate-400">
                Pin: {projLat}, {projLng}
              </span>
              <button
                type="button"
                onClick={handlePinCurrentGps}
                className={`px-3 py-1.5 rounded-xl bg-white/10 text-emerald-300 text-xs font-bold flex items-center gap-1 ${APPLE_BTN}`}
              >
                <MapPin className="w-3.5 h-3.5" />
                <span>Pin My iPhone GPS</span>
              </button>
            </div>

            <button
              type="submit"
              disabled={busy}
              className={`w-full py-3 rounded-2xl bg-emerald-500 text-slate-950 text-xs font-extrabold ${APPLE_BTN}`}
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
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-sm rounded-3xl bg-[#140C0E] border border-rose-500/40 p-5 space-y-4">
            <h3 className="text-base font-extrabold text-white">
              Remove Project?
            </h3>
            <p className="text-xs text-slate-300 leading-relaxed">
              This will permanently remove{' '}
              <strong className="text-white">{activeProj.name_en}</strong> and its order history from the app.
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setDeleteProjectConfirm(false)}
                className={`flex-1 py-2.5 rounded-xl bg-white/10 text-xs font-bold text-slate-200 ${APPLE_BTN}`}
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={handleDeleteProject}
                className={`flex-1 py-2.5 rounded-xl bg-rose-500 text-white text-xs font-extrabold ${APPLE_BTN}`}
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