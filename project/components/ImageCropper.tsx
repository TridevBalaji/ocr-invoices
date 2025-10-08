"use client";

import { useState, useRef, useCallback, useEffect } from 'react';
import { Crop, Check, RotateCcw } from 'lucide-react';
import NextImage from 'next/image';
import { Button } from '@/components/ui/button';

interface ImageCropperProps {
  imageData: string;
  onCropComplete: (croppedImageData: string) => void;
}

interface CropArea {
  x: number;
  y: number;
  width: number;
  height: number;
}

export default function ImageCropper({ imageData, onCropComplete }: ImageCropperProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  
  const [isDrawing, setIsDrawing] = useState(false);
  const [cropArea, setCropArea] = useState<CropArea | null>(null);
  const [startPoint, setStartPoint] = useState({ x: 0, y: 0 });
  const [imageLoaded, setImageLoaded] = useState(false);
  const [canvasSize, setCanvasSize] = useState({ width: 0, height: 0 });
  const [naturalSize, setNaturalSize] = useState<{ width: number; height: number } | null>(null);

  // Keep responsive to container/window size once natural image size is known
  useEffect(() => {
    const MAX_DISPLAY_HEIGHT = 384; // Tailwind max-h-96 (24rem)

    const computeDisplaySize = (imgWidth: number, imgHeight: number) => {
      const containerWidth = containerRef.current?.clientWidth || 0;
      // If container height is 0 (not laid out yet), fall back to a sensible cap
      const maxHeight = Math.min(MAX_DISPLAY_HEIGHT, Math.floor(window.innerHeight * 0.6));

      if (containerWidth === 0) {
        // Fallback to using image width capped to viewport if container not ready
        const fallbackWidth = Math.min(600, window.innerWidth - 48);
        const aspectRatio = imgWidth / imgHeight;
        let displayWidth = fallbackWidth;
        let displayHeight = Math.round(displayWidth / aspectRatio);
        if (displayHeight > maxHeight) {
          displayHeight = maxHeight;
          displayWidth = Math.round(maxHeight * aspectRatio);
        }
        return { width: displayWidth, height: displayHeight };
      }

      const aspectRatio = imgWidth / imgHeight;
      let displayWidth = containerWidth;
      let displayHeight = Math.round(displayWidth / aspectRatio);
      if (displayHeight > maxHeight) {
        displayHeight = maxHeight;
        displayWidth = Math.round(maxHeight * aspectRatio);
      }
      return { width: displayWidth, height: displayHeight };
    };

    if (!naturalSize) return;

    const { width: imgW, height: imgH } = naturalSize;
    const size = computeDisplaySize(imgW, imgH);
    setCanvasSize(size);
    setCropArea({ x: 0, y: 0, width: size.width, height: size.height });

    const handleResize = () => {
      const newSize = computeDisplaySize(imgW, imgH);
      setCanvasSize(newSize);
      setCropArea({ x: 0, y: 0, width: newSize.width, height: newSize.height });
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [naturalSize]);

  // Draw crop overlay
  useEffect(() => {
    if (!canvasRef.current || !imageLoaded) return;

    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    if (cropArea) {
      // Draw semi-transparent overlay
      ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      
      // Clear the crop area
      ctx.clearRect(cropArea.x, cropArea.y, cropArea.width, cropArea.height);
      
      // Draw crop rectangle border
      ctx.strokeStyle = '#3B82F6';
      ctx.lineWidth = 2;
      ctx.setLineDash([]);
      ctx.strokeRect(cropArea.x, cropArea.y, cropArea.width, cropArea.height);
      
      // Draw corner handles
      const handleSize = 8;
      ctx.fillStyle = '#3B82F6';
      
      // Top-left
      ctx.fillRect(cropArea.x - handleSize/2, cropArea.y - handleSize/2, handleSize, handleSize);
      // Top-right
      ctx.fillRect(cropArea.x + cropArea.width - handleSize/2, cropArea.y - handleSize/2, handleSize, handleSize);
      // Bottom-left
      ctx.fillRect(cropArea.x - handleSize/2, cropArea.y + cropArea.height - handleSize/2, handleSize, handleSize);
      // Bottom-right
      ctx.fillRect(cropArea.x + cropArea.width - handleSize/2, cropArea.y + cropArea.height - handleSize/2, handleSize, handleSize);
    }
  }, [cropArea, imageLoaded, canvasSize]);

  const getMousePos = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    
    const rect = canvas.getBoundingClientRect();
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top
    };
  }, []);

  const handleMouseDown = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    const pos = getMousePos(e);
    setStartPoint(pos);
    setIsDrawing(true);
  }, [getMousePos]);

  const handleMouseMove = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isDrawing) return;
    
    const pos = getMousePos(e);
    const x = Math.min(startPoint.x, pos.x);
    const y = Math.min(startPoint.y, pos.y);
    const width = Math.abs(pos.x - startPoint.x);
    const height = Math.abs(pos.y - startPoint.y);
    
    setCropArea({ x, y, width, height });
  }, [isDrawing, startPoint, getMousePos]);

  const handleMouseUp = useCallback(() => {
    setIsDrawing(false);
  }, []);

  const resetCrop = useCallback(() => {
    setCropArea({
      x: 0,
      y: 0,
      width: canvasSize.width,
      height: canvasSize.height
    });
  }, [canvasSize]);

  const applyCrop = useCallback(() => {
    if (!cropArea || !canvasSize.width || !canvasSize.height || !naturalSize) return;

    const source = new window.Image();
    source.onload = () => {
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const scaleX = source.naturalWidth / canvasSize.width;
      const scaleY = source.naturalHeight / canvasSize.height;

      const actualCrop = {
        x: Math.round(cropArea.x * scaleX),
        y: Math.round(cropArea.y * scaleY),
        width: Math.round(cropArea.width * scaleX),
        height: Math.round(cropArea.height * scaleY)
      };

      canvas.width = actualCrop.width;
      canvas.height = actualCrop.height;

      ctx.drawImage(
        source,
        actualCrop.x,
        actualCrop.y,
        actualCrop.width,
        actualCrop.height,
        0,
        0,
        actualCrop.width,
        actualCrop.height
      );

      const croppedImageData = canvas.toDataURL('image/jpeg', 0.9);
      onCropComplete(croppedImageData);
    };
    source.src = imageData;
  }, [cropArea, canvasSize, naturalSize, onCropComplete, imageData]);

  return (
    <div className="space-y-4">
      <div ref={containerRef} className="relative bg-gray-100 rounded-lg overflow-hidden" style={{ width: canvasSize.width, height: canvasSize.height }}>
        <NextImage
          src={imageData}
          alt="Image to crop"
          fill
          className="object-contain"
          style={{ display: 'block' }}
          draggable={false}
          priority
          onLoadingComplete={(img) => {
            const natural = { width: img.naturalWidth, height: img.naturalHeight };
            setNaturalSize(natural);
            setImageLoaded(true);
          }}
        />
        
        <canvas
          ref={canvasRef}
          width={canvasSize.width}
          height={canvasSize.height}
          className="absolute top-0 left-0 cursor-crosshair"
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseUp}
        />
        {!imageLoaded && (
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="text-center">
              <div className="animate-spin rounded-full h-8 w-8 border-4 border-blue-500 border-t-transparent mx-auto mb-2"></div>
              <p className="text-gray-600">Loading image...</p>
            </div>
          </div>
        )}
      </div>

      <div className="flex items-center space-x-3">
        <Button
          onClick={applyCrop}
          className="flex-1 bg-gradient-to-r from-green-500 to-teal-500 hover:from-green-600 hover:to-teal-600 text-white shadow-lg hover:shadow-xl transition-all duration-300 transform hover:scale-105"
        >
          <Check className="h-4 w-4 mr-2" />
          Apply Crop
        </Button>
        
        <Button
          onClick={resetCrop}
          variant="outline"
          className="border-gray-300 text-gray-600 hover:bg-gray-50"
        >
          <RotateCcw className="h-4 w-4 mr-2" />
          Reset
        </Button>
      </div>

      <div className="text-sm text-gray-600 bg-blue-50 p-3 rounded-lg">
        <Crop className="h-4 w-4 inline mr-2" />
        <strong>How to crop:</strong> Click and drag to select the area you want to keep. 
        The selected area will be highlighted in blue.
      </div>
    </div>
  );
}