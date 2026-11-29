// alertsettings.h - the user's alert choices from the website's Settings page
#pragma once

#include <cstring>
#include "config.h"
#include "json.h"

// Same three choices as ALERT_MODES in AlertSettings.jsx
enum class AlertMode { Sound, Light, Both };

constexpr int WATER_DEFAULT_ML = 350;  // same default as "Per alert" on the website

class AlertSettings {
public:
    AlertMode mode = AlertMode::Both;
    bool steadyLight = true;  // true = steady LED / text, false = slow fade / blink
    int waterMinutes = WATER_DEFAULT_MINUTES;
    int waterMl = WATER_DEFAULT_ML;

    bool useSound() const { return mode != AlertMode::Light; }
    bool useLight() const { return mode != AlertMode::Sound; }

    // Reads a settings message like {"mode":"both","steadyLight":true,"waterMinutes":53,"waterMl":350}.
    // Missing or wrong values keep the old setting, so a bad message cannot break the desk.
    void readFrom(const char* json) {
        char text[8];
        if (jsonText(json, "mode", text, sizeof(text))) {
            if (strcmp(text, "sound") == 0) mode = AlertMode::Sound;
            else if (strcmp(text, "light") == 0) mode = AlertMode::Light;
            else if (strcmp(text, "both") == 0) mode = AlertMode::Both;
        }

        jsonBool(json, "steadyLight", steadyLight);

        int number;
        // At least 1 minute (0 would show the water alert all the time), at most 1 day
        if (jsonNumber(json, "waterMinutes", number) && number >= 1 && number <= 24 * 60) {
            waterMinutes = number;
        }
        if (jsonNumber(json, "waterMl", number) && number >= 1 && number <= 10000) {
            waterMl = number;
        }
    }
};
