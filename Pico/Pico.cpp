// Pico.cpp - TableQuest Pico: starts every feature and runs them in the loop
// Step 4 test: the LED is blue for 1 s, orange for 1 s, then off for 2 s.
#include "pico/stdlib.h"
#include "config.h"
#include "oled.h"
#include "rgbled.h"

// Global, not inside main(): the OLED buffers (2 KB) do not fit on the Pico's small main stack.
static Oled oled;
static RgbLed led;

int main() {
    stdio_init_all();
    oled.init();
    led.init();

    while (true) {
        uint32_t second = (nowMs() / 1000) % 4;
        oled.clear();
        if (second == 0) {
            led.set(BLUE);
            oled.drawCentered(28, "BLUE", 2);
        } else if (second == 1) {
            led.set(ORANGE);
            oled.drawCentered(28, "ORANGE", 2);
        } else {
            led.set(LED_OFF);
        }
        oled.show();
        sleep_ms(LOOP_MS);
    }
}
