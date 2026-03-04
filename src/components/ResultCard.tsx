import React from 'react';
import { Info, Layers, MapPin, Share2, ChevronRight } from 'lucide-react';
import { motion } from 'motion/react';

interface ResultCardProps {
  data: {
    name: string;
    description: string;
    material_composition: string;
  };
  onFindShops: () => void;
  isLoadingShops: boolean;
}

export default function ResultCard({ data, onFindShops, isLoadingShops }: ResultCardProps) {
  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="w-full max-w-2xl mx-auto space-y-6"
    >
      <div className="bg-white rounded-3xl shadow-xl shadow-zinc-200/50 border border-zinc-100 overflow-hidden">
        <div className="p-8 space-y-8">
          {/* Header */}
          <div className="flex items-start justify-between">
            <div className="space-y-1">
              <span className="text-emerald-600 text-xs font-bold uppercase tracking-widest">Object Identified</span>
              <h2 className="text-3xl font-black text-zinc-900 leading-tight">{data.name}</h2>
            </div>
            <div className="w-12 h-12 bg-emerald-50 rounded-2xl flex items-center justify-center text-emerald-600">
              <Info className="w-6 h-6" />
            </div>
          </div>

          {/* Description */}
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-zinc-400">
              <ChevronRight className="w-4 h-4" />
              <span className="text-xs font-bold uppercase tracking-widest">Description</span>
            </div>
            <p className="text-zinc-600 leading-relaxed text-lg font-medium">
              {data.description}
            </p>
          </div>

          {/* Material Composition */}
          <div className="p-6 bg-zinc-50 rounded-2xl border border-zinc-100 space-y-4">
            <div className="flex items-center gap-2 text-zinc-900">
              <Layers className="w-5 h-5 text-emerald-600" />
              <span className="font-bold uppercase tracking-wider text-sm">Material Composition</span>
            </div>
            <p className="text-zinc-500 text-sm leading-relaxed italic">
              {data.material_composition}
            </p>
          </div>

          {/* Action Button */}
          <button 
            onClick={onFindShops}
            disabled={isLoadingShops}
            className={`
              w-full py-5 rounded-2xl font-black text-lg shadow-lg transition-all flex items-center justify-center gap-3
              ${isLoadingShops 
                ? 'bg-zinc-100 text-zinc-400 cursor-not-allowed' 
                : 'bg-zinc-900 text-white hover:bg-zinc-800 active:scale-[0.98] shadow-zinc-900/20'
              }
            `}
          >
            {isLoadingShops ? (
              <>
                <div className="w-5 h-5 border-2 border-zinc-400 border-t-transparent rounded-full animate-spin" />
                <span>Searching Nearby Shops...</span>
              </>
            ) : (
              <>
                <MapPin className="w-6 h-6" />
                <span>Find Nearby Shops</span>
              </>
            )}
          </button>
        </div>
      </div>
    </motion.div>
  );
}
