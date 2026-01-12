import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { 
  SearchIcon, 
  FilterIcon, 
  DownloadIcon,
  EyeIcon,
  UserCircleIcon,
  AcademicCapIcon 
} from '@heroicons/react/24/outline';
import { cepeService } from '../../services/cepeService';
import toast from 'react-hot-toast';

const CEPEEleves = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [eleves, setEleves] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({
    search: '',
    code_etab: '',
    decision: '',
    page: 1,
    page_size: 50,
  });
  const [pagination, setPagination] = useState({});

  useEffect(() => {
    fetchEleves();
  }, [searchParams]);

  const fetchEleves = async () => {
    try {
      setLoading(true);
      const params = Object.fromEntries(searchParams);
      const response = await cepeService.getEleves(params);
      
      setEleves(response.data.results || response.data);
      setPagination({
        count: response.data.count,
        next: response.data.next,
        previous: response.data.previous,
      });
    } catch (error) {
      toast.error('Erreur lors du chargement des élèves');
    } finally {
      setLoading(false);
    }
  };

  const handleFilterChange = (key, value) => {
    const newFilters = { ...filters, [key]: value, page: 1 };
    setFilters(newFilters);
    
    // Mettre à jour les query params
    const params = new URLSearchParams();
    Object.entries(newFilters).forEach(([k, v]) => {
      if (v) params.set(k, v);
    });
    setSearchParams(params);
  };

  const handleExport = async () => {
    try {
      const response = await cepeService.exportEleves(filters);
      
      // Créer un lien de téléchargement
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `eleves_cepe_${Date.now()}.xlsx`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      
      toast.success('Export terminé avec succès');
    } catch (error) {
      toast.error('Erreur lors de l\'export');
    }
  };

  const getDecisionColor = (decision) => {
    switch (decision) {
      case 'admis': return 'bg-green-100 text-green-800';
      case 'ajourne': return 'bg-yellow-100 text-yellow-800';
      case 'refuse': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getMentionColor = (moyenne) => {
    if (moyenne >= 16) return 'text-purple-600';
    if (moyenne >= 14) return 'text-blue-600';
    if (moyenne >= 12) return 'text-green-600';
    if (moyenne >= 10) return 'text-yellow-600';
    return 'text-red-600';
  };

  return (
    <div className="space-y-6">
      {/* En-tête avec filtres */}
      <div className="bg-white rounded-xl shadow p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-gray-800">Liste des Élèves CEPE</h1>
            <p className="text-gray-600 mt-1">
              {pagination.count ? `${pagination.count} élèves trouvés` : 'Chargement...'}
            </p>
          </div>
          
          <div className="flex space-x-3 mt-4 md:mt-0">
            <button
              onClick={handleExport}
              className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 flex items-center space-x-2"
            >
              <DownloadIcon className="h-5 w-5" />
              <span>Exporter Excel</span>
            </button>
          </div>
        </div>

        {/* Barre de recherche et filtres */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
          <div className="relative">
            <SearchIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
            <input
              type="text"
              placeholder="Rechercher un élève..."
              value={filters.search}
              onChange={(e) => handleFilterChange('search', e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            />
          </div>
          
          <div>
            <input
              type="text"
              placeholder="Code établissement"
              value={filters.code_etab}
              onChange={(e) => handleFilterChange('code_etab', e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            />
          </div>
          
          <div>
            <select
              value={filters.decision}
              onChange={(e) => handleFilterChange('decision', e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            >
              <option value="">Toutes les décisions</option>
              <option value="admis">Admis</option>
              <option value="ajourne">Ajourné</option>
              <option value="refuse">Refusé</option>
              <option value="abscent">Abscent</option>
            </select>
          </div>
          
          <button className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 flex items-center justify-center space-x-2">
            <FilterIcon className="h-5 w-5" />
            <span>Plus de filtres</span>
          </button>
        </div>
      </div>

      {/* Tableau des élèves */}
      <div className="bg-white rounded-xl shadow overflow-hidden">
        {loading ? (
          <div className="flex justify-center items-center h-64">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Élève
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Établissement
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Notes
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Moyenne
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Décision
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {eleves.map((eleve) => (
                  <tr key={eleve.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <div className="h-10 w-10 flex items-center justify-center rounded-full bg-blue-100">
                          <UserCircleIcon className="h-6 w-6 text-blue-600" />
                        </div>
                        <div className="ml-4">
                          <div className="text-sm font-medium text-gray-900">
                            {eleve.nom} {eleve.prenom}
                          </div>
                          <div className="text-sm text-gray-500">
                            {eleve.numero} • {eleve.sexe === 'M' ? '♂' : '♀'}
                          </div>
                        </div>
                      </div>
                    </td>
                    
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div>
                        <div className="text-sm font-medium text-gray-900">
                          {eleve.ecole_origine}
                        </div>
                        <div className="text-sm text-gray-500">
                          {eleve.code_etab} • {eleve.cisco}
                        </div>
                      </div>
                    </td>
                    
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="grid grid-cols-3 gap-1 text-xs">
                        <span className="font-medium">ML: {eleve.malagasy || 'N/A'}</span>
                        <span className="font-medium">FR: {eleve.francais || 'N/A'}</span>
                        <span className="font-medium">MT: {eleve.mathematiques || 'N/A'}</span>
                        <span className="font-medium">SC: {eleve.sciences || 'N/A'}</span>
                        <span className="font-medium">HG: {eleve.histoire_geo || 'N/A'}</span>
                        <span className="font-medium">EC: {eleve.education_civique || 'N/A'}</span>
                      </div>
                    </td>
                    
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-center">
                        <div className={`text-2xl font-bold ${getMentionColor(eleve.moyenne)}`}>
                          {eleve.moyenne?.toFixed(2)}
                        </div>
                        <div className="text-xs text-gray-500">
                          {eleve.rang_ecole ? `Rang: ${eleve.rang_ecole}` : '-'}
                        </div>
                      </div>
                    </td>
                    
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`px-3 py-1 inline-flex text-xs leading-5 font-semibold rounded-full ${getDecisionColor(eleve.decision)}`}>
                        {eleve.decision === 'admis' ? 'Admis' :
                         eleve.decision === 'ajourne' ? 'Ajourné' :
                         eleve.decision === 'refuse' ? 'Refusé' : eleve.decision}
                      </span>
                      {eleve.mention && (
                        <div className="text-xs text-gray-600 mt-1">
                          {eleve.mention}
                        </div>
                      )}
                    </td>
                    
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                      <button className="text-primary-600 hover:text-primary-900 mr-3">
                        <EyeIcon className="h-5 w-5" />
                      </button>
                      <button className="text-green-600 hover:text-green-900">
                        <AcademicCapIcon className="h-5 w-5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {pagination.count > filters.page_size && (
          <div className="px-6 py-4 bg-gray-50 border-t border-gray-200">
            <div className="flex items-center justify-between">
              <div className="text-sm text-gray-700">
                Page <span className="font-medium">{filters.page}</span> sur{' '}
                <span className="font-medium">{Math.ceil(pagination.count / filters.page_size)}</span>
              </div>
              <div className="flex space-x-2">
                <button
                  onClick={() => handleFilterChange('page', filters.page - 1)}
                  disabled={!pagination.previous}
                  className={`px-3 py-1 rounded ${
                    pagination.previous
                      ? 'bg-gray-200 hover:bg-gray-300'
                      : 'bg-gray-100 text-gray-400 cursor-not-allowed'
                  }`}
                >
                  Précédent
                </button>
                <button
                  onClick={() => handleFilterChange('page', filters.page + 1)}
                  disabled={!pagination.next}
                  className={`px-3 py-1 rounded ${
                    pagination.next
                      ? 'bg-gray-200 hover:bg-gray-300'
                      : 'bg-gray-100 text-gray-400 cursor-not-allowed'
                  }`}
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