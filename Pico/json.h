#pragma once

#include <cstdio>
#include <cstdlib>
#include <cstring>

inline const char* jsonFind(const char* json, const char* key) {
    char pattern[32];
    snprintf(pattern, sizeof(pattern), "\"%s\":", key);
    const char* at = strstr(json, pattern);
    return at ? at + strlen(pattern) : nullptr;
}

inline bool jsonText(const char* json, const char* key, char* out, size_t outSize) {
    const char* at = jsonFind(json, key);
    if (at == nullptr || *at != '"') return false;
    size_t length = 0;
    for (at++; *at != '\0' && *at != '"' && length + 1 < outSize; at++) out[length++] = *at;
    out[length] = '\0';
    return true;
}

inline int jsonNumber(const char* json, const char* key, int fallback) {
    const char* at = jsonFind(json, key);
    return at ? atoi(at) : fallback;
}

inline bool jsonBool(const char* json, const char* key, bool fallback) {
    const char* at = jsonFind(json, key);
    return at ? strncmp(at, "true", 4) == 0 : fallback;
}
