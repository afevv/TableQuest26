#pragma once

#include <cstdio>
#include <cstring>
#include "config.h"
#include "oled.h"

constexpr int REMINDER_MAX_CHARS = 80;

class ReminderAlert {
public:
    void start(const char* message) {
        snprintf(text, sizeof(text), "%s", message);
        showing = true;
        startedAt = nowMs();
    }

    void stop() { showing = false; }
    bool isShowing() const { return showing; }

    void update() {
        if (nowMs() - startedAt >= REMINDER_SHOW_MS) showing = false;
    }

    void draw(Oled& oled) const {
        oled.drawCentered(0, "REMINDER", 2);
        int length = (int)strlen(text);
        for (int start = 0; start < length; start += 16) {
            char line[17];
            snprintf(line, sizeof(line), "%s", text + start);
            oled.drawText(0, 18 + (start / 16) * 9, line);
        }
    }

private:
    char text[REMINDER_MAX_CHARS + 1] = "";
    bool showing = false;
    uint32_t startedAt = 0;
};
