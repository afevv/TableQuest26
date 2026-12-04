import Sidebar from "../components/Sidebar"

function Report({ backend }) {
  return (
    <div className="flex min-h-screen">
      <Sidebar backend={backend} />
      <section className="min-h-screen min-w-0 flex-1 bg-[#171717] p-6 text-white" />
    </div>
  )
}

export default Report
