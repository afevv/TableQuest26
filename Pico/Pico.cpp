// Pico.cpp - TableQuest Pico: starts every feature and runs them in the loop
// Step 7 test, no network yet:
//   0 s: exercise quest (660 Hz short beeps + blue fade), 15 s: social quest (440 Hz long beeps + orange),
//   30 s: reminder text, every minute: water alert. One button press clears everything.
#include "pico/stdlib.h"
#include "config.h"
#include "alertsettings.h"
#include "oled.h"
#include "buzzer.h"
#include "rgbled.h"
#include "button.h"
#include "questalert.h"
#include "wateralert.h"
#include "reminderalert.h"

// Global, not inside main(): the OLED buffers (2 KB) do not fit on the Pico's small main stack.
static AlertSettings settings;
static Oled oled;
static Buzzer buzzer;
static RgbLed led;
static Button button;
static QuestAlert quest(buzzer, led, settings);
static WaterAlert water(settings);
static ReminderAlert reminder;

int main() {
    stdio_init_all();
    oled.init();
    buzzer.init();
    led.init();
    button.init();

    settings.steadyLight = false;  // test the slow fade and the blinking
    settings.waterMinutes = 1;     // water alert every minute instead of every 45
    water.init();

    quest.start(QuestKind::Exercise);
    bool socialStarted = false;
    bool reminderStarted = false;
    uint32_t bootMs = nowMs();

    while (true) {
        uint32_t elapsed = nowMs() - bootMs;
        if (!socialStarted && elapsed >= 15 * 1000) {
            quest.start(QuestKind::Social);
            socialStarted = true;
        }
        if (!reminderStarted && elapsed >= 30 * 1000) {
            reminder.start("Take your pill and stretch your legs");
            reminderStarted = true;
        }

        if (button.wasPressed()) {
            quest.stop();
            water.stop();
            reminder.stop();
        }

        quest.update();
        water.update();
        reminder.update();

        oled.clear();
        if (reminder.isShowing()) reminder.draw(oled);
        else if (quest.isShowing()) quest.draw(oled);
        else if (water.isShowing()) water.draw(oled);
        oled.show();

        sleep_ms(LOOP_MS);
    }
}
