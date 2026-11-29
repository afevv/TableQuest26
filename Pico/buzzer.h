// buzzer.h - PicoBricks buzzer: plays a tone with PWM
#pragma once

#include "hardware/clocks.h"
#include "hardware/pwm.h"
#include "config.h"

// The buzzer is passive: it only sounds while the pin switches on/off
// at the tone's frequency. PWM hardware does that switching for us.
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
        if (hz == playingHz) return;  // already playing: do not restart the wave every loop
        playingHz = hz;
        // PWM counts from 0 to "wrap" once per wave; half of that time the pin is high.
        uint32_t wrap = clock_get_hz(clk_sys) / CLOCK_DIVIDER / hz - 1;
        pwm_set_wrap(slice, wrap);
        pwm_set_chan_level(slice, channel, wrap / 2);
    }

    void stop() {
        playingHz = 0;
        pwm_set_chan_level(slice, channel, 0);  // pin always low = silence
    }

private:
    // Slows the 125 MHz clock down so "wrap" fits in 16 bits for tones down to ~30 Hz.
    static constexpr float CLOCK_DIVIDER = 64.0f;
    uint slice = 0;
    uint channel = 0;
    uint32_t playingHz = 0;
};
