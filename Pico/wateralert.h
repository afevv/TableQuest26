#pragma once

#include <cstdio>
#include "config.h"
#include "alertsettings.h"
#include "oled.h"

class WaterAlert {
public:
    explicit WaterAlert(const AlertSettings& settings) : settings(settings) {}

    void stop() { showing = false; }
    bool isShowing() const { return showing; }

    bool update() {
        uint32_t elapsed = nowMs() - startedAt;
        if (showing && elapsed >= WATER_SHOW_MS) showing = false;
        if (showing || elapsed < (uint32_t)settings.waterMinutes * 60 * 1000) return false;

        showing = true;
        startedAt = nowMs();
        return true;
    }

    void draw(Oled& oled) const {
        bool blinkOff = !settings.steadyLight && ((nowMs() - startedAt) / WATER_BLINK_MS) % 2 == 1;
        if (blinkOff) return;

        oled.drawCentered(12, "WATER", 3);
        char line[17];
        snprintf(line, sizeof(line), "DRINK %d ML", settings.waterMl);
        oled.drawCentered(44, line, 1);
    }

private:
    const AlertSettings& settings;
    bool showing = false;
    uint32_t startedAt = 0;
};
