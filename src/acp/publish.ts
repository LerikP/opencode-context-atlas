import { createConnection } from "node:net";
import { categoryTotals } from "../map.ts";
import type { Snapshot } from "../report.ts";

// The launcher owns a private, per-process IPC endpoint. This path is inactive
// for normal OpenCode. Never serialize the snapshot itself (it contains text).
export function publishCapture(sessionId: string, snapshot: Snapshot) {
  try {
    const path = process.env.CONTEXT_ATLAS_ACP_SOCKET;
    if (!path) return;
    const { capturedAt, total } = snapshot;
    const socket = createConnection({ path });
    socket.on("error", () => {}).setTimeout(1000, () => socket.destroy());
    socket.end(JSON.stringify({ sessionId, capturedAt, total, categories: categoryTotals(snapshot) }));
  } catch {
    // An unavailable observer must not affect capture, RPC or model execution.
  }
}
