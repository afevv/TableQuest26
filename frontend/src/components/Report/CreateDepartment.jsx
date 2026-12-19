import { useState } from "react"
import { cardClass } from "./ChartCard"

function CreateDepartment({ backend: { api, config, setConfig }, onCreated }) {
  const [name, setName] = useState("")
  const [message, setMessage] = useState("")

  async function createDepartment(event) {
    event.preventDefault()
    try {
      const result = await api.post("/admin/departments", { name })
      setConfig((current) => ({ ...current, departments: result.departments }))
      setName("")
      setMessage("Department created")
      onCreated()
    } catch (requestError) {
      setMessage(requestError.message)
    }
  }

  return (
    <section className={cardClass}>
      <h2 className="text-lg font-bold">Create department</h2>
      <form onSubmit={createDepartment} className="mt-4 flex max-w-xl flex-wrap gap-3">
        <input
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder="Department name"
          required
          maxLength={100}
          className="h-11 min-w-60 flex-1 rounded-xl border border-white/15 bg-[#171717] px-4 text-white outline-none focus:border-[#f59e0b]"
        />
        <button type="submit" className="h-11 rounded-xl bg-[#f59e0b] px-5 font-bold text-black hover:bg-[#fbbf24]">
          Add department
        </button>
      </form>
      {message && <p className="mt-3 text-sm text-white/70">{message}</p>}
      <p className="mt-3 text-sm text-white/50">Current: {config?.departments?.join(", ") || "None"}</p>
    </section>
  )
}

export default CreateDepartment
