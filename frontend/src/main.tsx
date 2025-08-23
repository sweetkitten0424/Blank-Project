import React from 'react';
import ReactDOM from 'react-dom/client';

const App = () => (
  <div style={{ width: '100vw', height: '100vh', background: '#111', color: 'white' }}>
    <h1>Vectaria Clone MVP</h1>
    <p>Three.js canvas and game UI coming soon...</p>
  </div>
);

ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(<App />);