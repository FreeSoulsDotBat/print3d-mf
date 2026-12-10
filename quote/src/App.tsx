import Quote from './Quote';

/** Standalone page for developing and reviewing the quote remote in isolation (FR-018). */
const App = () => (
  <main style={{ maxWidth: 560, margin: '40px auto', padding: '0 16px' }}>
    <p style={{ color: '#9aa3b8', fontFamily: 'system-ui, sans-serif' }}>
      print3d-quote · standalone preview
    </p>
    <Quote />
  </main>
);

export default App;
