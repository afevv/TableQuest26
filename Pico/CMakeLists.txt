# Generated Cmake Pico project file

cmake_minimum_required(VERSION 3.13)

set(CMAKE_C_STANDARD 11)
set(CMAKE_CXX_STANDARD 17)
set(CMAKE_EXPORT_COMPILE_COMMANDS ON)

# Initialise pico_sdk from installed location
# (note this can come from environment, CMake cache etc)

# == DO NOT EDIT THE FOLLOWING LINES for the Raspberry Pi Pico VS Code Extension to work ==
if(WIN32)
    set(USERHOME $ENV{USERPROFILE})
else()
    set(USERHOME $ENV{HOME})
endif()
set(sdkVersion 2.3.1)
set(toolchainVersion 15_2_Rel1)
set(picotoolVersion 2.3.1)
set(picoVscode ${USERHOME}/.pico-sdk/cmake/pico-vscode.cmake)
if (EXISTS ${picoVscode})
    include(${picoVscode})
endif()
# ====================================================================================
set(PICO_BOARD pico_w CACHE STRING "Board type")

# Pull in Raspberry Pi Pico SDK (must be before project)
include(pico_sdk_import.cmake)

# Santiago's workaround (from his Santiago-MQTT branch): university-managed PCs may
# block the unsigned prebuilt Pico tools. Set this environment variable to build
# the host tools locally with MSVC instead.
if(DEFINED ENV{TABLEQUEST_BUILD_PICO_TOOLS})
    set(pioasm_DIR "${CMAKE_BINARY_DIR}/host-tools/pioasm")
    set(PICO_NO_PICOTOOL 1 CACHE BOOL "Skip blocked prebuilt picotool" FORCE)
endif()

project(Pico C CXX ASM)

# Initialise the Raspberry Pi Pico SDK
pico_sdk_init()

# Add executable. Default name is the project name, version 0.1

add_executable(Pico Pico.cpp )

# Turns the LED's PIO program into ws2812.pio.h
pico_generate_pio_header(Pico ${CMAKE_CURRENT_LIST_DIR}/ws2812.pio)

pico_set_program_name(Pico "Pico")
pico_set_program_version(Pico "0.1")

# Modify the below lines to enable/disable output over UART/USB
pico_enable_stdio_uart(Pico 0)
pico_enable_stdio_usb(Pico 1)

# Add the standard library to the build
target_link_libraries(Pico
        pico_stdlib)

# Add the standard include files to the build
target_include_directories(Pico PRIVATE
        ${CMAKE_CURRENT_LIST_DIR}
)

# Add any user requested libraries
target_link_libraries(Pico 
        hardware_i2c
        hardware_pwm
        hardware_pio
        pico_cyw43_arch_lwip_threadsafe_background
        pico_lwip_mqtt
        )

pico_add_extra_outputs(Pico)

