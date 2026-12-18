import {describe, test, expect} from "vitest"

import {getWaterPlan} from "../water/waterPlan.js"


describe("getWaterPlan", () => {

    test("2500 ml at 350 ml per alert gives 8 alerts", () => {

        const plan = getWaterPlan({
            shiftHours: 8,
            water: {goalMl: 2500, perAlertMl: 350, glassSizeMl:250}
        })

        expect(plan.alertCount).toBe(8)

    })

    test("Alerts are spread evenly - one every 60min", () => {

        const plan = getWaterPlan({
            shiftHours: 8,
            water: {goalMl: 2400, perAlertMl: 300, glassSizeMl:250}
        })

        expect(plan.alertMinutes).toBe(60)

    })

    test("Is intake per alert is too big - more than 1000ml", () => {

        const plan = getWaterPlan({
            shiftHours: 5,
            water: {goalMl: 5500, perAlertMl: 1100, glassSizeMl:350}
        })

        expect(plan.isAlertTooBig).toBe(true)

    })

    test("if goal is 600 ml with 250ml glasses, it should give 2 full + 100ml", () => {

        const plan = getWaterPlan({
            shiftHours: 3,
            water: {goalMl: 600, perAlertMl: 200, glassSizeMl:250}
        })

        expect(plan.glassSummary).toBe("2 full + 100 ml in a partial glass")

    })
})