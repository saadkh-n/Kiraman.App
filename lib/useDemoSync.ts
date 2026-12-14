"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { DemoSyncOrder } from "@/app/api/demo-sync/route";

const CHANNEL_NAME = "kiraman_demo_sync_v1";

export async function compressPodImage(
  fileOrDataUrl: File | string,
  maxWidth = 800,
  quality = 0.72
): Promise<string> {
  const src =
    typeof fileOrDataUrl === "string"
      ? fileOrDataUrl
      : await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result || ""));
          reader.onerror = () => reject(new Error("Failed to read image file"));
          reader.readAsDataURL(fileOrDataUrl);
        });

  return new Promise<string>((resolve) => {
    const img = new Image();
    img.onload = () => {
      const scale = img.width > maxWidth ? maxWidth / img.width : 1;
      const width = Math.max(1, Math.round(img.width * scale));
      const height = Math.max(1, Math.round(img.height * scale));

      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        resolve(src);
        return;
      }
      ctx.drawImage(img, 0, 0, width, height);
      resolve(canvas.toDataURL("image/jpeg", quality));
    };
    img.onerror = () => resolve(src);
    img.src = src;
  });
}

export async function pushDemoOrderUpdate(
  payload: Omit<DemoSyncOrder, "updatedAt">
): Promise<DemoSyncOrder | null> {
  const res = await fetch("/api/demo-sync", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    throw new Error(`Demo sync push failed (${res.status})`);
  }

  const data = await res.json();
  const saved: DemoSyncOrder | null = data?.order ?? null;

  if (saved && typeof window !== "undefined" && "BroadcastChannel" in window) {
    const bc = new BroadcastChannel(CHANNEL_NAME);
    bc.postMessage({ type: "ORDER_UPDATED", roomId: payload.roomId, order: saved });
    bc.close();
  }

  return saved;
}

interface UseDemoSyncOptions {
  roomId: string;
  enabled: boolean;
  pausePolling?: boolean;
  pollIntervalMs?: number;
  onRemoteOrders?: (orders: Record<string, DemoSyncOrder>) => void;
}

export function useDemoSync({
  roomId,
  enabled,
  pausePolling = false,
  pollIntervalMs = 1500,
  onRemoteOrders,
}: UseDemoSyncOptions) {
  const [remoteOrders, setRemoteOrders] = useState<Record<string, DemoSyncOrder>>({});
  const [isSyncing, setIsSyncing] = useState(false);
  const [lastSyncedAt, setLastSyncedAt] = useState<number | null>(null);
  const [syncError, setSyncError] = useState<string | null>(null);

  const callbackRef = useRef(onRemoteOrders);

  useEffect(() => {
    callbackRef.current = onRemoteOrders;
  }, [onRemoteOrders]);

  const pullNow = useCallback(async () => {
    if (!roomId.trim()) return;
    setIsSyncing(true);
    try {
      const res = await fetch(
        `/api/demo-sync?room=${encodeURIComponent(roomId.trim())}&t=${Date.now()}`,
        { cache: "no-store" }
      );
      if (!res.ok) {
        throw new Error(`Sync poll failed (${res.status})`);
      }
      const data = await res.json();
      const nextOrders: Record<string, DemoSyncOrder> = data?.orders || {};
      setRemoteOrders(nextOrders);
      setLastSyncedAt(Date.now());
      setSyncError(null);
      callbackRef.current?.(nextOrders);
    } catch (err) {
      setSyncError(err instanceof Error ? err.message : "Sync error");
    } finally {
      setIsSyncing(false);
    }
  }, [roomId]);

  // Instant same-browser tab/window sync via BroadcastChannel
  useEffect(() => {
    if (!enabled || typeof window === "undefined" || !("BroadcastChannel" in window)) {
      return;
    }
    const bc = new BroadcastChannel(CHANNEL_NAME);
    bc.onmessage = (event) => {
      const msg = event?.data;
      if (msg?.type === "ORDER_UPDATED" && msg.roomId === roomId && msg.order?.orderId) {
        setRemoteOrders((prev) => {
          const merged = { ...prev, [msg.order.orderId]: msg.order };
          callbackRef.current?.(merged);
          return merged;
        });
        setLastSyncedAt(Date.now());
      }
    };
    return () => bc.close();
  }, [enabled, roomId]);

  // Periodic polling for cross-device updates (phone -> laptop)
  useEffect(() => {
    if (!enabled || pausePolling) return;

    const initialTimer = window.setTimeout(() => {
      void pullNow();
    }, 0);
    const timer = window.setInterval(() => {
      void pullNow();
    }, pollIntervalMs);

    return () => {
      window.clearTimeout(initialTimer);
      window.clearInterval(timer);
    };
  }, [enabled, pausePolling, pollIntervalMs, pullNow]);

  return {
    remoteOrders,
    isSyncing,
    lastSyncedAt,
    syncError,
    pullNow,
  };
}