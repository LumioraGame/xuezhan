#include "cw_api.h"
#include "test_json.h"

int main(int argc, char** argv) {
    require(argc == 2, "expected data directory");
    require(cw_load(argv[1]) == 0, "load real data");
    for (unsigned seed = 1; seed <= 20; ++seed) {
        require(cw_new_match(seed, 1, 1) == 0, "start Normal vs Normal");
        require(cw_step(36000) == 2, "match did not end");
        const auto state = parse(cw_state_json());
        std::printf("{\"seed\":%u,\"winner\":%.0f,\"t\":%.17g,\"hash\":\"%s\"}\n",
            seed, field(state, "winner").N, field(state, "t").N, cw_state_hash());
    }
}
