#include "cw_api.h"
#include "snapshot.h"
#include "JsonDataLoader.h"
#include "Sim/SimAI.h"

#include <cmath>
#include <optional>

namespace {
std::optional<cw::GameData> data;
std::optional<cw::Simulation> match;
std::optional<cw::AiPlayer> ai[cw::TeamCount];
std::string error, catalog, snapshot, digest;

int command(bool apply, int type, int a, int b, float x) {
    if (!match) return int(cw::CommandResult::MatchNotRunning);
    if (type < 0 || type >= int(cw::CommandType::Count) || !std::isfinite(x))
        return int(cw::CommandResult::InvalidParam);
    cw::Command cmd{static_cast<cw::CommandType>(type), a, b, x};
    return int(apply ? match->Apply(0, cmd) : match->Check(0, cmd));
}
}

int cw_load(const char* dir) {
    error.clear();
    if (!dir) {
        error = "Missing data directory";
        return -1;
    }
    cw::GameData loaded;
    if (!harness::LoadGameData(dir, loaded, error)) return -1;
    match.reset();
    data = std::move(loaded);
    catalog = mobile::static_json(*data);
    return 0;
}

const char* cw_last_error() { return error.c_str(); }

int cw_new_match(uint32_t seed, int difficulty, int mode) {
    if (!data || difficulty < 0 || difficulty > 2 || mode < 0 || mode > 1) {
        error = "Load data and select difficulty 0..2 and mode 0..1";
        return -1;
    }
    match.emplace(*data, seed);
    const auto level = static_cast<cw::AiDifficulty>(difficulty);
    ai[0].reset();
    if (mode == 1) ai[0].emplace(0, cw::AiConfig{level, seed * 2654435761u + 1u});
    ai[1].emplace(1, cw::AiConfig{level, seed * 40503u + 7u});
    match->Start();
    error.clear();
    return 0;
}

int cw_command(int type, int a, int b, float x) { return command(true, type, a, b, x); }
int cw_check(int type, int a, int b, float x) { return command(false, type, a, b, x); }

int cw_step(int ticks) {
    if (!match) return int(cw::MatchPhase::NotStarted);
    constexpr float dt = 0.05f;
    for (int i = 0; i < ticks && match->Phase() == cw::MatchPhase::Running; ++i) {
        for (auto& player : ai) {
            if (player) player->Tick(*match, dt);
        }
        match->Step(dt);
        match->ClearEvents();
    }
    return int(match->Phase());
}

const char* cw_state_json() {
    snapshot = match ? mobile::state_json(*match) : "null";
    return snapshot.c_str();
}

const char* cw_static_json() { return catalog.c_str(); }

const char* cw_state_hash() {
    digest = match ? mobile::state_hash(*match) : "";
    return digest.c_str();
}

int cw_debug_grant(int team, double gold, double xp) {
    if (!match || team < 0 || team >= cw::TeamCount || !std::isfinite(gold) || !std::isfinite(xp)) return -1;
    match->DebugGrantGold(team, gold);
    match->DebugGrantXp(team, xp);
    return 0;
}
