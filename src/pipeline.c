#include "pipeline.h"
#include "detector.h"
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <unistd.h>

#include <limits.h>

#ifdef _WIN32
#define OPEN_CMD "start \"\" \"%s\""
#elif defined(__APPLE__)
#define OPEN_CMD "open \"%s\""
#else
#define OPEN_CMD "xdg-open \"%s\""
#endif

static const char *SIMULATION_OUTPUT = "সিমুলেটর_ফলাফল.txt";

static bool file_exists(const char *path) {
    return access(path, F_OK) == 0;
}

static void replace_extension(const char *input, char *output, size_t output_size) {
    const char *last_slash = strrchr(input, '/');
    const char *filename;
    size_t dir_len;

    if (last_slash) {
        filename = last_slash + 1;
        dir_len = (size_t)(filename - input);
    } else {
        filename = input;
        dir_len = 0;
    }

    char name_copy[PATH_MAX];
    strncpy(name_copy, filename, sizeof(name_copy) - 1);
    name_copy[sizeof(name_copy) - 1] = '\0';

    char *dot = strrchr(name_copy, '.');
    if (dot) {
        *dot = '\0';
    }

    if (dir_len > 0) {
        snprintf(output, output_size, "%.*s%s.ব", (int)dir_len, input, name_copy);
    } else {
        snprintf(output, output_size, "%s.ব", name_copy);
    }
}

bool run_pipeline(const char *input_file, const char *sdk_root) {
    if (!file_exists(input_file)) {
        printf("[ERROR] Input file not found: %s\n", input_file);
        return false;
    }

    printf("[INFO] Assembling program...\n");

    char cmd[PATH_MAX + 64];
    int n = snprintf(cmd, sizeof(cmd), "boyon \"%s\" 2>&1", input_file);
    if (n < 0 || n >= (int)sizeof(cmd)) {
        printf("[ERROR] Command too long.\n");
        return false;
    }

    int ret = system(cmd);
    if (ret != 0) {
        printf("[ERROR] Assembly failed (boyon exited with code %d).\n", ret);
        return false;
    }

    printf("[INFO] Assembly complete.\n");

    char assembled_file[PATH_MAX];
    replace_extension(input_file, assembled_file, sizeof(assembled_file));

    if (!file_exists(assembled_file)) {
        printf("[ERROR] Assembly output not found: %s\n", assembled_file);
        return false;
    }

    printf("[INFO] Simulating...\n");

    n = snprintf(cmd, sizeof(cmd), "shimu \"%s\" 2>&1", assembled_file);
    if (n < 0 || n >= (int)sizeof(cmd)) {
        printf("[ERROR] Command too long.\n");
        return false;
    }

    ret = system(cmd);
    if (ret != 0) {
        printf("[ERROR] Simulation failed (shimu exited with code %d).\n", ret);
        return false;
    }

    printf("[INFO] Simulation complete.\n");

    char output_path[PATH_MAX];
    snprintf(output_path, sizeof(output_path), "%s/%s", sdk_root, SIMULATION_OUTPUT);

    if (file_exists(output_path)) {
        printf("[INFO] Opening output file...\n");

        char open_cmd[PATH_MAX + 32];
        n = snprintf(open_cmd, sizeof(open_cmd), OPEN_CMD, output_path);
        if (n >= 0 && n < (int)sizeof(open_cmd)) {
            system(open_cmd);
        }

        printf("\nResult saved in: %s\n", output_path);
    }

    return true;
}