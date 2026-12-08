import { useState } from "react"
import { formatDistance } from "../../../../controller/spaceJourney/milestones"
import { MILESTONE_ICONS } from "../../data/milestones"

function MilestoneAdmin({ backend: { api, config, setConfig } }) {
  const { milestones } = config
  const unused = Object.keys(MILESTONE_ICONS).filter((id) => !milestones.some((m) => m.id === id))
  const [icon, setIcon] = useState("")
  const [name, setName] = useState("")
  const [distance, setDistance] = useState("")
  const [fact, setFact] = useState("")
  const selected = icon || unused[0]

  function setMilestones(newMilestones) {
    setConfig((current) => ({ ...current, milestones: newMilestones }))
  }

  async function addMilestone(event) {
    event.preventDefault()
    setMilestones(await api.post("/admin/milestones", { id: selected, name, distance: Number(distance), fact }))
    setIcon("")
    setName("")
    setDistance("")
    setFact("")
  }

  async function deleteMilestone(id) {
    setMilestones(await api.delete(`/admin/milestones/${id}`))
  }

  return (
    <div className="card bg-[#262626] w-full shadow-md mt-10 rounded-3xl">
      <div className="card-body">
        <h2 className="card-title text-2xl md:text-3xl text-white font-bold mb-4">Edit stops</h2>

        <ul className="flex flex-col gap-3">
          {milestones.map((m) => (
            <li key={m.id} className="flex items-center gap-4">
              <img src={MILESTONE_ICONS[m.id]} alt="" className="w-8 h-8" />
              <span className="flex-1">{m.name}</span>
              <span className="font-bold">{formatDistance(m.distance)}</span>
              <button
                type="button"
                className="btn btn-sm btn-error"
                onClick={() => deleteMilestone(m.id)}
                disabled={milestones.length === 1}
              >
                Delete
              </button>
            </li>
          ))}
        </ul>

        {unused.length > 0 && (
          <form onSubmit={addMilestone} className="mt-6 flex flex-wrap items-center gap-3">
            <img src={MILESTONE_ICONS[selected]} alt="" className="w-8 h-8" />
            <select
              className="select select-sm bg-[#171717]"
              value={selected}
              onChange={(e) => setIcon(e.target.value)}
            >
              {unused.map((id) => (
                <option key={id} value={id}>{id.replaceAll("-", " ")}</option>
              ))}
            </select>
            <input
              className="input input-sm bg-[#171717]"
              placeholder="Name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
            <input
              className="input input-sm w-36 bg-[#171717]"
              type="number"
              min="0"
              step="any"
              placeholder="Distance (m)"
              value={distance}
              onChange={(e) => setDistance(e.target.value)}
              required
            />
            <input
              className="input input-sm min-w-64 flex-1 bg-[#171717]"
              placeholder="Science fact (the reward)"
              value={fact}
              onChange={(e) => setFact(e.target.value)}
              required
            />
            <button type="submit" className="btn btn-sm btn-primary">Add stop</button>
          </form>
        )}
      </div>
    </div>
  )
}

export default MilestoneAdmin
