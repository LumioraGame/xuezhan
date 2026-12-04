cmake_minimum_required(VERSION 3.20)
project(cw_mobile LANGUAGES CXX)

set(repo "${CMAKE_CURRENT_SOURCE_DIR}/../..")
set(core "${repo}/Source/CivWar")
set(harness "${repo}/Tests/SimHarness")
set(data "${repo}/Content/Data")
add_compile_options(-Wall -Wextra -Wshadow -Werror -fno-exceptions -fno-rtti -ffp-contract=off)
set(CMAKE_CXX_STANDARD 20)
set(CMAKE_CXX_STANDARD_REQUIRED ON)
set(CMAKE_CXX_EXTENSIONS OFF)

add_library(cw_bridge STATIC cw_api.cpp snapshot.cpp
    "${core}/Sim/SimTypes.cpp" "${core}/Sim/Simulation.cpp"
    "${core}/Sim/SimulationCommands.cpp" "${core}/Sim/SimChampion.cpp"
    "${core}/Sim/SimAI.cpp" "${harness}/JsonDataLoader.cpp")
target_include_directories(cw_bridge PRIVATE "${core}" "${harness}")

if(EMSCRIPTEN)
    add_executable(cw_sim)
    target_link_libraries(cw_sim PRIVATE cw_bridge)
    set_target_properties(cw_sim PROPERTIES SUFFIX ".mjs"
        RUNTIME_OUTPUT_DIRECTORY "${CMAKE_CURRENT_SOURCE_DIR}/../src/generated")
    file(GLOB tables CONFIGURE_DEPENDS "${data}/*.json")
    set_property(TARGET cw_sim APPEND PROPERTY LINK_DEPENDS "${tables}")
    target_link_options(cw_sim PRIVATE --no-entry -sMODULARIZE=1 -sEXPORT_ES6=1
        -sENVIRONMENT=web,node -sALLOW_MEMORY_GROWTH=1 --embed-file "${data}@/data"
        "-sEXPORTED_FUNCTIONS=_cw_load,_cw_last_error,_cw_new_match,_cw_command,_cw_check,_cw_step,_cw_state_json,_cw_static_json,_cw_state_hash,_cw_debug_grant"
        "-sEXPORTED_RUNTIME_METHODS=cwrap,UTF8ToString")
else()
    enable_testing()
    foreach(target IN ITEMS api_tests parity_dump)
        add_executable(${target} "${target}.cpp")
        target_link_libraries(${target} PRIVATE cw_bridge)
        target_include_directories(${target} PRIVATE "${harness}" "${core}")
    endforeach()
    add_test(NAME bridge_contract COMMAND api_tests "${data}")
endif()
