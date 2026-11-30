#pragma once

#include "hardware/clocks.h"
#include "hardware/pwm.h"
#include "config.h"

class Buzzer {
public:
    void init() {
        gpio_set_function(BUZZER_PIN, GPIO_FUNC_PWM);
        slice = pwm_gpio_to_slice_num(BUZZER_PIN);
        channel = pwm_gpio_to_channel(BUZZER_PIN);
        pwm_set_clkdiv(slice, CLOCK_DIVIDER);
        stop();
        pwm_set_enabled(slice, true);
    }

    void play(uint32_t hz) {
        if (hz == playingHz) return;
        playingHz = hz;
        uint32_t wrap = clock_get_hz(clk_sys) / CLOCK_DIVIDER / hz - 1;
        pwm_set_wrap(slice, wrap);
        pwm_set_chan_level(slice, channel, wrap / 2);
    }

    void stop() {
        playingHz = 0;
        pwm_set_chan_level(slice, channel, 0);
    }

private:
    static constexpr float CLOCK_DIVIDER = 64.0f;
    uint slice = 0;
    uint channel = 0;
    uint32_t playingHz = 0;
};
