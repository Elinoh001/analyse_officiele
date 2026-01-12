// frontend/src/components/Common/FileUpload.jsx
import React, { useState, useCallback } from 'react';
import { Upload, AlertCircle, CheckCircle, X } from 'lucide-react';

const FileUpload = ({ onUpload, acceptedTypes = '.xlsx,.xls', maxSize = 10485760 }) => {
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [progress, setProgress] = useState(0);

  const handleFileChange = (e) => {
    const selectedFile = e.target.files[0];
    if (!selectedFile) return;

    // Validation du type de fichier
    const acceptedExtensions = acceptedTypes.split(',');
    const fileExtension = '.' + selectedFile.name.split('.').pop().toLowerCase();
    
    if (!acceptedExtensions.includes(fileExtension)) {
      setError(`Type de fichier non supporté. Types acceptés: ${acceptedTypes}`);
      return;
    }

    // Validation de la taille
    if (selectedFile.size > maxSize) {
      setError(`Fichier trop volumineux. Taille max: ${maxSize / 1048576}MB`);
      return;
    }

    setError('');
    setFile(selectedFile);
  };

  const handleUpload = async () => {
    if (!file) {
      setError('Veuillez sélectionner un fichier');
      return;
    }

    setUploading(true);
    setProgress(0);

    try {
      // Simuler la progression
      const interval = setInterval(() => {
        setProgress(prev => {
          if (prev >= 90) {
            clearInterval(interval);
            return 90;
          }
          return prev + 10;
        });
      }, 200);

      await onUpload(file);
      
      clearInterval(interval);
      setProgress(100);
      
      setTimeout(() => {
        setFile(null);
        setProgress(0);
        setUploading(false);
      }, 1000);
      
    } catch (err) {
      setError(err.message || 'Erreur lors de l\'upload');
      setUploading(false);
    }
  };

  const removeFile = () => {
    setFile(null);
    setError('');
  };

  return (
    <div className="w-full">
      <div className="mt-1 flex justify-center px-6 pt-5 pb-6 border-2 border-dashed border-gray-300 rounded-lg">
        <div className="space-y-1 text-center">
          <Upload className="mx-auto h-12 w-12 text-gray-400" />
          
          <div className="flex text-sm text-gray-600">
            <label className="relative cursor-pointer bg-white rounded-md font-medium text-primary-600 hover:text-primary-500 focus-within:outline-none">
              <span>Télécharger un fichier</span>
              <input
                type="file"
                className="sr-only"
                onChange={handleFileChange}
                accept={acceptedTypes}
                disabled={uploading}
              />
            </label>
            <p className="pl-1">ou glisser-déposer</p>
          </div>
          
          <p className="text-xs text-gray-500">
            Excel {acceptedTypes} jusqu'à {maxSize / 1048576}MB
          </p>
        </div>
      </div>

      {file && (
        <div className="mt-4 p-4 bg-gray-50 rounded-lg">
          <div className="flex items-center justify-between">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <CheckCircle className="h-5 w-5 text-green-400" />
              </div>
              <div className="ml-3">
                <p className="text-sm font-medium text-gray-900">{file.name}</p>
                <p className="text-sm text-gray-500">
                  {(file.size / 1024 / 1024).toFixed(2)} MB
                </p>
              </div>
            </div>
            <button
              onClick={removeFile}
              disabled={uploading}
              className="text-gray-400 hover:text-gray-500"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {uploading && (
            <div className="mt-3">
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div
                  className="bg-primary-600 h-2 rounded-full transition-all duration-300"
                  style={{ width: `${progress}%` }}
                ></div>
              </div>
              <p className="mt-1 text-xs text-gray-500 text-center">
                {progress}% - Upload en cours...
              </p>
            </div>
          )}

          {!uploading && (
            <button
              onClick={handleUpload}
              className="mt-3 w-full bg-primary-600 text-white py-2 px-4 rounded-md hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500"
            >
              Importer le fichier
            </button>
          )}
        </div>
      )}

      {error && (
        <div className="mt-3 p-3 bg-red-50 border border-red-200 rounded-md">
          <div className="flex">
            <AlertCircle className="h-5 w-5 text-red-400" />
            <p className="ml-2 text-sm text-red-700">{error}</p>
          </div>
        </div>
      )}
    </div>
  );
};

export default FileUpload;