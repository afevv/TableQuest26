function DepartmentRace_Header({ goal }) {
    return (
      <section className="flex flex-col gap-3 mt-5">
        <h1 className="text-[#16a34a]/75 font-bold text-sm md:text-base lg:text-lg xl:text-xl">DEPARTMENT RACE</h1>
        <h1 className="mt-2 text-3xl md:text-4xl lg:text-5xl xl:text-6xl font-bold">The tables move as much as you do!</h1>
        <p className="mt-2 text-base md:text-lg lg:text-xl">First department to move its tables {goal} m this month wins. </p>
      </section>
    )
  }
  
  export default DepartmentRace_Header