const { getDefaultConfig } = require("expo/metro-config");
const { withNativeWind } = require("nativewind/metro");

const config = getDefaultConfig(__dirname);

// pnpm hoists dependencies into the workspace root via symlinks; Metro needs
// symlink resolution enabled (and the workspace root on its watch list) to
// find them from apps/mobile's node_modules.
config.resolver.unstable_enableSymlinks = true;
config.watchFolders = [require("path").resolve(__dirname, "../..")];

module.exports = withNativeWind(config, { input: "./global.css" });
