// config.h - every pin, time and colour of the TableQuest desk in one place
#pragma once

#include "pico/stdlib.h"

// ---- Pins (PicoBricks board) ----
constexpr uint OLED_SDA_PIN = 4;        // OLED SSD1306 on I2C0
constexpr uint OLED_SCL_PIN = 5;
constexpr uint8_t OLED_ADDRESS = 0x3C;
constexpr uint RGB_LED_PIN = 6;         // WS2812 RGB LED
constexpr uint BUTTON_PIN = 10;         // pull-down: pressed = 1
constexpr uint BUZZER_PIN = 20;         // driven with PWM

// ---- Times (milliseconds) ----
constexpr uint32_t LOOP_MS = 20;                  // one main loop turn
constexpr uint32_t BUTTON_DEBOUNCE_MS = 50;       // ignore contact bounce
constexpr uint32_t QUEST_RING_MS = 10 * 1000;     // same as ALARM_MESSAGE_SECONDS on the website
constexpr uint32_t EXERCISE_BEEP_MS = 150;        // Sound 1: short beeps
constexpr uint32_t SOCIAL_BEEP_MS = 500;          // Sound 2: long beeps
constexpr uint32_t LIGHT_FADE_PERIOD_MS = 2000;   // slow fade, never a fast flash (epilepsy safety)
constexpr uint32_t WATER_DEFAULT_MINUTES = 45;    // used until the website sends settings
constexpr uint32_t WATER_SHOW_MS = 60 * 1000;
constexpr uint32_t WATER_BLINK_MS = 500;          // 0.5 s on + 0.5 s off = 1 Hz
constexpr uint32_t REMINDER_SHOW_MS = 60 * 1000;
constexpr uint32_t NETWORK_RETRY_MS = 5000;       // wait between Wi-Fi / MQTT retries

// ---- Sounds (Hz), same as ALARM_SOUNDS on the website ----
constexpr uint32_t EXERCISE_TONE_HZ = 660;   // Sound 1
constexpr uint32_t SOCIAL_TONE_HZ = 440;     // Sound 2

// ---- Colours ----
struct Color {
    uint8_t red, green, blue;
};
// Not full brightness: a WS2812 at 255 is too bright to look at on a desk.
constexpr Color BLUE = {0, 0, 120};      // exercise quests
constexpr Color ORANGE = {120, 40, 0};   // social quests
constexpr Color LED_OFF = {0, 0, 0};

// Milliseconds since the Pico started. It wraps after 49 days, but
// "nowMs() - start" still gives the right answer because both are unsigned.
inline uint32_t nowMs() {
    return to_ms_since_boot(get_absolute_time());
}
