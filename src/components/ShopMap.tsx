import React, { useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { MapPin, Navigation, Store } from 'lucide-react';

// Fix for default marker icons in Leaflet with React
const DefaultIcon = L.icon({
    iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
    shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
    iconSize: [25, 41],
    iconAnchor: [12, 41]
});

L.Marker.prototype.options.icon = DefaultIcon;

interface Shop {
  id: number;
  name: string;
  lat: number;
  lng: number;
  type?: string;
  distance: number;
}

interface ShopMapProps {
  userLocation: { lat: number; lng: number };
  shops: Shop[];
}

// Component to handle auto-zooming to fit all markers
function ChangeView({ center, markers }: { center: [number, number], markers: Shop[] }) {
  const map = useMap();
  
  useEffect(() => {
    if (markers.length > 0) {
      const bounds = L.latLngBounds([center]);
      markers.forEach(marker => {
        bounds.extend([marker.lat, marker.lng]);
      });
      map.fitBounds(bounds, { padding: [50, 50], maxZoom: 15 });
    } else {
      map.setView(center, 13);
    }
  }, [center, markers, map]);

  return null;
}

export default function ShopMap({ userLocation, shops }: ShopMapProps) {
  const userPos: [number, number] = [userLocation.lat, userLocation.lng];

  return (
    <div className="w-full max-w-4xl mx-auto space-y-6">
      <div className="flex items-center justify-between px-4">
        <div className="flex items-center gap-2 text-zinc-900">
          <Store className="w-6 h-6 text-emerald-600" />
          <h3 className="text-xl font-black uppercase tracking-tight">Nearby Shops</h3>
        </div>
        <div className="px-3 py-1 bg-emerald-50 text-emerald-600 rounded-full text-xs font-bold uppercase tracking-widest">
          {shops.length} Found
        </div>
      </div>

      <div className="h-[400px] w-full rounded-3xl overflow-hidden shadow-2xl border-4 border-white relative z-0">
        <MapContainer 
          center={userPos} 
          zoom={13} 
          scrollWheelZoom={false}
          className="h-full w-full"
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          
          <ChangeView center={userPos} markers={shops} />

          {/* User Location Marker */}
          <Marker position={userPos}>
            <Popup>
              <div className="p-2 text-center">
                <p className="font-bold text-emerald-600">You are here</p>
                <p className="text-xs text-zinc-500">Current Location</p>
              </div>
            </Popup>
          </Marker>

          {/* Shop Markers */}
          {shops.map((shop) => (
            <Marker key={shop.id} position={[shop.lat, shop.lng]}>
              <Popup>
                <div className="p-3 min-w-[150px] space-y-2">
                  <div className="flex items-start gap-2">
                    <Store className="w-4 h-4 text-emerald-600 mt-1" />
                    <p className="font-bold text-zinc-900 leading-tight">{shop.name}</p>
                  </div>
                  <div className="flex items-center justify-between text-xs font-medium">
                    <span className="text-zinc-500 uppercase tracking-widest">{shop.type || 'Shop'}</span>
                    <span className="text-emerald-600 font-bold">{shop.distance.toFixed(2)} km</span>
                  </div>
                  <a 
                    href={`https://www.google.com/maps/dir/?api=1&destination=${shop.lat},${shop.lng}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block w-full py-2 bg-zinc-900 text-white text-center rounded-lg text-xs font-bold hover:bg-zinc-800 transition-colors"
                  >
                    Get Directions
                  </a>
                </div>
              </Popup>
            </Marker>
          ))}
        </MapContainer>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {shops.map((shop) => (
          <div 
            key={shop.id}
            className="p-5 bg-white rounded-2xl border border-zinc-100 shadow-sm hover:shadow-md transition-shadow flex items-center justify-between group"
          >
            <div className="space-y-1">
              <h4 className="font-bold text-zinc-900 group-hover:text-emerald-600 transition-colors">{shop.name}</h4>
              <p className="text-xs text-zinc-400 font-medium uppercase tracking-widest">{shop.type || 'Shop'}</p>
            </div>
            <div className="text-right">
              <p className="text-lg font-black text-zinc-900">{shop.distance.toFixed(2)}</p>
              <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">Kilometers</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
