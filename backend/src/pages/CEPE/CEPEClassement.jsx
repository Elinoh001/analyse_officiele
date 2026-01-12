import React, { useState, useEffect } from 'react';
import { 
  FaTrophy, FaMedal, FaCrown, FaStar, FaSchool, 
  FaSort, FaSortUp, FaSortDown, FaChartLine 
} from 'react-icons/fa';
import api from '../../services/api';

const CEPEClassement = () => {
  const [classement, setClassement] = useState([]);
  const [loading, setLoading] = useState(true);
  const [typeClassement, setTypeClassement] = useState('eleves'); // 'eleves', 'ecoles', 'cisco'
  const [sortConfig, setSortConfig] = useState({ key: 'moyenne', direction: 'desc' });

  useEffect(() => {
    fetchClassement();
  }, [typeClassement, sortConfig]);

  const fetchClassement = async () => {
    setLoading(true);
    try {
      let endpoint = '';
      let params = {};

      switch (typeClassement) {
        case 'eleves':
          endpoint = '/api/cepe/eleves/classement/';
          params = {
            ordering: sortConfig.direction === 'asc' ? sortConfig.key : `-${sortConfig.key}`,
          };
          break;
        case 'ecoles':
          endpoint = '/api/cepe/statistiques/classement-ecoles/';
          break;
        default:
          endpoint = '/api/cepe/statistiques/by-cisco/';
      }

      const response = await api.get(endpoint, { params });
      setClassement(response.data.results || response.data);
    } catch (error) {
      console.error('Error fetching classement:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSort = (key) => {
    setSortConfig(prev => ({
      key,
      direction: prev.key === key && prev.direction === 'desc' ? 'asc' : 'desc'
    }));
  };

  const getSortIcon = (key) => {
    if (sortConfig.key !== key) return <FaSort className="text-gray-400" />;
    return sortConfig.direction === 'asc' 
      ? <FaSortUp className="text-primary-600" /> 
      : <FaSortDown className="text-primary-600" />;
  };

  const getMedalIcon = (position) => {
    switch (position) {
      case 1:
        return <FaCrown className="text-yellow-500 text-xl" />;
      case 2:
        return <FaMedal className="text-gray-400 text-xl" />;
      case 3:
        return <FaMedal className="text-amber-600 text-xl" />;
      default:
        return <FaStar className="text-primary-400 text-xl" />;
    }
  };

  const getPositionColor = (position) => {
    switch (position) {
      case 1:
        return 'bg-gradient-to-r from-yellow-100 to-yellow-50 border-yellow-200';
      case 2:
        return 'bg-gradient-to-r from-gray-100 to-gray-50 border-gray-200';
      case 3:
        return 'bg-gradient-to-r from-amber-100 to-amber-50 border-amber-200';
      default:
        return 'bg-white';
    }
  };

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-800">Classement CEPE</h1>
        <p className="text-gray-600 mt-2">
          Classement des meilleurs élèves et établissements
        </p>
      </div>

      {/* Sélecteur de type de classement */}
      <div className="mb-8">
        <div className="bg-white border border-gray-200 rounded-xl p-2 inline-flex">
          <button
            onClick={() => setTypeClassement('eleves')}
            className={`px-6 py-3 rounded-lg font-medium transition-colors ${
              typeClassement === 'eleves'
                ? 'bg-primary-600 text-white'
                : 'text-gray-600 hover:text-primary-600'
            }`}
          >
            <FaTrophy className="inline mr-2" />
            Meilleurs Élèves
          </button>
          <button
            onClick={() => setTypeClassement('ecoles')}
            className={`px-6 py-3 rounded-lg font-medium transition-colors ${
              typeClassement === 'ecoles'
                ? 'bg-primary-600 text-white'
                : 'text-gray-600 hover:text-primary-600'
            }`}
          >
            <FaSchool className="inline mr-2" />
            Meilleures Écoles
          </button>
          <button
            onClick={() => setTypeClassement('cisco')}
            className={`px-6 py-3 rounded-lg font-medium transition-colors ${
              typeClassement === 'cisco'
                ? 'bg-primary-600 text-white'
                : 'text-gray-600 hover:text-primary-600'
            }`}
          >
            <FaChartLine className="inline mr-2" />
            Classement CISCO
          </button>
        </div>
      </div>

      {typeClassement === 'eleves' ? (
        <div className="bg-white border border-gray-200 rounded-xl shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-200">
            <h3 className="text-lg font-semibold text-gray-800">
              Top 10 des Meilleurs Élèves
            </h3>
          </div>
          
          {loading ? (
            <div className="flex justify-center items-center p-12">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Position
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Élève
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Établissement
                    </th>
                    <th 
                      className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer"
                      onClick={() => handleSort('moyenne')}
                    >
                      <div className="flex items-center">
                        Moyenne
                        <span className="ml-2">{getSortIcon('moyenne')}</span>
                      </div>
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Mention
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Détails
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {classement.slice(0, 10).map((eleve, index) => (
                    <tr key={eleve.id} className={`hover:bg-gray-50 ${getPositionColor(index + 1)}`}>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center">
                          <div className="w-10 h-10 flex items-center justify-center mr-3">
                            {getMedalIcon(index + 1)}
                          </div>
                          <span className="text-xl font-bold text-gray-800">#{index + 1}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div>
                          <div className="text-sm font-bold text-gray-900">
                            {eleve.nom} {eleve.prenom}
                          </div>
                          <div className="text-sm text-gray-500">
                            {eleve.numero}
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-900">
                          {eleve.ecole_origine}
                        </div>
                        <div className="text-xs text-gray-500">
                          {eleve.cisco}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center">
                          <div className={`text-2xl font-bold ${
                            eleve.moyenne >= 16 ? 'text-yellow-600' :
                            eleve.moyenne >= 14 ? 'text-purple-600' :
                            eleve.moyenne >= 12 ? 'text-blue-600' :
                            'text-green-600'
                          }`}>
                            {eleve.moyenne?.toFixed(2)}
                          </div>
                          <div className="ml-3 text-sm text-gray-500">
                            /20
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`px-3 py-1 rounded-full text-sm font-medium ${
                          eleve.mention === 'Très Bien' ? 'bg-yellow-100 text-yellow-800' :
                          eleve.mention === 'Bien' ? 'bg-purple-100 text-purple-800' :
                          eleve.mention === 'Assez Bien' ? 'bg-blue-100 text-blue-800' :
                          'bg-green-100 text-green-800'
                        }`}>
                          {eleve.mention || 'Passable'}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                        <button className="text-primary-600 hover:text-primary-900">
                          Voir fiche
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : typeClassement === 'ecoles' ? (
        <div className="bg-white border border-gray-200 rounded-xl shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-200">
            <h3 className="text-lg font-semibold text-gray-800">
              Top 10 des Meilleures Écoles
            </h3>
          </div>
          
          {loading ? (
            <div className="flex justify-center items-center p-12">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Position
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Établissement
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      CISCO
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Élèves
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Admis
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Taux
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Moyenne
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {classement.slice(0, 10).map((ecole, index) => (
                    <tr key={ecole.code_etab} className={`hover:bg-gray-50 ${getPositionColor(index + 1)}`}>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center">
                          <div className="w-10 h-10 flex items-center justify-center mr-3">
                            {getMedalIcon(index + 1)}
                          </div>
                          <span className="text-xl font-bold text-gray-800">#{index + 1}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div>
                          <div className="text-sm font-bold text-gray-900">
                            {ecole.nom_etablissement}
                          </div>
                          <div className="text-sm text-gray-500">
                            {ecole.code_etab}
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {ecole.cisco}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {ecole.total_eleves}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className="px-3 py-1 bg-green-100 text-green-800 rounded-full text-sm font-medium">
                          {ecole.total_admis}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center">
                          <span className={`text-lg font-bold ${
                            ecole.taux_reussite >= 80 ? 'text-green-600' :
                            ecole.taux_reussite >= 60 ? 'text-yellow-600' :
                            'text-red-600'
                          }`}>
                            {ecole.taux_reussite?.toFixed(1)}%
                          </span>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className="text-lg font-bold text-gray-900">
                          {ecole.moyenne_generale?.toFixed(2)}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : (
        <div className="bg-white border border-gray-200 rounded-xl shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-200">
            <h3 className="text-lg font-semibold text-gray-800">
              Classement par CISCO
            </h3>
          </div>
          
          {loading ? (
            <div className="flex justify-center items-center p-12">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Position
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      CISCO
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Établissements
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Élèves
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Admis
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Taux Réussite
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {classement.slice(0, 10).map((cisco, index) => (
                    <tr key={cisco.cisco} className={`hover:bg-gray-50 ${getPositionColor(index + 1)}`}>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center">
                          <div className="w-10 h-10 flex items-center justify-center mr-3">
                            {getMedalIcon(index + 1)}
                          </div>
                          <span className="text-xl font-bold text-gray-800">#{index + 1}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm font-bold text-gray-900">
                          {cisco.cisco}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {cisco.total_ecoles || cisco.nb_ecoles}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {cisco.total_eleves}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className="px-3 py-1 bg-green-100 text-green-800 rounded-full text-sm font-medium">
                          {cisco.total_admis}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center">
                          <span className={`text-lg font-bold ${
                            cisco.taux_reussite >= 80 ? 'text-green-600' :
                            cisco.taux_reussite >= 60 ? 'text-yellow-600' :
                            'text-red-600'
                          }`}>
                            {cisco.taux_reussite?.toFixed(1)}%
                          </span>
                          <div className="ml-3 w-32 bg-gray-200 rounded-full h-2">
                            <div 
                              className="bg-primary-600 h-2 rounded-full"
                              style={{ width: `${Math.min(cisco.taux_reussite, 100)}%` }}
                            ></div>
                          </div>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Statistiques */}
      <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm">
          <h3 className="text-lg font-semibold text-gray-800 mb-2">Moyenne du Top 10</h3>
          <p className="text-3xl font-bold text-primary-600">
            {classement.length > 0 
              ? (classement.slice(0, 10).reduce((sum, item) => sum + (item.moyenne || 0), 0) / Math.min(classement.length, 10)).toFixed(2)
              : '0.00'}
          </p>
        </div>
        
        <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm">
          <h3 className="text-lg font-semibold text-gray-800 mb-2">Meilleure Moyenne</h3>
          <p className="text-3xl font-bold text-yellow-600">
            {classement.length > 0 ? classement[0]?.moyenne?.toFixed(2) : '0.00'}
          </p>
          {classement.length > 0 && (
            <p className="text-sm text-gray-600 mt-1">
              {classement[0]?.nom} {classement[0]?.prenom}
            </p>
          )}
        </div>
        
        <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm">
          <h3 className="text-lg font-semibold text-gray-800 mb-2">Élèves avec Mention TB</h3>
          <p className="text-3xl font-bold text-purple-600">
            {classement.filter(e => e.mention === 'Très Bien').length}
          </p>
        </div>
      </div>
    </div>
  );
};

export default CEPEClassement;