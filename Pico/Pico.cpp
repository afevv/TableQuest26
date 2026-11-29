// Pico.cpp - TableQuest Pico: starts every feature and runs them in the loop
// Step 2 test: text on the OLED.
#include "pico/stdlib.h"
#include "config.h"
#include "oled.h"

// Global, not inside main(): the OLED buffers (2 KB) do not fit on the Pico's small main stack.
static Oled oled;

int main() {
    stdio_init_all();
    oled.init();

    while (true) {
        oled.clear();
        oled.drawCentered(8, "TABLE", 3);
        oled.drawCentered(40, "OLED OK 0123", 1);
        oled.show();
        sleep_ms(LOOP_MS);
    }
}
