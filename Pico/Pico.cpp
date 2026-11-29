// Pico.cpp - TableQuest desk: starts every part, then runs the main loop
//
// website --MQTT--> this Pico: quest / reminder alerts and the user's settings
// this Pico --MQTT--> website: a notification when a water alert starts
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

// Global, not inside main(): the OLED and MQTT buffers do not fit on the Pico's small main stack.
static AlertSettings settings;
static Oled oled;
static Buzzer buzzer;
static RgbLed led;
static Button button;
static QuestAlert quest(buzzer, led, settings);
static WaterAlert water(settings);
static ReminderAlert reminder;
static MqttLink mqtt;

// Reacts to one message from the website.
static void handleMessage(const MqttMessage& message) {
    if (strcmp(message.topic, SETTINGS_TOPIC) == 0) {
        settings.readFrom(message.payload);  // {"mode":"both","steadyLight":true,"waterMinutes":53,"waterMl":350}
        return;
    }
    if (strcmp(message.topic, ALERT_TOPIC) != 0) return;

    char type[16];
    if (!jsonText(message.payload, "type", type, sizeof(type))) return;

    if (strcmp(type, "quest") == 0) {  // {"type":"quest","kind":"exercise"} or "social"
        char kind[16];
        if (!jsonText(message.payload, "kind", kind, sizeof(kind))) return;
        if (strcmp(kind, "exercise") == 0) quest.start(QuestKind::Exercise);
        else if (strcmp(kind, "social") == 0) quest.start(QuestKind::Social);
    } else if (strcmp(type, "reminder") == 0) {  // {"type":"reminder","text":"Take your pill"}
        char text[REMINDER_MAX_CHARS + 1];
        if (jsonText(message.payload, "text", text, sizeof(text))) reminder.start(text);
    }
}

int main() {
    // ---- Setup ----
    stdio_init_all();
    oled.init();
    buzzer.init();
    led.init();
    button.init();
    water.init();
    mqtt.init();  // if Wi-Fi fails, the water alert and the button still work

    // ---- Loop: never waits, except the short sleep at the end ----
    while (true) {
        // 1. Network: keep Wi-Fi / MQTT alive and handle what the website sent
        mqtt.update();
        MqttMessage message;
        while (mqtt.receive(message)) handleMessage(message);

        // 2. Button: one press dismisses all alerts
        if (button.wasPressed()) {
            quest.stop();
            water.stop();
            reminder.stop();
        }

        // 3. Update alerts (sound, light, timers)
        quest.update();
        water.update();
        reminder.update();
        if (water.justStarted()) mqtt.publish("water");

        // 4. Draw screen: only the most important alert draws (reminder > quest > water)
        oled.clear();
        if (reminder.isShowing()) reminder.draw(oled);
        else if (quest.isShowing()) quest.draw(oled);
        else if (water.isShowing()) water.draw(oled);
        oled.show();  // sends to the screen only if the picture changed

        sleep_ms(LOOP_MS);
    }
}
