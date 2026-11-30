#pragma once

#include <cstdio>
#include <cstring>
#include "lwip/apps/mqtt.h"
#include "pico/cyw43_arch.h"
#include "config.h"
#include "secrets.h"

#define DESK_TOPIC "tablequest/" TABLEQUEST_DESK_ID
#define ALERT_TOPIC DESK_TOPIC "/alert"
#define SETTINGS_TOPIC DESK_TOPIC "/settings"
#define NOTIFICATION_TOPIC DESK_TOPIC "/notification"

constexpr int INBOX_SIZE = 4;

struct MqttMessage {
    char topic[64];
    char payload[160];
};

class MqttLink {
public:
    void init() {
        if (cyw43_arch_init() != 0) {
            printf("WiFi chip failed to start\n");
            return;
        }
        cyw43_arch_enable_sta_mode();
        ipaddr_aton(MQTT_BROKER_IP, &brokerIp);

        cyw43_arch_lwip_begin();
        client = mqtt_client_new();
        if (client) mqtt_set_inpub_callback(client, onTopic, onData, this);
        cyw43_arch_lwip_end();
    }

    void update() {
        if (client == nullptr || nowMs() - lastCheck < NETWORK_RETRY_MS) return;
        lastCheck = nowMs();

        int wifi = cyw43_tcpip_link_status(&cyw43_state, CYW43_ITF_STA);
        if (wifi == CYW43_LINK_UP) {
            if (!isConnected()) connectMqtt();
        } else if (wifi != CYW43_LINK_JOIN && wifi != CYW43_LINK_NOIP) {
            printf("Connecting to WiFi %s (status %d)\n", WIFI_SSID, wifi);
            cyw43_arch_wifi_connect_async(WIFI_SSID, WIFI_PASSWORD, CYW43_AUTH_WPA2_AES_PSK);
        }
    }

    void publish(const char* type) {
        if (client == nullptr) return;
        char json[64];
        snprintf(json, sizeof(json), "{\"type\":\"%s\",\"desk_id\":\"%s\"}", type, TABLEQUEST_DESK_ID);

        cyw43_arch_lwip_begin();
        err_t result = mqtt_publish(client, NOTIFICATION_TOPIC, json, strlen(json), 1, 0, nullptr, nullptr);
        cyw43_arch_lwip_end();
        printf("Sent %s: %s\n", json, result == ERR_OK ? "OK" : "failed (offline?)");
    }

    bool receive(MqttMessage& message) {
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
    uint32_t lastCheck = 0;
    MqttMessage incoming{};
    size_t incomingLength = 0;
    MqttMessage inbox[INBOX_SIZE]{};
    int inboxCount = 0;

    bool isConnected() {
        cyw43_arch_lwip_begin();
        bool connected = mqtt_client_is_connected(client);
        cyw43_arch_lwip_end();
        return connected;
    }

    void connectMqtt() {
        printf("Connecting to MQTT broker %s\n", MQTT_BROKER_IP);
        mqtt_connect_client_info_t info = {};
        info.client_id = "tablequest-" TABLEQUEST_DESK_ID;
        info.keep_alive = 60;

        cyw43_arch_lwip_begin();
        mqtt_client_connect(client, &brokerIp, 1883, onConnect, nullptr, &info);
        cyw43_arch_lwip_end();
    }

    static void onConnect(mqtt_client_t* client, void*, mqtt_connection_status_t status) {
        if (status != MQTT_CONNECT_ACCEPTED) {
            printf("MQTT disconnected (%d)\n", status);
            return;
        }
        printf("MQTT connected\n");
        mqtt_subscribe(client, ALERT_TOPIC, 1, nullptr, nullptr);
        mqtt_subscribe(client, SETTINGS_TOPIC, 1, nullptr, nullptr);
    }

    static void onTopic(void* arg, const char* topic, u32_t) {
        MqttLink* self = static_cast<MqttLink*>(arg);
        snprintf(self->incoming.topic, sizeof(self->incoming.topic), "%s", topic);
        self->incomingLength = 0;
    }

    static void onData(void* arg, const u8_t* data, u16_t length, u8_t flags) {
        MqttLink* self = static_cast<MqttLink*>(arg);
        MqttMessage& message = self->incoming;

        size_t space = sizeof(message.payload) - 1 - self->incomingLength;
        size_t count = length < space ? length : space;
        memcpy(message.payload + self->incomingLength, data, count);
        self->incomingLength += count;

        if (!(flags & MQTT_DATA_FLAG_LAST)) return;
        message.payload[self->incomingLength] = '\0';
        if (self->inboxCount < INBOX_SIZE) self->inbox[self->inboxCount++] = message;
    }
};
