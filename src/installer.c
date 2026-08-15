#include "installer.h"
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <unistd.h>
#include <libgen.h>
#include <sys/stat.h>
#include <limits.h>

static bool path_exists(const char *path) {
    struct stat st;
    return stat(path, &st) == 0;
}

static bool is_dir(const char *path) {
    struct stat st;
    return stat(path, &st) == 0 && S_ISDIR(st.st_mode);
}

static const char *sdk_root_to_repo_dir(const char *sdk_root, const char *repo_name) {
    static char repo_path[PATH_MAX];
    snprintf(repo_path, sizeof(repo_path), "%s/../%s", sdk_root, repo_name);
    char *resolved = realpath(repo_path, NULL);
    if (resolved) {
        strncpy(repo_path, resolved, sizeof(repo_path) - 1);
        repo_path[sizeof(repo_path) - 1] = '\0';
        free(resolved);
    }
    return repo_path;
}

static bool has_makefile(const char *dir) {
    char makefile_path[PATH_MAX];
    snprintf(makefile_path, sizeof(makefile_path), "%s/Makefile", dir);
    if (path_exists(makefile_path)) return true;
    snprintf(makefile_path, sizeof(makefile_path), "%s/makefile", dir);
    if (path_exists(makefile_path)) return true;
    snprintf(makefile_path, sizeof(makefile_path), "%s/GNUmakefile", dir);
    return path_exists(makefile_path);
}

static bool build_repo(const char *repo_dir, const char *tool_name) {
    printf("[INFO] Building %s from %s...\n", tool_name, repo_dir);
    char cmd[PATH_MAX + 64];
    int n = snprintf(cmd, sizeof(cmd), "make -C \"%s\" 2>&1", repo_dir);
    if (n < 0 || n >= (int)sizeof(cmd)) {
        printf("[ERROR] Path too long.\n");
        return false;
    }
    int ret = system(cmd);
    if (ret != 0) {
        printf("[ERROR] Failed to build %s (make exited with code %d).\n", tool_name, ret);
        return false;
    }
    return true;
}

static bool install_binary(const char *repo_dir, const char *tool_name) {
    char built_exe[PATH_MAX];
    const char *subdirs[] = {"", "/bin", "/build", "/src", NULL};
    int found = 0;
    for (int i = 0; subdirs[i] != NULL; i++) {
        snprintf(built_exe, sizeof(built_exe), "%s%s/%s", repo_dir, subdirs[i], tool_name);
        if (path_exists(built_exe)) {
            found = 1;
            break;
        }
    }
    if (!found) {
        snprintf(built_exe, sizeof(built_exe), "%s/%s", repo_dir, tool_name);
    }

    const char *home = getenv("HOME");
    if (!home) {
        printf("[ERROR] HOME not set.\n");
        return false;
    }

    char local_bin[PATH_MAX];
    snprintf(local_bin, sizeof(local_bin), "%s/.local/bin", home);

    if (!is_dir(local_bin)) {
        char mkdir_cmd[PATH_MAX + 32];
        snprintf(mkdir_cmd, sizeof(mkdir_cmd), "mkdir -p \"%s\"", local_bin);
        if (system(mkdir_cmd) != 0) {
            printf("[ERROR] Failed to create %s.\n", local_bin);
            return false;
        }
    }

    char dest[PATH_MAX];
    snprintf(dest, sizeof(dest), "%s/%s", local_bin, tool_name);
    char cp_cmd[PATH_MAX * 3 + 64];
    snprintf(cp_cmd, sizeof(cp_cmd), "cp \"%s\" \"%s\"", built_exe, dest);
    if (system(cp_cmd) != 0) {
        printf("[ERROR] Failed to copy %s to %s.\n", tool_name, local_bin);
        return false;
    }
    printf("[INFO] %s copied to %s\n", tool_name, dest);

    char check_path_cmd[512];
    snprintf(check_path_cmd, sizeof(check_path_cmd),
             "echo \"$PATH\" | tr ':' '\\n' | grep -Fxq \"%s\"", local_bin);
    if (system(check_path_cmd) != 0) {
        const char *rc_files[] = {".bashrc", ".profile", NULL};
        int appended = 0;
        for (int i = 0; rc_files[i] != NULL; i++) {
            char rc_path[PATH_MAX];
            snprintf(rc_path, sizeof(rc_path), "%s/%s", home, rc_files[i]);
            if (path_exists(rc_path)) {
                char append_cmd[PATH_MAX + 128];
                snprintf(append_cmd, sizeof(append_cmd),
                         "echo 'export PATH=\"$HOME/.local/bin:$PATH\"' >> \"%s\"", rc_path);
                if (system(append_cmd) == 0) {
                    printf("[INFO] Added ~/.local/bin to PATH in %s\n", rc_path);
                    appended = 1;
                    break;
                }
            }
        }
        if (!appended) {
            printf("[WARN] Could not update shell config. Add ~/.local/bin to your PATH manually.\n");
        }
    }

    char verify_cmd[256];
    snprintf(verify_cmd, sizeof(verify_cmd), "command -v %s > /dev/null 2>&1", tool_name);
    if (system(verify_cmd) == 0) {
        printf("[ OK ] %s is installed and on PATH.\n", tool_name);
        return true;
    } else {
        printf("[ OK ] %s installed to ~/.local/bin/. Restart your shell or run\n", tool_name);
        printf("       source ~/.bashrc\n");
        printf("       to use it from anywhere.\n");
        return true;
    }
}

bool try_install_boyon(const char *sdk_root) {
    const char *repo_dir = sdk_root_to_repo_dir(sdk_root, "Boyon");
    if (!is_dir(repo_dir) || !has_makefile(repo_dir)) {
        printf("[INFO] Boyon source repo not found at %s.\n", repo_dir);
        printf("       To install Boyon manually:\n");
        printf("         1. Clone from: https://github.com/Akkhar-Labs/Boyon\n");
        printf("         2. Run 'make' in the Boyon directory\n");
        printf("         3. Add Boyon to your PATH\n");
        return false;
    }
    if (!build_repo(repo_dir, "boyon")) return false;
    return install_binary(repo_dir, "boyon");
}

bool try_install_self(const char *exe_path) {
    char verify_cmd[256];
    snprintf(verify_cmd, sizeof(verify_cmd), "command -v nirdeshika > /dev/null 2>&1");
    if (system(verify_cmd) == 0) {
        return true;
    }

    const char *home = getenv("HOME");
    if (!home) {
        printf("[ERROR] HOME not set.\n");
        return false;
    }

    char local_bin[PATH_MAX];
    snprintf(local_bin, sizeof(local_bin), "%s/.local/bin", home);

    if (!is_dir(local_bin)) {
        char mkdir_cmd[PATH_MAX + 32];
        snprintf(mkdir_cmd, sizeof(mkdir_cmd), "mkdir -p \"%s\"", local_bin);
        if (system(mkdir_cmd) != 0) {
            printf("[ERROR] Failed to create %s.\n", local_bin);
            return false;
        }
    }

    char dest[PATH_MAX];
    snprintf(dest, sizeof(dest), "%s/nirdeshika", local_bin);
    char cp_cmd[PATH_MAX * 3 + 64];
    snprintf(cp_cmd, sizeof(cp_cmd), "cp \"%s\" \"%s\"", exe_path, dest);
    if (system(cp_cmd) != 0) {
        printf("[ERROR] Failed to copy nirdeshika to %s.\n", local_bin);
        return false;
    }

    char check_path_cmd[512];
    snprintf(check_path_cmd, sizeof(check_path_cmd),
             "echo \"$PATH\" | tr ':' '\\n' | grep -Fxq \"%s\"", local_bin);
    if (system(check_path_cmd) != 0) {
        const char *rc_files[] = {".bashrc", ".profile", NULL};
        int appended = 0;
        for (int i = 0; rc_files[i] != NULL; i++) {
            char rc_path[PATH_MAX];
            snprintf(rc_path, sizeof(rc_path), "%s/%s", home, rc_files[i]);
            if (path_exists(rc_path)) {
                char append_cmd[PATH_MAX + 128];
                snprintf(append_cmd, sizeof(append_cmd),
                         "echo 'export PATH=\"$HOME/.local/bin:$PATH\"' >> \"%s\"", rc_path);
                if (system(append_cmd) == 0) {
                    appended = 1;
                    break;
                }
            }
        }
        if (!appended) {
            printf("[WARN] Could not update shell config. Add ~/.local/bin to your PATH manually.\n");
        }
    }

    printf("nirdeshika has been installed globally. You can now use nirdeshika from anywhere.\n");
    return true;
}

bool try_install_shimu(const char *sdk_root) {
    const char *repo_dir = sdk_root_to_repo_dir(sdk_root, "Shimu");
    if (!is_dir(repo_dir) || !has_makefile(repo_dir)) {
        printf("[INFO] Shimu source repo not found at %s.\n", repo_dir);
        printf("       To install Shimu manually:\n");
        printf("         1. Clone from: https://github.com/Akkhar-Labs/Shimu\n");
        printf("         2. Run 'make' in the Shimu directory\n");
        printf("         3. Add Shimu to your PATH\n");
        return false;
    }
    if (!build_repo(repo_dir, "shimu")) return false;
    return install_binary(repo_dir, "shimu");
}