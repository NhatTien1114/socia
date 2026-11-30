const path = require('path')
const { getDefaultConfig } = require('expo/metro-config')
const config = getDefaultConfig(__dirname)
config.watchFolders = [
  ...config.watchFolders,
  path.resolve(__dirname, '../frontend/src'),
]
module.exports = config
