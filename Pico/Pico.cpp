// Pico.cpp - TableQuest Pico: starts every feature and runs them in the loop
// Step 6 test: reads example website messages and shows "JSON OK" or "JSON FAIL" on the OLED.
#include <cstring>
#include "pico/stdlib.h"
#include "config.h"
#include "oled.h"
#include "json.h"
#include "alertsettings.h"

// Global, not inside main(): the OLED buffers (2 KB) do not fit on the Pico's small main stack.
static Oled oled;
static AlertSettings settings;

static bool jsonWorks() {
    settings.readFrom("{\"mode\":\"light\",\"steadyLight\":false,\"waterMinutes\":53,\"waterMl\":350}");
    bool ok = !settings.useSound() && settings.useLight() && !settings.steadyLight &&
              settings.waterMinutes == 53 && settings.waterMl == 350;

    // Missing keys and bad values keep the old settings
    settings.readFrom("{\"mode\":\"both\",\"waterMinutes\":0}");
    ok = ok && settings.useSound() && settings.useLight() && settings.waterMinutes == 53;

    char text[81];
    ok = ok && jsonText("{\"type\":\"reminder\",\"text\":\"Take your \\\"pill\\\"\"}", "text", text, sizeof(text)) &&
         strcmp(text, "Take your \"pill\"") == 0;
    ok = ok && !jsonText("{\"type\":\"quest\"}", "kind", text, sizeof(text));
    return ok;
}

int main() {
    stdio_init_all();
    oled.init();
    bool ok = jsonWorks();

    while (true) {
        oled.clear();
        oled.drawCentered(28, ok ? "JSON OK" : "JSON FAIL", 2);
        oled.show();
        sleep_ms(LOOP_MS);
    }
}
