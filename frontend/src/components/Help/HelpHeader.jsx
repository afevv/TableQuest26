import helpMascot from "../../assets/illustrations/mascot-help.svg";

function HelpHeader() {
  return (
    <header className="flex items-center gap-6">
      <div className="flex-1">
        <h1 className="mt-5 text-sm font-bold text-[#8b5cf6] md:text-base lg:text-lg xl:text-xl">HELP</h1>
        <h2 className="mt-2 text-4xl font-black text-white">How to use TableQuest</h2>
        <p className="mt-3 max-w-xl leading-relaxed text-neutral-300">
          TableQuest turns your LINAK desk into a small game. It reminds you to move, drink water
          and talk to your colleagues. This page shows you how to set it up and what you'll find
          on each tab.
        </p>
      </div>
      <img src={helpMascot} alt="" className="hidden w-40 lg:block" />
    </header>
  );
}

export default HelpHeader;
