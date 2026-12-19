export const cardClass = "rounded-2xl border border-white/10 bg-white/[0.04] p-5"
export const tooltipStyle = { background: "#242424", border: "0", borderRadius: 8 }

function ChartCard({ title, wide = false, children }) {
  return (
    <article className={`${cardClass} min-w-0 ${wide ? "lg:col-span-2" : ""}`}>
      <h2 className="mb-4 text-lg font-bold text-white">{title}</h2>
      <div className="h-64">{children}</div>
    </article>
  )
}

export default ChartCard
