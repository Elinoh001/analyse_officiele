import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Bars3Icon, UserCircleIcon } from '@heroicons/react/24/outline';

const Navbar = () => {
  const location = useLocation();
  const currentPath = location.pathname;

  const isCEPE = currentPath.includes('/cepe');
  const isBEPC = currentPath.includes('/bepc');

  return (
    <nav className="bg-white shadow-md border-b border-gray-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16">
          <div className="flex items-center">
            <button className="p-2 rounded-md text-gray-400 hover:text-gray-500 hover:bg-gray-100">
              <Bars3Icon className="h-6 w-6" />
            </button>
            
            <div className="flex-shrink-0 flex items-center ml-4">
              <h1 className="text-xl font-bold text-primary-700">
                {isCEPE ? 'Analyse CEPE' : 
                 isBEPC ? 'Analyse BEPC' : 
                 'Analyse des Résultats'}
              </h1>
            </div>
            
            <div className="hidden md:ml-6 md:flex md:space-x-8">
              <Link 
                to="/" 
                className={`inline-flex items-center px-1 pt-1 text-sm font-medium ${
                  currentPath === '/' 
                    ? 'text-primary-600 border-b-2 border-primary-500' 
                    : 'text-gray-500 hover:text-gray-700'
                }`}
              >
                Accueil
              </Link>
              
              <Link 
                to="/cepe" 
                className={`inline-flex items-center px-1 pt-1 text-sm font-medium ${
                  currentPath.startsWith('/cepe') 
                    ? 'text-primary-600 border-b-2 border-primary-500' 
                    : 'text-gray-500 hover:text-gray-700'
                }`}
              >
                CEPE
              </Link>
              
              <Link 
                to="/bepc" 
                className={`inline-flex items-center px-1 pt-1 text-sm font-medium ${
                  currentPath.startsWith('/bepc') 
                    ? 'text-primary-600 border-b-2 border-primary-500' 
                    : 'text-gray-500 hover:text-gray-700'
                }`}
              >
                BEPC
              </Link>
            </div>
          </div>
          
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <button className="relative inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-primary-600 hover:bg-primary-700">
                <UserCircleIcon className="h-5 w-5 mr-2" />
                Connexion
              </button>
            </div>
          </div>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;