#include <stdio.h>
#include <stdbool.h>
#include <stdint.h>
#include <stdlib.h>
#include <string.h>
#include <libgen.h>
#include <unistd.h>
#include <limits.h>
#include "detector.h"
#include "installer.h"
#include "pipeline.h"

#ifdef __APPLE__
#include <mach-o/dyld.h>
#endif

#define VERSION "1.0.1"

/* Full path of this program, also when it was started by name through PATH. */
static bool get_exe_path(const char *argv0, char *out) {
#if defined(__linux__)
    if (realpath("/proc/self/exe", out) != NULL) return true;
#elif defined(__APPLE__)
    char raw[PATH_MAX];
    uint32_t size = sizeof(raw);
    if (_NSGetExecutablePath(raw, &size) == 0 && realpath(raw, out) != NULL) return true;
#endif
    return realpath(argv0, out) != NULL;
}

static void print_usage(const char *program) {
    printf("Usage: %s [--compute] <file.বয়ন>\n", program);
    printf("       %s --help\n", program);
    printf("       %s --version\n", program);
    printf("\n");
    printf("Assemble and simulate a Bengali-language assembly program.\n");
    printf("\n");
    printf("Commands:\n");
    printf("  --compute, -c    Run the full assembly-to-simulation pipeline\n");
    printf("  --help, -h       Show this help message\n");
    printf("  --version, -v    Show version information\n");
    printf("\n");
    printf("Examples:\n");
    printf("  %s --compute প্রোগ্রাম.বয়ন\n", program);
    printf("  %s -c প্রোগ্রাম.বয়ন\n", program);
    printf("  %s --help\n", program);
    printf("  %s --version\n", program);
}

static void resolve_sdk_root(const char *argv0, char *root, size_t root_size) {
    char resolved[PATH_MAX];
    if (!get_exe_path(argv0, resolved)) {
        strncpy(root, ".", root_size);
        return;
    }
    char *dir = dirname(resolved);
    char cwd[PATH_MAX];
    if (getcwd(cwd, sizeof(cwd)) == NULL) {
        strncpy(root, ".", root_size);
        return;
    }
    if (dir[0] != '/') {
        char tmp[PATH_MAX + PATH_MAX];
        snprintf(tmp, sizeof(tmp), "%s/%s", cwd, dir);
        if (realpath(tmp, resolved) == NULL) {
            strncpy(root, ".", root_size);
            return;
        }
        dir = resolved;
    }
    strncpy(root, dir, root_size);
    root[root_size - 1] = '\0';

    char marker[PATH_MAX];
    snprintf(marker, sizeof(marker), "%s/CMakeLists.txt", root);
    if (access(marker, F_OK) == 0) return;

    snprintf(marker, sizeof(marker), "%s/../CMakeLists.txt", root);
    char parent[PATH_MAX];
    if (realpath(marker, parent) != NULL) {
        char *p = dirname(parent);
        strncpy(root, p, root_size);
        root[root_size - 1] = '\0';
    }
}

static bool ensure_tools(const char *sdk_root) {
    printf("[INFO] Checking Boyon assembler...\n");
    if (is_boyon_installed()) {
        printf("[INFO] Boyon found.\n");
    } else {
        printf("[INFO] Boyon not found. Attempting auto-install...\n");
        if (!try_install_boyon(sdk_root) || !is_boyon_installed()) {
            printf("[ERROR] Boyon could not be installed.\n");
            return false;
        }
        printf("[INFO] Boyon installed successfully.\n");
    }

    printf("[INFO] Checking Shimu simulator...\n");
    if (is_shimu_installed()) {
        printf("[INFO] Shimu found.\n");
    } else {
        printf("[INFO] Shimu not found. Attempting auto-install...\n");
        if (!try_install_shimu(sdk_root) || !is_shimu_installed()) {
            printf("[ERROR] Shimu could not be installed.\n");
            return false;
        }
        printf("[INFO] Shimu installed successfully.\n");
    }

    return true;
}

int main(int argc, char *argv[]) {
    setvbuf(stdout, NULL, _IOLBF, 0);
    prepare_path();

    char exe_path[PATH_MAX];
    if (get_exe_path(argv[0], exe_path)) {
        try_install_self(exe_path);
    }

    if (argc < 2) {
        print_usage(argv[0]);
        return 1;
    }

    const char *input_file = NULL;
    int compute = 0;

    for (int i = 1; i < argc; i++) {
        if (strcmp(argv[i], "--help") == 0 || strcmp(argv[i], "-h") == 0) {
            print_usage(argv[0]);
            return 0;
        } else if (strcmp(argv[i], "--version") == 0 || strcmp(argv[i], "-v") == 0) {
            printf("nirdeshika-sdk version %s\n", VERSION);
            return 0;
        } else if (strcmp(argv[i], "--compute") == 0 || strcmp(argv[i], "-c") == 0) {
            compute = 1;
        } else if (argv[i][0] == '-') {
            printf("[ERROR] Unknown option: %s\n", argv[i]);
            print_usage(argv[0]);
            return 1;
        } else {
            input_file = argv[i];
        }
    }

    if (input_file == NULL) {
        printf("[ERROR] No input file specified.\n");
        print_usage(argv[0]);
        return 1;
    }

    if (!compute) {
        printf("[ERROR] The --compute (or -c) flag is required to run the pipeline.\n");
        print_usage(argv[0]);
        return 1;
    }

    char sdk_root[PATH_MAX];
    resolve_sdk_root(argv[0], sdk_root, sizeof(sdk_root));

    if (!ensure_tools(sdk_root)) {
        return 1;
    }

    printf("[INFO] Running pipeline on: %s\n", input_file);
    if (run_pipeline(input_file)) {
        printf("[INFO] Pipeline completed successfully.\n");
        return 0;
    } else {
        printf("[ERROR] Pipeline failed.\n");
        return 1;
    }
}