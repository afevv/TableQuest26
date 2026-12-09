#pragma once

#include "config.h"
#include "alertsettings.h"
#include "buzzer.h"
#include "oled.h"

class WelcomeAlert {
public:
    WelcomeAlert(Buzzer& buzzer, const AlertSettings& settings)
        : buzzer(buzzer), settings(settings) {}

    void start() {
        showing = true;
        startedAt = nowMs();
    }

    void stop() { showing = false; }
    bool isShowing() const { return showing; }

    void update() {
        uint32_t elapsed = nowMs() - startedAt;
        if (showing && settings.sound && elapsed < WELCOME_SOUND_MS) buzzer.play(WELCOME_TONE_HZ);
        if (elapsed >= WELCOME_SHOW_MS) showing = false;
    }

    void draw(Oled& oled) const {
        oled.drawCentered(16, "WELCOME", 2);
        oled.drawCentered(44, "TABLEQUEST", 1);
    }

private:
    Buzzer& buzzer;
    const AlertSettings& settings;
    bool showing = false;
    uint32_t startedAt = 0;
};
