import React, { useRef, useState } from 'react';
import { Upload, Image as ImageIcon, X } from 'lucide-react';

interface ImageUploadProps {
  onUpload: (image: string) => void;
  onCancel: () => void;
}

export default function ImageUpload({ onUpload, onCancel }: ImageUploadProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const handleFile = (file: File) => {
    if (file && file.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onload = (e) => {
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement('canvas');
          const MAX_DIM = 800;
          let width = img.width;
          let height = img.height;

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
            ctx.drawImage(img, 0, 0, width, height);
            const dataUrl = canvas.toDataURL('image/jpeg', 0.7);
            setPreview(dataUrl);
          }
        };
        img.src = e.target?.result as string;
      };
      reader.readAsDataURL(file);
    }
  };

  const onFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleFile(file);
  };

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) handleFile(file);
  };

  const onDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const onDragLeave = () => {
    setIsDragging(false);
  };

  const confirm = () => {
    if (preview) {
      onUpload(preview);
    }
  };

  return (
    <div className="w-full max-w-md mx-auto space-y-6">
      {!preview ? (
        <div 
          onDrop={onDrop}
          onDragOver={onDragOver}
          onDragLeave={onDragLeave}
          onClick={() => fileInputRef.current?.click()}
          className={`
            relative aspect-[3/4] rounded-3xl border-2 border-dashed transition-all cursor-pointer
            flex flex-col items-center justify-center gap-4 p-8
            ${isDragging 
              ? 'border-emerald-500 bg-emerald-50 scale-[1.02]' 
              : 'border-zinc-200 bg-zinc-50 hover:border-zinc-300 hover:bg-zinc-100'
            }
          `}
        >
          <div className="w-20 h-20 rounded-full bg-white shadow-sm flex items-center justify-center">
            <Upload className={`w-8 h-8 ${isDragging ? 'text-emerald-500' : 'text-zinc-400'}`} />
          </div>
          <div className="text-center">
            <p className="text-zinc-900 font-semibold text-lg">Click or drag image</p>
            <p className="text-zinc-500 text-sm mt-1">Supports JPG, PNG up to 10MB</p>
          </div>
          <input 
            ref={fileInputRef}
            type="file" 
            accept="image/*" 
            onChange={onFileChange}
            className="hidden" 
          />
        </div>
      ) : (
        <div className="relative aspect-[3/4] rounded-3xl overflow-hidden shadow-2xl bg-black group">
          <img src={preview} className="w-full h-full object-cover" alt="Preview" />
          <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
            <button 
              onClick={() => setPreview(null)}
              className="p-4 bg-white/20 backdrop-blur-md rounded-full text-white hover:bg-white/40 transition-all"
            >
              <X className="w-6 h-6" />
            </button>
          </div>
          <div className="absolute bottom-8 left-0 right-0 flex justify-center px-6">
            <button 
              onClick={confirm}
              className="w-full py-4 bg-emerald-500 text-white rounded-2xl font-bold shadow-lg shadow-emerald-500/30 hover:bg-emerald-600 active:scale-95 transition-all"
            >
              Analyze Image
            </button>
          </div>
        </div>
      )}
      
      <button 
        onClick={onCancel}
        className="w-full py-3 text-zinc-500 font-medium hover:text-zinc-900 transition-colors"
      >
        Go Back
      </button>
    </div>
  );
}
