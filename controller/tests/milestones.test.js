import {describe, test, expect} from "vitest"

import {formatDistance, getLastStop, getNextStop, getMilestoneProgress} from "../spaceJourney/milestones.js"
import {getDaysLeft} from "../spaceJourney/fuelGauge.js"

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

describe("getNextStop and getLastStop", () => {
    test("finds the right stops between A and B", () => {
        expect(getLastStop(stops, 5)).toBeNull()
        expect(getNextStop(stops, 5).name).toBe("Stop A")
        expect(getLastStop(stops, 50).name).toBe("Stop A")
        expect(getNextStop(stops, 50).name).toBe("Stop B")
        expect(getLastStop(stops, 2500).name).toBe("Stop C")
        expect(getNextStop(stops, 2500)).toBeNull()
    })
})

describe("getMilestoneProgress", () => {
    test("Starts at 0 and ends at 100", () => {
        expect(getMilestoneProgress(stops, 0)).toBe(0)
        expect(getMilestoneProgress(stops, 1000)).toBe(100)
        expect(getMilestoneProgress(stops, 5000)).toBe(100)
    })
})

describe("getMilestoneProgress", () => {
    test("If traveled goes up, progress never goes down", () => {

        let previous = 0;

        for (let t = 0; t <= 1000; t = t + 10) {
            const current = getMilestoneProgress(stops, t)
            expect(current).toBeGreaterThanOrEqual(previous)
            previous = current;
        }
    })
})

describe("getDaysLeft", () => {
    test("Is it counting daysLeft correctly for next stop", () => {
        expect(getDaysLeft(90, stops[1], 100)).toBe(10)
        expect(getDaysLeft(90, stops[1], 300)).toBe(4)

        // There is no stops[3], I use it so there is no next stop for it to cauculate ( edge case)
        expect(getDaysLeft(1000, stops[3], 500)).toBeNull()
        expect(getDaysLeft(90, stops[1], 0)).toBeNull()
    })
})