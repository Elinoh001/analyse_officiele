import React from 'react';

const Footer = () => {
  return (
    <footer className="bg-white border-t border-gray-200">
      <div className="max-w-7xl mx-auto py-6 px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row justify-between items-center">
          <div className="mb-4 md:mb-0">
            <p className="text-sm text-gray-500">
              © {new Date().getFullYear()} Analyse des Résultats CEPE/BEPC. Tous droits réservés.
            </p>
          </div>
          
          <div className="flex space-x-6">
            <a href="/a-propos" className="text-sm text-gray-500 hover:text-gray-700">
              À propos
            </a>
            <a href="/contact" className="text-sm text-gray-500 hover:text-gray-700">
              Contact
            </a>
            <a href="/privacy" className="text-sm text-gray-500 hover:text-gray-700">
              Confidentialité
            </a>
            <a href="/terms" className="text-sm text-gray-500 hover:text-gray-700">
              Conditions
            </a>
          </div>
        </div>
        
        <div className="mt-4 text-center md:text-left">
          <p className="text-xs text-gray-400">
            Version 1.0.0 • Développé avec Django et React
          </p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;