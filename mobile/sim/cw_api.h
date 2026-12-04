#pragma once

#include <stdint.h>

#ifdef __cplusplus
extern "C" {
#endif

/* One loaded dataset and one active match per module. String views are owned
   by the module. Copy a view before the next call to its getter or cw_load. */
int cw_load(const char* data_dir);
const char* cw_last_error(void);
int cw_new_match(uint32_t seed, int ai_difficulty, int mode);
int cw_command(int type, int a, int b, float x);
int cw_check(int type, int a, int b, float x);
int cw_step(int ticks);
const char* cw_state_json(void);
const char* cw_static_json(void);
const char* cw_state_hash(void);
int cw_debug_grant(int team, double gold, double xp);

#ifdef __cplusplus
}
#endif
