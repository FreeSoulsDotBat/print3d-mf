import './App.css';
// Remote component exposed by print3d_quote
import QuoteButton from 'print3d_quote/button';

const App = () => {
  return (
    <div className="content">
      <h1>Rsbuild with React</h1>
      <p>Start building amazing things with Rsbuild.</p>
      <div>
        <QuoteButton />
      </div>
    </div>
  );
};

export default App;
