#include "cw_api.h"
#include "test_json.h"
#include "Sim/SimState.h"
#include <algorithm>

namespace {
mj::Value team() {
    return field(parse(cw_state_json()), "teams").Items.at(0);
}
void start() { require(cw_new_match(42, 1, 0) == 0, "start seed 42"); }
}

int main(int argc, char** argv) {
    require(argc == 2, "expected data directory");
    require(cw_load(argv[1]) == 0, "load data");
    const auto data = parse(cw_static_json());
    const auto& units = field(data, "units").Items;
    require(std::count_if(units.begin(), units.end(), [](const auto& u) {
        return !field(u, "IsChampion").B;
    }) == 15, "15 trainable units");
    require(field(data, "ages").Items.size() == 5, "5 ages");
    const auto& towers = field(data, "turrets").Items;
    require(towers.size() == 9, "9 turrets");
    require(field(data, "skills").Items.size() == 5, "5 skills");

    start();
    require(field(team(), "gold").N == 200, "start gold");
    const int train = int(cw::CommandType::Train);
    require(cw_check(train, 0, 0, 0) == 0 && field(team(), "gold").N == 200, "validation is read-only");
    require(cw_command(train, 0, 0, 0) == 0, "train");
    require(field(team(), "gold").N == 180 && field(team(), "queue").Items.size() == 1, "training cost and queue");
    start();
    require(cw_command(int(cw::CommandType::UpgradeAge), 0, 0, 0) == 5, "evolve needs XP");
    const auto rock = std::find_if(towers.begin(), towers.end(), [](const auto& turret) {
        return field(turret, "Name").S == "RockTower";
    });
    require(rock != towers.end(), "RockTower exists");
    require(cw_command(int(cw::CommandType::BuildTurret), 0, int(rock - towers.begin()), 0) == 0, "build RockTower");
    require(field(team(), "gold").N == 50, "turret cost");
    start();
    require(cw_step(30000) == int(cw::MatchPhase::Ended), "idle match ends");
    require(field(parse(cw_state_json()), "winner").N == 1, "AI wins");
}
