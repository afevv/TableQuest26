#pragma once

#include "pico/stdlib.h"

constexpr uint OLED_SDA_PIN = 4;
constexpr uint OLED_SCL_PIN = 5;
constexpr uint8_t OLED_ADDRESS = 0x3C;
constexpr uint RGB_LED_PIN = 6;
constexpr uint BUTTON_PIN = 10;
constexpr uint BUZZER_PIN = 20;

constexpr uint32_t LOOP_MS = 20;
constexpr uint32_t BUTTON_DEBOUNCE_MS = 50;
constexpr uint32_t QUEST_RING_MS = 10 * 1000;
constexpr uint32_t EXERCISE_BEEP_MS = 150;
constexpr uint32_t SOCIAL_BEEP_MS = 500;
constexpr uint32_t LIGHT_FADE_PERIOD_MS = 2000;
constexpr uint32_t WATER_DEFAULT_MINUTES = 45;
constexpr uint32_t WATER_SHOW_MS = 60 * 1000;
constexpr uint32_t WATER_BLINK_MS = 500;
constexpr uint32_t REMINDER_SHOW_MS = 60 * 1000;
constexpr uint32_t WELCOME_SHOW_MS = 3 * 1000;
constexpr uint32_t WELCOME_SOUND_MS = 1 * 1000;

constexpr uint32_t EXERCISE_TONE_HZ = 660;
constexpr uint32_t SOCIAL_TONE_HZ = 440;
constexpr uint32_t WELCOME_TONE_HZ = 880;

struct Color {
    uint8_t red, green, blue;
};
constexpr Color BLUE = {0, 0, 120};
constexpr Color ORANGE = {120, 40, 0};
constexpr Color LED_OFF = {0, 0, 0};

inline uint32_t nowMs() {
    return to_ms_since_boot(get_absolute_time());
}
