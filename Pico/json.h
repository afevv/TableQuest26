// json.h - tiny readers for the flat JSON messages the website sends (no JSON library)
#pragma once

#include <cstdio>
#include <cstdlib>
#include <cstring>

// shortcut: looks for the first "key": anywhere in the text, so it only works for flat
// messages like {"type":"quest","kind":"social"}. Use a real JSON parser if messages get nested.

// Returns a pointer to the value after "key":, or nullptr if the key is missing.
inline const char* jsonValue(const char* json, const char* key) {
    char quotedKey[32];
    snprintf(quotedKey, sizeof(quotedKey), "\"%s\"", key);
    const char* at = strstr(json, quotedKey);
    if (at == nullptr) return nullptr;

    at += strlen(quotedKey);
    while (*at == ' ') at++;
    if (*at != ':') return nullptr;  // the word was a text value, not a key
    at++;
    while (*at == ' ') at++;
    return at;
}

// Copies a text value into "out" (cut to fit). Returns false if the key is missing.
inline bool jsonText(const char* json, const char* key, char* out, size_t outSize) {
    const char* at = jsonValue(json, key);
    if (at == nullptr || *at != '"') return false;
    at++;  // skip the opening quote

    size_t length = 0;
    while (*at != '\0' && *at != '"' && length + 1 < outSize) {
        if (*at == '\\' && at[1] != '\0') at++;  // \" inside the text means a real quote
        out[length++] = *at++;
    }
    out[length] = '\0';
    return true;
}

// Reads a whole number. Returns false (and leaves "out" alone) if it is missing.
inline bool jsonNumber(const char* json, const char* key, int& out) {
    const char* at = jsonValue(json, key);
    if (at == nullptr) return false;

    char* end = nullptr;
    long value = strtol(at, &end, 10);
    if (end == at) return false;  // no digits
    out = (int)value;
    return true;
}

// Reads true / false. Returns false (and leaves "out" alone) if it is missing.
inline bool jsonBool(const char* json, const char* key, bool& out) {
    const char* at = jsonValue(json, key);
    if (at == nullptr) return false;

    if (strncmp(at, "true", 4) == 0) out = true;
    else if (strncmp(at, "false", 5) == 0) out = false;
    else return false;
    return true;
}
