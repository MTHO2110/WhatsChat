import React, { useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import { FiUpload, FiX, FiImage, FiVideo, FiFile } from 'react-icons/fi';

interface FilePickerProps {
  onFileSelect: (file: File) => void;
  onClose: () => void;
}

const FilePicker: React.FC<FilePickerProps> = ({ onFileSelect, onClose }) => {
  const onDrop = useCallback((acceptedFiles: File[]) => {
    if (acceptedFiles.length > 0) {
      onFileSelect(acceptedFiles[0]);
      onClose();
    }
  }, [onFileSelect, onClose]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'image/*': ['.png', '.jpg', '.jpeg', '.gif', '.webp'],
      'video/*': ['.mp4', '.webm', '.ogg'],
      'application/*': ['.pdf', '.doc', '.docx', '.txt'],
    },
    maxSize: 50 * 1024 * 1024, // 50MB
  });

  const getFileIcon = (file: File) => {
    if (file.type.startsWith('image/')) return <FiImage className="w-8 h-8" />;
    if (file.type.startsWith('video/')) return <FiVideo className="w-8 h-8" />;
    return <FiFile className="w-8 h-8" />;
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center">
      <div className="bg-white rounded-lg shadow-xl p-6 max-w-md w-full mx-4">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-lg font-semibold text-gray-800">Send File</h3>
          <button
            onClick={onClose}
            className="text-gray-500 hover:text-gray-700"
          >
            <FiX className="w-6 h-6" />
          </button>
        </div>

        <div
          {...getRootProps()}
          className={`border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-colors ${
            isDragActive
              ? 'border-whatsapp-green bg-whatsapp-light-green'
              : 'border-gray-300 hover:border-whatsapp-green'
          }`}
        >
          <input {...getInputProps()} />
          <FiUpload className="w-12 h-12 mx-auto mb-4 text-gray-400" />
          {isDragActive ? (
            <p className="text-whatsapp-green font-medium">Drop the file here...</p>
          ) : (
            <>
              <p className="text-gray-600 mb-2">
                Drag & drop a file here, or click to select
              </p>
              <p className="text-sm text-gray-400">
                Images, videos, documents (max 50MB)
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default FilePicker;
