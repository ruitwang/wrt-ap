#!/bin/sh
set -eu

echo "[1/3] Stopping and disabling fit-ap-agent ..."
if [ -x /etc/init.d/fit-ap-agent ]; then
	/etc/init.d/fit-ap-agent stop 2>/dev/null || true
	/etc/init.d/fit-ap-agent disable 2>/dev/null || true
fi

echo "[2/3] Removing fit-ap files ..."
rm -f \
	/etc/config/fit_ap \
	/etc/hotplug.d/net/99-fit-ap-offload \
	/etc/init.d/fit-ap-agent \
	/etc/uci-defaults/99-fit-ap \
	/usr/libexec/fit-ap-agent \
	/usr/libexec/fit-ap-offload \
	/usr/libexec/rpcd/luci.fit-ap \
	/usr/share/luci/menu.d/luci-app-fit-ap.json \
	/usr/share/rpcd/acl.d/luci-app-fit-ap.json \
	/www/luci-static/resources/view/services/fit-ap.js

echo "[3/3] Refreshing rpcd and LuCI cache ..."
rm -f /tmp/luci-indexcache* /tmp/luci-modulecache/* 2>/dev/null || true
/etc/init.d/rpcd restart 2>/dev/null || true

echo "Done! fit-ap uninstalled."
