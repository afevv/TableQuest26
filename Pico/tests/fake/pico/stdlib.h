#pragma once

#include <cstdint>
#include <cstddef>
#include <vector>

typedef unsigned int uint;
typedef uint64_t absolute_time_t;
typedef void* PIO;

enum gpio_function { GPIO_FUNC_I2C, GPIO_FUNC_PWM };
enum clock_index { clk_sys };
struct i2c_inst {};
struct pio_program {};

inline uint32_t fakeNowMs = 0;
inline uint32_t fakeBuzzerWrap = 0;
inline uint32_t fakeBuzzerLevel = 0;
inline uint32_t fakeLed = 0;
inline std::vector<uint8_t> fakeScreen;
inline i2c_inst fakeI2c;
inline const pio_program ws2812_program{};
#define i2c0 (&fakeI2c)

inline absolute_time_t get_absolute_time() { return fakeNowMs; }
inline uint32_t to_ms_since_boot(absolute_time_t time) { return (uint32_t)time; }
inline void hard_assert(bool) {}

inline void gpio_set_function(uint, gpio_function) {}
inline void gpio_pull_up(uint) {}

inline uint32_t clock_get_hz(clock_index) { return 125000000; }
inline uint pwm_gpio_to_slice_num(uint) { return 0; }
inline uint pwm_gpio_to_channel(uint) { return 0; }
inline void pwm_set_clkdiv(uint, float) {}
inline void pwm_set_enabled(uint, bool) {}
inline void pwm_set_wrap(uint, uint32_t wrap) { fakeBuzzerWrap = wrap; }
inline void pwm_set_chan_level(uint, uint, uint32_t level) { fakeBuzzerLevel = level; }

inline void i2c_init(i2c_inst*, uint) {}
inline int i2c_write_blocking(i2c_inst*, uint8_t, const uint8_t* data, size_t length, bool) {
    if (length > 2) fakeScreen.assign(data, data + length);
    return (int)length;
}

inline bool pio_claim_free_sm_and_add_program_for_gpio_range(const pio_program*, PIO*, uint*, uint*, uint, uint, bool) { return true; }
inline void ws2812_program_init(PIO, uint, uint, uint, float, bool) {}
inline void pio_sm_put_blocking(PIO, uint, uint32_t data) { fakeLed = data; }
