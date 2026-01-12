import React from 'react';
import Breadcrumb from '../../components/Layout/Breadcrumb';

const BEPCEleves = () => {
  return (
    <div className="space-y-6">
      <Breadcrumb />
      
      <div className="bg-white rounded-xl shadow-lg p-8 text-center">
        <div className="text-6xl mb-4">📚</div>
        <h1 className="text-2xl font-bold text-gray-800 mb-4">
          Élèves BEPC - Bientôt disponible
        </h1>
        <p className="text-gray-600 mb-6">
          La gestion des élèves BEPC sera disponible prochainement.
        </p>
      </div>
    </div>
  );
};

export default BEPCEleves;