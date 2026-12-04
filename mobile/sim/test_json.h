#pragma once
#include "MiniJson.h"
#include <cstdio>

inline void require(bool ok, const char* message) {
    if (!ok) {
        std::fprintf(stderr, "%s\n", message);
        std::exit(1);
    }
}

inline mj::Value parse(const std::string& json) {
    mj::Value root;
    std::string error;
    if (!mj::Parser(json).Parse(root, error)) {
        std::fprintf(stderr, "Invalid bridge JSON: %s\n", error.c_str());
        std::exit(1);
    }
    return root;
}

inline const mj::Value& field(const mj::Value& object, const char* key) {
    const auto* value = object.Get(key);
    require(value != nullptr, key);
    return *value;
}
