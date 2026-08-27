'use client';

import { create } from 'zustand';
import type { GPSData } from '@/shared/types';
import {
  DEFAULT_LOCATION,
  type GeoLocation,
  type RouteProgress,
  validateCoordinates,
  isGpsFresh,
} from '@/lib/gis/locationConfig';
import { fetchRoute, type RouteResult } from '@/lib/gis/osrmService';
import { calculateHaversineDistance } from '@/lib/gis/geofenceMath';

export type RouteEndpointType = 'bot' | 'device' | 'custom';

export interface RouteEndpoint {
  type: RouteEndpointType;
  location: { lat: number; lng: number };
  label: string;
}

interface LocationState {
  // ── 1. Telemetry & Location Hierarchy ──
  botLocation: GeoLocation | null;
  deviceLocation: GeoLocation | null;
  devicePermissionState: 'prompt' | 'granted' | 'denied' | 'unavailable';
  isDeviceTrackingActive: boolean;
  isTrackingBot: boolean; // Follow Bot map tracking mode
  lastBotTelemetryTime: number | null;
  isBotGpsStale: boolean;

  // ── 2. Two-Point Routing State ──
  routeStart: RouteEndpoint;
  routeDestination: RouteEndpoint | null;
  activeRoute: RouteResult | null;
  isCalculatingRoute: boolean;
  routingError: string | null;
  routeProgress: RouteProgress | null;
  travelProfile: 'driving' | 'walking' | 'cycling';

  // ── 3. Actions ──
  updateBotGPS: (gps?: GPSData) => void;
  startDeviceTracking: () => void;
  stopDeviceTracking: () => void;
  setTrackingBot: (tracking: boolean) => void;
  toggleTrackingBot: () => void;

  setRouteStart: (endpoint: RouteEndpoint) => void;
  setRouteDestination: (endpoint: RouteEndpoint | null) => void;
  setTravelProfile: (profile: 'driving' | 'walking' | 'cycling') => void;
  calculateRoute: () => Promise<boolean>;
  clearRoute: () => void;
  recalculateRoute: () => Promise<boolean>;
  updateRouteProgress: (currentPosition: { lat: number; lng: number }) => void;

  // ── 4. Effective Location Resolver ──
  getEffectiveLocation: () => { lat: number; lng: number; source: 'bot' | 'device' | 'default' };
}

let deviceWatchId: number | null = null;

export const useLocationStore = create<LocationState>((set, get) => ({
  botLocation: null,
  deviceLocation: null,
  devicePermissionState: 'prompt',
  isDeviceTrackingActive: false,
  isTrackingBot: true, // Default to following the vehicle
  lastBotTelemetryTime: null,
  isBotGpsStale: false,

  routeStart: {
    type: 'bot',
    location: { lat: DEFAULT_LOCATION.lat, lng: DEFAULT_LOCATION.lng },
    label: 'ReckonBot Vehicle GPS',
  },
  routeDestination: null,
  activeRoute: null,
  isCalculatingRoute: false,
  routingError: null,
  routeProgress: null,
  travelProfile: 'driving',

  // ── Update Bot GPS from live incoming telemetry ──
  updateBotGPS: (gps?: GPSData) => {
    if (!gps) return;

    const now = Date.now();
    const isValid = validateCoordinates(gps.latitude, gps.longitude);

    if (isValid && gps.hasFix) {
      const newBotLoc: GeoLocation = {
        lat: gps.latitude,
        lng: gps.longitude,
        heading: gps.headingDeg ?? 0,
        speed: gps.speedKmh ?? 0,
        altitude: gps.altitude ?? DEFAULT_LOCATION.altitude,
        accuracy: gps.hdop ? gps.hdop * 3.5 : 2.5,
        hdop: gps.hdop ?? 1.0,
        satellites: gps.satellites ?? 0,
        hasFix: true,
        timestamp: now,
        source: 'bot',
      };

      set((state) => {
        // Auto update route start if it is bound to bot
        const updatedStart =
          state.routeStart.type === 'bot'
            ? { ...state.routeStart, location: { lat: gps.latitude, lng: gps.longitude } }
            : state.routeStart;

        return {
          botLocation: newBotLoc,
          lastBotTelemetryTime: now,
          isBotGpsStale: false,
          routeStart: updatedStart,
        };
      });

      // Update active route progress if a route is currently being followed
      get().updateRouteProgress({ lat: gps.latitude, lng: gps.longitude });
    } else {
      // If GPS has no fix or (0,0), mark stale if last time was > 5000ms
      const lastTime = get().lastBotTelemetryTime;
      const isStale = !lastTime || now - lastTime > 5000;
      set({ isBotGpsStale: isStale });
    }
  },

  // ── Browser / Device Geolocation API ──
  startDeviceTracking: () => {
    if (typeof window === 'undefined' || !navigator.geolocation) {
      set({ devicePermissionState: 'unavailable', isDeviceTrackingActive: false });
      return;
    }

    if (deviceWatchId !== null) {
      navigator.geolocation.clearWatch(deviceWatchId);
    }

    set({ isDeviceTrackingActive: true });

    deviceWatchId = navigator.geolocation.watchPosition(
      (pos) => {
        const devLoc: GeoLocation = {
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          accuracy: pos.coords.accuracy,
          altitude: pos.coords.altitude ?? undefined,
          heading: pos.coords.heading ?? undefined,
          speed: pos.coords.speed ? pos.coords.speed * 3.6 : 0, // m/s to km/h
          timestamp: pos.timestamp,
          hasFix: true,
          source: 'device',
        };

        set((state) => {
          const updatedStart =
            state.routeStart.type === 'device'
              ? { ...state.routeStart, location: { lat: devLoc.lat, lng: devLoc.lng } }
              : state.routeStart;

          return {
            deviceLocation: devLoc,
            devicePermissionState: 'granted',
            isDeviceTrackingActive: true,
            routeStart: updatedStart,
          };
        });
      },
      (err) => {
        console.warn('Browser Geolocation error:', err.message);
        set({
          devicePermissionState: err.code === 1 ? 'denied' : 'unavailable',
          isDeviceTrackingActive: false,
        });
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 2000,
      }
    );
  },

  stopDeviceTracking: () => {
    if (typeof window !== 'undefined' && deviceWatchId !== null) {
      navigator.geolocation.clearWatch(deviceWatchId);
      deviceWatchId = null;
    }
    set({ isDeviceTrackingActive: false });
  },

  setTrackingBot: (isTrackingBot) => set({ isTrackingBot }),
  toggleTrackingBot: () => set((state) => ({ isTrackingBot: !state.isTrackingBot })),

  setRouteStart: (routeStart) => set({ routeStart }),
  setRouteDestination: (routeDestination) => set({ routeDestination }),
  setTravelProfile: (travelProfile) => set({ travelProfile }),

  // ── Calculate Route Between Start and Destination ──
  calculateRoute: async () => {
    const { routeStart, routeDestination, travelProfile } = get();
    if (!routeDestination) {
      set({ routingError: 'Please select a destination point on the map.' });
      return false;
    }

    set({ isCalculatingRoute: true, routingError: null });

    try {
      const result = await fetchRoute(routeStart.location, routeDestination.location, travelProfile);

      if (result) {
        set({
          activeRoute: result,
          isCalculatingRoute: false,
          routingError: null,
          routeProgress: {
            totalDistanceM: result.distanceMeters,
            remainingDistanceM: result.distanceMeters,
            completedDistanceM: 0,
            progressPercent: 0,
            etaMinutes: Math.round(result.durationSeconds / 60),
            distanceFromRouteM: 0,
            isOffRoute: false,
            lastUpdated: Date.now(),
          },
        });
        return true;
      } else {
        set({
          isCalculatingRoute: false,
          routingError: 'Route calculation failed. Check network or selected coordinates.',
        });
        return false;
      }
    } catch (err) {
      set({
        isCalculatingRoute: false,
        routingError: `Route calculation error: ${(err as Error).message}`,
      });
      return false;
    }
  },

  clearRoute: () => {
    set({
      activeRoute: null,
      routeDestination: null,
      routeProgress: null,
      routingError: null,
    });
  },

  recalculateRoute: async () => {
    return get().calculateRoute();
  },

  // ── Live Route Progress & Off-Route Detection ──
  updateRouteProgress: (currentPos) => {
    const { activeRoute, routeDestination } = get();
    if (!activeRoute || !routeDestination || activeRoute.geometry.length === 0) return;

    // Calculate straight-line distance to destination
    const remainingToDest = calculateHaversineDistance(
      currentPos.lat,
      currentPos.lng,
      routeDestination.location.lat,
      routeDestination.location.lng
    );

    // Find nearest point along the calculated polyline
    let minDistanceToPolyline = Infinity;
    for (const pt of activeRoute.geometry) {
      const d = calculateHaversineDistance(currentPos.lat, currentPos.lng, pt[0], pt[1]);
      if (d < minDistanceToPolyline) {
        minDistanceToPolyline = d;
      }
    }

    const total = activeRoute.distanceMeters;
    const completed = Math.max(0, total - remainingToDest);
    const progressPct = Math.min(100, Math.round((completed / (total || 1)) * 100));
    const isOffRoute = minDistanceToPolyline > 45; // 45 meters threshold

    set({
      routeProgress: {
        totalDistanceM: total,
        remainingDistanceM: Math.round(remainingToDest),
        completedDistanceM: Math.round(completed),
        progressPercent: progressPct,
        etaMinutes: Math.max(1, Math.round((remainingToDest / (15000 / 60)))), // estimated at ~15km/h
        distanceFromRouteM: Math.round(minDistanceToPolyline),
        isOffRoute,
        lastUpdated: Date.now(),
      },
    });
  },

  // ── Location Priority Hierarchy: Bot GPS > Device GPS > KEC Default ──
  getEffectiveLocation: () => {
    const { botLocation, deviceLocation } = get();

    if (botLocation && validateCoordinates(botLocation.lat, botLocation.lng) && botLocation.hasFix) {
      return { lat: botLocation.lat, lng: botLocation.lng, source: 'bot' };
    }

    if (deviceLocation && validateCoordinates(deviceLocation.lat, deviceLocation.lng)) {
      return { lat: deviceLocation.lat, lng: deviceLocation.lng, source: 'device' };
    }

    return { lat: DEFAULT_LOCATION.lat, lng: DEFAULT_LOCATION.lng, source: 'default' };
  },
}));
