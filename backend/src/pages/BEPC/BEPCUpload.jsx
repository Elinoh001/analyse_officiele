import React from 'react';
import Breadcrumb from '../../components/Layout/Breadcrumb';

const BEPCUpload = () => {
  return (
    <div className="space-y-6">
      <Breadcrumb />
      
      <div className="max-w-4xl mx-auto">
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-gray-800">Importation BEPC</h1>
          <p className="text-gray-600 mt-2">
            Module BEPC - Bientôt disponible
          </p>
        </div>

        <div className="bg-white rounded-xl shadow-lg p-8 text-center">
          <div className="text-6xl mb-4">🚧</div>
          <h2 className="text-2xl font-bold text-gray-800 mb-4">
            Module en développement
          </h2>
          <p className="text-gray-600 mb-6">
            Le module BEPC est actuellement en cours de développement.
            Utilisez le module CEPE pour le moment.
          </p>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-8">
            <div className="p-6 bg-green-50 rounded-lg">
              <h3 className="font-bold text-green-800 mb-2">Fonctionnalités prévues</h3>
              <ul className="text-sm text-green-700 space-y-1">
                <li>• Import fichiers Excel BEPC</li>
                <li>• Gestion par série (A1, A2, C, D)</li>
                <li>• Statistiques par matière</li>
                <li>• Génération PV de délibération</li>
              </ul>
            </div>
            
            <div className="p-6 bg-blue-50 rounded-lg">
              <h3 className="font-bold text-blue-800 mb-2">Disponible maintenant</h3>
              <p className="text-sm text-blue-700">
                Le module CEPE est entièrement fonctionnel.
                Commencez par importer vos fichiers CEPE.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default BEPCUpload;