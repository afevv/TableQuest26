#pragma once

#include "config.h"
#include "alertsettings.h"
#include "buzzer.h"
#include "oled.h"
#include "rgbled.h"

class QuestAlert {
public:
    QuestAlert(Buzzer& buzzer, RgbLed& led, const AlertSettings& settings)
        : buzzer(buzzer), led(led), settings(settings) {}

    void start(bool isSocial) {
        social = isSocial;
        showing = true;
        startedAt = nowMs();
    }

    void stop() { showing = false; }
    bool isShowing() const { return showing; }

    void update() {
        uint32_t elapsed = nowMs() - startedAt;
        if (!showing || elapsed >= QUEST_RING_MS) {
            buzzer.stop();
            led.set(LED_OFF);
            return;
        }

        uint32_t beepMs = social ? SOCIAL_BEEP_MS : EXERCISE_BEEP_MS;
        bool beepOn = (elapsed / beepMs) % 2 == 0;
        if (settings.sound && beepOn) buzzer.play(social ? SOCIAL_TONE_HZ : EXERCISE_TONE_HZ);
        else buzzer.stop();

        Color color = social ? ORANGE : BLUE;
        if (!settings.light) color = LED_OFF;
        else if (!settings.steadyLight) color = fade(color, elapsed);
        led.set(color);
    }

    void draw(Oled& oled) const {
        oled.drawCentered(4, "QUEST", 3);
        oled.drawCentered(32, social ? "SOCIAL" : "EXERCISE", 2);
        oled.drawCentered(54, "OPEN WEBSITE", 1);
    }

private:
    Buzzer& buzzer;
    RgbLed& led;
    const AlertSettings& settings;
    bool social = false;
    bool showing = false;
    uint32_t startedAt = 0;

    static Color fade(Color color, uint32_t elapsed) {
        uint32_t half = LIGHT_FADE_PERIOD_MS / 2;
        uint32_t phase = elapsed % LIGHT_FADE_PERIOD_MS;
        uint32_t level = phase < half ? half - phase : phase - half;
        return {(uint8_t)(color.red * level / half),
                (uint8_t)(color.green * level / half),
                (uint8_t)(color.blue * level / half)};
    }
};
