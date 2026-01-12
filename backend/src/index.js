import React from 'react';
import { createRoot } from 'react-dom/client';
import './styles/tailwind.css';
import App from './App';

// Trouver l'élément root
const container = document.getElementById('root');

if (!container) {
  // Créer un message d'erreur si #root n'existe pas
  document.body.innerHTML = `
    <div style="padding: 40px; text-align: center; font-family: Arial, sans-serif;">
      <h1 style="color: #dc2626;">Erreur : Élément #root non trouvé</h1>
      <p>Vérifiez que index.html contient &lt;div id="root"&gt;&lt;/div&gt;</p>
    </div>
  `;
} else {
  // Créer le root React
  const root = createRoot(container);
  
  // Rendre l'application
  root.render(
    <React.StrictMode>
      <App />
    </React.StrictMode>
  );
  
  // Masquer l'écran de chargement
  const loadingScreen = document.getElementById('loading');
  if (loadingScreen) {
    loadingScreen.style.display = 'none';
  }
}