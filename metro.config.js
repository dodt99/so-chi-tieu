const { getDefaultConfig } = require('expo/metro-config');

/** @type {import('expo/metro-config').MetroConfig} */
const config = getDefaultConfig(__dirname);

// Chỉ dành cho bản web, nơi SQLite chạy bằng WebAssembly. iOS và Android có SQLite native.
config.resolver.assetExts.push('wasm');

module.exports = config;
