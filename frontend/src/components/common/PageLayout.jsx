import Sidebar from "./Sidebar";

function PageLayout({ backend, homeMode, className = "bg-[#171717] p-6", style, children }) {
  return (
    <div className="flex min-h-screen">
      <Sidebar backend={backend} homeMode={homeMode} />
      <main className={`min-h-screen min-w-0 flex-1 text-white ${className}`} style={style}>
        {children}
      </main>
    </div>
  );
}

export default PageLayout;
