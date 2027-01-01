/* Entry point for the WebAssembly builds: runs a tool on one file. */
#include <stdio.h>

int tool_main(int argc, char *argv[]);

int run_tool(char *path) {
    char *argv[] = {"tool", path, NULL};
    int code = tool_main(2, argv);
    fflush(NULL);
    return code;
}
