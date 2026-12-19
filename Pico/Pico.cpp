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
#include "usblink.h"
#include "welcomealert.h"

static AlertSettings settings;
static Oled oled;
static Buzzer buzzer;
static RgbLed led;
static Button button;
static QuestAlert quest(buzzer, led, settings);
static WaterAlert water(settings);
static ReminderAlert reminder;
static UsbLink usb;
static WelcomeAlert welcome(buzzer, settings);

// All alerts, in the order they get the screen when several are showing.
static Alert* alerts[] = {&welcome, &reminder, &quest, &water};

static void handleMessage(const char* json) {
    if (strstr(json, "\"type\":\"settings\"")) {
        settings.readFrom(json);
    } else if (strstr(json, "\"type\":\"quest\"")) {
        quest.start(strstr(json, "\"kind\":\"social\"") != nullptr);
    } else if (strstr(json, "\"type\":\"reminder\"")) {
        char text[REMINDER_MAX_CHARS + 1];
        if (jsonText(json, "text", text, sizeof(text))) reminder.start(text);
    } else if (strstr(json, "\"type\":\"welcome\"")) {
        welcome.start();
    }
}

int main() {
    stdio_init_all();
    oled.init();
    buzzer.init();
    led.init();
    button.init();

    while (true) {
        while (const char* json = usb.receive()) handleMessage(json);

        if (button.wasPressed()) {
            for (Alert* alert : alerts) alert->stop();
        }

        // Update quest before welcome; quest.update() silences the idle buzzer.
        quest.update();
        reminder.update();
        water.update();
        welcome.update();

        // Draw the first active alert.
        oled.clear();
        for (Alert* alert : alerts) {
            if (alert->isShowing()) {
                alert->draw(oled);
                break;
            }
        }
        oled.show();

        sleep_ms(LOOP_MS);
    }
}
