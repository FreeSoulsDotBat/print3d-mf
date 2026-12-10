import { MODEL_SELECTED_EVENT, type ModelSelectedDetail } from './events.ts';
import Quote from './Quote';

/** Sample payload following specs/001-3d-print-quote/contracts/events.md */
const SAMPLE_SELECTION: ModelSelectedDetail = {
  modelId: 'sample-bracket',
  modelName: 'Sample Bracket',
  weightGrams: 50,
  printHours: 2.5,
  suggestedMaterial: 'petg',
};

/**
 * Standalone page for developing and reviewing the quote remote in isolation (FR-018).
 * The button emits the same event the catalog emits, so the contract can be tested without it.
 */
const App = () => (
  <main style={{ maxWidth: 560, margin: '40px auto', padding: '0 16px' }}>
    <div
      style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 12,
        color: '#6b7590',
        fontFamily: 'system-ui, sans-serif',
      }}
    >
      <span>print3d-quote · standalone preview</span>
      <button
        type="button"
        onClick={() =>
          window.dispatchEvent(
            new CustomEvent<ModelSelectedDetail>(MODEL_SELECTED_EVENT, { detail: SAMPLE_SELECTION }),
          )
        }
      >
        Simulate catalog selection
      </button>
    </div>
    <Quote />
  </main>
);

export default App;
