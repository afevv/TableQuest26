function HelpCard({ title, children }) {
  return (
    <section aria-label={title} className="rounded-2xl bg-[#262626] p-6">
      <h2 className="text-xl font-black text-white">{title}</h2>
      {children}
    </section>
  );
}

export default HelpCard;
