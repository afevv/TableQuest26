import HelpCard from "./HelpCard";
import linakLogo from "../../assets/images/linak.png";
import sduLogo from "../../assets/images/SDU.png";

const members = [
  "Andrei Ungurianu",
  "Alvaro Vilar Revueltas",
  "Danils Migunovs",
  "David Coll Sánchez",
  "Diego Chamorro Segura",
  "Santiago Matzkin Aleva",
];

function Team() {
  return (
    <HelpCard title="The team">
      <div className="mt-3 flex flex-wrap items-center justify-between gap-6">
        <div>
          <p className="text-neutral-300">{members.join(", ")}</p>
          <p className="mt-2 text-sm text-neutral-500">
            Supervisor: Pauls Odins Smits. Semester project at SDU, E26.
          </p>
        </div>
        <div className="flex gap-3">
          <img src={linakLogo} alt="LINAK" className="h-14 rounded-xl bg-white p-3" />
          <img src={sduLogo} alt="SDU" className="h-14 rounded-xl bg-white p-3" />
        </div>
      </div>
    </HelpCard>
  );
}

export default Team;
