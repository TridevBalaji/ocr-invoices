"use client";

import { useState, useRef, useCallback } from 'react';
import { Upload, File, X } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface FileUploadProps {
  onImageUpload: (imageData: string) => void;
}

export default function FileUpload({ onImageUpload }: FileUploadProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFile = useCallback((file: File) => {
    if (!file.type.startsWith('image/')) {
      alert('Please select an image file');
      return;
    }

    setUploadedFile(file);

    const reader = new FileReader();
    reader.onload = (e) => {
      const result = e.target?.result as string;
      setPreview(result);
      onImageUpload(result);
    };
    reader.readAsDataURL(file);
  }, [onImageUpload]);

  const handleDrop = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);

    const files = Array.from(e.dataTransfer.files);
    if (files.length > 0) {
      handleFile(files[0]);
    }
  }, [handleFile]);

  const handleDragOver = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const handleFileSelect = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      handleFile(files[0]);
    }
  }, [handleFile]);

  const clearFile = useCallback(() => {
    setUploadedFile(null);
    setPreview(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  }, []);

  return (
    <div className="space-y-4">
      {/* Upload Area */}
      <div
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        className={`relative border-2 border-dashed rounded-xl p-8 text-center transition-all duration-300 cursor-pointer ${
          isDragging
            ? 'border-blue-400 bg-blue-50/50 scale-105'
            : 'border-gray-300 hover:border-gray-400 hover:bg-gray-50/50'
        }`}
        onClick={() => fileInputRef.current?.click()}
      >
        <div className="space-y-4">
          <div className={`mx-auto w-16 h-16 rounded-full flex items-center justify-center transition-all duration-300 ${
            isDragging
              ? 'bg-gradient-to-br from-blue-500 to-teal-500 scale-110'
              : 'bg-gradient-to-br from-gray-400 to-gray-500'
          }`}>
            <Upload className={`h-8 w-8 text-white transition-transform duration-300 ${
              isDragging ? 'scale-110' : ''
            }`} />
          </div>
          
          <div>
            <p className="text-lg font-medium text-gray-800 mb-1">
              {isDragging ? 'Drop your document here!' : 'Drag & drop your document'}
            </p>
            <p className="text-gray-600 text-sm">
              or{' '}
              <span className="text-blue-600 font-medium hover:text-blue-700">
                browse files
              </span>
            </p>
          </div>

          <p className="text-xs text-gray-500">
            Supports: JPG, PNG, GIF, WebP (Max 10MB)
          </p>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={handleFileSelect}
          className="hidden"
        />
      </div>

      {/* File Preview */}
      {preview && uploadedFile && (
        <div className="bg-white rounded-xl shadow-lg border border-gray-200 overflow-hidden transform transition-all duration-500 animate-fade-in">
          <div className="p-4 bg-gradient-to-r from-teal-50 to-blue-50 border-b border-gray-200">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <File className="h-5 w-5 text-teal-600" />
                <div>
                  <p className="font-medium text-gray-800 truncate max-w-48">
                    {uploadedFile.name}
                  </p>
                  <p className="text-sm text-gray-600">
                    {(uploadedFile.size / 1024 / 1024).toFixed(2)} MB
                  </p>
                </div>
              </div>
              <Button
                onClick={clearFile}
                variant="ghost"
                size="sm"
                className="text-gray-500 hover:text-red-500 hover:bg-red-50"
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
          </div>
          
          <div className="p-4">
            <div className="relative rounded-lg overflow-hidden bg-gray-100">
              <img
                src={preview}
                alt="Uploaded document"
                className="w-full h-auto max-h-64 object-contain"
              />
            </div>
          </div>
        </div>
      )}

      {/* Manual Upload Button */}
      {!preview && (
        <Button
          onClick={() => fileInputRef.current?.click()}
          className="w-full bg-gradient-to-r from-teal-500 to-indigo-500 hover:from-teal-600 hover:to-indigo-600 text-white shadow-lg hover:shadow-xl transition-all duration-300 transform hover:scale-105"
          size="lg"
        >
          <Upload className="h-5 w-5 mr-2" />
          Choose File
        </Button>
      )}
    </div>
  );
}