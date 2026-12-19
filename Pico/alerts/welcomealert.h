#pragma once

#include "config.h"
#include "alert.h"
#include "alertsettings.h"
#include "buzzer.h"
#include "oled.h"

class WelcomeAlert : public Alert {
public:
    WelcomeAlert(Buzzer& buzzer, const AlertSettings& settings)
        : buzzer(buzzer), settings(settings) {}

    void start() { show(); }

    void update() override {
        uint32_t elapsed = elapsedMs();
        if (showing && settings.sound && elapsed < WELCOME_SOUND_MS) buzzer.play(WELCOME_TONE_HZ);
        if (elapsed >= WELCOME_SHOW_MS) showing = false;
    }

    void draw(Oled& oled) const override {
        oled.drawCentered(16, "WELCOME", 2);
        oled.drawCentered(44, "TABLEQUEST", 1);
    }

private:
    Buzzer& buzzer;
    const AlertSettings& settings;
};
