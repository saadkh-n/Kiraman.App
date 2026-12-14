export type DemoOrderStatus =
  | "PENDING_APPROVAL"
  | "IN_ESCROW"
  | "DISPATCHED"
  | "POD_UPLOADED"
  | "PAID"
  | "FLAGGED";

export interface DemoSyncPayload {
  roomId: string;
  orderId: string;
  status: DemoOrderStatus;
  podImageUrl?: string; // compressed data URL or uploaded URL
  dHash?: string;
  gpsCoords?: string;
  waybillNo?: string;
  updatedBy: "CONTRACTOR" | "SUPPLIER" | "OWNER";
  updatedAt: number;
}