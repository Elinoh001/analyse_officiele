import React from 'react';
import { Link } from 'react-router-dom';
import { 
  FaUpload, FaSchool, FaUsers, FaTrophy, 
  FaFilePdf, FaChartBar, FaFileExcel, FaGraduationCap
} from 'react-icons/fa';

const BEPCHome = () => {
  const features = [
    {
      title: 'Importer Fichier',
      description: 'Importez vos fichiers Excel BEPC pour analyse',
      icon: <FaUpload className="text-4xl text-primary-500" />,
      link: '/bepc/upload',
      color: 'bg-blue-50 border-blue-200'
    },
    {
      title: 'Établissements',
      description: 'Liste des établissements avec statistiques',
      icon: <FaSchool className="text-4xl text-green-500" />,
      link: '/bepc/etablissements',
      color: 'bg-green-50 border-green-200'
    },
    {
      title: 'Élèves',
      description: 'Liste complète des élèves avec filtres',
      icon: <FaUsers className="text-4xl text-purple-500" />,
      link: '/bepc/eleves',
      color: 'bg-purple-50 border-purple-200'
    },
    {
      title: 'Classement',
      description: 'Classement des meilleurs élèves',
      icon: <FaTrophy className="text-4xl text-yellow-500" />,
      link: '/bepc/classement',
      color: 'bg-yellow-50 border-yellow-200'
    },
    {
      title: 'Bulletins PDF',
      description: 'Génération de bulletins au format PDF',
      icon: <FaFilePdf className="text-4xl text-red-500" />,
      link: '/bepc/bulletin',
      color: 'bg-red-50 border-red-200'
    },
    {
      title: 'Tableau de Bord',
      description: 'Statistiques et visualisations avancées',
      icon: <FaChartBar className="text-4xl text-indigo-500" />,
      link: '/bepc/dashboard',
      color: 'bg-indigo-50 border-indigo-200'
    },
  ];

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-800">Analyse BEPC</h1>
        <p className="text-gray-600 mt-2">
          Gestion et analyse des résultats de l'examen BEPC
        </p>
      </div>

      {/* Stats Overview */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">Fichiers importés</p>
              <p className="text-2xl font-bold text-gray-800">8</p>
            </div>
            <FaFileExcel className="text-3xl text-primary-500" />
          </div>
        </div>
        
        <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">Élèves analysés</p>
              <p className="text-2xl font-bold text-gray-800">32,456</p>
            </div>
            <FaUsers className="text-3xl text-green-500" />
          </div>
        </div>
        
        <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">Établissements</p>
              <p className="text-2xl font-bold text-gray-800">456</p>
            </div>
            <FaSchool className="text-3xl text-purple-500" />
          </div>
        </div>
        
        <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">Taux de réussite</p>
              <p className="text-2xl font-bold text-gray-800">68.2%</p>
            </div>
            <FaChartBar className="text-3xl text-yellow-500" />
          </div>
        </div>
      </div>

      {/* Features Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {features.map((feature, index) => (
          <Link
            key={index}
            to={feature.link}
            className={`${feature.color} border rounded-xl p-6 hover:shadow-lg transition-shadow duration-300`}
          >
            <div className="flex flex-col h-full">
              <div className="mb-4">
                {feature.icon}
              </div>
              <h3 className="text-xl font-semibold text-gray-800 mb-2">
                {feature.title}
              </h3>
              <p className="text-gray-600 mb-4 flex-1">
                {feature.description}
              </p>
              <div className="flex items-center text-primary-600 font-medium">
                Accéder
                <span className="ml-2">→</span>
              </div>
            </div>
          </Link>
        ))}
      </div>

      {/* Quick Actions */}
      <div className="mt-8 bg-white rounded-xl border border-gray-200 p-6">
        <h2 className="text-xl font-semibold text-gray-800 mb-4">Actions Rapides</h2>
        <div className="flex flex-wrap gap-4">
          <Link
            to="/bepc/upload"
            className="px-6 py-3 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors flex items-center"
          >
            <FaUpload className="mr-2" />
            Importer un nouveau fichier
          </Link>
          <Link
            to="/bepc/dashboard"
            className="px-6 py-3 bg-white border border-primary-600 text-primary-600 rounded-lg hover:bg-primary-50 transition-colors flex items-center"
          >
            <FaChartBar className="mr-2" />
            Voir le tableau de bord
          </Link>
        </div>
      </div>
    </div>
  );
};

export default BEPCHome;