// Pico.cpp - TableQuest Pico: starts every feature and runs them in the loop
// Step 5 test: the OLED counts button presses. One press must add exactly 1.
#include <cstdio>
#include "pico/stdlib.h"
#include "config.h"
#include "oled.h"
#include "button.h"

// Global, not inside main(): the OLED buffers (2 KB) do not fit on the Pico's small main stack.
static Oled oled;
static Button button;

int main() {
    stdio_init_all();
    oled.init();
    button.init();
    int presses = 0;

    while (true) {
        if (button.wasPressed()) presses++;

        char line[17];
        snprintf(line, sizeof(line), "PRESSED %d", presses);
        oled.clear();
        oled.drawCentered(28, line, 1);
        oled.show();
        sleep_ms(LOOP_MS);
    }
}
