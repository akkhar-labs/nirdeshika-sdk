#ifndef NIRDESHIKA_INSTALLER_H
#define NIRDESHIKA_INSTALLER_H

#include <stdbool.h>

bool try_install_boyon(const char *sdk_root);
bool try_install_shimu(const char *sdk_root);
bool try_install_self(const char *exe_path);

#endif