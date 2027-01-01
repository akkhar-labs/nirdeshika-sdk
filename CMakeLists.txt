cmake_minimum_required(VERSION 3.10)
project(nirdeshika-sdk VERSION 1.0.1 LANGUAGES C)

set(CMAKE_C_STANDARD 11)
set(CMAKE_C_STANDARD_REQUIRED ON)

include_directories(include)

add_executable(nirdeshika
    src/main.c
     src/detector.c
     src/installer.c
     src/pipeline.c
)