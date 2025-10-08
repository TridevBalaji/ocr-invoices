"use client";

import { useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { Camera, Upload, Download, FileImage, Crop } from 'lucide-react';
import CameraCapture from '@/components/CameraCapture';
import FileUpload from '@/components/FileUpload';
import ImageCropper from '@/components/ImageCropper';
import { Button } from '@/components/ui/button';

export default function Home() {
  const [activeTab, setActiveTab] = useState<'camera' | 'upload'>('camera');
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [uploadedImage, setUploadedImage] = useState<string | null>(null);
  const [croppedImage, setCroppedImage] = useState<string | null>(null);
  const [showCropper, setShowCropper] = useState(false);
  const [currentImage, setCurrentImage] = useState<string | null>(null);
  const [isScanning, setIsScanning] = useState(false);
  const [scanError, setScanError] = useState<string | null>(null);
  const router = useRouter();

  const handleImageCapture = useCallback((imageData: string) => {
    setCapturedImage(imageData);
    setCurrentImage(imageData);
    setShowCropper(true);
    setCroppedImage(null);
  }, []);

  const handleImageUpload = useCallback((imageData: string) => {
    setUploadedImage(imageData);
    setCurrentImage(imageData);
    setShowCropper(true);
    setCroppedImage(null);
  }, []);

  const handleCropComplete = useCallback((croppedImageData: string) => {
    setCroppedImage(croppedImageData);
    setShowCropper(false);
  }, []);

  const scanImage = useCallback(async () => {
    if (!croppedImage) return;
    setIsScanning(true);
    setScanError(null);
    try {
      const resp = await fetch('/api/nanonets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ image: croppedImage })
      });
      if (!resp.ok) {
        const text = await resp.text();
        throw new Error(text || `Scan failed with status ${resp.status}`);
      }
      const data = await resp.json();
      if (typeof window !== 'undefined') {
        sessionStorage.setItem('scanResults', JSON.stringify(data));
      }
      router.push('/results');
    } catch (e: any) {
      setScanError(e?.message || 'Unknown error during scan');
    } finally {
      setIsScanning(false);
    }
  }, [croppedImage, router]);

  const resetAll = useCallback(() => {
    setCapturedImage(null);
    setUploadedImage(null);
    setCroppedImage(null);
    setShowCropper(false);
    setCurrentImage(null);
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-teal-50 to-indigo-100">
      {/* Header */}
      <header className="bg-gradient-to-r from-blue-600 via-teal-600 to-indigo-600 shadow-xl">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="bg-white/20 p-2 rounded-xl">
                <FileImage className="h-8 w-8 text-white" />
              </div>
              <div>
                <h1 className="text-3xl font-bold text-white">DocuScan Pro</h1>
                <p className="text-blue-100">Professional Document Scanner</p>
              </div>
            </div>
            <div>
              <Button
                onClick={() => router.push('/results')}
                className="bg-white/15 hover:bg-white/25 text-white backdrop-blur-sm border border-white/20"
                variant="outline"
              >
                Textiles Details 
              </Button>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Tab Navigation */}
        <div className="mb-8">
          <div className="bg-white/60 backdrop-blur-sm p-2 rounded-2xl shadow-lg inline-flex">
            <button
              onClick={() => setActiveTab('camera')}
              className={`flex items-center space-x-2 px-6 py-3 rounded-xl font-medium transition-all duration-300 ${
                activeTab === 'camera'
                  ? 'bg-gradient-to-r from-blue-500 to-teal-500 text-white shadow-lg transform scale-105'
                  : 'text-gray-600 hover:text-gray-800 hover:bg-white/50'
              }`}
            >
              <Camera className="h-5 w-5" />
              <span>Camera Capture</span>
            </button>
            <button
              onClick={() => setActiveTab('upload')}
              className={`flex items-center space-x-2 px-6 py-3 rounded-xl font-medium transition-all duration-300 ${
                activeTab === 'upload'
                  ? 'bg-gradient-to-r from-teal-500 to-indigo-500 text-white shadow-lg transform scale-105'
                  : 'text-gray-600 hover:text-gray-800 hover:bg-white/50'
              }`}
            >
              <Upload className="h-5 w-5" />
              <span>Upload Document</span>
            </button>
          </div>
        </div>

        {/* Main Content */}
        <div className="grid lg:grid-cols-2 gap-8">
          {/* Left Column - Camera/Upload */}
          <div className="space-y-6">
            {activeTab === 'camera' && (
              <div className="bg-white/70 backdrop-blur-sm rounded-2xl shadow-xl p-6 border border-white/50">
                <div className="flex items-center space-x-3 mb-6">
                  <Camera className="h-6 w-6 text-blue-600" />
                  <h2 className="text-xl font-semibold text-gray-800">Camera Capture</h2>
                </div>
                <CameraCapture onImageCapture={handleImageCapture} />
              </div>
            )}

            {activeTab === 'upload' && (
              <div className="bg-white/70 backdrop-blur-sm rounded-2xl shadow-xl p-6 border border-white/50">
                <div className="flex items-center space-x-3 mb-6">
                  <Upload className="h-6 w-6 text-teal-600" />
                  <h2 className="text-xl font-semibold text-gray-800">Upload Document</h2>
                </div>
                <FileUpload onImageUpload={handleImageUpload} />
              </div>
            )}
          </div>

          {/* Right Column - Preview/Cropping */}
          <div className="space-y-6">
            {showCropper && currentImage && (
              <div className="bg-white/70 backdrop-blur-sm rounded-2xl shadow-xl p-6 border border-white/50">
                <div className="flex items-center justify-between mb-6">
                  <div className="flex items-center space-x-3">
                    <Crop className="h-6 w-6 text-indigo-600" />
                    <h2 className="text-xl font-semibold text-gray-800">Crop Document</h2>
                  </div>
                  <Button
                    onClick={() => setShowCropper(false)}
                    variant="outline"
                    size="sm"
                    className="text-gray-600"
                  >
                    Cancel
                  </Button>
                </div>
                <ImageCropper
                  imageData={currentImage}
                  onCropComplete={handleCropComplete}
                />
              </div>
            )}

            {croppedImage && (
              <div className="bg-white/70 backdrop-blur-sm rounded-2xl shadow-xl p-6 border border-white/50 transform transition-all duration-500 animate-fade-in">
                <div className="flex items-center justify-between mb-6">
                  <div className="flex items-center space-x-3">
                    <FileImage className="h-6 w-6 text-green-600" />
                    <h2 className="text-xl font-semibold text-gray-800">Final Document</h2>
                  </div>
                  <div className="flex space-x-3">
                    <Button
                      onClick={scanImage}
                      disabled={isScanning}
                      className="bg-gradient-to-r from-green-500 to-teal-500 hover:from-green-600 hover:to-teal-600 text-white shadow-lg hover:shadow-xl transition-all duration-300 transform hover:scale-105 disabled:opacity-70"
                    >
                      <Crop className="h-4 w-4 mr-2" />
                      {isScanning ? 'Scanning…' : 'Scan'}
                    </Button>
                    <Button
                      onClick={resetAll}
                      variant="outline"
                      className="border-gray-300 text-gray-600 hover:bg-gray-50"
                    >
                      New Scan
                    </Button>
                  </div>
                </div>
                <div className="rounded-xl overflow-hidden shadow-lg bg-white p-4">
                  <img
                    src={croppedImage}
                    alt="Cropped document"
                    className="w-full h-auto rounded-lg shadow-sm"
                  />
                </div>
                {scanError && (
                  <p className="text-sm text-red-600 mt-3">{scanError}</p>
                )}
              </div>
            )}

            {!showCropper && !croppedImage && (
              <div className="bg-white/40 backdrop-blur-sm rounded-2xl shadow-lg p-12 border border-white/30 text-center">
                <div className="bg-gradient-to-br from-blue-100 to-indigo-100 rounded-full w-20 h-20 flex items-center justify-center mx-auto mb-4">
                  <FileImage className="h-10 w-10 text-blue-600" />
                </div>
                <h3 className="text-lg font-medium text-gray-800 mb-2">Ready to Scan</h3>
                <p className="text-gray-600">
                  {activeTab === 'camera' 
                    ? 'Capture a document with your camera to get started'
                    : 'Upload a document image to begin processing'
                  }
                </p>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}