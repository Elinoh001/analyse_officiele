import React, { useState, useEffect, useCallback } from 'react';
import { 
  FaSearch, FaChartLine, FaSchool, FaSort, FaSortUp, 
  FaSortDown, FaDownload, FaSpinner, FaFilter,
  FaTrophy, FaUsers, FaPercent, FaStar, FaExclamationTriangle
} from 'react-icons/fa';
import { cepeService } from '../../services/cepeService';

const CEPEEtablissements = () => {
  const [etablissements, setEtablissements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [sortConfig, setSortConfig] = useState({ key: 'taux_reussite', direction: 'desc' });
  const [stats, setStats] = useState(null);
  const [ciscoStats, setCiscoStats] = useState([]);
  const [filters, setFilters] = useState({
    cisco: '',
    code_dren: '',
  });
  const [pagination, setPagination] = useState({
    currentPage: 1,
    totalPages: 1,
    totalItems: 0,
    pageSize: 10,
  });
  const [exporting, setExporting] = useState(false);
  const [uniqueCiscos, setUniqueCiscos] = useState([]);
  const [uniqueDrens, setUniqueDrens] = useState([]);

  // Fonction pour nettoyer les paramètres API
  const cleanApiParams = (params) => {
    const cleaned = {};
    Object.keys(params).forEach(key => {
      if (params[key] !== undefined && params[key] !== '' && params[key] !== null) {
        cleaned[key] = params[key];
      }
    });
    return cleaned;
  };

  // Charger les établissements
  const fetchEtablissements = useCallback(async () => {
    setLoading(true);
    setError(null);
    
    try {
      const params = cleanApiParams({
        page: pagination.currentPage,
        page_size: pagination.pageSize,
        search: searchTerm,
        cisco: filters.cisco,
        code_dren: filters.code_dren,
      });

      console.log('🔍 Fetching établissements avec params:', params);
      
      const response = await cepeService.getClassementEcoles(params);
      console.log('📊 Réponse établissements:', response.data);
      
      // Gestion des différents formats de réponse
      let data = response.data;
      let results = [];
      let totalItems = 0;
      
      if (data && data.results) {
        // Format DRF standard
        results = data.results;
        totalItems = data.count || results.length;
      } else if (Array.isArray(data)) {
        // Format array simple
        results = data;
        totalItems = data.length;
      } else if (data && data.data) {
        // Format avec data wrapper
        results = data.data.results || data.data;
        totalItems = data.data.count || results.length;
      } else if (data) {
        // Autre format
        results = [data];
        totalItems = 1;
      }
      
      setEtablissements(results);
      setPagination(prev => ({
        ...prev,
        totalItems,
        totalPages: Math.ceil(totalItems / prev.pageSize),
      }));
      
      // Extraire les valeurs uniques pour les filtres
      const ciscos = [...new Set(results.map(e => e.cisco).filter(Boolean))].sort();
      const drens = [...new Set(results.map(e => e.code_dren).filter(Boolean))].sort();
      
      setUniqueCiscos(ciscos);
      setUniqueDrens(drens);
      
    } catch (error) {
      console.error('❌ Erreur fetch établissements:', error);
      setError({
        message: 'Impossible de charger les établissements',
        details: error.response?.data?.detail || error.message,
        status: error.response?.status
      });
      setEtablissements([]);
    } finally {
      setLoading(false);
    }
  }, [searchTerm, filters, pagination.currentPage, pagination.pageSize]);

  // Charger les statistiques globales avec fallback
  const fetchStats = useCallback(async () => {
    try {
      console.log('📈 Fetching stats globales...');
      const response = await cepeService.getGlobalStats();
      console.log('📊 Réponse stats:', response.data);
      
      let statsData = response.data;
      
      // Gestion des différents formats
      if (statsData && statsData.global) {
        setStats(statsData.global);
      } else if (statsData && statsData.data) {
        setStats(statsData.data);
      } else if (statsData) {
        setStats(statsData);
      }
    } catch (error) {
      console.warn('⚠️ Stats globales non disponibles:', error);
      // Calculer les stats localement à partir des établissements
      if (etablissements.length > 0) {
        const totalEtab = etablissements.length;
        const totalEleves = etablissements.reduce((sum, e) => sum + (e.total_eleves || 0), 0);
        const totalAdmis = etablissements.reduce((sum, e) => sum + (e.total_admis || 0), 0);
        const tauxReussite = totalEleves > 0 ? (totalAdmis / totalEleves * 100) : 0;
        const moyenneGenerale = etablissements.reduce((sum, e) => sum + (e.moyenne_generale || 0), 0) / totalEtab;
        
        setStats({
          total_ecoles: totalEtab,
          total_eleves: totalEleves,
          total_admis: totalAdmis,
          taux_reussite: tauxReussite,
          moyenne_generale: moyenneGenerale,
        });
      }
    }
  }, [etablissements]);

  // Charger les statistiques par CISCO avec fallback
  const fetchCiscoStats = useCallback(async () => {
    try {
      console.log('🏫 Fetching stats CISCO...');
      const response = await cepeService.getByCisco();
      console.log('📊 Réponse CISCO:', response.data);
      
      let ciscoData = response.data;
      let results = [];
      
      if (Array.isArray(ciscoData)) {
        results = ciscoData;
      } else if (ciscoData && ciscoData.results) {
        results = ciscoData.results;
      } else if (ciscoData && ciscoData.data) {
        results = ciscoData.data;
      }
      
      setCiscoStats(results.slice(0, 10));
    } catch (error) {
      console.warn('⚠️ Stats CISCO non disponibles:', error);
      // Générer des stats à partir des établissements
      const ciscoMap = new Map();
      
      etablissements.forEach(etab => {
        if (etab.cisco) {
          const key = etab.cisco;
          if (!ciscoMap.has(key)) {
            ciscoMap.set(key, {
              cisco: key,
              total_ecoles: 0,
              total_eleves: 0,
              total_admis: 0,
            });
          }
          const stats = ciscoMap.get(key);
          stats.total_ecoles += 1;
          stats.total_eleves += (etab.total_eleves || 0);
          stats.total_admis += (etab.total_admis || 0);
        }
      });
      
      const calculatedStats = Array.from(ciscoMap.values()).map(cisco => ({
        ...cisco,
        taux_reussite: cisco.total_eleves > 0 ? (cisco.total_admis / cisco.total_eleves * 100) : 0
      })).sort((a, b) => b.taux_reussite - a.taux_reussite);
      
      setCiscoStats(calculatedStats.slice(0, 10));
    }
  }, [etablissements]);

  // Effet principal pour charger les données
  useEffect(() => {
    fetchEtablissements();
  }, [fetchEtablissements]);

  useEffect(() => {
    if (etablissements.length > 0) {
      fetchStats();
      fetchCiscoStats();
    }
  }, [etablissements, fetchStats, fetchCiscoStats]);

  // Fonction de tri
  const sortedEtablissements = [...etablissements].sort((a, b) => {
    const aVal = a[sortConfig.key];
    const bVal = b[sortConfig.key];
    
    if (aVal === undefined || aVal === null) return 1;
    if (bVal === undefined || bVal === null) return -1;
    
    if (typeof aVal === 'string' && typeof bVal === 'string') {
      return sortConfig.direction === 'asc' 
        ? aVal.localeCompare(bVal)
        : bVal.localeCompare(aVal);
    }
    
    return sortConfig.direction === 'asc' 
      ? (aVal > bVal ? 1 : -1)
      : (aVal < bVal ? 1 : -1);
  });

  const handleSort = (key) => {
    setSortConfig(prev => ({
      key,
      direction: prev.key === key && prev.direction === 'desc' ? 'asc' : 'desc'
    }));
  };

  const handleSearch = (e) => {
    setSearchTerm(e.target.value);
    setPagination(prev => ({ ...prev, currentPage: 1 }));
  };

  const handleFilterChange = (key, value) => {
    setFilters(prev => ({ ...prev, [key]: value }));
    setPagination(prev => ({ ...prev, currentPage: 1 }));
  };

  const getSortIcon = (key) => {
    if (sortConfig.key !== key) return <FaSort className="text-gray-400" />;
    return sortConfig.direction === 'asc' 
      ? <FaSortUp className="text-blue-600" /> 
      : <FaSortDown className="text-blue-600" />;
  };

  const getTauxColor = (taux) => {
    if (!taux && taux !== 0) return 'text-gray-600';
    if (taux >= 80) return 'text-green-600';
    if (taux >= 60) return 'text-yellow-600';
    if (taux >= 40) return 'text-orange-600';
    return 'text-red-600';
  };

  const getTauxBgColor = (taux) => {
    if (!taux && taux !== 0) return 'bg-gray-100';
    if (taux >= 80) return 'bg-green-100';
    if (taux >= 60) return 'bg-yellow-100';
    if (taux >= 40) return 'bg-orange-100';
    return 'bg-red-100';
  };

  const exportToCSV = async () => {
    setExporting(true);
    try {
      const params = cleanApiParams({
        cisco: filters.cisco,
        code_dren: filters.code_dren,
        search: searchTerm,
      });

      const response = await cepeService.exportStatistiques(params);
      
      const blob = new Blob([response.data], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `etablissements_cepe_${new Date().toISOString().split('T')[0]}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      
    } catch (error) {
      console.error('❌ Erreur export:', error);
      alert(`Erreur lors de l'export: ${error.response?.data?.detail || error.message || 'Veuillez réessayer'}`);
    } finally {
      setExporting(false);
    }
  };

  const handlePageChange = (newPage) => {
    if (newPage >= 1 && newPage <= pagination.totalPages) {
      setPagination(prev => ({ ...prev, currentPage: newPage }));
    }
  };

  const cleanEtabName = (name) => {
    if (!name) return 'Non spécifié';
    // Nettoyer les préfixes communs
    const cleaned = name.replace(/^(EPP|CEG|LYCÉE|LYCEE|COLLEGE|C\.E\.G\.|C\.E\.P\.|CE)\s*/i, '').trim();
    return cleaned || name;
  };

  const resetFilters = () => {
    setSearchTerm('');
    setFilters({ cisco: '', code_dren: '' });
    setPagination(prev => ({ ...prev, currentPage: 1 }));
  };

  // Fonctions de formatage
  const formatNumber = (num) => {
    if (num === undefined || num === null || isNaN(num)) return '0';
    return Number(num).toLocaleString('fr-FR');
  };

  const formatPercent = (num) => {
    if (num === undefined || num === null || isNaN(num)) return '0%';
    return `${Number(num).toFixed(1)}%`;
  };

  const formatMoyenne = (num) => {
    if (num === undefined || num === null || isNaN(num)) return '0.00';
    return Number(num).toFixed(2);
  };

  // Calcul de la pagination
  const getPaginationRange = () => {
    const range = [];
    const maxVisible = 5;
    let start = Math.max(1, pagination.currentPage - Math.floor(maxVisible / 2));
    let end = Math.min(pagination.totalPages, start + maxVisible - 1);
    
    if (end - start + 1 < maxVisible) {
      start = Math.max(1, end - maxVisible + 1);
    }
    
    for (let i = start; i <= end; i++) {
      range.push(i);
    }
    
    return range;
  };

  // Rendu du message d'erreur
  const renderError = () => (
    <div className="bg-red-50 border border-red-200 rounded-xl p-6 mb-6">
      <div className="flex items-center gap-3">
        <FaExclamationTriangle className="text-red-500 text-xl" />
        <div>
          <h3 className="text-lg font-semibold text-red-800">Erreur de chargement</h3>
          <p className="text-red-700 mt-1">{error.message}</p>
          {error.details && (
            <p className="text-sm text-red-600 mt-2">{error.details}</p>
          )}
          <button
            onClick={fetchEtablissements}
            className="mt-3 px-4 py-2 bg-red-100 text-red-800 rounded-lg hover:bg-red-200 transition-colors"
          >
            Réessayer
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="space-y-6">
      {/* En-tête */}
      <div className="bg-white rounded-xl shadow-sm p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl md:text-3xl font-bold text-gray-800 flex items-center gap-2">
              <FaSchool className="text-blue-600" />
              Établissements CEPE
            </h1>
            <p className="text-gray-600 mt-1">
              Classement et statistiques par établissement
            </p>
          </div>
          <button
            onClick={exportToCSV}
            disabled={exporting || etablissements.length === 0}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
          >
            {exporting ? (
              <FaSpinner className="animate-spin" />
            ) : (
              <FaDownload />
            )}
            {exporting ? 'Export en cours...' : 'Exporter CSV'}
          </button>
        </div>
      </div>

      {/* Message d'erreur */}
      {error && renderError()}

      {/* Statistiques globales */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl shadow-sm p-5">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
              <FaSchool className="text-blue-600 text-xl" />
            </div>
            <div>
              <p className="text-sm text-gray-500">Établissements</p>
              <p className="text-2xl font-bold text-gray-800">
                {formatNumber(stats?.total_ecoles || etablissements.length)}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm p-5">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
              <FaUsers className="text-green-600 text-xl" />
            </div>
            <div>
              <p className="text-sm text-gray-500">Total Élèves</p>
              <p className="text-2xl font-bold text-gray-800">
                {formatNumber(stats?.total_eleves || 
                  etablissements.reduce((sum, e) => sum + (e.total_eleves || 0), 0))}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm p-5">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-yellow-100 rounded-lg flex items-center justify-center">
              <FaPercent className="text-yellow-600 text-xl" />
            </div>
            <div>
              <p className="text-sm text-gray-500">Taux Réussite</p>
              <p className="text-2xl font-bold text-gray-800">
                {formatPercent(stats?.taux_reussite || 
                  (etablissements.length > 0 
                    ? (etablissements.reduce((sum, e) => sum + (e.total_admis || 0), 0) / 
                       etablissements.reduce((sum, e) => sum + (e.total_eleves || 1), 1) * 100)
                    : 0))}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm p-5">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center">
              <FaStar className="text-purple-600 text-xl" />
            </div>
            <div>
              <p className="text-sm text-gray-500">Moyenne Générale</p>
              <p className="text-2xl font-bold text-gray-800">
                {formatMoyenne(stats?.moyenne_generale || 
                  (etablissements.length > 0 
                    ? etablissements.reduce((sum, e) => sum + (e.moyenne_generale || 0), 0) / etablissements.length
                    : 0))}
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
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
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
                placeholder="Nom établissement, code..."
                className="pl-10 w-full border border-gray-300 rounded-lg px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
          </div>
          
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
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              DREN
            </label>
            <select
              value={filters.code_dren}
              onChange={(e) => handleFilterChange('code_dren', e.target.value)}
              className="w-full border border-gray-300 rounded-lg px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="">Toutes les DREN</option>
              {uniqueDrens.map(dren => (
                <option key={dren} value={dren}>{dren}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex justify-between items-center pt-4 border-t border-gray-100">
          <div className="text-sm text-gray-600">
            {pagination.totalItems} établissement(s) trouvé(s)
          </div>
          <div className="flex gap-2">
            <button
              onClick={resetFilters}
              className="px-4 py-2 text-sm text-gray-600 hover:text-gray-800 hover:bg-gray-100 rounded-lg transition-colors"
            >
              Réinitialiser les filtres
            </button>
          </div>
        </div>
      </div>

      {/* Tableau des établissements */}
      <div className="bg-white rounded-xl shadow-sm overflow-hidden">
        {loading ? (
          <div className="flex flex-col items-center justify-center p-12">
            <FaSpinner className="animate-spin text-3xl text-blue-600 mb-4" />
            <p className="text-gray-600">Chargement des établissements...</p>
          </div>
        ) : error ? (
          <div className="text-center py-12">
            <FaExclamationTriangle className="text-4xl text-red-300 mx-auto mb-4" />
            <p className="text-gray-600">Impossible de charger les données</p>
          </div>
        ) : sortedEtablissements.length === 0 ? (
          <div className="text-center py-12">
            <FaSearch className="text-4xl text-gray-300 mx-auto mb-4" />
            <p className="text-gray-600">Aucun établissement trouvé</p>
            <p className="text-sm text-gray-500 mt-2">
              Essayez de modifier vos critères de recherche
            </p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Rang
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Établissement
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      CISCO / DREN
                    </th>
                    <th 
                      className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                      onClick={() => handleSort('total_eleves')}
                    >
                      <div className="flex items-center gap-1">
                        Élèves
                        {getSortIcon('total_eleves')}
                      </div>
                    </th>
                    <th 
                      className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                      onClick={() => handleSort('total_admis')}
                    >
                      <div className="flex items-center gap-1">
                        Admis
                        {getSortIcon('total_admis')}
                      </div>
                    </th>
                    <th 
                      className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                      onClick={() => handleSort('taux_reussite')}
                    >
                      <div className="flex items-center gap-1">
                        Taux Réussite
                        {getSortIcon('taux_reussite')}
                      </div>
                    </th>
                    <th 
                      className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                      onClick={() => handleSort('moyenne_generale')}
                    >
                      <div className="flex items-center gap-1">
                        Moyenne
                        {getSortIcon('moyenne_generale')}
                      </div>
                    </th>
                  </tr>
                </thead>
                
                <tbody className="bg-white divide-y divide-gray-200">
                  {sortedEtablissements.map((etab, index) => (
                    <tr 
                      key={etab.id || etab.code_etab || index} 
                      className="hover:bg-gray-50 transition-colors"
                    >
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                          index === 0 ? 'bg-yellow-100 text-yellow-800' :
                          index === 1 ? 'bg-gray-100 text-gray-800' :
                          index === 2 ? 'bg-amber-100 text-amber-800' :
                          'bg-blue-100 text-blue-800'
                        }`}>
                          <span className="font-bold">{index + 1}</span>
                        </div>
                      </td>
                      
                      <td className="px-6 py-4">
                        <div className="text-sm font-medium text-gray-900">
                          {cleanEtabName(etab.nom_etablissement || etab.ecole_origine || etab.code_etab)}
                        </div>
                        <div className="text-xs text-gray-500 mt-1">
                          Code: {etab.code_etab || 'N/A'}
                        </div>
                      </td>
                      
                      <td className="px-6 py-4">
                        <div className="text-sm text-gray-900">
                          {etab.cisco || 'Non spécifié'}
                        </div>
                        <div className="text-xs text-gray-500">
                          {etab.code_dren || ''}
                        </div>
                      </td>
                      
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm font-medium text-gray-900">
                          {formatNumber(etab.total_eleves)}
                        </div>
                      </td>
                      
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className="px-3 py-1 bg-green-100 text-green-800 rounded-full text-sm font-medium">
                          {formatNumber(etab.total_admis)}
                        </span>
                      </td>
                      
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <span className={`text-sm font-bold ${getTauxColor(etab.taux_reussite)}`}>
                            {formatPercent(etab.taux_reussite)}
                          </span>
                          <div className="flex-1 max-w-32">
                            <div className="w-full bg-gray-200 rounded-full h-2">
                              <div 
                                className={`h-2 rounded-full ${getTauxBgColor(etab.taux_reussite)}`}
                                style={{ width: `${Math.min(etab.taux_reussite || 0, 100)}%` }}
                              ></div>
                            </div>
                          </div>
                        </div>
                      </td>
                      
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className={`text-sm font-medium ${
                          (etab.moyenne_generale || 0) >= 10 ? 'text-green-600' :
                          (etab.moyenne_generale || 0) >= 5 ? 'text-yellow-600' : 'text-red-600'
                        }`}>
                          {formatMoyenne(etab.moyenne_generale)}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            {pagination.totalPages > 1 && (
              <div className="bg-white px-6 py-4 border-t border-gray-200">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                  <div className="text-sm text-gray-700">
                    Page {pagination.currentPage} sur {pagination.totalPages} • 
                    {pagination.totalItems} établissement(s)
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
                      {getPaginationRange().map(pageNum => (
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
                      ))}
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
          </>
        )}
      </div>

      {/* Top CISCO */}
      {ciscoStats.length > 0 && (
        <div className="bg-white rounded-xl shadow-sm p-6">
          <div className="flex items-center gap-2 mb-6">
            <FaTrophy className="text-yellow-500" />
            <h3 className="text-lg font-semibold text-gray-800">
              Top {Math.min(ciscoStats.length, 10)} CISCO par taux de réussite
            </h3>
          </div>
          
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Rang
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
                {ciscoStats.slice(0, 10).map((cisco, index) => (
                  <tr key={index} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <span className={`w-8 h-8 rounded-full flex items-center justify-center mr-3 font-bold ${
                          index === 0 ? 'bg-yellow-100 text-yellow-800' :
                          index === 1 ? 'bg-gray-100 text-gray-800' :
                          index === 2 ? 'bg-amber-100 text-amber-800' :
                          'bg-blue-100 text-blue-800'
                        }`}>
                          {index + 1}
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm font-medium text-gray-900">
                        {cisco.cisco || 'Non spécifié'}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {formatNumber(cisco.total_ecoles)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {formatNumber(cisco.total_eleves)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="px-3 py-1 bg-green-100 text-green-800 rounded-full text-sm font-medium">
                        {formatNumber(cisco.total_admis)}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center gap-3">
                        <span className={`text-sm font-bold ${getTauxColor(cisco.taux_reussite)}`}>
                          {formatPercent(cisco.taux_reussite)}
                        </span>
                        <div className="w-16 bg-gray-200 rounded-full h-2">
                          <div 
                            className={`h-2 rounded-full ${getTauxBgColor(cisco.taux_reussite)}`}
                            style={{ width: `${Math.min(cisco.taux_reussite || 0, 100)}%` }}
                          ></div>
                        </div>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

export default CEPEEtablissements;