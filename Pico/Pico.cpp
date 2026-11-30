#include <cstring>
#include "pico/stdlib.h"
#include "config.h"
#include "json.h"
#include "alertsettings.h"
#include "oled.h"
#include "buzzer.h"
#include "rgbled.h"
#include "button.h"
#include "questalert.h"
#include "wateralert.h"
#include "reminderalert.h"
#include "mqttlink.h"

static AlertSettings settings;
static Oled oled;
static Buzzer buzzer;
static RgbLed led;
static Button button;
static QuestAlert quest(buzzer, led, settings);
static WaterAlert water(settings);
static ReminderAlert reminder;
static MqttLink mqtt;

static void handleMessage(const MqttMessage& message) {
    const char* json = message.payload;
    if (strcmp(message.topic, SETTINGS_TOPIC) == 0) {
        settings.readFrom(json);
    } else if (strstr(json, "\"type\":\"quest\"")) {
        quest.start(strstr(json, "\"kind\":\"social\"") != nullptr);
    } else if (strstr(json, "\"type\":\"reminder\"")) {
        char text[REMINDER_MAX_CHARS + 1];
        if (jsonText(json, "text", text, sizeof(text))) reminder.start(text);
    }
}

int main() {
    stdio_init_all();
    oled.init();
    buzzer.init();
    led.init();
    button.init();
    mqtt.init();

    while (true) {
        mqtt.update();
        MqttMessage message;
        while (mqtt.receive(message)) handleMessage(message);

        if (button.wasPressed()) {
            quest.stop();
            water.stop();
            reminder.stop();
        }

        quest.update();
        reminder.update();
        if (water.update()) mqtt.publish("water");

        oled.clear();
        if (reminder.isShowing()) reminder.draw(oled);
        else if (quest.isShowing()) quest.draw(oled);
        else if (water.isShowing()) water.draw(oled);
        oled.show();

        sleep_ms(LOOP_MS);
    }
}
