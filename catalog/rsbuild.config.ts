import { defineConfig } from '@rsbuild/core';
import { pluginReact } from '@rsbuild/plugin-react';
import { pluginModuleFederation } from '@module-federation/rsbuild-plugin';
import { withZephyr } from 'zephyr-rsbuild-plugin';
import pkg from './package.json';

export default defineConfig(({ command }) => ({
  source: {
    // Version badge: each app ships its own package.json version (research R4).
    define: { __APP_VERSION__: JSON.stringify(pkg.version) },
  },
  output: {
    // Load chunks relative to wherever this remote is served from (localhost or Zephyr edge).
    assetPrefix: 'auto',
  },
  plugins: [
    pluginReact(),
    pluginModuleFederation({
      name: 'print3d_catalog',
      filename: 'remoteEntry.js',
      // Contract: specs/001-3d-print-quote/contracts/exposed-modules.md
      exposes: {
        './Catalog': './src/Catalog.tsx',
      },
      shared: {
        react: { singleton: true },
        'react-dom': { singleton: true },
      },
      // Type generation fails on Windows (TYPE-001); host declares remote types by hand (research R3).
      dts: false,
    }),
    // Deploy to Zephyr only on `rsbuild build`; `rsbuild dev` stays local (research R11).
    ...(command === 'build' ? [withZephyr()] : []),
  ],
  server: {
    port: 3002,
  },
}));
