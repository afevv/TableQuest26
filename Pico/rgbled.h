// rgbled.h - PicoBricks WS2812 RGB LED
#pragma once

#include "hardware/pio.h"
#include "config.h"
#include "ws2812.pio.h"  // made by CMake from ws2812.pio

// The WS2812 needs very exact pulse timing, so a PIO state machine
// (a tiny extra processor) sends the bits while our code keeps running.
class RgbLed {
public:
    void init() {
        // Finds a free PIO and state machine (the Wi-Fi chip also uses one) and loads the program
        bool ok = pio_claim_free_sm_and_add_program_for_gpio_range(
            &ws2812_program, &pio, &sm, &offset, RGB_LED_PIN, 1, true);
        hard_assert(ok);
        ws2812_program_init(pio, sm, offset, RGB_LED_PIN, 800000, false);  // 800 kHz, RGB (no white)
        send(LED_OFF);
    }

    void set(Color color) {
        bool same = color.red == shown.red && color.green == shown.green && color.blue == shown.blue;
        if (!same) send(color);
    }

private:
    PIO pio = nullptr;
    uint sm = 0;
    uint offset = 0;
    Color shown = LED_OFF;

    void send(Color color) {
        shown = color;
        // The WS2812 wants green, then red, then blue (GRB), in the top 24 of 32 bits
        uint32_t grb = ((uint32_t)color.green << 16) | ((uint32_t)color.red << 8) | color.blue;
        // "blocking" never waits here: the queue holds 8 colours and we send at most one per loop
        pio_sm_put_blocking(pio, sm, grb << 8u);
    }
};
