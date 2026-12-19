#include <cstdio>
#include <functional>
#include "../alerts/alertsettings.h"
#include "../alerts/welcomealert.h"
#include "../alerts/wateralert.h"
#include "../alerts/questalert.h"

int failures = 0;

void check(const char* name, bool ok) {
    printf("%s %s\n", ok ? "PASS" : "FAIL", name);
    if (!ok) failures++;
}

std::vector<uint8_t> screen(std::function<void(Oled&)> draw) {
    Oled oled;
    oled.init();
    draw(oled);
    oled.show();
    return fakeScreen;
}

std::vector<uint8_t> text(int y1, const char* line1, int scale1, int y2, const char* line2, int scale2) {
    return screen([&](Oled& oled) {
        oled.drawCentered(y1, line1, scale1);
        oled.drawCentered(y2, line2, scale2);
    });
}

uint32_t buzzerHz() {
    return fakeBuzzerLevel == 0 ? 0 : 125000000 / 64 / (fakeBuzzerWrap + 1);
}

uint32_t led(Color color) {
    return (((uint32_t)color.green << 16) | ((uint32_t)color.red << 8) | color.blue) << 8;
}

void testWelcome() {
    fakeNowMs = 0;
    AlertSettings settings;
    Buzzer buzzer;
    WelcomeAlert welcome(buzzer, settings);

    welcome.start();
    welcome.update();
    check("welcome shows on start", welcome.isShowing());
    check("welcome plays its tone", buzzerHz() == WELCOME_TONE_HZ);
    check("welcome says WELCOME TABLEQUEST",
          screen([&](Oled& oled) { welcome.draw(oled); }) == text(16, "WELCOME", 2, 44, "TABLEQUEST", 1));

    fakeNowMs = WELCOME_SHOW_MS;
    welcome.update();
    check("welcome hides after 3 seconds", !welcome.isShowing());
}

void testWater() {
    fakeNowMs = 0;
    AlertSettings settings;
    settings.readFrom("{\"waterMinutes\":30,\"waterMl\":500}");
    WaterAlert water(settings);

    water.update();
    check("water waits before showing", !water.isShowing());

    fakeNowMs = 30 * 60 * 1000;
    water.update();
    check("water shows after the chosen minutes", water.isShowing());
    check("water says DRINK 500 ML",
          screen([&](Oled& oled) { water.draw(oled); }) == text(12, "WATER", 3, 44, "DRINK 500 ML", 1));

    fakeNowMs += WATER_SHOW_MS;
    water.update();
    check("water hides after one minute", !water.isShowing());
}

void testQuest(bool social) {
    fakeNowMs = 0;
    AlertSettings settings;
    Buzzer buzzer;
    RgbLed rgb;
    QuestAlert quest(buzzer, rgb, settings);
    const char* kind = social ? "SOCIAL" : "EXERCISE";

    quest.start(social);
    quest.update();
    check(social ? "social quest shows" : "physical quest shows", quest.isShowing());
    check(social ? "social quest plays 440 Hz" : "physical quest plays 660 Hz",
          buzzerHz() == (social ? SOCIAL_TONE_HZ : EXERCISE_TONE_HZ));
    check(social ? "social quest lights orange" : "physical quest lights blue",
          fakeLed == led(social ? ORANGE : BLUE));
    check(social ? "social quest says QUEST SOCIAL" : "physical quest says QUEST EXERCISE",
          screen([&](Oled& oled) { quest.draw(oled); }) == screen([&](Oled& oled) {
              oled.drawCentered(4, "QUEST", 3);
              oled.drawCentered(32, kind, 2);
              oled.drawCentered(54, "OPEN WEBSITE", 1);
          }));

    fakeNowMs = QUEST_RING_MS;
    quest.update();
    check(social ? "social quest goes quiet after 10 seconds" : "physical quest goes quiet after 10 seconds",
          buzzerHz() == 0 && fakeLed == led(LED_OFF));
}

int main() {
    testWelcome();
    testWater();
    testQuest(false);
    testQuest(true);
    printf("%d failed\n", failures);
    return failures == 0 ? 0 : 1;
}
