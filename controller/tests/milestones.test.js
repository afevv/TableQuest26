import {describe, test, expect} from "vitest"

import {formatDistance, getNextStop} from "../spaceJourney/milestones.js"

const stops = [
    { name: "Stop A", distance: 10 },
    { name: "Stop B", distance: 100 },
    { name: "Stop C", distance: 1000 },
  ]


describe("formatDistance", () => {
    test("formatDistance shows cm, m and km correctly", () => {
      expect(formatDistance(0.5)).toBe("50 cm")
      expect(formatDistance(250)).toBe("250 m")
      expect(formatDistance(1500)).toBe("1.5 km")
    })
})

describe("getNextStop", () => {
    test("finds the next stop, or null after the last one", () => {
        expect(getNextStop(stops, 5).name).toBe("Stop A")
        expect(getNextStop(stops, 50).name).toBe("Stop B")
        expect(getNextStop(stops, 2500)).toBeNull()
    })
})
