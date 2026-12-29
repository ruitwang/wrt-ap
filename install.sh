#!/bin/sh
set -eu

BASE_DIR="$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)"
ROOTFS_DIR="$BASE_DIR/rootfs"
CONVERT_AP=0

for arg in "$@"; do
	case "$arg" in
		--convert-ap) CONVERT_AP=1 ;;
	esac
done

if [ ! -d "$ROOTFS_DIR" ]; then
	echo "Error: rootfs directory not found in $BASE_DIR" >&2
	exit 1
fi

echo "[1/4] Copying fit-ap files to / ..."
cp -af "$ROOTFS_DIR"/. /

echo "[2/4] Setting executable permissions ..."
chmod 755 \
	/etc/init.d/fit-ap-agent \
	/etc/uci-defaults/99-fit-ap \
	/etc/hotplug.d/net/99-fit-ap-offload \
	/usr/libexec/fit-ap-agent \
	/usr/libexec/fit-ap-offload \
	/usr/libexec/rpcd/luci.fit-ap

echo "[3/4] Enabling fit-ap-agent ..."
if [ "$CONVERT_AP" = "1" ]; then
	echo "Running full AP conversion (99-fit-ap: DHCP LAN, disable firewall/dnsmasq) ..."
	sh /etc/uci-defaults/99-fit-ap
else
	if [ -f /usr/share/ucode/luci/dispatcher.uc ]; then
		sed -i 's/SameSite=strict/SameSite=lax/g' /usr/share/ucode/luci/dispatcher.uc
	fi
	/etc/init.d/fit-ap-agent enable
	/etc/init.d/fit-ap-agent restart 2>/dev/null || /etc/init.d/fit-ap-agent start
fi

echo "[4/4] Refreshing rpcd and LuCI cache ..."
rm -f /tmp/luci-indexcache* /tmp/luci-modulecache/* 2>/dev/null || true
/etc/init.d/rpcd restart 2>/dev/null || true

echo "Done! fit-ap installed successfully."
