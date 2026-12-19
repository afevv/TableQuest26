#pragma once

#include <cstdio>
#include "config.h"
#include "alert.h"
#include "alertsettings.h"
#include "oled.h"

class WaterAlert : public Alert {
public:
    explicit WaterAlert(const AlertSettings& settings) : settings(settings) {}

    void update() override {
        uint32_t elapsed = elapsedMs();
        if (showing && elapsed >= WATER_SHOW_MS) showing = false;
        if (showing || elapsed < (uint32_t)settings.waterMinutes * 60 * 1000) return;

        show();
    }

    void draw(Oled& oled) const override {
        bool blinkOff = !settings.steadyLight && (elapsedMs() / WATER_BLINK_MS) % 2 == 1;
        if (blinkOff) return;

        oled.drawCentered(12, "WATER", 3);
        char line[17];
        snprintf(line, sizeof(line), "DRINK %d ML", settings.waterMl);
        oled.drawCentered(44, line, 1);
    }

private:
    const AlertSettings& settings;
};
