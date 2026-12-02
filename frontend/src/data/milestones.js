import launchpad from "../assets/space/01-launchpad.svg"
import leaveEarth from "../assets/space/02-leave-earth.svg"
import earthOrbit from "../assets/space/03-earth-orbit.svg"
import moon from "../assets/space/05-moon.svg"
import mars from "../assets/space/06-mars.svg"
import jupiter from "../assets/space/08-jupiter.svg"
import saturn from "../assets/space/10-saturn.svg"
import galaxy from "../assets/space/13-galaxy.svg"
import deepSpace from "../assets/space/16-deep-space.svg"

export const MILESTONE_ICONS = {
  launchpad,
  "leave-earth": leaveEarth,
  "earth-orbit": earthOrbit,
  moon,
  mars,
  jupiter,
  saturn,
  galaxy,
  "deep-space": deepSpace,
}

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
