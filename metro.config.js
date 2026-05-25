// metro.config.js
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// Forces Metro to look for modern web bundles correctly
config.resolver.sourceExts.push('mjs'); 

module.exports = config;