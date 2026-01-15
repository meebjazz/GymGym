// Google Maps JavaScript SDK loader and helpers
// This allows us to use Google Places API in the browser without CORS issues

const GOOGLE_API_KEY = process.env.EXPO_PUBLIC_GOOGLE_PLACES_API_KEY || '';

// Track if SDK is loaded
let isLoaded = false;
let isLoading = false;
let loadPromise: Promise<void> | null = null;

// Declare global google object
declare global {
  interface Window {
    google: any;
    initGoogleMaps: () => void;
  }
}

/**
 * Load the Google Maps JavaScript SDK
 * Only loads once, subsequent calls return the same promise
 */
export function loadGoogleMapsSDK(): Promise<void> {
  // Already loaded
  if (isLoaded && window.google?.maps?.places) {
    return Promise.resolve();
  }
  
  // Currently loading
  if (isLoading && loadPromise) {
    return loadPromise;
  }
  
  // No API key
  if (!GOOGLE_API_KEY) {
    console.warn('[GoogleMapsSDK] No API key configured');
    return Promise.reject(new Error('No API key'));
  }
  
  // Check if we're in a browser environment
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('Not in browser environment'));
  }
  
  isLoading = true;
  
  loadPromise = new Promise((resolve, reject) => {
    // Check if already loaded by another script
    if (window.google?.maps?.places) {
      isLoaded = true;
      isLoading = false;
      resolve();
      return;
    }
    
    // Create callback function
    window.initGoogleMaps = () => {
      isLoaded = true;
      isLoading = false;
      console.log('[GoogleMapsSDK] Loaded successfully');
      resolve();
    };
    
    // Create script element
    const script = document.createElement('script');
    script.src = `https://maps.googleapis.com/maps/api/js?key=${GOOGLE_API_KEY}&libraries=places&callback=initGoogleMaps`;
    script.async = true;
    script.defer = true;
    script.onerror = () => {
      isLoading = false;
      reject(new Error('Failed to load Google Maps SDK'));
    };
    
    document.head.appendChild(script);
  });
  
  return loadPromise;
}

/**
 * Check if Google Maps SDK is available
 */
export function isGoogleMapsLoaded(): boolean {
  return isLoaded && typeof window !== 'undefined' && !!window.google?.maps?.places;
}

/**
 * Search for gyms using Google Places Autocomplete (SDK version)
 * This works in the browser without CORS issues
 */
export async function searchGymsWithSDK(query: string): Promise<any[]> {
  if (!query || query.length < 2) return [];
  
  try {
    await loadGoogleMapsSDK();
  } catch (error) {
    console.log('[searchGymsWithSDK] SDK not available:', error);
    return [];
  }
  
  return new Promise((resolve) => {
    const service = new window.google.maps.places.AutocompleteService();
    
    // Restrict to Ontario, Canada
    const ontarioBounds = new window.google.maps.LatLngBounds(
      new window.google.maps.LatLng(41.6, -95.2), // SW corner
      new window.google.maps.LatLng(56.9, -74.3)  // NE corner
    );
    
    service.getPlacePredictions(
      {
        input: query,
        types: ['gym', 'health'],
        componentRestrictions: { country: 'ca' },
        bounds: ontarioBounds,
      },
      (predictions: any[] | null, status: string) => {
        if (status === window.google.maps.places.PlacesServiceStatus.OK && predictions) {
          console.log('[searchGymsWithSDK] Found', predictions.length, 'results');
          // Filter out clinics, physiotherapy, etc. - only keep actual gyms
          const gymKeywords = ['fitness', 'gym', 'goodlife', 'planet fitness', 'la fitness', 'ymca', 'crossfit', 'anytime', 'fit4less', 'workout', 'athletic', 'sport'];
          const excludeKeywords = ['clinic', 'physiotherapy', 'physio', 'chiropractic', 'medical', 'therapy', 'rehab', 'wellness center', 'massage'];
          
          const filteredPredictions = predictions.filter((p: any) => {
            const desc = (p.description || '').toLowerCase();
            const mainText = (p.structured_formatting?.main_text || '').toLowerCase();
            const combined = desc + ' ' + mainText;
            
            // Exclude if it contains clinic-related words
            const hasExcluded = excludeKeywords.some(kw => combined.includes(kw));
            if (hasExcluded) return false;
            
            // Include if it has gym-related words OR if the types include gym
            const hasGymKeyword = gymKeywords.some(kw => combined.includes(kw));
            return hasGymKeyword || combined.includes('gym');
          });
          
          console.log('[searchGymsWithSDK] Filtered to', filteredPredictions.length, 'gyms');
          
          // Convert to our format
          const results = filteredPredictions.map((p: any) => ({
            place_id: p.place_id,
            description: p.description,
            structured_formatting: {
              main_text: p.structured_formatting?.main_text || p.description.split(',')[0],
              secondary_text: p.structured_formatting?.secondary_text || p.description,
            },
          }));
          resolve(results);
        } else {
          console.log('[searchGymsWithSDK] No results, status:', status);
          resolve([]);
        }
      }
    );
  });
}

/**
 * Search for nearby gyms using Google Places Nearby Search (SDK version)
 * This works in the browser without CORS issues
 */
export async function searchNearbyGymsWithSDK(
  lat: number,
  lng: number,
  radiusMeters: number = 5000
): Promise<any[]> {
  console.log('[searchNearbyGymsWithSDK] Searching near:', lat, lng);
  
  try {
    await loadGoogleMapsSDK();
  } catch (error) {
    console.log('[searchNearbyGymsWithSDK] SDK not available:', error);
    return [];
  }
  
  return new Promise((resolve) => {
    // Create a temporary map element (required for PlacesService)
    const mapDiv = document.createElement('div');
    mapDiv.style.display = 'none';
    document.body.appendChild(mapDiv);
    
    const map = new window.google.maps.Map(mapDiv, {
      center: { lat, lng },
      zoom: 15,
    });
    
    const service = new window.google.maps.places.PlacesService(map);
    
    const request = {
      location: new window.google.maps.LatLng(lat, lng),
      radius: radiusMeters,
      type: 'gym',
    };
    
    service.nearbySearch(request, (results: any[] | null, status: string) => {
      // Clean up temporary map
      document.body.removeChild(mapDiv);
      
      if (status === window.google.maps.places.PlacesServiceStatus.OK && results) {
        console.log('[searchNearbyGymsWithSDK] Found', results.length, 'places');
        
        // Filter out clinics, physiotherapy, etc. - only keep actual gyms
        const excludeKeywords = ['clinic', 'physiotherapy', 'physio', 'chiropractic', 'medical', 'therapy', 'rehab', 'wellness center', 'massage', 'spa'];
        
        const filteredResults = results.filter((place: any) => {
          const name = (place.name || '').toLowerCase();
          const vicinity = (place.vicinity || '').toLowerCase();
          const combined = name + ' ' + vicinity;
          
          // Exclude if it contains clinic-related words
          return !excludeKeywords.some(kw => combined.includes(kw));
        });
        
        console.log('[searchNearbyGymsWithSDK] Filtered to', filteredResults.length, 'actual gyms');
        
        // Calculate distances and convert to our format
        const gyms = filteredResults.map((place: any) => {
          const placeLat = place.geometry.location.lat();
          const placeLng = place.geometry.location.lng();
          const distance = calculateDistanceSDK(lat, lng, placeLat, placeLng);
          
          return {
            place_id: place.place_id,
            name: place.name,
            vicinity: place.vicinity,
            geometry: {
              location: {
                lat: placeLat,
                lng: placeLng,
              },
            },
            distance,
          };
        });
        
        // Sort by distance
        gyms.sort((a: any, b: any) => a.distance - b.distance);
        resolve(gyms);
      } else {
        console.log('[searchNearbyGymsWithSDK] No results, status:', status);
        resolve([]);
      }
    });
  });
}

/**
 * Get place details using SDK
 */
export async function getPlaceDetailsWithSDK(placeId: string): Promise<any | null> {
  try {
    await loadGoogleMapsSDK();
  } catch (error) {
    console.log('[getPlaceDetailsWithSDK] SDK not available:', error);
    return null;
  }
  
  return new Promise((resolve) => {
    // Create a temporary map element (required for PlacesService)
    const mapDiv = document.createElement('div');
    mapDiv.style.display = 'none';
    document.body.appendChild(mapDiv);
    
    const map = new window.google.maps.Map(mapDiv, {
      center: { lat: 0, lng: 0 },
      zoom: 1,
    });
    
    const service = new window.google.maps.places.PlacesService(map);
    
    service.getDetails(
      {
        placeId: placeId,
        fields: ['place_id', 'name', 'formatted_address', 'geometry'],
      },
      (place: any, status: string) => {
        // Clean up temporary map
        document.body.removeChild(mapDiv);
        
        if (status === window.google.maps.places.PlacesServiceStatus.OK && place) {
          resolve({
            place_id: place.place_id,
            name: place.name,
            formatted_address: place.formatted_address,
            geometry: {
              location: {
                lat: place.geometry.location.lat(),
                lng: place.geometry.location.lng(),
              },
            },
          });
        } else {
          resolve(null);
        }
      }
    );
  });
}

// Helper function for distance calculation
function calculateDistanceSDK(lat1: number, lng1: number, lat2: number, lng2: number): number {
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
