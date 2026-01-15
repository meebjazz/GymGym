// Google Places API helper for gym location search
// Requires EXPO_PUBLIC_GOOGLE_PLACES_API_KEY in .env
//
// To get a Google Places API key:
// 1. Go to https://console.cloud.google.com/
// 2. Create a new project or select existing
// 3. Enable "Places API" and "Places API (New)"
// 4. Go to Credentials → Create Credentials → API Key
// 5. Restrict the key to Places API for security
// 6. Add to your .env file: EXPO_PUBLIC_GOOGLE_PLACES_API_KEY=your_key_here

import { Platform } from 'react-native';
import {
    getPlaceDetailsWithSDK,
    searchGymsWithSDK,
    searchNearbyGymsWithSDK
} from './google-maps-sdk';

const GOOGLE_API_KEY = process.env.EXPO_PUBLIC_GOOGLE_PLACES_API_KEY || '';

// Check if we're on web platform
const isWeb = Platform.OS === 'web';

export interface PlacePrediction {
  place_id: string;
  description: string;
  structured_formatting: {
    main_text: string;
    secondary_text: string;
  };
}

export interface PlaceDetails {
  place_id: string;
  name: string;
  formatted_address: string;
  geometry: {
    location: {
      lat: number;
      lng: number;
    };
  };
  distance?: number; // Distance in km (calculated client-side)
}

export interface NearbySearchResult {
  place_id: string;
  name: string;
  vicinity: string;
  geometry: {
    location: {
      lat: number;
      lng: number;
    };
  };
  distance?: number; // Distance in km
}

/**
 * Search for gyms using Google Places Autocomplete
 * On web, uses Google Maps JavaScript SDK to avoid CORS issues.
 * On mobile, uses REST API directly.
 * @param query - Search query (e.g., "Planet Fitness")
 * @returns Array of place predictions
 */
export async function searchGyms(query: string): Promise<PlacePrediction[]> {
  if (!query || query.length < 2) return [];
  
  console.log('[searchGyms] Searching for:', query, 'platform:', Platform.OS);
  
  if (!GOOGLE_API_KEY) {
    console.log('[searchGyms] No API key, using mock data');
    return getMockResults(query);
  }

  // On web, use the JavaScript SDK to avoid CORS
  if (isWeb) {
    try {
      const results = await searchGymsWithSDK(query);
      if (results.length > 0) {
        return results as PlacePrediction[];
      }
      // Fall back to mock if SDK fails
      console.log('[searchGyms] SDK returned no results, using mock data');
      return getMockResults(query);
    } catch (error) {
      console.log('[searchGyms] SDK error, using mock data:', error);
      return getMockResults(query);
    }
  }

  // On mobile, use REST API (no CORS issues)
  try {
    const url = `https://maps.googleapis.com/maps/api/place/autocomplete/json?input=${encodeURIComponent(query)}&types=gym|health&key=${GOOGLE_API_KEY}`;
    
    const response = await fetch(url);
    const data = await response.json();
    
    if (data.status === 'OK') {
      console.log('[searchGyms] Found', data.predictions.length, 'results');
      return data.predictions;
    }
    
    console.warn('[searchGyms] API error:', data.status, '- using mock data');
    return getMockResults(query);
  } catch (error) {
    console.log('[searchGyms] Error, using mock data:', error);
    return getMockResults(query);
  }
}

/**
 * Calculate distance between two coordinates using Haversine formula
 * @returns Distance in kilometers
 */
export function calculateDistance(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const R = 6371; // Earth's radius in km
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

/**
 * Search for nearby gyms using Google Places Nearby Search
 * On web, uses Google Maps JavaScript SDK to avoid CORS issues.
 * On mobile, uses REST API directly.
 * @param lat - User's latitude
 * @param lng - User's longitude
 * @param radiusMeters - Search radius in meters (default 5000 = 5km)
 * @returns Array of nearby gyms sorted by distance
 */
export async function searchNearbyGyms(
  lat: number,
  lng: number,
  radiusMeters: number = 5000
): Promise<NearbySearchResult[]> {
  console.log('[searchNearbyGyms] Searching near:', lat, lng, 'radius:', radiusMeters, 'platform:', Platform.OS);
  
  if (!GOOGLE_API_KEY) {
    console.log('[searchNearbyGyms] No API key, using mock data');
    return getMockNearbyResults(lat, lng, radiusMeters);
  }

  // On web, use the JavaScript SDK to avoid CORS
  if (isWeb) {
    try {
      const results = await searchNearbyGymsWithSDK(lat, lng, radiusMeters);
      if (results.length > 0) {
        return results as NearbySearchResult[];
      }
      // Fall back to mock if SDK fails
      console.log('[searchNearbyGyms] SDK returned no results, using mock data');
      return getMockNearbyResults(lat, lng, radiusMeters);
    } catch (error) {
      console.log('[searchNearbyGyms] SDK error, using mock data:', error);
      return getMockNearbyResults(lat, lng, radiusMeters);
    }
  }

  // On mobile, use REST API (no CORS issues)
  try {
    const url = `https://maps.googleapis.com/maps/api/place/nearbysearch/json?location=${lat},${lng}&radius=${radiusMeters}&type=gym&key=${GOOGLE_API_KEY}`;

    const response = await fetch(url);
    const data = await response.json();

    if (data.status === 'OK') {
      const results: NearbySearchResult[] = data.results.map((place: any) => ({
        place_id: place.place_id,
        name: place.name,
        vicinity: place.vicinity,
        geometry: place.geometry,
        distance: calculateDistance(
          lat,
          lng,
          place.geometry.location.lat,
          place.geometry.location.lng
        ),
      }));

      console.log('[searchNearbyGyms] Found', results.length, 'gyms');
      return results.sort((a, b) => (a.distance || 0) - (b.distance || 0));
    }

    console.warn('[searchNearbyGyms] API error:', data.status, '- using mock data');
    return getMockNearbyResults(lat, lng, radiusMeters);
  } catch (error) {
    console.log('[searchNearbyGyms] Error, using mock data:', error);
    return getMockNearbyResults(lat, lng, radiusMeters);
  }
}

/**
 * Get detailed information about a specific place
 * On web, uses Google Maps JavaScript SDK to avoid CORS issues.
 * On mobile, uses REST API directly.
 * @param placeId - Google Places ID
 * @returns Place details including coordinates
 */
export async function getPlaceDetails(placeId: string): Promise<PlaceDetails | null> {
  console.log('[getPlaceDetails] Getting details for:', placeId, 'platform:', Platform.OS);
  
  if (!GOOGLE_API_KEY) {
    console.warn('[getPlaceDetails] No API key, using mock data');
    return getMockPlaceDetails(placeId);
  }

  // On web, use the JavaScript SDK to avoid CORS
  if (isWeb) {
    try {
      const result = await getPlaceDetailsWithSDK(placeId);
      if (result) {
        return result as PlaceDetails;
      }
      // Fall back to mock if SDK fails
      console.log('[getPlaceDetails] SDK returned no result, using mock data');
      return getMockPlaceDetails(placeId);
    } catch (error) {
      console.log('[getPlaceDetails] SDK error, using mock data:', error);
      return getMockPlaceDetails(placeId);
    }
  }

  // On mobile, use REST API (no CORS issues)
  try {
    const url = `https://maps.googleapis.com/maps/api/place/details/json?place_id=${placeId}&fields=place_id,name,formatted_address,geometry&key=${GOOGLE_API_KEY}`;
    
    const response = await fetch(url);
    const data = await response.json();
    
    if (data.status === 'OK') {
      return data.result;
    }
    
    console.warn('[getPlaceDetails] API error:', data.status, '- using mock data');
    return getMockPlaceDetails(placeId);
  } catch (error) {
    console.log('[getPlaceDetails] Error, using mock data:', error);
    return getMockPlaceDetails(placeId);
  }
}

// Mock data for development without API key
function getMockResults(query: string): PlacePrediction[] {
  const mockGyms = [
    {
      place_id: 'mock_pf_dundas',
      description: 'Planet Fitness - Dundas, 123 Dundas St, Toronto, ON',
      structured_formatting: {
        main_text: 'Planet Fitness - Dundas',
        secondary_text: '123 Dundas St, Toronto, ON',
      },
    },
    {
      place_id: 'mock_pf_queen',
      description: 'Planet Fitness - Queen St, 456 Queen St W, Toronto, ON',
      structured_formatting: {
        main_text: 'Planet Fitness - Queen St',
        secondary_text: '456 Queen St W, Toronto, ON',
      },
    },
    {
      place_id: 'mock_goodlife_yonge',
      description: 'GoodLife Fitness - Yonge & Bloor, 789 Yonge St, Toronto, ON',
      structured_formatting: {
        main_text: 'GoodLife Fitness - Yonge & Bloor',
        secondary_text: '789 Yonge St, Toronto, ON',
      },
    },
    {
      place_id: 'mock_la_fitness',
      description: 'LA Fitness - Downtown, 321 King St, Toronto, ON',
      structured_formatting: {
        main_text: 'LA Fitness - Downtown',
        secondary_text: '321 King St, Toronto, ON',
      },
    },
    {
      place_id: 'mock_ymca',
      description: 'YMCA Toronto - Central, 555 Bay St, Toronto, ON',
      structured_formatting: {
        main_text: 'YMCA Toronto - Central',
        secondary_text: '555 Bay St, Toronto, ON',
      },
    },
  ];

  const lowerQuery = query.toLowerCase();
  return mockGyms.filter(gym => 
    gym.description.toLowerCase().includes(lowerQuery) ||
    gym.structured_formatting.main_text.toLowerCase().includes(lowerQuery)
  );
}

function getMockPlaceDetails(placeId: string): PlaceDetails | null {
  const mockDetails: Record<string, PlaceDetails> = {
    'mock_pf_dundas': {
      place_id: 'mock_pf_dundas',
      name: 'Planet Fitness - Dundas',
      formatted_address: '123 Dundas St, Toronto, ON M5B 1E8',
      geometry: { location: { lat: 43.6544, lng: -79.3807 } },
    },
    'mock_pf_queen': {
      place_id: 'mock_pf_queen',
      name: 'Planet Fitness - Queen St',
      formatted_address: '456 Queen St W, Toronto, ON M5V 2A8',
      geometry: { location: { lat: 43.6488, lng: -79.3951 } },
    },
    'mock_goodlife_yonge': {
      place_id: 'mock_goodlife_yonge',
      name: 'GoodLife Fitness - Yonge & Bloor',
      formatted_address: '789 Yonge St, Toronto, ON M4W 2G8',
      geometry: { location: { lat: 43.6709, lng: -79.3857 } },
    },
    'mock_la_fitness': {
      place_id: 'mock_la_fitness',
      name: 'LA Fitness - Downtown',
      formatted_address: '321 King St, Toronto, ON M5V 1J5',
      geometry: { location: { lat: 43.6448, lng: -79.3882 } },
    },
    'mock_ymca': {
      place_id: 'mock_ymca',
      name: 'YMCA Toronto - Central',
      formatted_address: '555 Bay St, Toronto, ON M5G 2C2',
      geometry: { location: { lat: 43.6567, lng: -79.3830 } },
    },
  };

  return mockDetails[placeId] || null;
}

// Mock nearby results - generates gyms NEAR THE USER'S ACTUAL LOCATION
function getMockNearbyResults(userLat: number, userLng: number, radiusMeters: number = 5000): NearbySearchResult[] {
  console.log('[getMockNearbyResults] Generating gyms near:', userLat, userLng);
  
  // Generate mock gyms around the user's actual location
  const gymTemplates = [
    { name: 'Planet Fitness' },
    { name: 'GoodLife Fitness' },
    { name: 'LA Fitness' },
    { name: 'Anytime Fitness' },
    { name: 'YMCA' },
    { name: 'CrossFit Box' },
    { name: 'Gold\'s Gym' },
    { name: 'Fit4Less' },
  ];
  
  // Offsets to place gyms around user (in degrees, ~0.01 = 1km)
  const offsets = [
    { lat: 0.008, lng: 0.005 },   // ~0.9 km NE
    { lat: -0.012, lng: 0.008 },  // ~1.4 km SE  
    { lat: 0.015, lng: -0.010 },  // ~1.8 km NW
    { lat: -0.005, lng: -0.015 }, // ~1.6 km SW
    { lat: 0.020, lng: 0.002 },   // ~2.0 km N
    { lat: -0.018, lng: -0.005 }, // ~1.9 km S
    { lat: 0.003, lng: 0.025 },   // ~2.5 km E
    { lat: -0.025, lng: 0.010 },  // ~2.7 km S
  ];
  
  const radiusKm = radiusMeters / 1000;
  
  const mockGyms = gymTemplates.map((template, index) => {
    const offset = offsets[index % offsets.length];
    const gymLat = userLat + offset.lat;
    const gymLng = userLng + offset.lng;
    const distance = calculateDistance(userLat, userLng, gymLat, gymLng);
    
    return {
      place_id: `mock_${template.name.toLowerCase().replace(/[^a-z]/g, '_')}_${index}`,
      name: template.name,
      vicinity: `${Math.floor(Math.random() * 900 + 100)} Main Street`,
      geometry: { location: { lat: gymLat, lng: gymLng } },
      distance,
    };
  })
  // Filter to only gyms within the radius
  .filter(gym => gym.distance <= radiusKm)
  .sort((a, b) => a.distance - b.distance);
  
  console.log('[getMockNearbyResults] Generated', mockGyms.length, 'gyms within', radiusKm, 'km');
  return mockGyms;
}
