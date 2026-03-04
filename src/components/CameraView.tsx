import React, { useRef, useState, useEffect } from 'react';
import { Camera, RefreshCw, Check, X } from 'lucide-react';

interface CameraViewProps {
  onCapture: (image: string) => void;
  onCancel: () => void;
}

export default function CameraView({ onCapture, onCancel }: CameraViewProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [capturedImage, setCapturedImage] = useState<string | null>(null);

  useEffect(() => {
    startCamera();
    return () => {
      if (stream) {
        stream.getTracks().forEach(track => track.stop());
      }
    };
  }, []);

  const startCamera = async () => {
    try {
      const mediaStream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
        audio: false
      });
      setStream(mediaStream);
      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
      }
    } catch (err: any) {
      console.error("Camera Error:", err);
      setError("Could not access camera. Please check permissions.");
    }
  };

  const capture = () => {
    if (videoRef.current && canvasRef.current) {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      
      // Resize for speed: Max 800px width/height is plenty for identification
      const MAX_DIM = 800;
      let width = video.videoWidth;
      let height = video.videoHeight;

      if (width > height) {
        if (width > MAX_DIM) {
          height *= MAX_DIM / width;
          width = MAX_DIM;
        }
      } else {
        if (height > MAX_DIM) {
          width *= MAX_DIM / height;
          height = MAX_DIM;
        }
      }

      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(video, 0, 0, width, height);
        // Compress to 0.7 quality for faster upload/processing
        const dataUrl = canvas.toDataURL('image/jpeg', 0.7);
        setCapturedImage(dataUrl);
      }
    }
  };

  const retake = () => {
    setCapturedImage(null);
  };

  const confirm = () => {
    if (capturedImage) {
      onCapture(capturedImage);
    }
  };

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center p-8 bg-red-50 rounded-2xl border border-red-200">
        <X className="w-12 h-12 text-red-500 mb-4" />
        <p className="text-red-700 font-medium text-center">{error}</p>
        <div className="flex gap-4 mt-6">
          <button 
            onClick={onCancel}
            className="px-6 py-2 bg-zinc-200 text-zinc-700 rounded-full hover:bg-zinc-300 transition-colors"
          >
            Go Back
          </button>
          <button 
            onClick={() => {
              setError(null);
              startCamera();
            }}
            className="px-6 py-2 bg-red-600 text-white rounded-full hover:bg-red-700 transition-colors"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="relative w-full max-w-md mx-auto aspect-[3/4] bg-black rounded-3xl overflow-hidden shadow-2xl">
      {!capturedImage ? (
        <>
          <video 
            ref={videoRef} 
            autoPlay 
            playsInline 
            className="w-full h-full object-cover"
          />
          <div className="absolute bottom-8 left-0 right-0 flex justify-center items-center gap-8">
            <button 
              onClick={onCancel}
              className="p-4 bg-white/20 backdrop-blur-md rounded-full text-white hover:bg-white/30 transition-all"
            >
              <X className="w-6 h-6" />
            </button>
            <button 
              onClick={capture}
              className="w-20 h-20 bg-white rounded-full flex items-center justify-center shadow-lg hover:scale-105 active:scale-95 transition-all"
            >
              <div className="w-16 h-16 border-4 border-black/10 rounded-full" />
            </button>
            <div className="w-14" /> {/* Spacer */}
          </div>
        </>
      ) : (
        <>
          <img src={capturedImage} className="w-full h-full object-cover" alt="Captured" />
          <div className="absolute bottom-8 left-0 right-0 flex justify-center items-center gap-6">
            <button 
              onClick={retake}
              className="flex flex-col items-center gap-2 px-6 py-3 bg-white/20 backdrop-blur-md rounded-2xl text-white hover:bg-white/30 transition-all"
            >
              <RefreshCw className="w-6 h-6" />
              <span className="text-xs font-semibold uppercase tracking-wider">Retake</span>
            </button>
            <button 
              onClick={confirm}
              className="flex flex-col items-center gap-2 px-8 py-3 bg-emerald-500 rounded-2xl text-white hover:bg-emerald-600 shadow-lg shadow-emerald-500/30 transition-all"
            >
              <Check className="w-6 h-6" />
              <span className="text-xs font-semibold uppercase tracking-wider">Analyze</span>
            </button>
          </div>
        </>
      )}
      <canvas ref={canvasRef} className="hidden" />
    </div>
  );
}
