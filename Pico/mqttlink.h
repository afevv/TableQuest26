// mqttlink.h - Wi-Fi + MQTT: receives alerts and settings from the website, sends notifications
// Based on Santiago's mqttnotifier.h (Santiago-MQTT branch). Added: subscribe + a small inbox.
#pragma once

#include <cstdio>
#include <cstring>
#include "lwip/apps/mqtt.h"
#include "lwip/ip_addr.h"
#include "pico/cyw43_arch.h"
#include "config.h"
#include "secrets.h"  // Wi-Fi name/password, broker IP and desk ID (not in git)

constexpr uint16_t BROKER_PORT = 1883;
constexpr int INBOX_SIZE = 4;

#define DESK_TOPIC "tablequest/" TABLEQUEST_DESK_ID
#define ALERT_TOPIC DESK_TOPIC "/alert"                 // website -> Pico: quests and reminders
#define SETTINGS_TOPIC DESK_TOPIC "/settings"           // website -> Pico: retained settings
#define NOTIFICATION_TOPIC DESK_TOPIC "/notification"   // Pico -> website

struct MqttMessage {
    char topic[64];
    char payload[160];  // the longest message, a reminder with 80 letters, is about 110 bytes
};

class MqttLink {
public:
    // Returns false if the Wi-Fi chip fails; the desk then keeps working offline.
    bool init() {
        if (cyw43_arch_init() != 0) {
            printf("WiFi initialization failed\n");
            return false;
        }
        cyw43_arch_enable_sta_mode();

        if (!ipaddr_aton(MQTT_BROKER_IP, &brokerIp)) {
            printf("Invalid broker IP: %s\n", MQTT_BROKER_IP);
            return false;
        }

        cyw43_arch_lwip_begin();
        client = mqtt_client_new();
        if (client) mqtt_set_inpub_callback(client, onIncomingPublish, onIncomingData, this);
        cyw43_arch_lwip_end();

        if (!client) return false;
        connectWifi();
        return true;
    }

    // Call every loop. Never waits: it only starts a new try every NETWORK_RETRY_MS.
    void update() {
        if (!client) return;

        uint32_t now = nowMs();
        int wifi = cyw43_wifi_link_status(&cyw43_state, CYW43_ITF_STA);

        if (wifi == CYW43_LINK_UP) {
            if (!wifiConnected) {
                wifiConnected = true;
                printf("WiFi connected\n");
            }
            if (!mqttConnected() && now - lastMqttTry >= NETWORK_RETRY_MS) connectMqtt();
            return;
        }

        wifiConnected = false;
        bool failed = wifi == CYW43_LINK_DOWN || wifi == CYW43_LINK_FAIL ||
                      wifi == CYW43_LINK_NONET || wifi == CYW43_LINK_BADAUTH;
        if (failed && now - lastWifiTry >= NETWORK_RETRY_MS) connectWifi();
    }

    // Sends {"type":"<type>","desk_id":"<desk>"} to the website.
    bool publish(const char* type) {
        if (!mqttConnected()) {
            printf("MQTT offline; notification skipped\n");
            return false;
        }

        char message[96];
        snprintf(message, sizeof(message), "{\"type\":\"%s\",\"desk_id\":\"%s\"}", type, TABLEQUEST_DESK_ID);

        cyw43_arch_lwip_begin();
        err_t result = mqtt_publish(client, NOTIFICATION_TOPIC, message, strlen(message),
                                    1,  // QoS 1: delivered at least once
                                    0,  // not retained: this is a live event
                                    nullptr, nullptr);
        cyw43_arch_lwip_end();

        printf("MQTT publish: %s\n", result == ERR_OK ? "OK" : "ERROR");
        return result == ERR_OK;
    }

    // Takes the oldest message out of the inbox. Returns false when the inbox is empty.
    bool receive(MqttMessage& message) {
        // Locks out the network callbacks while we touch the inbox they write to
        cyw43_arch_lwip_begin();
        bool got = inboxCount > 0;
        if (got) {
            message = inbox[0];
            for (int i = 1; i < inboxCount; i++) inbox[i - 1] = inbox[i];
            inboxCount--;
        }
        cyw43_arch_lwip_end();
        return got;
    }

private:
    mqtt_client_t* client = nullptr;
    ip_addr_t brokerIp{};
    bool wifiConnected = false;
    uint32_t lastWifiTry = 0;
    uint32_t lastMqttTry = 0;

    MqttMessage incoming{};       // the message arriving right now (may come in pieces)
    size_t incomingLength = 0;
    MqttMessage inbox[INBOX_SIZE]{};
    int inboxCount = 0;

    void connectWifi() {
        lastWifiTry = nowMs();
        printf("Connecting to WiFi...\n");
        cyw43_arch_wifi_connect_async(WIFI_SSID, WIFI_PASSWORD, CYW43_AUTH_WPA2_AES_PSK);
    }

    bool mqttConnected() const {
        if (!client) return false;
        cyw43_arch_lwip_begin();
        bool connected = mqtt_client_is_connected(client);
        cyw43_arch_lwip_end();
        return connected;
    }

    void connectMqtt() {
        lastMqttTry = nowMs();
        mqtt_connect_client_info_t info{};
        info.client_id = "tablequest-pico-" TABLEQUEST_DESK_ID;
        info.keep_alive = 60;

        cyw43_arch_lwip_begin();
        mqtt_client_connect(client, &brokerIp, BROKER_PORT, onConnection, this, &info);
        cyw43_arch_lwip_end();
    }

    // ---- Callbacks: lwIP calls these from its network code, not from our loop.
    // ---- So they do as little as possible: subscribe, or copy the message into the inbox.

    static void onConnection(mqtt_client_t* client, void*, mqtt_connection_status_t status) {
        if (status != MQTT_CONNECT_ACCEPTED) {
            printf("MQTT disconnected (%d)\n", status);
            return;
        }
        printf("MQTT connected\n");
        // Subscribe on every connection: after a reconnect the broker has forgotten us.
        // The broker then sends the retained settings again too.
        mqtt_subscribe(client, ALERT_TOPIC, 1, nullptr, nullptr);
        mqtt_subscribe(client, SETTINGS_TOPIC, 1, nullptr, nullptr);
    }

    // A new message starts: remember its topic.
    static void onIncomingPublish(void* arg, const char* topic, u32_t) {
        MqttLink* self = static_cast<MqttLink*>(arg);
        snprintf(self->incoming.topic, sizeof(self->incoming.topic), "%s", topic);
        self->incomingLength = 0;
    }

    // A piece of the message arrives; on the last piece it goes into the inbox.
    static void onIncomingData(void* arg, const u8_t* data, u16_t length, u8_t flags) {
        MqttLink* self = static_cast<MqttLink*>(arg);
        MqttMessage& message = self->incoming;

        for (u16_t i = 0; i < length && self->incomingLength + 1 < sizeof(message.payload); i++) {
            message.payload[self->incomingLength++] = (char)data[i];  // too long: the rest is cut
        }

        if (flags & MQTT_DATA_FLAG_LAST) {
            message.payload[self->incomingLength] = '\0';
            if (self->inboxCount < INBOX_SIZE) self->inbox[self->inboxCount++] = message;
            else printf("MQTT inbox full; message dropped\n");
        }
    }
};
