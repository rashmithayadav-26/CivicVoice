const BADGES: Record<string, [string, string]> = {
  "In Progress": ["IN_PROGRESS", "bg-blue-100 text-blue-800"],
  "Awaiting Confirmation": ["PENDING_VERIFICATION", "bg-purple-100 text-purple-800"],
  Resolved: ["VERIFIED_CLOSED", "bg-emerald-100 text-emerald-800"],
};

// Reported, Under Review and Disputed all count as OPEN
export function StatusBadge({ status }: { status: string }) {
  const [label, color] = BADGES[status] || ["OPEN", "bg-amber-100 text-amber-800"];
  return <span className={`rounded-full px-3 py-1 text-xs font-semibold ${color}`}>{label}</span>;
}
