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

static bool local_bin_was_on_path = false;

static bool get_local_bin(char *out, size_t size) {
    const char *home = getenv("HOME");
    if (!home || !*home) {
        printf("[ERROR] HOME not set.\n");
        return false;
    }
    snprintf(out, size, "%s/.local/bin", home);
    return true;
}

static bool ensure_dir(const char *dir) {
    if (is_dir(dir)) return true;
    char cmd[PATH_MAX + 32];
    snprintf(cmd, sizeof(cmd), "mkdir -p \"%s\"", dir);
    if (system(cmd) != 0) {
        printf("[ERROR] Failed to create %s.\n", dir);
        return false;
    }
    return true;
}

/* Put ~/.local/bin on this process's PATH, so tools installed during this run
 * are usable right away, without restarting the shell. */
void prepare_path(void) {
    const char *home = getenv("HOME");
    if (!home || !*home) return;

    char local_bin[PATH_MAX];
    snprintf(local_bin, sizeof(local_bin), "%s/.local/bin", home);

    const char *path = getenv("PATH");
    if (!path) path = "/usr/local/bin:/usr/bin:/bin";

    size_t len = strlen(local_bin);
    for (const char *p = path; p; p = strchr(p, ':') ? strchr(p, ':') + 1 : NULL) {
        if (strncmp(p, local_bin, len) == 0 && (p[len] == ':' || p[len] == '\0')) {
            local_bin_was_on_path = true;
            return;
        }
    }

    size_t size = len + strlen(path) + 2;
    char *new_path = malloc(size);
    if (!new_path) return;
    snprintf(new_path, size, "%s:%s", path, local_bin);
    setenv("PATH", new_path, 1);
    free(new_path);
}

static bool file_mentions(const char *path, const char *needle) {
    FILE *f = fopen(path, "r");
    if (!f) return false;
    char line[4096];
    bool found = false;
    while (!found && fgets(line, sizeof(line), f)) {
        const char *start = line + strspn(line, " \t");
        found = *start != '#' && strstr(start, needle) != NULL;
    }
    fclose(f);
    return found;
}

/* Add ~/.local/bin to the user's shell config, at most once. */
static void persist_path(void) {
    static bool done = false;
    if (done || local_bin_was_on_path) return;
    done = true;

    const char *line = "export PATH=\"$HOME/.local/bin:$PATH\"";
    const char *rc_files[] = {".bashrc", ".zshrc", ".profile", NULL};
    bool configured = false;
    for (int i = 0; rc_files[i] != NULL; i++) {
        char rc_path[PATH_MAX];
        snprintf(rc_path, sizeof(rc_path), "%s/%s", getenv("HOME"), rc_files[i]);
        if (!path_exists(rc_path)) continue;
        if (file_mentions(rc_path, line)) {
            configured = true;
            continue;
        }
        /* .profile is only a fallback when there is no shell-specific file */
        if (configured && strcmp(rc_files[i], ".profile") == 0) continue;
        FILE *f = fopen(rc_path, "a");
        if (!f) continue;
        fprintf(f, "\n%s\n", line);
        fclose(f);
        printf("[INFO] Added ~/.local/bin to PATH in %s\n", rc_path);
        configured = true;
    }
    if (configured) {
        printf("[INFO] Open a new terminal to use 'nirdeshika' from anywhere.\n");
    } else {
        printf("[WARN] Could not update shell config. Add ~/.local/bin to your PATH manually.\n");
    }
}

static bool has_makefile(const char *dir) {
    char makefile_path[PATH_MAX * 2];
    snprintf(makefile_path, sizeof(makefile_path), "%s/Makefile", dir);
    if (path_exists(makefile_path)) return true;
    snprintf(makefile_path, sizeof(makefile_path), "%s/makefile", dir);
    if (path_exists(makefile_path)) return true;
    snprintf(makefile_path, sizeof(makefile_path), "%s/GNUmakefile", dir);
    return path_exists(makefile_path);
}

static bool build_repo(const char *repo_dir, const char *tool_name) {
    printf("[INFO] Building %s from %s...\n", tool_name, repo_dir);
    fflush(stdout);
    char cmd[PATH_MAX * 2 + 64];
    int n = snprintf(cmd, sizeof(cmd), "mkdir -p \"%s/bin\" && make -C \"%s\" 2>&1", repo_dir, repo_dir);
    if (n < 0 || n >= (int)sizeof(cmd)) {
        printf("[ERROR] Path too long.\n");
        return false;
    }
    int ret = system(cmd);
    if (ret != 0) {
        printf("[ERROR] Failed to build %s. Building needs make and gcc.\n", tool_name);
        return false;
    }
    return true;
}

static bool install_binary(const char *repo_dir, const char *tool_name) {
    char built_exe[PATH_MAX * 2];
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

    char local_bin[PATH_MAX];
    if (!get_local_bin(local_bin, sizeof(local_bin)) || !ensure_dir(local_bin)) return false;

    char dest[PATH_MAX * 2];
    snprintf(dest, sizeof(dest), "%s/%s", local_bin, tool_name);
    char cp_cmd[PATH_MAX * 4];
    snprintf(cp_cmd, sizeof(cp_cmd), "cp \"%s\" \"%s\"", built_exe, dest);
    if (system(cp_cmd) != 0) {
        printf("[ERROR] Failed to copy %s to %s.\n", tool_name, local_bin);
        return false;
    }
    printf("[INFO] %s copied to %s\n", tool_name, dest);
    persist_path();
    return true;
}

static bool is_source_repo(const char *dir) {
    return is_dir(dir) && has_makefile(dir);
}

/* Find a tool's source: a folder next to the SDK, then a copy downloaded
 * earlier, then a fresh download from GitHub. */
static bool locate_source(const char *sdk_root, const char *repo_name, char *out, size_t size) {
    snprintf(out, size, "%s/../%s", sdk_root, repo_name);
    if (is_source_repo(out)) return true;

    const char *home = getenv("HOME");
    if (!home || !*home) {
        printf("[ERROR] HOME not set.\n");
        return false;
    }
    char data_dir[PATH_MAX];
    snprintf(data_dir, sizeof(data_dir), "%s/.local/share/nirdeshika", home);
    snprintf(out, size, "%s/%s", data_dir, repo_name);
    if (is_source_repo(out)) return true;
    if (!ensure_dir(data_dir)) return false;

    printf("[INFO] Downloading %s from GitHub...\n", repo_name);
    fflush(stdout);
    if (system("command -v git > /dev/null 2>&1") != 0) {
        printf("[ERROR] git is not installed, so %s could not be downloaded.\n", repo_name);
        return false;
    }
    /* Clone to a temporary name, so an interrupted download is never reused. */
    char cmd[PATH_MAX * 6];
    snprintf(cmd, sizeof(cmd),
             "rm -rf \"%s.part\" && "
             "git clone --quiet --depth 1 https://github.com/Akkhar-Labs/%s.git \"%s.part\" && "
             "mv \"%s.part\" \"%s\"",
             out, repo_name, out, out, out);
    if (system(cmd) != 0) {
        printf("[ERROR] Could not download %s. Check your internet connection.\n", repo_name);
        return false;
    }
    return is_source_repo(out);
}

static bool try_install_tool(const char *sdk_root, const char *repo_name, const char *tool_name) {
    char repo_dir[PATH_MAX * 2];
    if (locate_source(sdk_root, repo_name, repo_dir, sizeof(repo_dir)) &&
        build_repo(repo_dir, tool_name) && install_binary(repo_dir, tool_name)) {
        return true;
    }
    printf("       To install %s manually:\n", repo_name);
    printf("         git clone https://github.com/Akkhar-Labs/%s\n", repo_name);
    printf("         make -C %s\n", repo_name);
    printf("         mkdir -p ~/.local/bin && cp %s/bin/%s ~/.local/bin/\n", repo_name, tool_name);
    return false;
}

bool try_install_boyon(const char *sdk_root) {
    return try_install_tool(sdk_root, "Boyon", "boyon");
}

bool try_install_shimu(const char *sdk_root) {
    return try_install_tool(sdk_root, "Shimu", "shimu");
}

bool try_install_self(const char *exe_path) {
    /* Installed system-wide (for example by APT): nothing to copy. */
    if (strncmp(exe_path, "/usr/", 5) == 0) return true;

    char local_bin[PATH_MAX];
    if (!get_local_bin(local_bin, sizeof(local_bin)) || !ensure_dir(local_bin)) return false;

    char dest[PATH_MAX * 2];
    snprintf(dest, sizeof(dest), "%s/nirdeshika", local_bin);
    char *resolved = realpath(dest, NULL);
    bool already_running_it = resolved && strcmp(resolved, exe_path) == 0;
    free(resolved);
    if (already_running_it) return true;

    /* Running a fresh build: install it, replacing any older copy. */
    bool existed = path_exists(dest);
    char cmd[PATH_MAX * 6];
    snprintf(cmd, sizeof(cmd), "cmp -s \"%s\" \"%s\" || cp -f \"%s\" \"%s\"",
             exe_path, dest, exe_path, dest);
    if (system(cmd) != 0) {
        printf("[ERROR] Failed to copy nirdeshika to %s.\n", local_bin);
        return false;
    }
    if (!existed) printf("[INFO] nirdeshika installed to %s\n", dest);
    persist_path();
    return true;
}
