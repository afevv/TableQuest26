#pragma once

#include "config.h"
#include "oled.h"

class Alert {
public:
    virtual ~Alert() = default;

    // Called every loop, to start or end the alert and to beep or light up.
    virtual void update() = 0;
    // Draws the alert on the screen while it is showing.
    virtual void draw(Oled& oled) const = 0;

    void stop() { showing = false; }
    bool isShowing() const { return showing; }

protected:
    void show() {
        showing = true;
        startedAt = nowMs();
    }

    uint32_t elapsedMs() const { return nowMs() - startedAt; }

    bool showing = false;
    uint32_t startedAt = 0;
};
