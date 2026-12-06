const path = require('path');
const { getDefaultConfig } = require('expo/metro-config');

const projectRoot = __dirname;
const config = getDefaultConfig(projectRoot);

// Ensure hoisted packages (react-native, expo-router, etc.) always resolve
// the mobile workspace's React 19 instead of the monorepo root's React 18 (used by apps/admin).
const mobileReactRoot = path.resolve(projectRoot, 'node_modules/react');
const upstreamResolveRequest = config.resolver.resolveRequest;
config.resolver.resolveRequest = (context, moduleName, platform) => {
  if (moduleName === 'react' || moduleName.startsWith('react/')) {
    const subPath = moduleName === 'react' ? '' : moduleName.slice('react'.length);
    return context.resolveRequest(
      { ...context, resolveRequest: upstreamResolveRequest },
      `${mobileReactRoot}${subPath}`,
      platform,
    );
  }
  if (upstreamResolveRequest) {
    return upstreamResolveRequest(context, moduleName, platform);
  }
  return context.resolveRequest(context, moduleName, platform);
};

module.exports = config;
