function PageHeader({ title, subtitle, children }) {
  return (
    <header className="mt-5 flex flex-wrap items-start justify-between gap-4">
      <div>
        <h1 className="text-white/75 font-bold text-sm md:text-base lg:text-lg xl:text-xl">{title}</h1>
        {subtitle && <p className="mt-1 max-w-2xl text-base md:text-lg text-white">{subtitle}</p>}
      </div>
      {children}
    </header>
  );
}

export default PageHeader;
