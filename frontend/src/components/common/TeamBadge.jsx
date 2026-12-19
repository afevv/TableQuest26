function TeamBadge({ name, color = "#16a34a" }) {
  return (
    <p
      className="inline-flex items-center gap-3 rounded-full border px-5 py-2 text-base shadow-md"
      style={{ borderColor: color, backgroundColor: `${color}33` }}
    >
      <span className="text-sm font-bold uppercase tracking-wider" style={{ color }}>Team</span>
      <span className="text-lg font-black text-white">{name || "No team yet"}</span>
    </p>
  )
}

export default TeamBadge
