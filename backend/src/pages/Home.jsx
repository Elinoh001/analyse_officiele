import React from 'react';
import { Link } from 'react-router-dom';
import { FaChartBar, FaGraduationCap, FaBook, FaArrowRight, FaClipboardCheck, FaFileExport } from 'react-icons/fa';

const Home = () => {
  const features = [
    {
      title: 'Analyse CEPE',
      description: 'Importez et analysez les résultats CEPE. Générez des statistiques détaillées par école et CISCO.',
      icon: <FaBook className="text-4xl text-primary-600" />,
      link: '/cepe',
      color: 'bg-blue-50',
      stats: {
        label: 'Élèves analysés',
        value: '45,678'
      }
    },
    {
      title: 'Analyse BEPC',
      description: 'Analysez les résultats BEPC avec des rapports détaillés et des visualisations avancées.',
      icon: <FaGraduationCap className="text-4xl text-secondary-600" />,
      link: '/bepc',
      color: 'bg-green-50',
      stats: {
        label: 'Élèves analysés',
        value: '32,456'
      }
    },
    {
      title: 'Tableaux de Bord',
      description: 'Accédez à des tableaux de bord interactifs avec des graphiques et indicateurs clés.',
      icon: <FaChartBar className="text-4xl text-purple-600" />,
      link: '/cepe/dashboard',
      color: 'bg-purple-50',
      stats: {
        label: 'Indicateurs',
        value: '50+'
      }
    }
  ];

  const quickActions = [
    {
      title: 'Importer CEPE',
      description: 'Commencer une nouvelle analyse CEPE',
      icon: <FaFileExport className="text-xl" />,
      link: '/cepe/upload',
      color: 'from-blue-500 to-blue-600'
    },
    {
      title: 'Importer BEPC',
      description: 'Commencer une nouvelle analyse BEPC',
      icon: <FaFileExport className="text-xl" />,
      link: '/bepc/upload',
      color: 'from-green-500 to-green-600'
    },
    {
      title: 'Voir les statistiques',
      description: 'Consulter les statistiques globales',
      icon: <FaClipboardCheck className="text-xl" />,
      link: '/cepe/dashboard',
      color: 'from-purple-500 to-purple-600'
    }
  ];

  return (
    <div>
      {/* Hero Section */}
      <div className="mb-12 bg-gradient-to-r from-primary-600 to-primary-800 rounded-2xl p-8 text-white">
        <div className="max-w-3xl">
          <h1 className="text-4xl font-bold mb-4">
            Analyse des Résultats Officiels CEPE & BEPC
          </h1>
          <p className="text-lg mb-6 opacity-90">
            Plateforme complète pour l'analyse, la visualisation et la génération de rapports 
            des résultats des examens officiels de Madagascar.
          </p>
          <div className="flex space-x-4">
            <Link
              to="/cepe"
              className="px-6 py-3 bg-white text-primary-700 font-semibold rounded-lg hover:bg-gray-100 transition-colors"
            >
              Commencer avec CEPE
            </Link>
            <Link
              to="/bepc"
              className="px-6 py-3 bg-transparent border-2 border-white text-white font-semibold rounded-lg hover:bg-white/10 transition-colors"
            >
              Commencer avec BEPC
            </Link>
          </div>
        </div>
      </div>

      {/* Features Overview */}
      <div className="mb-12">
        <h2 className="text-3xl font-bold text-gray-800 mb-2">Fonctionnalités Principales</h2>
        <p className="text-gray-600 mb-8">
          Une solution complète pour la gestion des résultats d'examens
        </p>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {features.map((feature, index) => (
            <div key={index} className={`${feature.color} border border-gray-200 rounded-xl p-6 hover:shadow-lg transition-shadow`}>
              <div className="mb-6">
                {feature.icon}
              </div>
              <h3 className="text-xl font-semibold text-gray-800 mb-3">
                {feature.title}
              </h3>
              <p className="text-gray-600 mb-6">
                {feature.description}
              </p>
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-500">{feature.stats.label}</p>
                  <p className="text-2xl font-bold text-gray-800">{feature.stats.value}</p>
                </div>
                <Link
                  to={feature.link}
                  className="text-primary-600 hover:text-primary-800 font-medium flex items-center"
                >
                  Accéder
                  <FaArrowRight className="ml-2" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Quick Actions */}
      <div className="mb-12">
        <h2 className="text-3xl font-bold text-gray-800 mb-2">Actions Rapides</h2>
        <p className="text-gray-600 mb-6">
          Effectuez rapidement les opérations les plus courantes
        </p>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {quickActions.map((action, index) => (
            <Link
              key={index}
              to={action.link}
              className={`bg-gradient-to-r ${action.color} rounded-xl p-6 text-white hover:shadow-xl transition-all hover:scale-[1.02]`}
            >
              <div className="flex items-start justify-between mb-4">
                <div className="p-3 bg-white/20 rounded-lg">
                  {action.icon}
                </div>
                <FaArrowRight className="text-white/70" />
              </div>
              <h3 className="text-xl font-semibold mb-2">
                {action.title}
              </h3>
              <p className="text-white/90">
                {action.description}
              </p>
            </Link>
          ))}
        </div>
      </div>

      {/* Stats Overview */}
      <div className="bg-white border border-gray-200 rounded-xl p-8">
        <h2 className="text-3xl font-bold text-gray-800 mb-6">Vue d'ensemble</h2>
        
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <div className="text-center">
            <div className="text-4xl font-bold text-primary-600 mb-2">78,134</div>
            <p className="text-gray-600">Élèves analysés</p>
          </div>
          <div className="text-center">
            <div className="text-4xl font-bold text-green-600 mb-2">1,348</div>
            <p className="text-gray-600">Établissements</p>
          </div>
          <div className="text-center">
            <div className="text-4xl font-bold text-purple-600 mb-2">98%</div>
            <p className="text-gray-600">Précision d'analyse</p>
          </div>
          <div className="text-center">
            <div className="text-4xl font-bold text-yellow-600 mb-2">2,456</div>
            <p className="text-gray-600">Rapports générés</p>
          </div>
        </div>

        <div className="mt-8 pt-8 border-t border-gray-200">
          <div className="flex justify-center">
            <Link
              to="/cepe/upload"
              className="px-8 py-4 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors font-semibold text-lg flex items-center"
            >
              Commencer l'analyse maintenant
              <FaArrowRight className="ml-3" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Home;