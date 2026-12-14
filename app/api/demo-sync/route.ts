import { NextRequest, NextResponse } from "next/server";
import { Redis } from "@upstash/redis";

const redis = Redis.fromEnv();
const ROOM_TTL_SECONDS = 60 * 60 * 24; // 24 hours

export type DemoOrderStatus =
  | "PENDING_APPROVAL"
  | "IN_ESCROW"
  | "DISPATCHED"
  | "POD_UPLOADED"
  | "PAID"
  | "FLAGGED";

export interface DemoSyncOrder {
  roomId: string;
  orderId: string;
  status?: DemoOrderStatus;
  podImageUrl?: string;
  dHash?: string;
  gpsCoords?: string;
  waybillNo?: string;
  updatedBy?: "CONTRACTOR" | "SUPPLIER" | "OWNER";
  updatedAt: number;
}

function roomKey(room: string) {
  return `kiraman:demo:${room.trim() || "kiraman-demo"}`;
}

export async function GET(req: NextRequest) {
  try {
    const room = req.nextUrl.searchParams.get("room") || "kiraman-demo";
    const stored = await redis.get<Record<string, DemoSyncOrder>>(roomKey(room));
    return NextResponse.json({
      room,
      orders: stored && typeof stored === "object" ? stored : {},
    });
  } catch (err) {
    console.error("GET /api/demo-sync error:", err);
    return NextResponse.json(
      { error: "Failed to read demo room from Upstash Redis" },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const roomId = String(body?.roomId || "kiraman-demo");
    const orderId = String(body?.orderId || "").trim();

    if (!orderId) {
      return NextResponse.json({ error: "orderId is required" }, { status: 400 });
    }

    const key = roomKey(roomId);
    const existing = (await redis.get<Record<string, DemoSyncOrder>>(key)) || {};
    const prev = existing[orderId];

    const nextOrder: DemoSyncOrder = {
      ...prev,
      ...body,
      roomId,
      orderId,
      updatedAt: Date.now(),
    };

    const updatedRoom = {
      ...existing,
      [orderId]: nextOrder,
    };

    await redis.set(key, updatedRoom, { ex: ROOM_TTL_SECONDS });

    return NextResponse.json({ ok: true, order: nextOrder });
  } catch (err) {
    console.error("POST /api/demo-sync error:", err);
    return NextResponse.json(
      { error: "Failed to save demo sync update" },
      { status: 500 }
    );
  }
}