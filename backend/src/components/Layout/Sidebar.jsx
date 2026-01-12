import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  HomeIcon,
  CloudArrowUpIcon,  // CORRIGÉ: UploadIcon → CloudArrowUpIcon
  UsersIcon,
  BuildingLibraryIcon,
  TrophyIcon,
  DocumentTextIcon,
  ChartBarIcon,
} from '@heroicons/react/24/outline';

const Sidebar = () => {
  const location = useLocation();
  const currentPath = location.pathname;

  const isCEPE = currentPath.includes('/cepe');
  const isBEPC = currentPath.includes('/bepc');

  const cepeMenuItems = [
    { name: 'Accueil CEPE', icon: HomeIcon, href: '/cepe' },
    { name: 'Importer Fichier', icon: CloudArrowUpIcon, href: '/cepe/upload' }, // CORRIGÉ
    { name: 'Élèves', icon: UsersIcon, href: '/cepe/eleves' },
    { name: 'Établissements', icon: BuildingLibraryIcon, href: '/cepe/etablissements' },
    { name: 'Classement', icon: TrophyIcon, href: '/cepe/classement' },
    { name: 'Bulletins', icon: DocumentTextIcon, href: '/cepe/bulletin' },
    { name: 'Tableau de Bord', icon: ChartBarIcon, href: '/cepe/dashboard' },
  ];

  const bepcMenuItems = [
    { name: 'Accueil BEPC', icon: HomeIcon, href: '/bepc' },
    { name: 'Importer Fichier', icon: CloudArrowUpIcon, href: '/bepc/upload' }, // CORRIGÉ
    { name: 'Élèves', icon: UsersIcon, href: '/bepc/eleves' },
    { name: 'Établissements', icon: BuildingLibraryIcon, href: '/bepc/etablissements' },
    { name: 'Classement', icon: TrophyIcon, href: '/bepc/classement' },
    { name: 'Bulletins', icon: DocumentTextIcon, href: '/bepc/bulletin' },
    { name: 'Tableau de Bord', icon: ChartBarIcon, href: '/bepc/dashboard' },
  ];

  const menuItems = isCEPE ? cepeMenuItems : isBEPC ? bepcMenuItems : [];

  if (!isCEPE && !isBEPC) {
    return null; // Pas de sidebar sur la page d'accueil
  }

  return (
    <div className="w-64 bg-white border-r border-gray-200 min-h-[calc(100vh-4rem)]">
      <div className="p-4">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">
          {isCEPE ? 'Menu CEPE' : 'Menu BEPC'}
        </h2>
        
        <nav className="space-y-1">
          {menuItems.map((item) => {
            const Icon = item.icon;
            const isActive = currentPath === item.href;
            
            return (
              <Link
                key={item.name}
                to={item.href}
                className={`flex items-center px-3 py-2 text-sm font-medium rounded-md ${
                  isActive
                    ? 'bg-primary-50 text-primary-700 border-r-4 border-primary-600'
                    : 'text-gray-700 hover:bg-gray-50 hover:text-gray-900'
                }`}
              >
                <Icon className={`mr-3 h-5 w-5 ${isActive ? 'text-primary-600' : 'text-gray-400'}`} />
                {item.name}
              </Link>
            );
          })}
        </nav>
        
        <div className="mt-8 pt-6 border-t border-gray-200">
          <div className="px-3">
            <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
              Statistiques rapides
            </h3>
            <div className="mt-3 space-y-3">
              <div className="flex justify-between text-sm">
                <span className="text-gray-600">Fichiers analysés</span>
                <span className="font-medium">24</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-600">Élèves total</span>
                <span className="font-medium">1,254</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-600">Taux de réussite</span>
                <span className="font-medium text-green-600">78.5%</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Sidebar;