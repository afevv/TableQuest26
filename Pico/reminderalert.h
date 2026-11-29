// reminderalert.h - Reminder alert: the OLED shows "REMINDER" + the user's text for 60 s
#pragma once

#include <cstdio>
#include <cstring>
#include "config.h"
#include "oled.h"

constexpr int REMINDER_MAX_CHARS = 80;
constexpr int REMINDER_CHARS_PER_LINE = 16;  // 128 pixels / 8 pixels per letter

// The website owns the reminder times (the Pico has no clock); it sends the text at the right moment.
class ReminderAlert {
public:
    void start(const char* message) {
        snprintf(text, sizeof(text), "%s", message);  // cut to 80 characters
        showing = true;
        startedAt = nowMs();
    }

    void stop() {
        showing = false;
    }

    void update() {
        if (showing && nowMs() - startedAt >= REMINDER_SHOW_MS) showing = false;
    }

    bool isShowing() const { return showing; }

    void draw(Oled& oled) const {
        oled.drawCentered(0, "REMINDER", 2);

        // Up to 5 lines of 16 letters under the title (5 x 16 = 80 characters)
        int length = (int)strlen(text);
        for (int line = 0; line * REMINDER_CHARS_PER_LINE < length; line++) {
            char part[REMINDER_CHARS_PER_LINE + 1];
            snprintf(part, sizeof(part), "%s", text + line * REMINDER_CHARS_PER_LINE);
            oled.drawText(0, 18 + line * 9, part, 1);
        }
    }

private:
    char text[REMINDER_MAX_CHARS + 1] = "";
    bool showing = false;
    uint32_t startedAt = 0;
};
