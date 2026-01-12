import React, { useState } from 'react';
import { FaUpload, FaFileExcel, FaSpinner, FaCheck, FaTimes, FaInfoCircle } from 'react-icons/fa';
import { useDropzone } from 'react-dropzone';
import { cepeService } from '../../services/cepeService';

const CEPEUpload = () => {
  const [uploading, setUploading] = useState(false);
  const [uploadResult, setUploadResult] = useState(null);
  const [error, setError] = useState(null);
  const [fileInfo, setFileInfo] = useState(null);
  const [formData, setFormData] = useState({
    annee: new Date().getFullYear(),
    session: 'normale',
  });

  const onDrop = async (acceptedFiles) => {
    if (acceptedFiles.length === 0) return;

    const file = acceptedFiles[0];
    setUploading(true);
    setError(null);
    setUploadResult(null);
    
    setFileInfo({
      name: file.name,
      size: (file.size / 1024 / 1024).toFixed(2),
      type: file.type,
      lastModified: new Date(file.lastModified).toLocaleDateString(),
    });

    try {
      const response = await cepeService.uploadFile(
        file, 
        formData.annee, 
        formData.session
      );

      setUploadResult({
        success: true,
        data: response.data,
        message: response.data.message || 'Fichier importé avec succès !'
      });

    } catch (err) {
      let errorMessage = 'Erreur lors de l\'import';
      
      if (err.response?.data) {
        if (typeof err.response.data === 'string') {
          errorMessage = err.response.data;
        } else if (err.response.data.detail) {
          errorMessage = err.response.data.detail;
        } else if (err.response.data.error) {
          errorMessage = err.response.data.error;
        } else if (err.response.data.message) {
          errorMessage = err.response.data.message;
        } else if (err.response.data.non_field_errors) {
          errorMessage = err.response.data.non_field_errors.join(', ');
        } else {
          errorMessage = 'Format de fichier incorrect ou erreur serveur';
        }
      } else if (err.message) {
        errorMessage = err.message;
      }

      setError({
        success: false,
        message: errorMessage,
        status: err.response?.status,
      });

    } finally {
      setUploading(false);
    }
  };

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['.xlsx'],
      'application/vnd.ms-excel': ['.xls'],
      'application/vnd.oasis.opendocument.spreadsheet': ['.ods'],
      'text/csv': ['.csv'],
    },
    maxFiles: 1,
    maxSize: 50 * 1024 * 1024,
  });

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const resetForm = () => {
    setUploadResult(null);
    setError(null);
    setFileInfo(null);
  };

  const handleDownloadTemplate = () => {
    const templateData = `
Numero,cdt_id,cisco,code_dren,option,centre_examen,sexe,code_etab,ecoledorigine,Datenaissance,Lieudenaissance,pere,mere,classe,adresse,code_centred,code_centre,N° Salle,filtre,operation,probleme,problemeC1,problemeC2,problemeC3,SVT,TFM,malagasy,malagasyRess,malagasyC1,malagasyC2,malagasyC3,ml_fahazoana_lahatsoratra,ml_fahalalana_akapoboeny,ml_fanabeazam_boho,ml_fitsipika,ml_tsipelina,ml_fanazarana_hanoratra,francais,francaisRess,francaisC1,francaisC2,francaisC3,fr_comprehension,fr_vocabulaire,fr_grammaire,fr_orthographe,fr_conjugaison,fr_expression_ecrite,geographie,observation,groupe,souscentreecrit,Datenaissance_etat,nee_vers,total,moyenne,total_saisie,flag,cepe,sixieme,num,ceg_acceuil,xmatri,jour,operateur,abs_mlg,abs_op,abs_frc,abs_pbm,abs_svt,abs_tfm,abs_geo,est_hyndicap,hyndicap
T10/02_00001,110,21,C,T10/02,G,110999901,CANDIDAT LIBRE,11/11/1980,BETAFO,RAKOTOBE EMILE,RAZANAMALALA JEANNETTE,CM2,BETAFO,T10/02,T10/02,CEG SOAMALAZA Salle N° 19,1,12,4,,,,36,17.5,30,,,,,,,,,,,,,,,,,,,,,,,,,,,18/06/2012-07:54:54,PTC RHO LLA,False,False,False,False,False,False,False,False,False
    `.trim();
    
    const blob = new Blob([templateData], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'modele_cepe.csv');
    document.body.appendChild(link);
    link.click();
    link.remove();
  };

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-800">Importer fichier CEPE</h1>
        <p className="text-gray-600 mt-2">
          Importez vos fichiers Excel contenant les résultats CEPE
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2">
          <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm mb-6">
            <h3 className="text-lg font-semibold text-gray-800 mb-4">
              Paramètres d'import
            </h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Année scolaire
                </label>
                <input
                  type="number"
                  name="annee"
                  value={formData.annee}
                  onChange={handleInputChange}
                  className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  min="2000"
                  max="2100"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Session
                </label>
                <select
                  name="session"
                  value={formData.session}
                  onChange={handleInputChange}
                  className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                >
                  <option value="normale">Session normale</option>
                  <option value="rattrapage">Session de rattrapage</option>
                </select>
              </div>
            </div>

            <div
              {...getRootProps()}
              className={`border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-colors ${
                isDragActive
                  ? 'border-primary-500 bg-primary-50'
                  : 'border-gray-300 hover:border-primary-400 hover:bg-gray-50'
              }`}
            >
              <input {...getInputProps()} />
              
              <div className="flex flex-col items-center justify-center py-8">
                <div className="w-16 h-16 bg-primary-100 rounded-full flex items-center justify-center mb-4">
                  <FaUpload className="text-2xl text-primary-600" />
                </div>
                
                {isDragActive ? (
                  <>
                    <h3 className="text-xl font-semibold text-gray-800 mb-2">
                      Lâchez le fichier ici
                    </h3>
                    <p className="text-gray-600">Relâchez pour uploader le fichier</p>
                  </>
                ) : (
                  <>
                    <h3 className="text-xl font-semibold text-gray-800 mb-2">
                      Glissez-déposez votre fichier Excel
                    </h3>
                    <p className="text-gray-600 mb-4">
                      ou cliquez pour sélectionner
                    </p>
                    <button 
                      type="button"
                      className="px-6 py-3 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors"
                    >
                      Sélectionner un fichier
                    </button>
                  </>
                )}
                
                <p className="text-sm text-gray-500 mt-4">
                  Formats supportés: .xlsx, .xls, .ods, .csv
                </p>
                <p className="text-xs text-gray-400 mt-1">
                  Taille maximale: 50MB
                </p>
              </div>
            </div>
          </div>

          {fileInfo && (
            <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm mb-6">
              <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center">
                <FaInfoCircle className="mr-2 text-blue-500" />
                Informations du fichier
              </h3>
              
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div>
                  <p className="text-sm text-gray-600">Nom du fichier</p>
                  <p className="font-medium truncate">{fileInfo.name}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">Taille</p>
                  <p className="font-medium">{fileInfo.size} MB</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">Type</p>
                  <p className="font-medium">{fileInfo.type}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">Modifié le</p>
                  <p className="font-medium">{fileInfo.lastModified}</p>
                </div>
              </div>
            </div>
          )}

          {uploading && (
            <div className="mb-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
              <div className="flex items-center">
                <FaSpinner className="animate-spin text-blue-600 mr-3 text-xl" />
                <div>
                  <p className="font-medium text-blue-800">Import en cours...</p>
                  <p className="text-sm text-blue-600">
                    Analyse du fichier Excel en cours, veuillez patienter
                  </p>
                </div>
              </div>
              <div className="mt-3 w-full bg-blue-200 rounded-full h-2">
                <div className="bg-blue-600 h-2 rounded-full animate-pulse"></div>
              </div>
            </div>
          )}

          {uploadResult && (
            <div className="mb-6 p-4 bg-green-50 border border-green-200 rounded-lg">
              <div className="flex items-start">
                <FaCheck className="text-green-600 mr-3 text-xl mt-1" />
                <div className="flex-1">
                  <p className="font-medium text-green-800">{uploadResult.message}</p>
                  {uploadResult.data && (
                    <div className="mt-2 text-sm text-green-700 space-y-1">
                      <p><span className="font-medium">Fichier:</span> {uploadResult.data.nom_fichier}</p>
                      <p><span className="font-medium">Année:</span> {uploadResult.data.annee}</p>
                      <p><span className="font-medium">Session:</span> {uploadResult.data.session}</p>
                      {uploadResult.data.total_eleves && (
                        <p><span className="font-medium">Élèves analysés:</span> {uploadResult.data.total_eleves}</p>
                      )}
                      {uploadResult.data.taux_reussite && (
                        <p><span className="font-medium">Taux de réussite:</span> {uploadResult.data.taux_reussite}%</p>
                      )}
                    </div>
                  )}
                </div>
                <button
                  onClick={resetForm}
                  className="text-green-600 hover:text-green-800 text-sm font-medium"
                >
                  Nouvel import
                </button>
              </div>
            </div>
          )}

          {error && (
            <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg">
              <div className="flex items-start">
                <FaTimes className="text-red-600 mr-3 text-xl mt-1" />
                <div className="flex-1">
                  <p className="font-medium text-red-800">Erreur d'import</p>
                  <p className="text-sm text-red-700 mt-1">{error.message}</p>
                  {error.status && (
                    <p className="text-xs text-red-600 mt-1">
                      Code d'erreur: {error.status}
                    </p>
                  )}
                </div>
                <button
                  onClick={resetForm}
                  className="text-red-600 hover:text-red-800 text-sm font-medium"
                >
                  Réessayer
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="lg:col-span-1">
          <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm mb-6">
            <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center">
              <FaFileExcel className="mr-2 text-green-500" />
              Instructions d'import
            </h3>
            
            <div className="space-y-4">
              <div className="p-3 bg-blue-50 rounded-lg">
                <h4 className="font-medium text-blue-800 mb-2">Format du fichier</h4>
                <ul className="text-sm text-blue-700 space-y-1">
                  <li>✓ Fichier Excel (.xlsx recommandé)</li>
                  <li>✓ Encodage UTF-8</li>
                  <li>✓ Première ligne = en-têtes</li>
                  <li>✓ Données commencent à la ligne 2</li>
                </ul>
              </div>
              
              <div>
                <h4 className="font-medium text-gray-700 mb-2">Colonnes obligatoires</h4>
                <ul className="text-sm text-gray-600 space-y-1">
                  <li className="flex items-start">
                    <span className="text-green-500 mr-2">•</span>
                    <span>Numero, cdt_id, code_etab</span>
                  </li>
                  <li className="flex items-start">
                    <span className="text-green-500 mr-2">•</span>
                    <span>malagasy, francais, SVT, TFM, geographie</span>
                  </li>
                  <li className="flex items-start">
                    <span className="text-green-500 mr-2">•</span>
                    <span>total, moyenne</span>
                  </li>
                </ul>
              </div>
              
              <div className="p-3 bg-yellow-50 rounded-lg">
                <h4 className="font-medium text-yellow-800 mb-2">Conseils</h4>
                <ul className="text-sm text-yellow-700 space-y-1">
                  <li>• Vérifiez les formules dans Excel avant import</li>
                  <li>• Sauvegardez une copie du fichier original</li>
                  <li>• L'analyse peut prendre quelques minutes</li>
                </ul>
              </div>
            </div>
          </div>

          <div className="mt-6 p-4 bg-purple-50 border border-purple-200 rounded-lg">
            <h4 className="text-sm font-medium text-purple-800 mb-2">Besoin d'aide ?</h4>
            <p className="text-sm text-purple-700">
              Téléchargez notre modèle Excel pour vous assurer du format correct.
            </p>
            <button 
              onClick={handleDownloadTemplate}
              className="mt-2 w-full py-2 bg-purple-600 text-white text-sm rounded-lg hover:bg-purple-700"
            >
              Télécharger le modèle
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CEPEUpload;