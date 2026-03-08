import React from 'react';
import ReactDOM from 'react-dom/client';
import PythonLearningPlatform from './PythonLearningPlatform';

// Polyfill window.storage using localStorage
window.storage = {
  get: async (key) => {
    const value = localStorage.getItem(key);
    return value ? { value } : null;
  },
  set: async (key, value) => {
    localStorage.setItem(key, value);
  },
};

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(
  <React.StrictMode>
    <PythonLearningPlatform />
  </React.StrictMode>
);
