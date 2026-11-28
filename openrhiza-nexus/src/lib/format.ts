export function formatRelativeTime(isoString: string, nowMs: number = Date.now()): string {
  const parsed = Date.parse(isoString);
  if (!Number.isFinite(parsed)) {
    return isoString || "unknown";
  }

  const diffSec = Math.floor((nowMs - parsed) / 1000);
  if (diffSec < 0) {
    return "just now";
  }
  if (diffSec < 60) {
    return "just now";
  }
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) {
    return `${diffMin}m ago`;
  }
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) {
    return `${diffHours}h ago`;
  }
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 30) {
    return `${diffDays}d ago`;
  }
  const diffMonths = Math.floor(diffDays / 30);
  if (diffMonths < 12) {
    return `${diffMonths}mo ago`;
  }
  const diffYears = Math.floor(diffDays / 365);
  return `${diffYears}y ago`;
}

export function formatUtcTimestamp(isoString: string): string {
  const parsed = Date.parse(isoString);
  if (!Number.isFinite(parsed)) {
    return isoString;
  }
  return new Date(parsed).toISOString().replace("T", " ").slice(0, 19) + " UTC";
}

export function formatByteSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) {
    return "0 B";
  }
  if (bytes < 1024) {
    return `${Math.round(bytes)} B`;
  }
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function extractBusPrefix(matchKey: string): string {
  const idx = matchKey.indexOf(":");
  if (idx <= 0) {
    return "other";
  }
  return matchKey.slice(0, idx).toLowerCase();
}
