import React, { useState, useEffect, useCallback } from 'react';
import { 
  FaSearch, FaFilter, FaDownload, FaEye, FaSort, 
  FaSortUp, FaSortDown, FaSpinner, FaChartLine,
  FaUserGraduate, FaSchool, FaMapMarkerAlt
} from 'react-icons/fa';
import { cepeService } from '../../services/cepeService';

const CEPEEleves = () => {
  const [eleves, setEleves] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filters, setFilters] = useState({
    decision: '',
    code_etab: '',
    cisco: '',
    sexe: '',
  });
  const [sortConfig, setSortConfig] = useState({ key: 'moyenne', direction: 'desc' });
  const [pagination, setPagination] = useState({
    currentPage: 1,
    totalPages: 1,
    totalItems: 0,
    pageSize: 20,
  });
  const [stats, setStats] = useState(null);
  const [uniqueEcoles, setUniqueEcoles] = useState([]);
  const [uniqueCiscos, setUniqueCiscos] = useState([]);
  const [exporting, setExporting] = useState(false);

  // Fonction pour charger les élèves
  const fetchEleves = useCallback(async () => {
    setLoading(true);
    try {
      const params = {
        page: pagination.currentPage,
        pageSize: pagination.pageSize,
        search: searchTerm || undefined,
        decision: filters.decision || undefined,
        code_etab: filters.code_etab || undefined,
        cisco: filters.cisco || undefined,
        sexe: filters.sexe || undefined,
      };

      console.log('Fetching with params:', params);
      
      const response = await cepeService.getEleves(params);
      console.log('API Response:', response.data);
      
      // Gestion de la pagination DRF
      if (response.data && response.data.results) {
        // Format DRF standard
        setEleves(response.data.results);
        setPagination(prev => ({
          ...prev,
          totalItems: response.data.count || response.data.results.length,
          totalPages: Math.ceil((response.data.count || response.data.results.length) / prev.pageSize),
        }));
      } else if (Array.isArray(response.data)) {
        // Format simple array
        setEleves(response.data);
        setPagination(prev => ({
          ...prev,
          totalItems: response.data.length,
          totalPages: Math.ceil(response.data.length / prev.pageSize),
        }));
      } else {
        // Format inattendu, essayer de l'utiliser tel quel
        setEleves(response.data ? [response.data] : []);
        setPagination(prev => ({
          ...prev,
          totalItems: 1,
          totalPages: 1,
        }));
      }
      
      // Extraire les valeurs uniques pour les filtres
      const currentEleves = response.data?.results || response.data || [];
      const ecoles = [...new Set(currentEleves
        .map(e => e.code_etab)
        .filter(Boolean)
        .sort())];
      const ciscos = [...new Set(currentEleves
        .map(e => e.cisco)
        .filter(Boolean)
        .sort())];
      
      setUniqueEcoles(ecoles);
      setUniqueCiscos(ciscos);
      
    } catch (error) {
      console.error('Error fetching eleves:', error.response || error);
      setEleves([]);
      setPagination(prev => ({ ...prev, totalItems: 0, totalPages: 1 }));
      
      // Afficher une alerte pour l'utilisateur
      if (error.response?.status === 404) {
        console.warn('Endpoint not found. Please check backend configuration.');
      }
    } finally {
      setLoading(false);
    }
  }, [searchTerm, filters, pagination.currentPage, pagination.pageSize]);

  // Fonction pour charger les statistiques
  const fetchStats = useCallback(async () => {
    try {
      const response = await cepeService.getGlobalStats();
      console.log('Global stats:', response.data);
      
      if (response.data && response.data.global) {
        setStats(response.data.global);
      } else if (response.data) {
        // Si les stats sont directement dans response.data
        setStats(response.data);
      }
    } catch (error) {
      console.error('Error fetching global stats:', error);
      
      // Calculer les stats localement à partir des élèves
      if (eleves.length > 0) {
        const total = eleves.length;
        const admis = eleves.filter(e => e.decision === 'admis').length;
        const moyenne = eleves.reduce((sum, e) => sum + (e.moyenne || 0), 0) / total;
        
        setStats({
          total_eleves: total,
          total_admis: admis,
          taux_reussite: (admis / total * 100),
          moyenne_generale: moyenne,
        });
      }
    }
  }, [eleves]);

  useEffect(() => {
    fetchEleves();
  }, [fetchEleves]);

  useEffect(() => {
    if (eleves.length > 0) {
      fetchStats();
    }
  }, [eleves, fetchStats]);

  // Fonction de tri
  const sortedEleves = [...eleves].sort((a, b) => {
    const aVal = a[sortConfig.key];
    const bVal = b[sortConfig.key];
    
    if (aVal === undefined || aVal === null) return 1;
    if (bVal === undefined || bVal === null) return -1;
    
    if (sortConfig.direction === 'asc') {
      return aVal > bVal ? 1 : -1;
    }
    return aVal < bVal ? 1 : -1;
  });

  const handleSort = (key) => {
    setSortConfig(prev => ({
      key,
      direction: prev.key === key && prev.direction === 'desc' ? 'asc' : 'desc'
    }));
  };

  const handleFilterChange = (key, value) => {
    setFilters(prev => ({ ...prev, [key]: value }));
    setPagination(prev => ({ ...prev, currentPage: 1 }));
  };

  const handleSearch = (e) => {
    setSearchTerm(e.target.value);
    setPagination(prev => ({ ...prev, currentPage: 1 }));
  };

  // Export Excel
  const exportToExcel = async () => {
    setExporting(true);
    try {
      const response = await cepeService.exportEleves({
        ...filters,
        search: searchTerm,
      });
      
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `eleves_cepe_${new Date().toISOString().split('T')[0]}.xlsx`);
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (error) {
      console.error('Error exporting to Excel:', error);
      alert(`Erreur lors de l'export Excel: ${error.response?.data?.detail || error.message}`);
    } finally {
      setExporting(false);
    }
  };

  // Export CSV
  const exportToCSV = async () => {
    setExporting(true);
    try {
      const response = await cepeService.exportElevesCSV({
        ...filters,
        search: searchTerm,
      });
      
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `eleves_cepe_${new Date().toISOString().split('T')[0]}.csv`);
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (error) {
      console.error('Error exporting to CSV:', error);
      alert(`Erreur lors de l'export CSV: ${error.response?.data?.detail || error.message}`);
    } finally {
      setExporting(false);
    }
  };

  const getSortIcon = (key) => {
    if (sortConfig.key !== key) return <FaSort className="text-gray-400" />;
    return sortConfig.direction === 'asc' 
      ? <FaSortUp className="text-blue-600" /> 
      : <FaSortDown className="text-blue-600" />;
  };

  const handlePageChange = (newPage) => {
    setPagination(prev => ({ ...prev, currentPage: newPage }));
  };

  const getDecisionColor = (decision) => {
    switch (decision) {
      case 'admis': return 'bg-green-100 text-green-800';
      case 'ajourne': return 'bg-yellow-100 text-yellow-800';
      case 'refuse': return 'bg-red-100 text-red-800';
      case 'absent': return 'bg-gray-100 text-gray-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getDecisionText = (decision) => {
    switch (decision) {
      case 'admis': return 'Admis';
      case 'ajourne': return 'Ajourné';
      case 'refuse': return 'Refusé';
      case 'absent': return 'Absent';
      default: return decision || 'Non spécifié';
    }
  };

  const getMention = (moyenne) => {
    if (!moyenne && moyenne !== 0) return 'N/A';
    if (moyenne >= 16) return 'Très Bien';
    if (moyenne >= 14) return 'Bien';
    if (moyenne >= 12) return 'Assez Bien';
    if (moyenne >= 10) return 'Passable';
    return 'Ajourné';
  };

  const getMentionColor = (moyenne) => {
    if (!moyenne && moyenne !== 0) return 'text-gray-600';
    if (moyenne >= 16) return 'text-yellow-600';
    if (moyenne >= 14) return 'text-purple-600';
    if (moyenne >= 12) return 'text-blue-600';
    if (moyenne >= 10) return 'text-green-600';
    return 'text-red-600';
  };

  const formatMoyenne = (moyenne) => {
    if (!moyenne && moyenne !== 0) return 'N/A';
    return parseFloat(moyenne).toFixed(2);
  };

  // Réinitialiser les filtres
  const resetFilters = () => {
    setSearchTerm('');
    setFilters({
      decision: '',
      code_etab: '',
      cisco: '',
      sexe: '',
    });
    setPagination(prev => ({ ...prev, currentPage: 1 }));
  };

  return (
    <div className="space-y-6">
      {/* En-tête */}
      <div className="bg-white rounded-xl shadow-sm p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl md:text-3xl font-bold text-gray-800 flex items-center gap-2">
              <FaUserGraduate className="text-blue-600" />
              Élèves CEPE
            </h1>
            <p className="text-gray-600 mt-1">
              Gestion et consultation des résultats des élèves
            </p>
          </div>
          <div className="flex gap-2">
            <button
              onClick={exportToCSV}
              disabled={exporting || eleves.length === 0}
              className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
            >
              <FaDownload />
              CSV
            </button>
            <button
              onClick={exportToExcel}
              disabled={exporting || eleves.length === 0}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
            >
              <FaDownload />
              Excel
            </button>
          </div>
        </div>
      </div>

      {/* Statistiques */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl shadow-sm p-5">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
              <FaUserGraduate className="text-blue-600 text-xl" />
            </div>
            <div>
              <p className="text-sm text-gray-500">Total Élèves</p>
              <p className="text-2xl font-bold text-gray-800">
                {stats?.total_eleves?.toLocaleString() || eleves.length.toLocaleString()}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm p-5">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
              <FaChartLine className="text-green-600 text-xl" />
            </div>
            <div>
              <p className="text-sm text-gray-500">Admis</p>
              <p className="text-2xl font-bold text-green-600">
                {stats?.total_admis?.toLocaleString() || 
                  eleves.filter(e => e.decision === 'admis').length.toLocaleString()}
              </p>
              {stats?.taux_reussite && (
                <p className="text-sm text-gray-600">
                  ({stats.taux_reussite.toFixed(1)}%)
                </p>
              )}
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm p-5">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-yellow-100 rounded-lg flex items-center justify-center">
              <FaSchool className="text-yellow-600 text-xl" />
            </div>
            <div>
              <p className="text-sm text-gray-500">Moyenne Générale</p>
              <p className="text-2xl font-bold text-yellow-600">
                {stats?.moyenne_generale ? stats.moyenne_generale.toFixed(2) : 
                  eleves.length > 0 ? 
                    (eleves.reduce((sum, e) => sum + (e.moyenne || 0), 0) / eleves.length).toFixed(2) 
                    : '0.00'
                }
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm p-5">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center">
              <FaMapMarkerAlt className="text-purple-600 text-xl" />
            </div>
            <div>
              <p className="text-sm text-gray-500">Établissements</p>
              <p className="text-2xl font-bold text-purple-600">
                {uniqueEcoles.length.toLocaleString()}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Filtres */}
      <div className="bg-white rounded-xl shadow-sm p-6">
        <div className="flex items-center gap-2 mb-4">
          <FaFilter className="text-gray-500" />
          <h3 className="text-lg font-semibold text-gray-800">Filtres et Recherche</h3>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
          {/* Recherche */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Recherche
            </label>
            <div className="relative">
              <FaSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                value={searchTerm}
                onChange={handleSearch}
                placeholder="Numéro, nom, matricule..."
                className="pl-10 w-full border border-gray-300 rounded-lg px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
          </div>

          {/* Décision */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Décision
            </label>
            <select
              value={filters.decision}
              onChange={(e) => handleFilterChange('decision', e.target.value)}
              className="w-full border border-gray-300 rounded-lg px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="">Toutes les décisions</option>
              <option value="admis">Admis</option>
              <option value="ajourne">Ajournés</option>
              <option value="refuse">Refusés</option>
            </select>
          </div>

          {/* Sexe */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Sexe
            </label>
            <select
              value={filters.sexe}
              onChange={(e) => handleFilterChange('sexe', e.target.value)}
              className="w-full border border-gray-300 rounded-lg px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="">Tous</option>
              <option value="G">Garçons</option>
              <option value="F">Filles</option>
            </select>
          </div>

          {/* CISCO */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              CISCO
            </label>
            <select
              value={filters.cisco}
              onChange={(e) => handleFilterChange('cisco', e.target.value)}
              className="w-full border border-gray-300 rounded-lg px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="">Tous les CISCO</option>
              {uniqueCiscos.map(cisco => (
                <option key={cisco} value={cisco}>{cisco}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex justify-between items-center pt-4 border-t border-gray-100">
          <div className="text-sm text-gray-600">
            {pagination.totalItems} élève(s) trouvé(s)
          </div>
          <div className="flex gap-2">
            <button
              onClick={resetFilters}
              className="px-4 py-2 text-sm text-gray-600 hover:text-gray-800 hover:bg-gray-100 rounded-lg transition-colors"
            >
              Réinitialiser
            </button>
          </div>
        </div>
      </div>

      {/* Tableau des élèves */}
      <div className="bg-white rounded-xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th 
                  className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                  onClick={() => handleSort('numero')}
                >
                  <div className="flex items-center gap-1">
                    N°
                    {getSortIcon('numero')}
                  </div>
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Identité
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Établissement
                </th>
                <th 
                  className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                  onClick={() => handleSort('moyenne')}
                >
                  <div className="flex items-center gap-1">
                    Moyenne
                    {getSortIcon('moyenne')}
                  </div>
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Décision
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Mention
                </th>
              </tr>
            </thead>
            
            <tbody className="bg-white divide-y divide-gray-200">
              {loading ? (
                <tr>
                  <td colSpan="6" className="px-6 py-12 text-center">
                    <div className="flex flex-col items-center justify-center">
                      <FaSpinner className="animate-spin text-2xl text-blue-600 mb-2" />
                      <p className="text-gray-600">Chargement des données...</p>
                    </div>
                  </td>
                </tr>
              ) : sortedEleves.length === 0 ? (
                <tr>
                  <td colSpan="6" className="px-6 py-12 text-center">
                    <div className="flex flex-col items-center justify-center">
                      <FaSearch className="text-3xl text-gray-300 mb-2" />
                      <p className="text-gray-600">Aucun élève trouvé</p>
                      <p className="text-sm text-gray-500 mt-1">
                        Essayez de modifier vos critères de recherche
                      </p>
                    </div>
                  </td>
                </tr>
              ) : (
                sortedEleves.map((eleve) => (
                  <tr key={eleve.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-medium text-gray-900">
                        {eleve.numero || '-'}
                      </div>
                      <div className="text-xs text-gray-500">
                        {eleve.sexe === 'F' ? 'Fille' : 'Garçon'}
                      </div>
                    </td>
                    
                    <td className="px-6 py-4">
                      <div className="text-sm font-medium text-gray-900">
                        {eleve.nom || eleve.cdt_id || 'Non spécifié'}
                      </div>
                      <div className="text-xs text-gray-500">
                        {eleve.prenom || ''}
                      </div>
                    </td>
                    
                    <td className="px-6 py-4">
                      <div className="text-sm text-gray-900">
                        {eleve.ecole_origine || eleve.code_etab || '-'}
                      </div>
                      <div className="text-xs text-gray-500">
                        {eleve.cisco || '-'}
                      </div>
                    </td>
                    
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`px-3 py-1 rounded-full text-sm font-medium ${
                        (eleve.moyenne || 0) >= 10 
                          ? 'bg-green-100 text-green-800' 
                          : (eleve.moyenne || 0) >= 5 
                          ? 'bg-yellow-100 text-yellow-800' 
                          : 'bg-red-100 text-red-800'
                      }`}>
                        {formatMoyenne(eleve.moyenne)}
                      </span>
                    </td>
                    
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`px-3 py-1 rounded-full text-xs font-medium ${getDecisionColor(eleve.decision)}`}>
                        {getDecisionText(eleve.decision)}
                      </span>
                    </td>
                    
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`text-sm font-medium ${getMentionColor(eleve.moyenne)}`}>
                        {getMention(eleve.moyenne)}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {pagination.totalPages > 1 && (
          <div className="bg-white px-6 py-4 border-t border-gray-200">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div className="text-sm text-gray-700">
                Page {pagination.currentPage} sur {pagination.totalPages} • 
                {pagination.totalItems} élève(s) au total
              </div>
              
              <div className="flex items-center gap-2">
                <button
                  onClick={() => handlePageChange(pagination.currentPage - 1)}
                  disabled={pagination.currentPage === 1}
                  className="px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  Précédent
                </button>
                
                <div className="flex items-center gap-1">
                  {Array.from({ length: Math.min(5, pagination.totalPages) }, (_, i) => {
                    let pageNum;
                    if (pagination.totalPages <= 5) {
                      pageNum = i + 1;
                    } else if (pagination.currentPage <= 3) {
                      pageNum = i + 1;
                    } else if (pagination.currentPage >= pagination.totalPages - 2) {
                      pageNum = pagination.totalPages - 4 + i;
                    } else {
                      pageNum = pagination.currentPage - 2 + i;
                    }
                    
                    return (
                      <button
                        key={pageNum}
                        onClick={() => handlePageChange(pageNum)}
                        className={`w-10 h-10 rounded-lg text-sm font-medium ${
                          pagination.currentPage === pageNum
                            ? 'bg-blue-600 text-white'
                            : 'text-gray-700 hover:bg-gray-100'
                        }`}
                      >
                        {pageNum}
                      </button>
                    );
                  })}
                </div>
                
                <button
                  onClick={() => handlePageChange(pagination.currentPage + 1)}
                  disabled={pagination.currentPage >= pagination.totalPages}
                  className="px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  Suivant
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default CEPEEleves;