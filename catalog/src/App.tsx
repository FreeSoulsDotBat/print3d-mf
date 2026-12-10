import Catalog from './Catalog';

/** Standalone page for developing and reviewing the catalog remote in isolation (FR-018). */
const App = () => (
  <main style={{ maxWidth: 820, margin: '40px auto', padding: '0 16px' }}>
    <p style={{ color: '#9aa3b8', fontFamily: 'system-ui, sans-serif' }}>
      print3d-catalog · standalone preview
    </p>
    <Catalog />
  </main>
);

export default App;
