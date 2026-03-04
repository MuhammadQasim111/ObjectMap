import express from "express";
import { createServer as createViteServer } from "vite";
import axios from "axios";
import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = 3000;

app.use(express.json({ limit: "50mb" }));

// API Route: Find Nearby Shops
app.post("/api/shops", async (req, res) => {
  try {
    const { objectName, lat, lng } = req.body;
    if (!lat || !lng) {
      return res.status(400).json({ error: "Location is required" });
    }

    // Map object name to OSM tags (simplified)
    // We'll search for shops in a 5km radius
    const radius = 5000;
    
    // We'll try to find shops that might sell the object. 
    // This is a bit tricky with OSM tags, so we'll search for general 'shop' tags 
    // or specific ones if we can map them.
    // For now, let's search for shops in general and filter or just show nearby shops.
    // Actually, Overpass API allows searching for specific shop types.
    
    const overpassUrl = "https://overpass-api.de/api/interpreter";
    const query = `
      [out:json][timeout:25];
      (
        node["shop"](around:${radius},${lat},${lng});
        way["shop"](around:${radius},${lat},${lng});
        relation["shop"](around:${radius},${lat},${lng});
      );
      out body;
      >;
      out skel qt;
    `;

    const response = await axios.post(overpassUrl, `data=${encodeURIComponent(query)}`);
    const elements = response.data.elements || [];

    // Filter or process elements to find relevant ones
    // For a better experience, we'll just return the top 10 closest shops for now
    // and maybe try to match the object name in the shop name or category if possible.
    
    const shops = elements
      .filter((e: any) => e.tags && e.tags.name)
      .map((e: any) => ({
        id: e.id,
        name: e.tags.name,
        lat: e.lat || (e.center ? e.center.lat : null),
        lng: e.lon || (e.center ? e.center.lon : null),
        type: e.tags.shop,
        distance: calculateDistance(lat, lng, e.lat || (e.center ? e.center.lat : 0), e.lon || (e.center ? e.center.lon : 0))
      }))
      .filter((s: any) => s.lat && s.lng)
      .sort((a: any, b: any) => a.distance - b.distance)
      .slice(0, 15);

    res.json({ shops });
  } catch (error: any) {
    console.error("Shop Search Error:", error);
    res.status(500).json({ error: "Failed to find nearby shops" });
  }
});

function calculateDistance(lat1: number, lon1: number, lat2: number, lon2: number) {
  const R = 6371; // Radius of the earth in km
  const dLat = deg2rad(lat2 - lat1);
  const dLon = deg2rad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(deg2rad(lat1)) * Math.cos(deg2rad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const d = R * c; // Distance in km
  return d;
}

function deg2rad(deg: number) {
  return deg * (Math.PI / 180);
}

// Vite middleware for development
if (process.env.NODE_ENV !== "production") {
  const vite = await createViteServer({
    server: { middlewareMode: true },
    appType: "spa",
  });
  app.use(vite.middlewares);
} else {
  app.use(express.static(path.join(__dirname, "dist")));
  app.get("*", (req, res) => {
    res.sendFile(path.join(__dirname, "dist", "index.html"));
  });
}

app.listen(PORT, "0.0.0.0", () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
