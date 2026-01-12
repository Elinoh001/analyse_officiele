import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { 
  FaUpload, FaSchool, FaUsers, FaTrophy, 
  FaFilePdf, FaChartBar, FaFileExcel, FaSpinner
} from 'react-icons/fa';
import { cepeService } from '../../services/cepeService';

const CEPEHome = () => {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [recentFiles, setRecentFiles] = useState([]);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      
      const [statsResponse, filesResponse] = await Promise.all([
        cepeService.getUploadStats(),
        cepeService.getFiles({ limit: 5 })
      ]);

      setStats(statsResponse.data);
      setRecentFiles(filesResponse.data.results || filesResponse.data.slice(0, 5));
    } catch (error) {
      console.error('Error fetching data:', error);
      setStats({
        total_files: 0,
        total_eleves: 0,
        analysed_files: 0,
        total_admis: 0
      });
      setRecentFiles([]);
    } finally {
      setLoading(false);
    }
  };

  const features = [
    {
      title: 'Importer Fichier',
      description: 'Importez vos fichiers Excel CEPE pour analyse',
      icon: <FaUpload className="text-4xl text-primary-500" />,
      link: '/cepe/upload',
      color: 'bg-blue-50 border-blue-200'
    },
    {
      title: 'Établissements',
      description: 'Liste des établissements avec statistiques',
      icon: <FaSchool className="text-4xl text-green-500" />,
      link: '/cepe/etablissements',
      color: 'bg-green-50 border-green-200'
    },
    {
      title: 'Élèves',
      description: 'Liste complète des élèves avec filtres',
      icon: <FaUsers className="text-4xl text-purple-500" />,
      link: '/cepe/eleves',
      color: 'bg-purple-50 border-purple-200'
    },
    {
      title: 'Classement',
      description: 'Classement des meilleurs élèves',
      icon: <FaTrophy className="text-4xl text-yellow-500" />,
      link: '/cepe/classement',
      color: 'bg-yellow-50 border-yellow-200'
    },
    {
      title: 'Bulletins PDF',
      description: 'Génération de bulletins au format PDF',
      icon: <FaFilePdf className="text-4xl text-red-500" />,
      link: '/cepe/bulletin',
      color: 'bg-red-50 border-red-200'
    },
    {
      title: 'Tableau de Bord',
      description: 'Statistiques et visualisations avancées',
      icon: <FaChartBar className="text-4xl text-indigo-500" />,
      link: '/cepe/dashboard',
      color: 'bg-indigo-50 border-indigo-200'
    },
  ];

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-800">Analyse CEPE</h1>
        <p className="text-gray-600 mt-2">
          Gestion et analyse des résultats de l'examen CEPE
        </p>
      </div>

      {/* Stats Overview */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          {Array(4).fill().map((_, i) => (
            <div key={i} className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm animate-pulse">
              <div className="h-4 bg-gray-200 rounded w-1/2 mb-4"></div>
              <div className="h-8 bg-gray-200 rounded w-3/4"></div>
            </div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Fichiers importés</p>
                <p className="text-2xl font-bold text-gray-800">
                  {stats?.total_files || 0}
                </p>
              </div>
              <FaFileExcel className="text-3xl text-primary-500" />
            </div>
          </div>
          
          <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Élèves analysés</p>
                <p className="text-2xl font-bold text-gray-800">
                  {stats?.total_eleves || 0}
                </p>
              </div>
              <FaUsers className="text-3xl text-green-500" />
            </div>
          </div>
          
          <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Fichiers analysés</p>
                <p className="text-2xl font-bold text-gray-800">
                  {stats?.analysed_files || 0}
                </p>
              </div>
              <FaChartBar className="text-3xl text-purple-500" />
            </div>
          </div>
          
          <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Admis total</p>
                <p className="text-2xl font-bold text-gray-800">
                  {stats?.total_admis || 0}
                </p>
              </div>
              <FaSchool className="text-3xl text-yellow-500" />
            </div>
          </div>
        </div>
      )}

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

      {/* Fichiers récents */}
      <div className="mt-8 bg-white border border-gray-200 rounded-xl p-6">
        <h2 className="text-xl font-semibold text-gray-800 mb-4">Fichiers récents</h2>
        {loading ? (
          <div className="flex justify-center py-8">
            <FaSpinner className="animate-spin text-primary-600" />
          </div>
        ) : recentFiles.length > 0 ? (
          <div className="space-y-3">
            {recentFiles.map((file) => (
              <div key={file.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg hover:bg-gray-100">
                <div>
                  <p className="font-medium">{file.nom_fichier}</p>
                  <p className="text-sm text-gray-500">
                    {file.total_eleves || 0} élèves • {new Date(file.date_upload).toLocaleDateString('fr-FR')}
                  </p>
                </div>
                <span className={`px-2 py-1 text-xs rounded ${
                  file.est_analyse 
                    ? 'bg-green-100 text-green-800' 
                    : file.erreur_analyse 
                    ? 'bg-red-100 text-red-800' 
                    : 'bg-yellow-100 text-yellow-800'
                }`}>
                  {file.est_analyse ? 'Analysé' : file.erreur_analyse ? 'Erreur' : 'En attente'}
                </span>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-gray-500 text-center py-4">Aucun fichier importé</p>
        )}
        
        {recentFiles.length > 0 && (
          <Link 
            to="/cepe/upload" 
            className="block mt-4 text-center text-primary-600 hover:text-primary-800 font-medium"
          >
            Voir tous les fichiers →
          </Link>
        )}
      </div>
    </div>
  );
};

export default CEPEHome;