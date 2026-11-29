// Pico.cpp - TableQuest Pico: starts every feature and runs them in the loop
// Step 8 test: every MQTT message is printed over USB serial and its topic end shown on the OLED.
#include <cstdio>
#include <cstring>
#include "pico/stdlib.h"
#include "config.h"
#include "oled.h"
#include "mqttlink.h"

// Global, not inside main(): the OLED buffers (2 KB) do not fit on the Pico's small main stack.
static Oled oled;
static MqttLink mqtt;

int main() {
    stdio_init_all();
    oled.init();
    mqtt.init();
    int received = 0;
    char lastTopic[17] = "WAITING";

    while (true) {
        mqtt.update();
        MqttMessage message;
        while (mqtt.receive(message)) {
            received++;
            printf("%s: %s\n", message.topic, message.payload);
            const char* end = strrchr(message.topic, '/');  // "alert" or "settings"
            snprintf(lastTopic, sizeof(lastTopic), "%s", end ? end + 1 : message.topic);
        }

        char line[17];
        snprintf(line, sizeof(line), "MQTT MSG %d", received);
        oled.clear();
        oled.drawCentered(16, line, 1);
        oled.drawCentered(40, lastTopic, 1);
        oled.show();
        sleep_ms(LOOP_MS);
    }
}
