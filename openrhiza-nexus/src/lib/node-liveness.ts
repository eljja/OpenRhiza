export type NodeLiveness = "online" | "idle" | "offline";

const ONLINE_THRESHOLD_MS = 15 * 60 * 1000; // 15 minutes
const IDLE_THRESHOLD_MS = 24 * 60 * 60 * 1000; // 24 hours

export function computeNodeLiveness(
  lastSeenIso: string,
  reportedStatus?: string,
  nowMs: number = Date.now(),
): NodeLiveness {
  const parsed = Date.parse(lastSeenIso);
  if (!Number.isFinite(parsed)) {
    return "offline";
  }

  const ageMs = nowMs - parsed;
  if (ageMs <= ONLINE_THRESHOLD_MS) {
    return reportedStatus === "idle" ? "idle" : "online";
  }
  if (ageMs <= IDLE_THRESHOLD_MS) {
    return "idle";
  }
  return "offline";
}
