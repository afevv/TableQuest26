// Pico.cpp - TableQuest Pico: starts every feature and runs them in the loop
// Step 3 test: the buzzer plays Sound 1 (660 Hz) for 1 s, then Sound 2 (440 Hz) for 1 s, every 4 s.
#include "pico/stdlib.h"
#include "config.h"
#include "oled.h"
#include "buzzer.h"

// Global, not inside main(): the OLED buffers (2 KB) do not fit on the Pico's small main stack.
static Oled oled;
static Buzzer buzzer;

int main() {
    stdio_init_all();
    oled.init();
    buzzer.init();

    while (true) {
        uint32_t second = (nowMs() / 1000) % 4;
        oled.clear();
        if (second == 0) {
            buzzer.play(EXERCISE_TONE_HZ);
            oled.drawCentered(28, "660 HZ", 2);
        } else if (second == 1) {
            buzzer.play(SOCIAL_TONE_HZ);
            oled.drawCentered(28, "440 HZ", 2);
        } else {
            buzzer.stop();
        }
        oled.show();
        sleep_ms(LOOP_MS);
    }
}
