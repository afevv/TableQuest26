// wateralert.h - Water alert: every waterMinutes the OLED shows "WATER" + "DRINK <ml> ML" for 60 s
// (was waternotification.h; justStarted() comes from Santiago's Santiago-MQTT branch)
#pragma once

#include <cstdio>
#include "config.h"
#include "alertsettings.h"
#include "oled.h"

// The only alert with its own clock: the website just sends how often (waterMinutes).
class WaterAlert {
public:
    explicit WaterAlert(const AlertSettings& settings) : settings(settings) {}

    void init() {
        lastStart = nowMs();  // first alert comes waterMinutes after power-on
    }

    void update() {
        uint32_t now = nowMs();
        uint32_t intervalMs = (uint32_t)settings.waterMinutes * 60 * 1000;

        if (!showing && now - lastStart >= intervalMs) {
            showing = true;
            started = true;
            lastStart = now;
        }
        if (showing && now - lastStart >= WATER_SHOW_MS) showing = false;
    }

    // Button press: hide the message. The timer keeps running for the next alert.
    void stop() {
        showing = false;
    }

    // True once each time a new water alert starts, so main() can tell the website.
    bool justStarted() {
        bool result = started;
        started = false;
        return result;
    }

    bool isShowing() const { return showing; }

    void draw(Oled& oled) const {
        // Blinks at 1 Hz, unless the user asked for steady alerts in Settings
        bool visible = settings.steadyLight || ((nowMs() - lastStart) / WATER_BLINK_MS) % 2 == 0;
        if (!visible) return;

        oled.drawCentered(12, "WATER", 3);
        char line[17];
        snprintf(line, sizeof(line), "DRINK %d ML", settings.waterMl);
        oled.drawCentered(44, line, 1);
    }

private:
    const AlertSettings& settings;
    bool showing = false;
    bool started = false;
    uint32_t lastStart = 0;
};
