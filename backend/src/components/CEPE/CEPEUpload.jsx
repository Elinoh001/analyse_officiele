import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { UploadIcon, DocumentIcon, CheckCircleIcon } from '@heroicons/react/24/outline';
import { cepeService } from '../../services/cepeService';

import toast from 'react-hot-toast';

const CEPEUpload = () => {
  const navigate = useNavigate();
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [uploadData, setUploadData] = useState({
    annee: new Date().getFullYear(),
    session: 'normale',
  });

  const handleFileChange = (e) => {
    const selectedFile = e.target.files[0];
    if (selectedFile) {
      if (selectedFile.type !== 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' &&
          selectedFile.type !== 'application/vnd.ms-excel') {
        toast.error('Veuillez sélectionner un fichier Excel (.xlsx, .xls)');
        return;
      }
      setFile(selectedFile);
    }
  };

  const handleUpload = async () => {
    if (!file) {
      toast.error('Veuillez sélectionner un fichier');
      return;
    }

    try {
      setUploading(true);
      const response = await cepeService.uploadFile(file, uploadData);
      
      toast.success('Fichier uploadé avec succès!');
      
      // Analyser automatiquement
      await cepeService.analyzeFile(response.data.id);
      toast.success('Analyse en cours...');
      
      navigate(`/cepe/eleves?file=${response.data.id}`);
    } catch (error) {
      toast.error('Erreur lors de l\'upload: ' + error.message);
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-800">Upload des fichiers CEPE</h1>
        <p className="text-gray-600 mt-2">
          Importez vos fichiers Excel contenant les résultats CEPE pour analyse
        </p>
      </div>

      <div className="bg-white rounded-xl shadow-lg p-6">
        <div className="space-y-6">
          {/* Zone de dépôt de fichier */}
          <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center hover:border-primary-500 transition-colors">
            <UploadIcon className="h-12 w-12 mx-auto text-gray-400 mb-4" />
            
            <input
              type="file"
              id="file-upload"
              className="hidden"
              accept=".xlsx,.xls"
              onChange={handleFileChange}
            />
            
            <label htmlFor="file-upload" className="cursor-pointer">
              <div className="text-sm text-gray-600">
                <span className="font-medium text-primary-600 hover:text-primary-500">
                  Cliquez pour sélectionner
                </span>{' '}
                ou glissez-déposez votre fichier Excel
              </div>
              <p className="text-xs text-gray-500 mt-2">
                Fichiers .xlsx, .xls acceptés (max 10MB)
              </p>
            </label>
            
            {file && (
              <div className="mt-4 flex items-center justify-center space-x-2">
                <DocumentIcon className="h-5 w-5 text-green-500" />
                <span className="text-sm font-medium">{file.name}</span>
                <span className="text-xs text-gray-500">
                  ({(file.size / 1024 / 1024).toFixed(2)} MB)
                </span>
              </div>
            )}
          </div>

          {/* Paramètres d'upload */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Année scolaire
              </label>
              <select
                value={uploadData.annee}
                onChange={(e) => setUploadData({...uploadData, annee: e.target.value})}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              >
                {Array.from({length: 10}, (_, i) => new Date().getFullYear() - i).map(year => (
                  <option key={year} value={year}>{year}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Session
              </label>
              <select
                value={uploadData.session}
                onChange={(e) => setUploadData({...uploadData, session: e.target.value})}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              >
                <option value="normale">Session normale</option>
                <option value="rattrapage">Session de rattrapage</option>
              </select>
            </div>
          </div>

          {/* Instructions */}
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <h3 className="font-medium text-blue-800 mb-2">Format du fichier requis:</h3>
            <ul className="text-sm text-blue-700 space-y-1">
              <li className="flex items-center">
                <CheckCircleIcon className="h-4 w-4 mr-2" />
                Colonnes obligatoires: Numero, cdt_id, sexe, nom, code_etab
              </li>
              <li className="flex items-center">
                <CheckCircleIcon className="h-4 w-4 mr-2" />
                Notes sur 20: malagasy, francais, mathematiques, sciences, histoire_geo, education_civique
              </li>
              <li className="flex items-center">
                <CheckCircleIcon className="h-4 w-4 mr-2" />
                Colonnes calculées: total, moyenne, decision
              </li>
            </ul>
          </div>

          {/* Bouton d'upload */}
          <div className="flex justify-end">
            <button
              onClick={handleUpload}
              disabled={!file || uploading}
              className={`px-6 py-3 rounded-lg font-medium flex items-center space-x-2 ${
                !file || uploading
                  ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                  : 'bg-primary-600 text-white hover:bg-primary-700'
              }`}
            >
              {uploading ? (
                <>
                  <div className="h-5 w-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  <span>Upload en cours...</span>
                </>
              ) : (
                <>
                  <UploadIcon className="h-5 w-5" />
                  <span>Uploader et analyser</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Historique des fichiers récents */}
      <div className="mt-8">
        <h2 className="text-lg font-semibold text-gray-800 mb-4">Fichiers récents</h2>
        {/* Ajouter une liste des fichiers récents ici */}
      </div>
    </div>
  );
};

export default CEPEUpload;