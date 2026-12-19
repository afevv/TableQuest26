function StatCard({ label, value, note, color = "#ffffff73", className = "rounded-2xl bg-[#262626] p-5 shadow-md" }) {
  return (
    <article className={className}>
      <p className="text-xs font-bold uppercase tracking-wider md:text-sm" style={{ color }}>{label}</p>
      <p className="mt-2 text-2xl font-black text-white xl:text-3xl">{value}</p>
      {note && <p className="mt-1 text-sm text-white/70">{note}</p>}
    </article>
  );
}

export default StatCard;
