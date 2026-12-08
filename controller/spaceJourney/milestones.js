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

export function getLastStop(milestones, traveled) {
  return milestones.findLast((m) => traveled >= m.distance) ?? null
}

export function getNextStop(milestones, traveled) {
  return milestones.find((m) => traveled < m.distance) ?? null
}

export function getMilestoneProgress(milestones, traveled) {
  const n = milestones.length
  const reached = milestones.findLastIndex((m) => traveled >= m.distance)

  if (reached === -1) return (traveled / milestones[0].distance) * (0.5 / n) * 100
  if (reached === n - 1) return 100

  const from = milestones[reached].distance
  const to = milestones[reached + 1].distance
  const fraction = Math.log(traveled / from) / Math.log(to / from)
  return ((reached + 0.5 + fraction) / n) * 100
}
