'use client';

import { useEffect, useState, useCallback } from 'react';
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseKey =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

export const supabase = createClient(supabaseUrl, supabaseKey);

export type Lang = 'en' | 'ur';
export type UserRole = 'OWNER' | 'CONTRACTOR' | 'SUPPLIER';
export type ProjectSector = 'INFRASTRUCTURE' | 'TRANSIT' | 'COMMERCIAL' | 'RESIDENTIAL';

export interface ProfileRecord {
  id: string;
  role: UserRole;
  full_name: string;
  business_name: string;
  phone?: string;
  city?: string;
  area: string;
  lat?: number;
  lng?: number;
  specialty_en?: string;
  specialty_ur?: string;
  pec_category?: string;
  rating?: number;
  experience_years?: number;
  created_at?: string;
}

export interface ProjectRecord {
  id: string;
  owner_id: string | null;
  sector: ProjectSector;
  name_en: string;
  name_ur: string;
  location_label: string;
  site_lat: number;
  site_lng: number;
  geofence_radius_m: number;
  total_budget: number;
  escrow_balance: number;
  disbursed_amount: number;
  assigned_contractor_id: string | null;
  assigned_contractor_name: string | null;
  status: string;
  created_at?: string;
}

export interface SupplierListingRecord {
  id: string;
  supplier_id: string;
  supplier_name: string;
  depot_area: string;
  depot_lat?: number;
  depot_lng?: number;
  category: string;
  name_en: string;
  name_ur: string;
  unit_en: string;
  unit_ur: string;
  locked_rate: number;
  stock_qty: number;
  delivery_hours: number;
  created_at?: string;
}

export interface OrderRecord {
  id: string;
  order_code: string;
  project_id: string;
  project_name: string;
  contractor_id: string | null;
  contractor_name: string;
  supplier_id: string | null;
  supplier_name: string;
  listing_id: string | null;
  material_name_en: string;
  material_name_ur: string;
  unit_en: string;
  unit_ur: string;
  ordered_qty: number;
  delivered_qty: number | null;
  unit_price: number;
  total_cost: number;
  settled_amount: number;
  refunded_amount: number;
  status: 'PENDING_APPROVAL' | 'IN_ESCROW' | 'DISPATCHED' | 'POD_UPLOADED' | 'PAID' | 'DISPUTED' | 'CANCELLED';
  waybill_code: string | null;
  dispatched_at: string | null;
  photo_dhash: string | null;
  pod_lat: number | null;
  pod_lng: number | null;
  pod_distance_m: number | null;
  dispute_reason: string | null;
  created_at?: string;
}

export interface FraudLogRecord {
  id: string;
  project_id: string | null;
  project_name: string | null;
  actor_role: string;
  actor_name: string;
  violation_code: string;
  severity: string;
  summary_en: string;
  summary_ur: string;
  evidence_json: Record<string, any>;
  created_at?: string;
}

export const formatPKR = (amount: number | string | null | undefined) => {
  const num = Number(amount || 0);
  if (Math.abs(num) >= 1_000_000_000) {
    return `Rs. ${(num / 1_000_000_000).toFixed(2)}B`;
  }
  if (Math.abs(num) >= 10_000_000) {
    return `Rs. ${(num / 10_000_000).toFixed(2)} Cr`;
  }
  return 'Rs. ' + Math.round(num).toLocaleString('en-PK');
};

export function generateWaybillCode(): string {
  const chars = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < 6; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

export function generateOrderCode(): string {
  const num = Math.floor(1000 + Math.random() * 9000);
  return `KM-${num}`;
}
export function getOrderStep(status: OrderRecord['status'] | string): number {
  switch (status) {
    case 'PENDING_APPROVAL':
      return 0;
    case 'IN_ESCROW':
      return 1;
    case 'DISPATCHED':
      return 2;
    case 'POD_UPLOADED':
      return 3;
    case 'PAID':
      return 4;
    default:
      return 0;
  }
}

export function getDistanceMeters(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371e3;
  const p1 = (lat1 * Math.PI) / 180;
  const p2 = (lat2 * Math.PI) / 180;
  const dp = ((lat2 - lat1) * Math.PI) / 180;
  const dl = ((lon2 - lon1) * Math.PI) / 180;
  const a = Math.sin(dp / 2) ** 2 + Math.cos(p1) * Math.cos(p2) * Math.sin(dl / 2) ** 2;
  return Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

export async function computeImageDHash(file: File): Promise<string> {
  return new Promise((resolve) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = 9;
      canvas.height = 8;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        URL.revokeObjectURL(url);
        resolve('0000000000000000');
        return;
      }
      ctx.drawImage(img, 0, 0, 9, 8);
      const data = ctx.getImageData(0, 0, 9, 8).data;
      let bits = '';
      for (let y = 0; y < 8; y++) {
        for (let x = 0; x < 8; x++) {
          const i1 = (y * 9 + x) * 4;
          const i2 = (y * 9 + x + 1) * 4;
          const g1 = data[i1] * 0.299 + data[i1 + 1] * 0.587 + data[i1 + 2] * 0.114;
          const g2 = data[i2] * 0.299 + data[i2 + 1] * 0.587 + data[i2 + 2] * 0.114;
          bits += g1 > g2 ? '1' : '0';
        }
      }
      URL.revokeObjectURL(url);
      let hex = '';
      for (let i = 0; i < 64; i += 4) {
        hex += parseInt(bits.slice(i, i + 4), 2).toString(16);
      }
      resolve(hex);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve('0000000000000000');
    };
    img.src = url;
  });
}

export function hammingDistanceHex(h1: string, h2: string): number {
  if (!h1 || !h2 || h1.length !== 16 || h2.length !== 16) return h1 === h2 ? 0 : 64;
  let dist = 0;
  for (let i = 0; i < 16; i++) {
    const xor = parseInt(h1[i], 16) ^ parseInt(h2[i], 16);
    dist += xor.toString(2).split('1').length - 1;
  }
  return dist;
}

export function triggerFeedback(type: 'tap' | 'success' | 'alert' = 'tap') {
  if (typeof navigator !== 'undefined' && navigator.vibrate) {
    navigator.vibrate(type === 'alert' ? [60, 40, 60] : type === 'success' ? [30, 30, 50] : 20);
  }
  if (typeof window !== 'undefined' && (type === 'success' || type === 'alert')) {
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type === 'alert' ? 'sawtooth' : 'sine';
      osc.frequency.setValueAtTime(type === 'alert' ? 220 : 660, ctx.currentTime);
      if (type === 'success') osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.14);
      gain.gain.setValueAtTime(0.06, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.18);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.18);
    } catch {}
  }
}

export function useKiramanSync() {
  const [lang, setLang] = useState<Lang>('en');
  const [activeProfileId, setActiveProfileId] = useState<string | null>(null);
  const [activeProjectId, setActiveProjectId] = useState<string | null>(null);

  const [profiles, setProfiles] = useState<ProfileRecord[]>([]);
  const [projects, setProjects] = useState<ProjectRecord[]>([]);
  const [listings, setListings] = useState<SupplierListingRecord[]>([]);
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [fraudLogs, setFraudLogs] = useState<FraudLogRecord[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const savedProf = window.localStorage.getItem('kiraman_profile_id');
      const savedProj = window.localStorage.getItem('kiraman_project_id');
      const savedLang = window.localStorage.getItem('kiraman_lang') as Lang | null;
      if (savedProf) setActiveProfileId(savedProf);
      if (savedProj) setActiveProjectId(savedProj);
      if (savedLang === 'en' || savedLang === 'ur') setLang(savedLang);
    }
  }, []);

  const selectProfile = (id: string | null) => {
    setActiveProfileId(id);
    if (typeof window !== 'undefined') {
      if (id) window.localStorage.setItem('kiraman_profile_id', id);
      else window.localStorage.removeItem('kiraman_profile_id');
    }
  };

  const selectProject = (id: string | null) => {
    setActiveProjectId(id);
    if (typeof window !== 'undefined') {
      if (id) window.localStorage.setItem('kiraman_project_id', id);
      else window.localStorage.removeItem('kiraman_project_id');
    }
  };

  const toggleLang = () => {
    triggerFeedback('tap');
    setLang((prev) => {
      const next = prev === 'en' ? 'ur' : 'en';
      if (typeof window !== 'undefined') window.localStorage.setItem('kiraman_lang', next);
      return next;
    });
  };

  const fetchAll = useCallback(async () => {
    const [
      { data: profs },
      { data: projs },
      { data: lists },
      { data: ords },
      { data: logs },
    ] = await Promise.all([
      supabase.from('profiles').select('*').order('created_at', { ascending: false }),
      supabase.from('projects').select('*').order('created_at', { ascending: false }),
      supabase.from('supplier_listings').select('*').order('locked_rate', { ascending: true }),
      supabase.from('orders').select('*').order('created_at', { ascending: false }),
      supabase.from('fraud_logs').select('*').order('created_at', { ascending: false }).limit(25),
    ]);

    if (profs) setProfiles(profs as ProfileRecord[]);
    if (projs) {
      const typedProjs = projs as ProjectRecord[];
      setProjects(typedProjs);
      setActiveProjectId((curr) => {
        if (curr && typedProjs.some((p) => p.id === curr)) return curr;
        return typedProjs[0]?.id || null;
      });
    }
    if (lists) setListings(lists as SupplierListingRecord[]);
    if (ords) setOrders(ords as OrderRecord[]);
    if (logs) setFraudLogs(logs as FraudLogRecord[]);
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchAll();
    const channel = supabase
      .channel('kiraman-live-ledger')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'profiles' }, fetchAll)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'projects' }, fetchAll)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'supplier_listings' }, fetchAll)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'orders' }, fetchAll)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'fraud_logs' }, fetchAll)
      .subscribe();

    const timer = setInterval(fetchAll, 3000);
    return () => {
      supabase.removeChannel(channel);
      clearInterval(timer);
    };
  }, [fetchAll]);

  const currentUser = profiles.find((p) => p.id === activeProfileId) || null;
  const currentProject = projects.find((p) => p.id === activeProjectId) || projects[0] || null;

  return {
    lang,
    toggleLang,
    loading,
    profiles,
    projects,
    project: currentProject,
    listings,
    materials: listings,
    orders,
    fraudLogs,
    currentUser,
    selectProfile,
    currentProject,
    selectProject,
    refresh: fetchAll,
  };
}