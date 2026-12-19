#pragma once

#include "pico/stdlib.h"

class UsbLink {
public:
    const char* receive() {
        int c;
        while ((c = getchar_timeout_us(0)) != PICO_ERROR_TIMEOUT) {
            if (c == '\n') {
                line[length] = '\0';
                length = 0;
                return line;
            }
            if (length + 1 < sizeof(line)) line[length++] = c;
        }
        return nullptr;
    }

private:
    char line[160];
    size_t length = 0;
};
