import React, { useState, useEffect } from 'react';
import { Camera, Upload, Search, MapPin, RefreshCw, AlertCircle, Sparkles, ChevronRight, Store, Info, Layers } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { GoogleGenAI, Type, ThinkingLevel } from "@google/genai";
import axios from 'axios';
import CameraView from './components/CameraView';
import ImageUpload from './components/ImageUpload';
import ResultCard from './components/ResultCard';
import ShopMap from './components/ShopMap';

type Step = 'initial' | 'camera' | 'upload' | 'analyzing' | 'result';

interface AnalysisResult {
  name: string;
  description: string;
  material_composition: string;
}

interface Shop {
  id: number;
  name: string;
  lat: number;
  lng: number;
  type?: string;
  distance: number;
}

export default function App() {
  const [step, setStep] = useState<Step>('initial');
  const [image, setImage] = useState<string | null>(null);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [shops, setShops] = useState<Shop[]>([]);
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoadingShops, setIsLoadingShops] = useState(false);
  const [showLocationPrompt, setShowLocationPrompt] = useState(false);

  useEffect(() => {
    // Attempt to get location on mount
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setUserLocation({
            lat: position.coords.latitude,
            lng: position.coords.longitude
          });
        },
        (err) => {
          console.error("Initial location error:", err);
        }
      );
    }
  }, []);

  const handleImageInput = async (imgData: string) => {
    setImage(imgData);
    setStep('analyzing');
    setError(null);

    try {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });
      const base64Data = imgData.split(",")[1] || imgData;

      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: {
          parts: [
            {
              inlineData: {
                mimeType: "image/jpeg",
                data: base64Data,
              },
            },
            {
              text: "Identify the main object in this image. Provide the following details in JSON format: name, description, and material_composition. For material_composition, use your internal knowledge to provide a realistic list of materials the object is likely made of. If you are unsure about materials, say 'Material data unavailable'.",
            },
          ],
        },
        config: {
          responseMimeType: "application/json",
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              name: { type: Type.STRING },
              description: { type: Type.STRING },
              material_composition: { type: Type.STRING },
            },
            required: ["name", "description", "material_composition"],
          },
        },
      });

      const analysis = JSON.parse(response.text || "{}");
      setResult(analysis);
      setStep('result');

      // Auto-trigger shop search if location is already available
      if (userLocation) {
        findShops(analysis.name, userLocation);
      }
    } catch (err: any) {
      console.error("Analysis Error:", err);
      setError(err.message || "Failed to analyze image. Please try again.");
      setStep('initial');
    }
  };

  const requestLocation = () => {
    setShowLocationPrompt(false);
    if (!navigator.geolocation) {
      setError("Geolocation is not supported by your browser.");
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const loc = {
          lat: position.coords.latitude,
          lng: position.coords.longitude
        };
        setUserLocation(loc);
        if (result) {
          findShops(result.name, loc);
        }
      },
      (err) => {
        console.error("Location Error:", err);
        setError("Location access denied. We need your location to find nearby shops.");
      }
    );
  };

  const findShops = async (objectName: string, location: { lat: number; lng: number }) => {
    setIsLoadingShops(true);
    try {
      const radius = 5000; // 5km
      const overpassUrl = "https://overpass-api.de/api/interpreter";
      const query = `
        [out:json][timeout:10];
        (
          node["shop"](around:${radius},${location.lat},${location.lng});
          way["shop"](around:${radius},${location.lat},${location.lng});
          relation["shop"](around:${radius},${location.lat},${location.lng});
        );
        out body;
        >;
        out skel qt;
      `;

      const response = await axios.post(overpassUrl, `data=${encodeURIComponent(query)}`);
      const elements = response.data.elements || [];

      const deg2rad = (deg: number) => deg * (Math.PI / 180);
      const calculateDistance = (lat1: number, lon1: number, lat2: number, lon2: number) => {
        const R = 6371;
        const dLat = deg2rad(lat2 - lat1);
        const dLon = deg2rad(lon2 - lon1);
        const a =
          Math.sin(dLat / 2) * Math.sin(dLat / 2) +
          Math.cos(deg2rad(lat1)) * Math.cos(deg2rad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
        const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
        return R * c;
      };

      const foundShops = elements
        .filter((e: any) => e.tags && e.tags.name)
        .map((e: any) => ({
          id: e.id,
          name: e.tags.name,
          lat: e.lat || (e.center ? e.center.lat : null),
          lng: e.lon || (e.center ? e.center.lon : null),
          type: e.tags.shop,
          distance: calculateDistance(location.lat, location.lng, e.lat || (e.center ? e.center.lat : 0), e.lon || (e.center ? e.center.lon : 0))
        }))
        .filter((s: any) => s.lat && s.lng)
        .sort((a: any, b: any) => a.distance - b.distance)
        .slice(0, 15);

      setShops(foundShops);
    } catch (err) {
      console.error("Shop Search Error:", err);
      setError("Failed to find nearby shops.");
    } finally {
      setIsLoadingShops(false);
    }
  };

  const reset = () => {
    setStep('initial');
    setImage(null);
    setResult(null);
    setShops([]);
    setError(null);
  };

  return (
    <div className="min-h-screen bg-zinc-50 text-zinc-900 font-sans selection:bg-emerald-100 selection:text-emerald-900">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-white/80 backdrop-blur-xl border-b border-zinc-100 px-6 py-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3 cursor-pointer" onClick={reset}>
            <div className="w-10 h-10 bg-zinc-900 rounded-xl flex items-center justify-center text-white shadow-lg shadow-zinc-900/20">
              <Sparkles className="w-6 h-6" />
            </div>
            <h1 className="text-xl font-black tracking-tighter uppercase hidden sm:block">
              Visual <span className="text-emerald-600">Intelligence</span>
            </h1>
          </div>
          
          {step !== 'initial' && (
            <button 
              onClick={reset}
              className="flex items-center gap-2 px-4 py-2 bg-zinc-100 hover:bg-zinc-200 rounded-full text-sm font-bold transition-all"
            >
              <RefreshCw className="w-4 h-4" />
              <span>Start Over</span>
            </button>
          )}
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-12">
        <AnimatePresence mode="wait">
          {/* Step 1: Initial Selection */}
          {step === 'initial' && (
            <motion.div 
              key="initial"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="max-w-2xl mx-auto text-center space-y-12"
            >
              <div className="space-y-4">
                <h2 className="text-5xl sm:text-7xl font-black tracking-tight leading-[0.9] text-zinc-900">
                  IDENTIFY <br />
                  <span className="text-emerald-600">ANYTHING.</span>
                </h2>
                <p className="text-zinc-500 text-lg font-medium max-w-md mx-auto">
                  Snap a photo or upload an image to discover object details, materials, and find where to buy it nearby.
                </p>
              </div>

              {error && (
                <div className="p-4 bg-red-50 border border-red-100 rounded-2xl flex items-center gap-3 text-red-600 text-sm font-medium">
                  <AlertCircle className="w-5 h-5 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                <button 
                  onClick={() => setStep('camera')}
                  className="group relative h-64 bg-white rounded-[2.5rem] border border-zinc-100 shadow-xl shadow-zinc-200/50 flex flex-col items-center justify-center gap-4 hover:border-emerald-500 hover:scale-[1.02] transition-all"
                >
                  <div className="w-16 h-16 bg-emerald-50 rounded-2xl flex items-center justify-center text-emerald-600 group-hover:bg-emerald-500 group-hover:text-white transition-all">
                    <Camera className="w-8 h-8" />
                  </div>
                  <div className="text-center">
                    <p className="text-xl font-black uppercase tracking-tight">Open Camera</p>
                    <p className="text-zinc-400 text-sm font-medium">Capture live photo</p>
                  </div>
                </button>

                <button 
                  onClick={() => setStep('upload')}
                  className="group relative h-64 bg-white rounded-[2.5rem] border border-zinc-100 shadow-xl shadow-zinc-200/50 flex flex-col items-center justify-center gap-4 hover:border-emerald-500 hover:scale-[1.02] transition-all"
                >
                  <div className="w-16 h-16 bg-zinc-50 rounded-2xl flex items-center justify-center text-zinc-400 group-hover:bg-emerald-500 group-hover:text-white transition-all">
                    <Upload className="w-8 h-8" />
                  </div>
                  <div className="text-center">
                    <p className="text-xl font-black uppercase tracking-tight">Upload Image</p>
                    <p className="text-zinc-400 text-sm font-medium">From your gallery</p>
                  </div>
                </button>
              </div>
            </motion.div>
          )}

          {/* Step 2: Camera View */}
          {step === 'camera' && (
            <motion.div 
              key="camera"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
            >
              <CameraView 
                onCapture={handleImageInput} 
                onCancel={() => setStep('initial')} 
              />
            </motion.div>
          )}

          {/* Step 3: Upload View */}
          {step === 'upload' && (
            <motion.div 
              key="upload"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
            >
              <ImageUpload 
                onUpload={handleImageInput} 
                onCancel={() => setStep('initial')} 
              />
            </motion.div>
          )}

          {/* Step 4: Analyzing State */}
          {step === 'analyzing' && (
            <motion.div 
              key="analyzing"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex flex-col items-center justify-center py-20 space-y-8"
            >
              <div className="relative w-32 h-32">
                <div className="absolute inset-0 border-4 border-emerald-100 rounded-full" />
                <div className="absolute inset-0 border-4 border-emerald-500 rounded-full border-t-transparent animate-spin" />
                <div className="absolute inset-0 flex items-center justify-center">
                  <Sparkles className="w-10 h-10 text-emerald-500" />
                </div>
              </div>
              <div className="text-center space-y-2">
                <h3 className="text-2xl font-black uppercase tracking-tight">Analyzing Object</h3>
                <p className="text-zinc-500 font-medium">Our AI is identifying materials and details...</p>
              </div>
            </motion.div>
          )}

          {/* Step 5: Result View */}
          {step === 'result' && result && (
            <motion.div 
              key="result"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="space-y-12"
            >
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-start">
                {/* Image Preview */}
                <div className="sticky top-24 aspect-[3/4] rounded-[2.5rem] overflow-hidden shadow-2xl border-8 border-white">
                  <img src={image!} className="w-full h-full object-cover" alt="Analyzed" referrerPolicy="no-referrer" />
                </div>

                {/* Analysis Details */}
                <div className="space-y-8">
                  <ResultCard 
                    data={result} 
                    onFindShops={() => {
                      if (userLocation) {
                        findShops(result.name, userLocation);
                      } else {
                        setShowLocationPrompt(true);
                      }
                    }}
                    isLoadingShops={isLoadingShops}
                  />
                  
                  {shops.length > 0 && userLocation ? (
                    <ShopMap userLocation={userLocation} shops={shops} />
                  ) : (
                    !isLoadingShops && userLocation && (
                      <div className="p-8 bg-zinc-100 rounded-3xl text-center space-y-2 border border-dashed border-zinc-200">
                        <Store className="w-8 h-8 text-zinc-300 mx-auto" />
                        <p className="text-zinc-500 font-medium">No shops found within 5km of your location.</p>
                      </div>
                    )
                  )}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Location Permission Modal */}
      <AnimatePresence>
        {showLocationPrompt && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-6">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-zinc-900/60 backdrop-blur-sm"
              onClick={() => setShowLocationPrompt(false)}
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="relative w-full max-w-md bg-white rounded-[2.5rem] p-10 shadow-2xl text-center space-y-8"
            >
              <div className="w-20 h-20 bg-emerald-50 rounded-3xl flex items-center justify-center text-emerald-600 mx-auto">
                <MapPin className="w-10 h-10" />
              </div>
              <div className="space-y-2">
                <h3 className="text-2xl font-black uppercase tracking-tight">Enable Location</h3>
                <p className="text-zinc-500 font-medium">
                  We need your location to find the nearest shops that sell this item.
                </p>
              </div>
              <div className="flex flex-col gap-3">
                <button 
                  onClick={requestLocation}
                  className="w-full py-4 bg-zinc-900 text-white rounded-2xl font-bold shadow-lg shadow-zinc-900/20 hover:bg-zinc-800 transition-all"
                >
                  Allow Access
                </button>
                <button 
                  onClick={() => setShowLocationPrompt(false)}
                  className="w-full py-4 text-zinc-400 font-bold hover:text-zinc-600 transition-all"
                >
                  Maybe Later
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Footer */}
      <footer className="py-12 border-t border-zinc-100 text-center">
        <p className="text-zinc-400 text-xs font-bold uppercase tracking-[0.2em]">
          Powered by Gemini AI & OpenStreetMap
        </p>
      </footer>
    </div>
  );
}
