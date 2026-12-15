cmake_minimum_required(VERSION 3.22.1)
project("bo2_discord_jni")

# Descomprime el Discord Social SDK aquí: app/src/main/cpp/discord_social_sdk/
set(DISCORD_SDK_DIR "${CMAKE_CURRENT_SOURCE_DIR}/discord_social_sdk")

if(NOT EXISTS "${DISCORD_SDK_DIR}/include/discordpp.h")
    message(FATAL_ERROR "Falta discord_social_sdk/include/discordpp.h. Descarga el Discord Social SDK del Developer Portal y colócalo en app/src/main/cpp/discord_social_sdk/")
endif()

add_library(discord_partner_sdk SHARED IMPORTED)
set_target_properties(discord_partner_sdk PROPERTIES
    IMPORTED_LOCATION "${DISCORD_SDK_DIR}/lib/android/${ANDROID_ABI}/libdiscord_partner_sdk.so"
)

add_library(bo2_discord_jni SHARED discord_jni.cpp)

target_include_directories(bo2_discord_jni PRIVATE
    "${DISCORD_SDK_DIR}/include"
)

find_library(log-lib log)

target_link_libraries(bo2_discord_jni
    discord_partner_sdk
    ${log-lib}
)
