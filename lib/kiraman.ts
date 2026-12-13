'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import { createClient } from '@supabase/supabase-js';

const supabaseUrl =
  process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://placeholder.supabase.co';
const supabaseAnonKey =
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
  'placeholder-anon-key';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export type Lang = 'en' | 'ur';
export type FeedbackType = 'success' | 'tap' | 'alert' | 'error';

export interface KiramanProfile {
  id: string;
  role: string;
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
  created_at?: string;
}

export interface KiramanProject {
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
  created_at?: string;
}

export interface KiramanListing {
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
  created_at?: string;
}

export interface KiramanOrder {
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
  created_at?: string;
}

export interface KiramanFraudLog {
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

export function formatPKR(amount: number | string | null | undefined): string {
  const numeric = Number(amount || 0);
  if (!Number.isFinite(numeric)) return 'PKR 0';
  return `PKR ${Math.round(numeric).toLocaleString('en-PK')}`;
}

export function getDistanceMeters(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const R = 6371000;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

export async function compressImageForPod(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Unable to read image file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image format.'));
      img.onload = () => {
        const maxWidth = 720;
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas context unavailable.'));
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.72));
      };
      if (typeof reader.result === 'string') {
        img.src = reader.result;
      } else {
        reject(new Error('Unexpected file buffer.'));
      }
    };
    reader.readAsDataURL(file);
  });
}

export async function computeImageDHash(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Unable to read image file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image format.'));
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = 9;
        canvas.height = 8;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas context unavailable.'));
          return;
        }
        ctx.drawImage(img, 0, 0, 9, 8);
        const { data } = ctx.getImageData(0, 0, 9, 8);

        const gray: number[][] = [];
        for (let y = 0; y < 8; y++) {
          const row: number[] = [];
          for (let x = 0; x < 9; x++) {
            const idx = (y * 9 + x) * 4;
            const lum =
              0.299 * data[idx] + 0.587 * data[idx + 1] + 0.114 * data[idx + 2];
            row.push(lum);
          }
          gray.push(row);
        }

        let bits = '';
        for (let y = 0; y < 8; y++) {
          for (let x = 0; x < 8; x++) {
            bits += gray[y][x] > gray[y][x + 1] ? '1' : '0';
          }
        }

        let hex = '';
        for (let i = 0; i < 64; i += 4) {
          hex += parseInt(bits.slice(i, i + 4), 2).toString(16);
        }
        resolve(hex);
      };
      if (typeof reader.result === 'string') {
        img.src = reader.result;
      } else {
        reject(new Error('Unexpected file reader buffer.'));
      }
    };
    reader.readAsDataURL(file);
  });
}

export function triggerFeedback(type: FeedbackType = 'tap'): void {
  if (typeof window === 'undefined') return;

  try {
    if ('vibrate' in navigator) {
      if (type === 'success') navigator.vibrate([18, 30, 24]);
      else if (type === 'error') navigator.vibrate([65, 45, 85]);
      else if (type === 'alert') navigator.vibrate([45, 40, 45]);
      else navigator.vibrate(12);
    }

    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);

    const now = ctx.currentTime;
    if (type === 'success') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(587.33, now);
      osc.frequency.setValueAtTime(880, now + 0.08);
      gain.gain.setValueAtTime(0.06, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);
      osc.start(now);
      osc.stop(now + 0.24);
    } else if (type === 'error') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(195, now);
      osc.frequency.setValueAtTime(132, now + 0.13);
      gain.gain.setValueAtTime(0.09, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.32);
      osc.start(now);
      osc.stop(now + 0.32);
    } else if (type === 'alert') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(240, now);
      osc.frequency.setValueAtTime(175, now + 0.1);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.26);
      osc.start(now);
      osc.stop(now + 0.26);
    } else {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(520, now);
      gain.gain.setValueAtTime(0.03, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.07);
      osc.start(now);
      osc.stop(now + 0.07);
    }
  } catch {
    // Ignore audio/haptic restrictions before first user tap
  }
}

export function generateOrderCode(): string {
  const num = Math.floor(1000 + Math.random() * 9000);
  return `KRM-${num}`;
}

export function getOrderStep(status: string): number {
  const steps: Record<string, number> = {
    PENDING_APPROVAL: 0,
    IN_ESCROW: 1,
    DISPATCHED: 2,
    POD_UPLOADED: 3,
    PAID: 4,
  };
  return steps[status] ?? 0;
}

export function useKiramanSync() {
  const [lang, setLang] = useState<Lang>('en');
  const [loading, setLoading] = useState<boolean>(true);
  const [profiles, setProfiles] = useState<KiramanProfile[]>([]);
  const [projects, setProjects] = useState<KiramanProject[]>([]);
  const [listings, setListings] = useState<KiramanListing[]>([]);
  const [orders, setOrders] = useState<KiramanOrder[]>([]);
  const [fraudLogs, setFraudLogs] = useState<KiramanFraudLog[]>([]);
  // Starts empty so every session opens on the Launch / Role Login Screen first
  const [activeProfileId, setActiveProfileId] = useState<string>('');
  const [lastProfileId, setLastProfileId] = useState<string>('');
  const [activeProjectId, setActiveProjectId] = useState<string>('');

  useEffect(() => {
    if (typeof window === 'undefined') return;
    queueMicrotask(() => {
      const savedLastProf = window.localStorage.getItem('kiraman_last_profile_id');
      const savedProj = window.localStorage.getItem('kiraman_project_id');
      const savedLang = window.localStorage.getItem('kiraman_lang');
      if (savedLastProf) setLastProfileId(savedLastProf);
      if (savedProj) setActiveProjectId(savedProj);
      if (savedLang === 'en' || savedLang === 'ur') setLang(savedLang);
    });
  }, []);

  const syncTables = useCallback(async () => {
    try {
      const [profRes, projRes, listRes, ordRes, fraudRes] = await Promise.all([
        supabase
          .from('profiles')
          .select('*')
          .order('created_at', { ascending: false }),
        supabase
          .from('projects')
          .select('*')
          .order('created_at', { ascending: false }),
        supabase
          .from('supplier_listings')
          .select('*')
          .order('created_at', { ascending: false }),
        supabase
          .from('orders')
          .select('*')
          .order('created_at', { ascending: false }),
        supabase
          .from('fraud_logs')
          .select('*')
          .order('created_at', { ascending: false }),
      ]);

      if (profRes.data) setProfiles(profRes.data as KiramanProfile[]);
      if (projRes.data) setProjects(projRes.data as KiramanProject[]);
      if (listRes.data) setListings(listRes.data as KiramanListing[]);
      if (ordRes.data) setOrders(ordRes.data as KiramanOrder[]);
      if (fraudRes.data) setFraudLogs(fraudRes.data as KiramanFraudLog[]);
    } finally {
      setLoading(false);
    }
  }, []);

  const refresh = useCallback(async () => {
    setLoading(true);
    await syncTables();
  }, [syncTables]);

  useEffect(() => {
    void syncTables();

    const channel = supabase
      .channel('kiraman-live-ledger')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'profiles' },
        () => {
          void syncTables();
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'projects' },
        () => {
          void syncTables();
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'supplier_listings' },
        () => {
          void syncTables();
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'orders' },
        () => {
          void syncTables();
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'fraud_logs' },
        () => {
          void syncTables();
        }
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [syncTables]);

  const toggleLang = useCallback(() => {
    setLang((prev) => {
      const next: Lang = prev === 'en' ? 'ur' : 'en';
      if (typeof window !== 'undefined') {
        window.localStorage.setItem('kiraman_lang', next);
      }
      return next;
    });
  }, []);

  const selectProfile = useCallback((id: string) => {
    setActiveProfileId(id);
    setLastProfileId(id);
    if (typeof window !== 'undefined') {
      window.localStorage.setItem('kiraman_last_profile_id', id);
    }
  }, []);

  const logoutProfile = useCallback(() => {
    setActiveProfileId('');
  }, []);

  const selectProject = useCallback((id: string) => {
    setActiveProjectId(id);
    if (typeof window !== 'undefined') {
      window.localStorage.setItem('kiraman_project_id', id);
    }
  }, []);

  const currentUser = useMemo<KiramanProfile | null>(() => {
    if (!activeProfileId || profiles.length === 0) return null;
    return profiles.find((p) => p.id === activeProfileId) || null;
  }, [profiles, activeProfileId]);

  const lastUser = useMemo<KiramanProfile | null>(() => {
    if (!lastProfileId || profiles.length === 0) return null;
    return profiles.find((p) => p.id === lastProfileId) || null;
  }, [profiles, lastProfileId]);

  const currentProject = useMemo<KiramanProject | null>(() => {
    if (projects.length === 0) return null;
    return projects.find((p) => p.id === activeProjectId) || projects[0];
  }, [projects, activeProjectId]);

  return {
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
  };
}