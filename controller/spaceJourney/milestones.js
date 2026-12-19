export function formatDistance(meters) {
  if (meters < 1) {
    const cm = meters * 100
    return `${cm.toLocaleString("en-US", { maximumFractionDigits: 1 })} cm`
  }
  if (meters >= 1000) {
    const km = meters / 1000
    return `${km.toLocaleString("en-US", { maximumFractionDigits: 2 })} km`
  }
  return `${meters.toLocaleString("en-US", { maximumFractionDigits: 2 })} m`
}

export function getNextStop(milestones, traveled) {
  return milestones.find((m) => traveled < m.distance) ?? null
}

export function getLastStop(milestones, traveled) {
  return milestones.findLast((m) => traveled >= m.distance) ?? null
}

export function getMilestoneProgress(milestones, traveled) {
  const count = milestones.length
  const reached = milestones.findLastIndex((m) => traveled >= m.distance)

  if (reached === -1) return (traveled / milestones[0].distance) * (0.5 / count) * 100
  if (reached === count - 1) return 100

  const from = milestones[reached].distance
  const to = milestones[reached + 1].distance
  const fraction = Math.log(traveled / from) / Math.log(to / from)
  return ((reached + 0.5 + fraction) / count) * 100
}

const DAY_MS = 24 * 60 * 60 * 1000

export function getCmPerDay(traveled, createdAt, now = Date.now()) {
  const days = Math.max(1, Math.ceil((now - new Date(createdAt)) / DAY_MS))
  return (traveled * 100) / days
}

export function getDaysLeft(traveled, nextStop, cmPerDay) {
  if (!nextStop || cmPerDay === 0) return null
  return Math.ceil(((nextStop.distance - traveled) * 100) / cmPerDay)
}

