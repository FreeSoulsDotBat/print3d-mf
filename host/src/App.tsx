import { lazy } from 'react';
import { RemoteSection } from './RemoteSection';
import './App.css';

// Each remote is downloaded at runtime, only when its section renders.
// Locally: from localhost (rsbuild.config.ts). Deployed: from Zephyr (zephyr:dependencies).
const Catalog = lazy(() => import('print3d_catalog/Catalog'));
const Quote = lazy(() => import('print3d_quote/Quote'));

const App = () => (
  <div className="p3d-host-page">
    <header className="p3d-host-header">
      <span className="p3d-host-logo" aria-hidden="true">⬢</span>
      <div>
        <h1>TruthsForge Print Lab</h1>
        <p>Pick a model or enter your own part to get an instant 3D printing quote.</p>
      </div>
    </header>

    <main className="p3d-host-grid">
      <RemoteSection title="Catalog" remote={Catalog} />
      <RemoteSection title="Quote" remote={Quote} />
    </main>

    <footer className="p3d-host-footer">
      Host shell composing independently deployed micro-frontends · Module Federation + Zephyr Cloud
    </footer>
  </div>
);

export default App;
