#pragma once

#include "Sim/Simulation.h"

namespace mobile {
std::string static_json(const cw::GameData& data);
std::string state_json(const cw::Simulation& sim);
std::string state_hash(const cw::Simulation& sim);
}
