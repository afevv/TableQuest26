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

