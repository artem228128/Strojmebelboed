const TONE: Record<string, string> = {
  new: "bg-[#eef1f6] text-[#334155]",
  in_progress: "bg-[#fdf3e6] text-[#8a5a17]",
  waiting_client: "bg-[#fbeceb] text-[#8a3324]",
  done: "bg-[#e9f5ec] text-[#226b35]",
  cancelled: "bg-[#efefed] text-muted",
};

export function StatusPill({ status, label }: { status: string; label: string }) {
  return <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium ${TONE[status] ?? TONE.new}`}>{label}</span>;
}
