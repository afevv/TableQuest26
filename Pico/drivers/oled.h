#pragma once

#include <cstring>
#include "hardware/i2c.h"
#include "config.h"
#include "oledfont.h"

constexpr int OLED_WIDTH = 128;
constexpr int OLED_HEIGHT = 64;
constexpr int OLED_BYTES = OLED_WIDTH * OLED_HEIGHT / 8;

class Oled {
public:
    void init() {
        i2c_init(i2c0, 400 * 1000);
        gpio_set_function(OLED_SDA_PIN, GPIO_FUNC_I2C);
        gpio_set_function(OLED_SCL_PIN, GPIO_FUNC_I2C);
        gpio_pull_up(OLED_SDA_PIN);
        gpio_pull_up(OLED_SCL_PIN);

        const uint8_t setup[] = {0xAE, 0x20, 0x00, 0x40, 0xA1, 0xA8, 63, 0xC8, 0xD3, 0x00,
                                 0xDA, 0x12, 0xD5, 0x80, 0xD9, 0xF1, 0xDB, 0x30, 0x81, 0xFF,
                                 0xA4, 0xA6, 0x8D, 0x14, 0x2E, 0xAF};
        for (uint8_t command : setup) sendCommand(command);

        clear();
        memset(sent, 0, sizeof(sent));
        sent[0] = 0x40;
        sendPicture();
    }

    void clear() {
        memset(picture, 0, sizeof(picture));
    }

    void drawText(int x, int y, const char* text, int scale = 1) {
        for (int i = 0; text[i] != '\0'; i++) {
            drawLetter(x + i * 8 * scale, y, text[i], scale);
        }
    }

    void drawCentered(int y, const char* text, int scale = 1) {
        int width = (int)strlen(text) * 8 * scale;
        drawText((OLED_WIDTH - width) / 2, y, text, scale);
    }

    void show() {
        if (memcmp(picture, sent + 1, OLED_BYTES) == 0) return;
        memcpy(sent + 1, picture, OLED_BYTES);
        sendPicture();
    }

private:
    uint8_t picture[OLED_BYTES];
    uint8_t sent[1 + OLED_BYTES];

    void sendCommand(uint8_t command) {
        uint8_t message[2] = {0x80, command};
        i2c_write_blocking(i2c0, OLED_ADDRESS, message, 2, false);
    }

    void sendPicture() {
        const uint8_t wholeScreen[] = {0x21, 0, 127, 0x22, 0, 7};
        for (uint8_t command : wholeScreen) sendCommand(command);
        i2c_write_blocking(i2c0, OLED_ADDRESS, sent, sizeof(sent), false);
    }

    void drawLetter(int x, int y, char letter, int scale) {
        const uint8_t* columns = &OLED_FONT[fontIndex(letter) * 8];
        for (int col = 0; col < 8; col++) {
            for (int row = 0; row < 8; row++) {
                if (columns[col] & (1 << row)) fillSquare(x + col * scale, y + row * scale, scale);
            }
        }
    }

    void fillSquare(int x, int y, int size) {
        for (int dx = 0; dx < size; dx++) {
            for (int dy = 0; dy < size; dy++) setPixel(x + dx, y + dy);
        }
    }

    void setPixel(int x, int y) {
        if (x < 0 || x >= OLED_WIDTH || y < 0 || y >= OLED_HEIGHT) return;
        picture[x + (y / 8) * OLED_WIDTH] |= 1 << (y % 8);
    }
};
