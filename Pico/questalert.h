// questalert.h - Quest alert: sound + LED for 10 s, then "QUEST" stays on the OLED until dismissed
#pragma once

#include "config.h"
#include "alertsettings.h"
#include "buzzer.h"
#include "oled.h"
#include "rgbled.h"

// Same kinds as the website's quest-alarm event: "exercise" (physical) or "social"
enum class QuestKind { Exercise, Social };

class QuestAlert {
public:
    QuestAlert(Buzzer& buzzer, RgbLed& led, const AlertSettings& settings)
        : buzzer(buzzer), led(led), settings(settings) {}

    void start(QuestKind newKind) {
        kind = newKind;
        ringing = true;
        showing = true;
        startedAt = nowMs();
    }

    // Button press: silence everything and clear the message.
    void stop() {
        ringing = false;
        showing = false;
        buzzer.stop();
        led.set(LED_OFF);
    }

    void update() {
        if (!ringing) return;
        uint32_t elapsed = nowMs() - startedAt;

        if (elapsed >= QUEST_RING_MS) {  // 10 s are over: go quiet, but keep the message
            ringing = false;
            buzzer.stop();
            led.set(LED_OFF);
            return;
        }

        // Physical quest: Sound 1 + blue. Social quest: Sound 2 + orange.
        bool exercise = kind == QuestKind::Exercise;

        uint32_t beepMs = exercise ? EXERCISE_BEEP_MS : SOCIAL_BEEP_MS;
        bool beepOn = (elapsed / beepMs) % 2 == 0;  // beep, pause, beep, pause...
        if (settings.useSound() && beepOn) buzzer.play(exercise ? EXERCISE_TONE_HZ : SOCIAL_TONE_HZ);
        else buzzer.stop();

        Color color = exercise ? BLUE : ORANGE;
        if (!settings.useLight()) led.set(LED_OFF);
        else if (settings.steadyLight) led.set(color);
        else led.set(fade(color, elapsed));
    }

    bool isShowing() const { return showing; }

    void draw(Oled& oled) const {
        oled.drawCentered(4, "QUEST", 3);
        oled.drawCentered(32, kind == QuestKind::Exercise ? "EXERCISE" : "SOCIAL", 2);
        oled.drawCentered(54, "OPEN WEBSITE", 1);
    }

private:
    Buzzer& buzzer;
    RgbLed& led;
    const AlertSettings& settings;
    QuestKind kind = QuestKind::Exercise;
    bool ringing = false;  // sound / light on
    bool showing = false;  // message on the OLED
    uint32_t startedAt = 0;

    // Brightness goes smoothly down and up again once every 2 s.
    // Slow on purpose: fast flashing light can trigger epileptic seizures.
    static Color fade(Color color, uint32_t elapsed) {
        uint32_t half = LIGHT_FADE_PERIOD_MS / 2;
        uint32_t phase = elapsed % LIGHT_FADE_PERIOD_MS;
        uint32_t level = phase < half ? half - phase : phase - half;  // full -> 0 -> full
        return {(uint8_t)(color.red * level / half),
                (uint8_t)(color.green * level / half),
                (uint8_t)(color.blue * level / half)};
    }
};
