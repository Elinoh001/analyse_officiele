import React, { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { 
  DocumentArrowUpIcon, 
  UserGroupIcon, 
  BuildingLibraryIcon,
  ChartBarIcon,
  TrendingUpIcon,
  AcademicCapIcon
} from '@heroicons/react/24/outline';
import { cepeService } from '../../services/cepeService';
import Breadcrumb from '../../components/Layout/Breadcrumb';
import toast from 'react-hot-toast';

const CEPEDashboard = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [dashboardData, setDashboardData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedFile, setSelectedFile] = useState(null);
  const [files, setFiles] = useState([]);
  const fileId = searchParams.get('file');

  useEffect(() => {
    fetchFiles();
    if (fileId) {
      fetchDashboardData(fileId);
    }
  }, [fileId]);

  const fetchFiles = async () => {
    try {
      const response = await cepeService.getFiles({ ordering: '-date_upload' });
      setFiles(response.data.results || response.data);
      
      if (response.data.results?.length > 0 && !fileId) {
        setSelectedFile(response.data.results[0]);
        navigate(`/cepe/dashboard?file=${response.data.results[0].id}`);
      }
    } catch (error) {
      console.error('Error fetching files:', error);
    }
  };

  const fetchDashboardData = async (id) => {
    try {
      setLoading(true);
      const response = await cepeService.getFileDashboard(id);
      setDashboardData(response.data);
      
      // Trouver le fichier correspondant
      const file = files.find(f => f.id === parseInt(id));
      if (file) setSelectedFile(file);
      
    } catch (error) {
      toast.error('Erreur lors du chargement du dashboard');
      console.error('Dashboard error:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleFileChange = (e) => {
    const fileId = e.target.value;
    if (fileId) {
      navigate(`/cepe/dashboard?file=${fileId}`);
    }
  };

  const getDecisionPercentage = () => {
    if (!dashboardData?.global) return { admis: 0, ajourne: 0, refuse: 0 };
    
    const total = dashboardData.global.total_eleves || 1;
    return {
      admis: Math.round((dashboardData.global.total_admis / total) * 100),
      ajourne: Math.round(((dashboardData.global.total_eleves - dashboardData.global.total_admis) / total) * 100),
      refuse: 100 - Math.round((dashboardData.global.total_admis / total) * 100)
    };
  };

  if (loading || !dashboardData) {
    return (
      <div className="space-y-6">
        <Breadcrumb />
        <div className="flex justify-center items-center h-96">
          <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-blue-600"></div>
        </div>
      </div>
    );
  }

  const percentages = getDecisionPercentage();
  const stats = dashboardData.global;

  return (
    <div className="space-y-6">
      <Breadcrumb />
      
      {/* Sélecteur de fichier */}
      <div className="bg-white rounded-xl shadow p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between mb-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-800">Dashboard CEPE</h1>
            <p className="text-gray-600">Analyse complète des résultats</p>
          </div>
          
          <div className="mt-4 md:mt-0">
            <select
              value={fileId || ''}
              onChange={handleFileChange}
              className="w-full md:w-64 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            >
              <option value="">Sélectionner un fichier</option>
              {files.map(file => (
                <option key={file.id} value={file.id}>
                  {file.nom_fichier} ({file.annee})
                </option>
              ))}
            </select>
          </div>
        </div>
        
        {selectedFile && (
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-semibold text-blue-800">{selectedFile.nom_fichier}</h3>
                <p className="text-sm text-blue-600">
                  Année {selectedFile.annee} • {selectedFile.session} • 
                  Importé le {new Date(selectedFile.date_upload).toLocaleDateString('fr-FR')}
                </p>
              </div>
              <span className={`px-3 py-1 rounded-full text-sm font-medium ${
                selectedFile.est_analyse 
                  ? 'bg-green-100 text-green-800' 
                  : 'bg-yellow-100 text-yellow-800'
              }`}>
                {selectedFile.est_analyse ? 'Analysé' : 'En attente'}
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Stats principales */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white rounded-xl shadow p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Élèves analysés</p>
              <p className="text-3xl font-bold text-gray-800 mt-2">{stats.total_eleves}</p>
            </div>
            <div className="p-3 rounded-full bg-blue-100">
              <UserGroupIcon className="h-6 w-6 text-blue-600" />
            </div>
          </div>
        </div>
        
        <div className="bg-white rounded-xl shadow p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Taux de réussite</p>
              <p className="text-3xl font-bold text-gray-800 mt-2">{stats.taux_reussite?.toFixed(1)}%</p>
            </div>
            <div className="p-3 rounded-full bg-green-100">
              <TrendingUpIcon className="h-6 w-6 text-green-600" />
            </div>
          </div>
        </div>
        
        <div className="bg-white rounded-xl shadow p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Moyenne générale</p>
              <p className="text-3xl font-bold text-gray-800 mt-2">{stats.moyenne_generale?.toFixed(2)}/20</p>
            </div>
            <div className="p-3 rounded-full bg-purple-100">
              <AcademicCapIcon className="h-6 w-6 text-purple-600" />
            </div>
          </div>
        </div>
        
        <div className="bg-white rounded-xl shadow p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Élèves admis</p>
              <p className="text-3xl font-bold text-gray-800 mt-2">{stats.total_admis}</p>
            </div>
            <div className="p-3 rounded-full bg-yellow-100">
              <ChartBarIcon className="h-6 w-6 text-yellow-600" />
            </div>
          </div>
        </div>
      </div>

      {/* Graphiques et données */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Répartition par décision */}
        <div className="bg-white rounded-xl shadow p-6">
          <h2 className="text-lg font-semibold text-gray-800 mb-4">Répartition par décision</h2>
          <div className="space-y-4">
            <div className="space-y-2">
              <div className="flex justify-between">
                <span className="text-sm">Admis</span>
                <span className="font-medium">{percentages.admis}%</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div 
                  className="bg-green-500 h-2 rounded-full" 
                  style={{ width: `${percentages.admis}%` }}
                ></div>
              </div>
            </div>
            
            <div className="space-y-2">
              <div className="flex justify-between">
                <span className="text-sm">Ajournés</span>
                <span className="font-medium">{percentages.ajourne}%</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div 
                  className="bg-yellow-500 h-2 rounded-full" 
                  style={{ width: `${percentages.ajourne}%` }}
                ></div>
              </div>
            </div>
            
            <div className="space-y-2">
              <div className="flex justify-between">
                <span className="text-sm">Refusés</span>
                <span className="font-medium">{percentages.refuse}%</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div 
                  className="bg-red-500 h-2 rounded-full" 
                  style={{ width: `${percentages.refuse}%` }}
                ></div>
              </div>
            </div>
          </div>
        </div>

        {/* Performance par matière */}
        <div className="bg-white rounded-xl shadow p-6">
          <h2 className="text-lg font-semibold text-gray-800 mb-4">Performance par matière</h2>
          <div className="space-y-4">
            {dashboardData.matieres?.map((matiere, index) => (
              <div key={index} className="flex items-center justify-between p-3 border rounded-lg">
                <div>
                  <div className="font-medium">{matiere.matiere}</div>
                  <div className="text-sm text-gray-500">
                    Max: {matiere.maximum} • Min: {matiere.minimum}
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-xl font-bold text-blue-600">{matiere.moyenne}/20</div>
                  <div className="text-sm text-gray-500">Moyenne</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Top écoles */}
      <div className="bg-white rounded-xl shadow p-6">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-lg font-semibold text-gray-800">Top 10 des écoles</h2>
          <button 
            onClick={() => navigate('/cepe/classement')}
            className="text-blue-600 hover:text-blue-800"
          >
            Voir tout →
          </button>
        </div>
        
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Rang</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">École</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Taux réussite</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Moyenne</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Élèves</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {dashboardData.top_ecoles?.map((ecole, index) => (
                <tr key={index} className="hover:bg-gray-50">
                  <td className="px-6 py-4">
                    <div className={`flex items-center justify-center h-8 w-8 rounded-full ${
                      index === 0 ? 'bg-yellow-100 text-yellow-800' :
                      index === 1 ? 'bg-gray-100 text-gray-800' :
                      index === 2 ? 'bg-orange-100 text-orange-800' :
                      'bg-blue-100 text-blue-800'
                    }`}>
                      <span className="font-bold">{index + 1}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="font-medium">{ecole.nom_etablissement}</div>
                    <div className="text-sm text-gray-500">{ecole.code_etab}</div>
                  </td>
                  <td className="px-6 py-4">
                    <div className={`text-xl font-bold ${
                      ecole.taux_reussite > 80 ? 'text-green-600' :
                      ecole.taux_reussite > 60 ? 'text-yellow-600' : 'text-red-600'
                    }`}>
                      {ecole.taux_reussite?.toFixed(1)}%
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="font-medium">{ecole.moyenne_generale?.toFixed(2)}/20</div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="text-gray-600">~{Math.round(ecole.taux_reussite * 0.1)} élèves</div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Actions rapides */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <button 
          onClick={() => navigate('/cepe/upload')}
          className="bg-white rounded-xl shadow p-6 text-left hover:shadow-lg transition-shadow"
        >
          <div className="flex items-center mb-4">
            <div className="p-3 rounded-lg bg-blue-100 mr-4">
              <DocumentArrowUpIcon className="h-6 w-6 text-blue-600" />
            </div>
            <h3 className="font-bold text-gray-800">Nouvel import</h3>
          </div>
          <p className="text-gray-600">Importer un nouveau fichier Excel</p>
        </button>
        
        <button 
          onClick={() => navigate('/cepe/eleves')}
          className="bg-white rounded-xl shadow p-6 text-left hover:shadow-lg transition-shadow"
        >
          <div className="flex items-center mb-4">
            <div className="p-3 rounded-lg bg-green-100 mr-4">
              <UserGroupIcon className="h-6 w-6 text-green-600" />
            </div>
            <h3 className="font-bold text-gray-800">Voir les élèves</h3>
          </div>
          <p className="text-gray-600">Consulter la liste complète des élèves</p>
        </button>
        
        <button 
          onClick={() => navigate('/cepe/etablissements')}
          className="bg-white rounded-xl shadow p-6 text-left hover:shadow-lg transition-shadow"
        >
          <div className="flex items-center mb-4">
            <div className="p-3 rounded-lg bg-purple-100 mr-4">
              <BuildingLibraryIcon className="h-6 w-6 text-purple-600" />
            </div>
            <h3 className="font-bold text-gray-800">Établissements</h3>
          </div>
          <p className="text-gray-600">Statistiques par école</p>
        </button>
      </div>
    </div>
  );
};

export default CEPEDashboard;