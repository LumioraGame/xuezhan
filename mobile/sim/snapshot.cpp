#include "snapshot.h"

#include <algorithm>
#include <bit>
#include <cstdio>
#include <iomanip>
#include <limits>
#include <sstream>

namespace {
using Stream = std::ostringstream;

void string(Stream& out, const std::string& value) {
    out << '"';
    for (unsigned char ch : value) {
        if (ch == '"' || ch == '\\') out << '\\';
        if (ch < 0x20) {
            char escaped[7];
            std::snprintf(escaped, sizeof escaped, "\\u%04x", unsigned(ch));
            out << escaped;
        } else {
            out << char(ch);
        }
    }
    out << '"';
}

template<class Range, class Emit>
void array(Stream& out, const Range& values, Emit emit) {
    out << '[';
    bool first = true;
    for (const auto& value : values) {
        if (!first) out << ',';
        emit(value);
        first = false;
    }
    out << ']';
}

void numbers(Stream& out, const std::vector<int32_t>& values) {
    array(out, values, [&](int n) { out << n; });
}

void named(Stream& out, const auto& def) {
    out << R"({"Name":)";
    string(out, def.Id);
    out << R"(,"DisplayName":)";
    string(out, def.DisplayName);
}

void team_json(Stream& out, const cw::Simulation& sim, int index) {
    const auto& team = sim.Team(index);
    out << R"({"gold":)" << team.Gold << R"(,"xp":)" << team.Xp
        << R"(,"age":)" << team.Age << R"(,"upgrading":)" << team.Upgrading
        << R"(,"upgradeLeft":)" << team.UpgradeTimeLeft
        << R"(,"baseHp":)" << team.BaseHp << R"(,"baseMaxHp":)" << team.BaseMaxHp
        << R"(,"queue":)";
    array(out, team.Queue, [&](const cw::QueueItem& item) {
        out << R"({"def":)" << item.Def << R"(,"progress":)" << item.Progress
            << R"(,"total":)" << sim.UnitTrainTime(index, item.Def) << '}';
    });
    out << R"(,"turrets":)";
    int slotIndex = 0;
    array(out, team.Turrets, [&](const cw::TurretSlot& slot) {
        out << R"({"unlocked":)" << slot.Unlocked << R"(,"def":)" << slot.Def
            << R"(,"level":)" << slot.Level << R"(,"upgradeCost":)"
            << sim.TurretUpgradeCost(index, slotIndex++) << '}';
    });
    out << R"(,"skillCooldown":)" << team.SkillCooldown << R"(,"economyLevel":)" << team.EconomyLevel
        << R"(,"offer":)";
    numbers(out, team.Offer);
    out << R"(,"pendingPicks":)" << team.PendingPicks << '}';
}

// Hash scalar bit patterns in little-endian order. Lengths delimit lists and
// use the same 32-bit width on native and wasm32; padding is never included.
class Digest {
    uint64_t value = 14695981039346656037ull;
public:
    template<class T> void add(T input) {
        using Bits = std::conditional_t<sizeof(T) == 8, uint64_t, uint32_t>;
        auto bits = std::bit_cast<Bits>(input);
        for (size_t i = 0; i < sizeof(bits); ++i) {
            value ^= bits & 0xffu;
            value *= 1099511628211ull;
            bits >>= 8;
        }
    }
    std::string hex() const {
        Stream out;
        out << std::hex << std::setw(16) << std::setfill('0') << value;
        return out.str();
    }
};
}

namespace mobile {
std::string static_json(const cw::GameData& data) {
    Stream out;
    const auto& r = data.Rules;
    out << R"({"rules":{"LaneLength":)" << r.LaneLength << R"(,"RowSpacing":)" << r.RowSpacing
        << R"(,"LaneRows":)" << r.LaneRows << R"(,"BaseHalfWidth":)" << r.BaseHalfWidth
        << R"(,"StartGold":)" << r.StartGold << R"(,"QueueCapacity":)" << r.QueueCapacity << R"(},"units":)";
    array(out, data.Units, [&](const cw::UnitDef& u) {
        named(out, u);
        out << R"(,"Age":)" << u.Age << R"(,"Role":")" << cw::ToString(u.Role)
            << R"(","Cost":)" << u.Cost << R"(,"TrainTime":)" << u.TrainTime
            << R"(,"IsChampion":)" << std::boolalpha << u.IsChampion << '}';
    });
    out << R"(,"ages":)";
    array(out, data.Ages, [&](const cw::AgeDef& age) {
        named(out, age);
        out << R"(,"Index":)" << age.Index << R"(,"GoldToEnter":)" << age.GoldToEnter
            << R"(,"XpToEnter":)" << age.XpToEnter << R"(,"trainSlots":)";
        numbers(out, data.UnitsForAge(age.Index));
        out << '}';
    });
    out << R"(,"turrets":)";
    array(out, data.Turrets, [&](const cw::TurretDef& turret) {
        named(out, turret);
        out << R"(,"Age":)" << turret.Age << R"(,"Cost":)" << turret.Cost
            << R"(,"MaxLevel":)" << turret.MaxLevel << '}';
    });
    out << R"(,"skills":)";
    array(out, data.Skills, [&](const cw::SkillDef& skill) {
        named(out, skill);
        out << R"(,"Age":)" << skill.Age << R"(,"Cost":)" << skill.Cost << '}';
    });
    out << '}';
    return out.str();
}

std::string state_json(const cw::Simulation& sim) {
    Stream out;
    out << std::boolalpha << std::setprecision(std::numeric_limits<double>::max_digits10)
        << R"({"v":1,"t":)" << sim.Time() << R"(,"phase":)" << int(sim.Phase())
        << R"(,"winner":)" << sim.Winner() << R"(,"endReason":)" << int(sim.GetEndReason())
        << R"(,"suddenDeath":)" << sim.IsSuddenDeath() << R"(,"teams":[)";
    team_json(out, sim, 0);
    out << ',';
    team_json(out, sim, 1);
    out << R"(],"units":)";
    array(out, sim.Units(), [&](const cw::Unit& u) {
        out << R"({"id":)" << u.Id << R"(,"team":)" << u.Team << R"(,"def":)" << u.Def
            << R"(,"row":)" << u.Row << R"(,"x":)" << u.X << R"(,"hp":)" << std::clamp(u.Hp / u.MaxHp, 0.f, 1.f)
            << R"(,"state":)" << int(u.State) << R"(,"champion":)" << u.Champion
            << R"(,"rank":)" << u.Rank << R"(,"attackSeq":)" << int(u.AttackSeq)
            << R"(,"hitSeq":)" << int(u.HitSeq) << '}';
    });
    out << R"(,"projectiles":)";
    array(out, sim.Projectiles(), [&](const cw::Projectile& p) {
        out << R"({"id":)" << p.Id << R"(,"team":)" << p.Team << R"(,"x":)" << p.X << '}';
    });
    out << '}';
    return out.str();
}

std::string state_hash(const cw::Simulation& sim) {
    Digest hash;
    hash.add(sim.Time());
    hash.add(sim.Winner());
    for (int i = 0; i < cw::TeamCount; ++i) {
        const auto& team = sim.Team(i);
        hash.add(team.Gold);
        hash.add(team.Xp);
        hash.add(team.Age);
        hash.add(team.BaseHp);
        hash.add(team.EconomyLevel);
        hash.add(team.Stats.Kills);
        hash.add(team.Stats.UnitsTrained);
        hash.add(uint32_t(team.Doctrines.size()));
        for (auto pick : team.Doctrines) hash.add(pick);
    }
    hash.add(uint32_t(sim.Units().size()));
    for (const auto& unit : sim.Units()) {
        hash.add(unit.Id);
        hash.add(unit.Team);
        hash.add(unit.Def);
        hash.add(unit.Row);
        hash.add(unit.X);
        hash.add(unit.Hp);
        hash.add(uint32_t(unit.State));
    }
    hash.add(uint32_t(sim.Projectiles().size()));
    for (const auto& p : sim.Projectiles()) {
        hash.add(p.Id);
        hash.add(p.X);
    }
    return hash.hex();
}
}
