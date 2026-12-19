#pragma once

#include "config.h"

class Button {
public:
    void init() {
        gpio_init(BUTTON_PIN);
        gpio_set_dir(BUTTON_PIN, GPIO_IN);
        gpio_pull_down(BUTTON_PIN);
    }

    bool wasPressed() {
        bool reading = gpio_get(BUTTON_PIN);
        uint32_t now = nowMs();

        if (reading != lastReading) {
            lastReading = reading;
            changedAt = now;
        }

        if (now - changedAt >= BUTTON_DEBOUNCE_MS && reading != stableState) {
            stableState = reading;
            return stableState;
        }
        return false;
    }

private:
    bool lastReading = false;
    bool stableState = false;
    uint32_t changedAt = 0;
};
