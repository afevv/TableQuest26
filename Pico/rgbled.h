#pragma once

#include "hardware/pio.h"
#include "config.h"
#include "ws2812.pio.h"

class RgbLed {
public:
    void init() {
        bool ok = pio_claim_free_sm_and_add_program_for_gpio_range(
            &ws2812_program, &pio, &sm, &offset, RGB_LED_PIN, 1, true);
        hard_assert(ok);
        ws2812_program_init(pio, sm, offset, RGB_LED_PIN, 800000, false);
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
        uint32_t grb = ((uint32_t)color.green << 16) | ((uint32_t)color.red << 8) | color.blue;
        pio_sm_put_blocking(pio, sm, grb << 8u);
    }
};
