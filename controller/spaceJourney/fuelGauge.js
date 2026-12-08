const DAY_MS = 24 * 60 * 60 * 1000

// Average pace since the user joined, in cm per day.
export function getCmPerDay(traveled, createdAt, now = Date.now()) {
  const days = Math.max(1, Math.ceil((now - new Date(createdAt)) / DAY_MS))
  return (traveled * 100) / days
}

// Days until the next stop at that pace, or null when there is no next stop or no pace yet.
export function getDaysLeft(traveled, nextStop, cmPerDay) {
  if (!nextStop || cmPerDay === 0) return null
  return Math.ceil(((nextStop.distance - traveled) * 100) / cmPerDay)
}
