#include "detector.h"
#include <stdlib.h>
#include <string.h>

bool is_boyon_installed(void) {
    int ret = system("command -v boyon > /dev/null 2>&1");
    return ret == 0;
}

bool is_shimu_installed(void) {
    int ret = system("command -v shimu > /dev/null 2>&1");
    return ret == 0;
}