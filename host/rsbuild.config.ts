import { defineConfig } from '@rsbuild/core';
import { pluginReact } from '@rsbuild/plugin-react';
import { pluginModuleFederation } from '@module-federation/rsbuild-plugin';
import { withZephyr } from 'zephyr-rsbuild-plugin';

export default defineConfig(({ command }) => ({
  html: {
    title: 'TruthsForge Print Lab',
  },
  plugins: [
    pluginReact(),
    pluginModuleFederation({
      name: 'print3d_host',
      // Local development only. On deploy, Zephyr rewrites these to the remotes'
      // `production` environments declared in package.json "zephyr:dependencies" (research R9).
      remotes: {
        print3d_catalog: 'print3d_catalog@http://localhost:3002/mf-manifest.json',
        print3d_quote: 'print3d_quote@http://localhost:3001/mf-manifest.json',
      },
      shared: {
        react: { singleton: true },
        'react-dom': { singleton: true },
      },
      // Do not contact every remote at startup to negotiate shared versions; use what is
      // already loaded. Otherwise one offline remote blanks the whole page (research R5).
      shareStrategy: 'loaded-first',
      // Remote types are declared in src/remotes.d.ts (research R3).
      dts: false,
    }),
    // Deploy to Zephyr only on `rsbuild build`; `rsbuild dev` stays local (research R11).
    ...(command === 'build' ? [withZephyr()] : []),
  ],
  server: {
    port: 3000,
  },
}));
