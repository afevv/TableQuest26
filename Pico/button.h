// button.h - PicoBricks button with debounce
#pragma once

#include "config.h"

// A real button "bounces": for a few ms it flips between pressed and released.
// We only trust a new state once it has stayed the same for BUTTON_DEBOUNCE_MS.
class Button {
public:
    void init() {
        gpio_init(BUTTON_PIN);
        gpio_set_dir(BUTTON_PIN, GPIO_IN);
        gpio_pull_down(BUTTON_PIN);  // reads 0 when nobody presses
    }

    // Call every loop. Returns true once per press (not again until released and pressed again).
    bool wasPressed() {
        bool reading = gpio_get(BUTTON_PIN);
        uint32_t now = nowMs();

        if (reading != lastReading) {  // still bouncing: restart the wait
            lastReading = reading;
            changedAt = now;
        }

        if (now - changedAt >= BUTTON_DEBOUNCE_MS && reading != stableState) {
            stableState = reading;
            return stableState;  // true on press, false on release
        }
        return false;
    }

private:
    bool lastReading = false;
    bool stableState = false;
    uint32_t changedAt = 0;
};
