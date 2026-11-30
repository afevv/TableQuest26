#pragma once

#include <cstring>
#include "config.h"
#include "json.h"

struct AlertSettings {
    bool sound = true;
    bool light = true;
    bool steadyLight = true;
    int waterMinutes = WATER_DEFAULT_MINUTES;
    int waterMl = 350;

    void readFrom(const char* json) {
        char mode[8];
        if (jsonText(json, "mode", mode, sizeof(mode))) {
            sound = strcmp(mode, "light") != 0;
            light = strcmp(mode, "sound") != 0;
        }
        steadyLight = jsonBool(json, "steadyLight", steadyLight);

        int minutes = jsonNumber(json, "waterMinutes", waterMinutes);
        if (minutes >= 1) waterMinutes = minutes;
        int ml = jsonNumber(json, "waterMl", waterMl);
        if (ml >= 1) waterMl = ml;
    }
};
