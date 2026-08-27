'use client';

import React, { useEffect, useRef, useState, useCallback } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {
  Compass,
  Crosshair,
  Shield,
  Play,
  Pause,
  Plus,
  Minus,
  Maximize2,
  Minimize2,
  Navigation,
  Search,
  Route as RouteIcon,
  X,
  MapPin,
  Sparkles,
  Smartphone,
  Bot,
  AlertTriangle,
  RotateCcw,
  Layers,
  Radio,
} from 'lucide-react';
import type { GPSData, GeofenceStatus } from '@/shared/types';
import {
  DEFAULT_LOCATION,
  validateCoordinates,
  isGpsFresh,
  formatCoordinates,
} from '@/lib/gis/locationConfig';
import {
  ACTIVE_GEOFENCE_ZONES,
  calculateHaversineDistance,
  evaluateAllZones,
  type GeofenceZone,
} from '@/lib/gis/geofenceMath';
import { fetchRoute, type RouteResult } from '@/lib/gis/osrmService';
import { searchAddress, type GeocodeResult } from '@/lib/gis/geocodingService';
import {
  createRoverIcon,
  createWaypointIcon,
  createDepotIcon,
  createDeviceIcon,
  createDestinationIcon,
} from '@/lib/gis/mapIcons';
import { useLocationStore, type RouteEndpointType } from '@/store/locationStore';

export interface TacticalMapProps {
  gps?: GPSData;
  geofence?: GeofenceStatus;
  height?: string;
  zoom?: number;
  showControls?: boolean;
  vehicleId?: string;
  onPositionChange?: (lat: number, lng: number, heading: number) => void;
  enableRouting?: boolean;
  onRouteGenerated?: (route: RouteResult | null) => void;
}

const defaultZones: GeofenceZone[] = ACTIVE_GEOFENCE_ZONES;

// KEC Preset Waypoints for Instant Route Testing
const KEC_PRESET_WAYPOINTS = [
  { name: 'KEC EEE & EIE Department (Default)', lat: 11.274361, lng: 77.607455 },
  { name: 'KEC Central Library', lat: 11.273820, lng: 77.606540 },
  { name: 'KEC Main Entrance Gate', lat: 11.275890, lng: 77.609120 },
  { name: 'KEC Mechanical Block', lat: 11.272950, lng: 77.605800 },
  { name: 'KEC Convention Center', lat: 11.274980, lng: 77.604920 },
];

export function TacticalMap({
  gps,
  geofence,
  height = '100%',
  zoom: initialZoom = 17,
  showControls = true,
  vehicleId = 'BOT_01',
  onPositionChange,
  enableRouting = true,
  onRouteGenerated,
}: TacticalMapProps) {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);

  // Store bindings
  const {
    deviceLocation,
    devicePermissionState,
    startDeviceTracking,
    stopDeviceTracking,
    isTrackingBot,
    setTrackingBot,
    toggleTrackingBot,
    updateBotGPS,
  } = useLocationStore();

  // Layer & Marker Refs (Preserves instances across 10Hz GPS ticks)
  const roverMarkerRef = useRef<L.Marker | null>(null);
  const deviceMarkerRef = useRef<L.Marker | null>(null);
  const destinationMarkerRef = useRef<L.Marker | null>(null);
  const accuracyCircleRef = useRef<L.Circle | null>(null);
  const deviceAccuracyCircleRef = useRef<L.Circle | null>(null);
  const motionPolylineRef = useRef<L.Polyline | null>(null);
  const routePolylineRef = useRef<L.Polyline | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const geofenceLayersRef = useRef<L.LayerGroup | null>(null);

  // Position & Path history state
  const motionHistoryRef = useRef<Array<[number, number]>>([]);

  // Map UI State
  const [mapType, setMapType] = useState<'dark' | 'satellite' | 'street'>('dark');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showInfo, setShowInfo] = useState(true);
  const [showRoutePanel, setShowRoutePanel] = useState(false);

  // Routing State
  const [routeStartType, setRouteStartType] = useState<RouteEndpointType>('bot');
  const [routeDestination, setRouteDestination] = useState<{ lat: number; lng: number; label: string } | null>(null);
  const [activeRoute, setActiveRoute] = useState<RouteResult | null>(null);
  const [isRoutingLoading, setIsRoutingLoading] = useState(false);
  const [routingError, setRoutingError] = useState<string | null>(null);
  const [routeProgress, setRouteProgress] = useState<{
    remainingDistanceM: number;
    etaMinutes: number;
    progressPercent: number;
    isOffRoute: boolean;
  } | null>(null);

  // Geocoding Search State
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<GeocodeResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);

  // GPS Telemetry Validation
  const isGpsValid = validateCoordinates(gps?.latitude, gps?.longitude);
  const hasFix = Boolean(gps?.hasFix && isGpsValid);

  // Active Coordinates with Priority: Valid Bot GPS > Device Geolocation > KEC Default
  const currentLat = hasFix && gps ? gps.latitude : DEFAULT_LOCATION.lat;
  const currentLng = hasFix && gps ? gps.longitude : DEFAULT_LOCATION.lng;
  const currentHeading = gps?.headingDeg ?? 0;
  const currentSpeed = gps?.speedKmh ?? 0;
  const currentSatellites = gps?.satellites ?? 0;
  const currentHdop = gps?.hdop ?? 1.0;

  // Stale detection
  const [lastTelemetryTimestamp, setLastTelemetryTimestamp] = useState(Date.now());
  useEffect(() => {
    if (gps && hasFix) {
      setLastTelemetryTimestamp(Date.now());
      updateBotGPS(gps);
    }
  }, [gps, hasFix, updateBotGPS]);

  const isStale = !hasFix || Date.now() - lastTelemetryTimestamp > 5000;

  // Stable callbacks
  const onPositionChangeRef = useRef(onPositionChange);
  useEffect(() => {
    onPositionChangeRef.current = onPositionChange;
  }, [onPositionChange]);

  const onRouteGeneratedRef = useRef(onRouteGenerated);
  useEffect(() => {
    onRouteGeneratedRef.current = onRouteGenerated;
  }, [onRouteGenerated]);

  // Evaluate Geofences
  const { isInsideAnyRestricted } = evaluateAllZones(
    { lat: currentLat, lng: currentLng },
    defaultZones
  );
  const isRestricted = Boolean(isInsideAnyRestricted || geofence?.insideRestrictedZone);

  // ─── 1. Map Initialization (Run Once on Mount) ────────────────────────────
  useEffect(() => {
    if (!mapContainerRef.current || mapInstanceRef.current) return;

    // Create Leaflet Map Instance centered at canonical KEC coordinates
    const map = L.map(mapContainerRef.current, {
      center: [DEFAULT_LOCATION.lat, DEFAULT_LOCATION.lng],
      zoom: initialZoom,
      zoomControl: false,
      attributionControl: false,
    });

    // Attribution
    L.control
      .attribution({
        position: 'bottomright',
        prefix: '<span class="text-[9px] text-slate-500">ReckonBot V2X GIS Engine • KEC EEE/EIE</span>',
      })
      .addTo(map);

    // Default Tile Layer: CartoDB Dark Matter
    const tileLayer = L.tileLayer(
      'https://{s}.basemaps.cartocdn.com/rastertiles/dark_all/{z}/{x}/{y}.png',
      { maxZoom: 20, subdomains: 'abcd' }
    ).addTo(map);

    // Breadcrumb Motion Trail Polyline
    const polyline = L.polyline([], {
      color: '#38bdf8',
      weight: 3,
      opacity: 0.85,
      lineCap: 'round',
      lineJoin: 'round',
    }).addTo(map);

    // Accuracy Circle
    const accuracyCircle = L.circle([DEFAULT_LOCATION.lat, DEFAULT_LOCATION.lng], {
      radius: Math.max(currentHdop * 4, 8),
      color: isRestricted ? '#fbbf24' : '#38bdf8',
      fillColor: isRestricted ? '#fbbf24' : '#38bdf8',
      fillOpacity: 0.15,
      weight: 1,
    }).addTo(map);

    // Rover Marker
    const roverMarker = L.marker([DEFAULT_LOCATION.lat, DEFAULT_LOCATION.lng], {
      icon: createRoverIcon(currentHeading, vehicleId, isRestricted),
      zIndexOffset: 1000,
    }).addTo(map);

    // Geofence Layer Group around KEC Campus
    const geofenceGroup = L.layerGroup().addTo(map);
    defaultZones.forEach((zone) => {
      if (zone.shape.type === 'circle') {
        const circle = L.circle([zone.shape.center.lat, zone.shape.center.lng], {
          radius: zone.shape.radiusM,
          color: zone.color,
          fillColor: zone.color,
          fillOpacity: 0.15,
          weight: 2,
          dashArray: '6, 6',
        }).addTo(geofenceGroup);

        circle.bindTooltip(
          `<strong>${zone.name}</strong><br/>Radius: ${zone.shape.radiusM}m<br/>Speed Cap: ${zone.speedLimitPWM} PWM`,
          {
            className: 'bg-slate-950 text-white border border-slate-700 rounded-lg p-2 font-mono text-xs',
            direction: 'top',
          }
        );
      }
    });

    // Map Click Handler for Direct Destination Selection
    map.on('click', async (e: L.LeafletMouseEvent) => {
      const targetLat = e.latlng.lat;
      const targetLng = e.latlng.lng;

      // Update Destination State
      setRouteDestination({
        lat: targetLat,
        lng: targetLng,
        label: `Target (${targetLat.toFixed(5)}, ${targetLng.toFixed(5)})`,
      });

      // Update / Add Destination Marker
      if (destinationMarkerRef.current) {
        destinationMarkerRef.current.setLatLng([targetLat, targetLng]);
      } else {
        destinationMarkerRef.current = L.marker([targetLat, targetLng], {
          icon: createDestinationIcon('TARGET'),
          zIndexOffset: 950,
        }).addTo(map);
      }
    });

    // Disable auto-follow when user manually drags map
    map.on('dragstart', () => {
      setTrackingBot(false);
    });

    mapInstanceRef.current = map;
    tileLayerRef.current = tileLayer;
    roverMarkerRef.current = roverMarker;
    accuracyCircleRef.current = accuracyCircle;
    motionPolylineRef.current = polyline;
    geofenceLayersRef.current = geofenceGroup;

    return () => {
      map.remove();
      mapInstanceRef.current = null;
    };
  }, [initialZoom, vehicleId, setTrackingBot]);

  // ─── 2. Real-Time Telemetry Stream Updates (Bot GPS) ──────────────────────
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    const newPos: [number, number] = [currentLat, currentLng];

    // Update Rover Marker Position & Heading
    if (roverMarkerRef.current) {
      roverMarkerRef.current.setLatLng(newPos);
      roverMarkerRef.current.setIcon(createRoverIcon(currentHeading, vehicleId, isRestricted));
    }

    // Update Accuracy Radius
    if (accuracyCircleRef.current) {
      accuracyCircleRef.current.setLatLng(newPos);
      accuracyCircleRef.current.setRadius(Math.max(currentHdop * 4, 8));
      accuracyCircleRef.current.setStyle({
        color: isRestricted ? '#fbbf24' : '#38bdf8',
        fillColor: isRestricted ? '#fbbf24' : '#38bdf8',
      });
    }

    // Record Breadcrumb History when moving
    const history = motionHistoryRef.current;
    const last = history[history.length - 1];
    if (
      !last ||
      Math.abs(last[0] - currentLat) > 0.000003 ||
      Math.abs(last[1] - currentLng) > 0.000003
    ) {
      motionHistoryRef.current = [...history, newPos].slice(-200);
      if (motionPolylineRef.current) {
        motionPolylineRef.current.setLatLngs(motionHistoryRef.current);
      }
    }

    // Follow Bot Camera Lock
    if (isTrackingBot && hasFix) {
      map.panTo(newPos, { animate: true, duration: 0.3 });
    }

    if (onPositionChangeRef.current) {
      onPositionChangeRef.current(currentLat, currentLng, currentHeading);
    }
  }, [currentLat, currentLng, currentHeading, currentHdop, isRestricted, isTrackingBot, hasFix, vehicleId]);

  // ─── 3. User / Device Geolocation Marker Update ───────────────────────────
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    if (deviceLocation && validateCoordinates(deviceLocation.lat, deviceLocation.lng)) {
      const devPos: [number, number] = [deviceLocation.lat, deviceLocation.lng];

      if (deviceMarkerRef.current) {
        deviceMarkerRef.current.setLatLng(devPos);
      } else {
        deviceMarkerRef.current = L.marker(devPos, {
          icon: createDeviceIcon(),
          zIndexOffset: 850,
        }).addTo(map);
      }

      if (deviceAccuracyCircleRef.current) {
        deviceAccuracyCircleRef.current.setLatLng(devPos);
        deviceAccuracyCircleRef.current.setRadius(deviceLocation.accuracy || 15);
      } else {
        deviceAccuracyCircleRef.current = L.circle(devPos, {
          radius: deviceLocation.accuracy || 15,
          color: '#6366f1',
          fillColor: '#6366f1',
          fillOpacity: 0.12,
          weight: 1,
        }).addTo(map);
      }
    } else {
      if (deviceMarkerRef.current) {
        map.removeLayer(deviceMarkerRef.current);
        deviceMarkerRef.current = null;
      }
      if (deviceAccuracyCircleRef.current) {
        map.removeLayer(deviceAccuracyCircleRef.current);
        deviceAccuracyCircleRef.current = null;
      }
    }
  }, [deviceLocation]);

  // ─── 4. Route Calculation Handler ─────────────────────────────────────────
  const handleCalculateRoute = useCallback(async () => {
    if (!routeDestination) {
      setRoutingError('Please select a destination on the map or choose a preset.');
      return;
    }

    const startCoords =
      routeStartType === 'device' && deviceLocation
        ? { lat: deviceLocation.lat, lng: deviceLocation.lng }
        : { lat: currentLat, lng: currentLng };

    setIsRoutingLoading(true);
    setRoutingError(null);

    try {
      const route = await fetchRoute(startCoords, {
        lat: routeDestination.lat,
        lng: routeDestination.lng,
      });

      setIsRoutingLoading(false);

      if (route && route.geometry.length > 0) {
        setActiveRoute(route);
        if (onRouteGeneratedRef.current) {
          onRouteGeneratedRef.current(route);
        }

        const map = mapInstanceRef.current;
        if (map) {
          // Draw Route Polyline
          if (routePolylineRef.current) {
            routePolylineRef.current.setLatLngs(route.geometry);
          } else {
            routePolylineRef.current = L.polyline(route.geometry, {
              color: '#10b981',
              weight: 5,
              opacity: 0.9,
              dashArray: '6, 8',
            }).addTo(map);
          }

          // Fit Bounds to show full route
          map.fitBounds(L.latLngBounds(route.geometry), { padding: [40, 40] });
        }

        // Initialize progress
        setRouteProgress({
          remainingDistanceM: route.distanceMeters,
          etaMinutes: Math.max(1, Math.round(route.durationSeconds / 60)),
          progressPercent: 0,
          isOffRoute: false,
        });
      } else {
        setRoutingError('Unable to calculate route. Check endpoint locations.');
      }
    } catch (err) {
      setIsRoutingLoading(false);
      setRoutingError((err as Error).message || 'Route service timed out.');
    }
  }, [routeDestination, routeStartType, deviceLocation, currentLat, currentLng]);

  // ─── 5. Clear Active Route ────────────────────────────────────────────────
  const handleClearRoute = () => {
    setActiveRoute(null);
    setRouteDestination(null);
    setRouteProgress(null);
    setRoutingError(null);

    const map = mapInstanceRef.current;
    if (map) {
      if (routePolylineRef.current) {
        map.removeLayer(routePolylineRef.current);
        routePolylineRef.current = null;
      }
      if (destinationMarkerRef.current) {
        map.removeLayer(destinationMarkerRef.current);
        destinationMarkerRef.current = null;
      }
    }
  };

  // ─── 6. Recenter Handlers ─────────────────────────────────────────────────
  const handleRecenterBot = () => {
    const map = mapInstanceRef.current;
    if (map) {
      map.flyTo([currentLat, currentLng], 18, { duration: 0.8 });
      setTrackingBot(true);
    }
  };

  const handleRecenterDevice = () => {
    const map = mapInstanceRef.current;
    if (map && deviceLocation) {
      map.flyTo([deviceLocation.lat, deviceLocation.lng], 18, { duration: 0.8 });
      setTrackingBot(false);
    } else {
      startDeviceTracking();
    }
  };

  const handleRecenterKEC = () => {
    const map = mapInstanceRef.current;
    if (map) {
      map.flyTo([DEFAULT_LOCATION.lat, DEFAULT_LOCATION.lng], 18, { duration: 0.8 });
      setTrackingBot(false);
    }
  };

  // ─── 7. Tile Layer Switcher ───────────────────────────────────────────────
  const handleMapTypeChange = (type: 'dark' | 'satellite' | 'street') => {
    setMapType(type);
    const map = mapInstanceRef.current;
    if (!map || !tileLayerRef.current) return;

    map.removeLayer(tileLayerRef.current);

    let url = 'https://{s}.basemaps.cartocdn.com/rastertiles/dark_all/{z}/{x}/{y}.png';
    let maxZoom = 20;

    if (type === 'satellite') {
      url = 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}';
      maxZoom = 19;
    } else if (type === 'street') {
      url = 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';
      maxZoom = 19;
    }

    const newLayer = L.tileLayer(url, { maxZoom, subdomains: 'abcd' }).addTo(map);
    tileLayerRef.current = newLayer;
  };

  // ─── 8. Address Search Handler ────────────────────────────────────────────
  const handleSearch = async (query: string) => {
    setSearchQuery(query);
    if (query.trim().length < 2) {
      setSearchResults([]);
      return;
    }
    setIsSearching(true);
    const results = await searchAddress(query);
    setSearchResults(results);
    setIsSearching(false);
  };

  const handleSelectLocation = (loc: GeocodeResult) => {
    setSearchResults([]);
    setSearchQuery(loc.displayName);
    setRouteDestination({
      lat: loc.lat,
      lng: loc.lng,
      label: loc.displayName.split(',')[0],
    });

    const map = mapInstanceRef.current;
    if (map) {
      map.flyTo([loc.lat, loc.lng], 18, { duration: 1.0 });
      setTrackingBot(false);

      if (destinationMarkerRef.current) {
        destinationMarkerRef.current.setLatLng([loc.lat, loc.lng]);
      } else {
        destinationMarkerRef.current = L.marker([loc.lat, loc.lng], {
          icon: createDestinationIcon(loc.displayName.split(',')[0]),
          zIndexOffset: 950,
        }).addTo(map);
      }
    }
  };

  return (
    <div
      className={`relative w-full rounded-3xl overflow-hidden border border-[rgba(99,115,175,0.25)] shadow-2xl bg-[#070b14] flex flex-col ${
        isFullscreen ? 'fixed inset-0 z-50 rounded-none h-screen' : ''
      }`}
      style={{ height: isFullscreen ? '100vh' : height }}
    >
      {/* ── Top Tactical Navigation & Telemetry HUD ── */}
      <div className="absolute top-4 left-4 right-4 z-[400] flex flex-wrap items-center justify-between gap-3 pointer-events-none">
        {/* Left: Location & GPS Fix Card */}
        <div className="flex items-center gap-2.5 px-3.5 py-2 rounded-2xl bg-slate-950/90 border border-slate-800 shadow-xl backdrop-blur-md pointer-events-auto">
          <div className="p-2 rounded-xl bg-sky-500/20 text-sky-400">
            <Navigation
              className="w-4 h-4 transition-transform duration-200"
              style={{ transform: `rotate(${currentHeading}deg)` }}
            />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold font-mono text-slate-100 tracking-wider">
                {vehicleId} LIVE TRACKING
              </span>
              {hasFix && !isStale ? (
                <span className="flex items-center gap-1 text-[9px] font-mono px-1.5 py-0.2 rounded-full bg-emerald-500/20 text-emerald-400 font-bold border border-emerald-500/40 animate-pulse">
                  <Radio className="w-2.5 h-2.5" /> 3D FIX
                </span>
              ) : (
                <span className="flex items-center gap-1 text-[9px] font-mono px-1.5 py-0.2 rounded-full bg-amber-500/20 text-amber-300 font-bold border border-amber-500/40">
                  <AlertTriangle className="w-2.5 h-2.5" /> {isStale ? 'GPS STALE (KEC DEFAULT)' : 'NO FIX (KEC DEFAULT)'}
                </span>
              )}
            </div>
            <div className="text-[11px] font-mono text-slate-400">
              {formatCoordinates(currentLat, currentLng)} •{' '}
              <span className="text-slate-300">{DEFAULT_LOCATION.name.split('–')[1] || DEFAULT_LOCATION.name}</span>
            </div>
          </div>
        </div>

        {/* Right: Quick Action Controls */}
        <div className="flex items-center gap-2 pointer-events-auto">
          {/* Follow Bot Toggle */}
          <button
            onClick={toggleTrackingBot}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-mono font-semibold border shadow-lg transition-all ${
              isTrackingBot
                ? 'bg-sky-500 text-slate-950 border-sky-400 shadow-[0_0_15px_rgba(56,189,248,0.4)]'
                : 'bg-slate-950/90 text-slate-300 border-slate-800 hover:border-slate-700'
            }`}
            title="Keep map camera centered on moving bot"
          >
            <Bot className="w-3.5 h-3.5" />
            <span>Follow Bot: {isTrackingBot ? 'ON' : 'OFF'}</span>
          </button>

          {/* Route Panel Toggle */}
          <button
            onClick={() => setShowRoutePanel(!showRoutePanel)}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-mono font-semibold border shadow-lg transition-all ${
              showRoutePanel || activeRoute
                ? 'bg-emerald-500 text-slate-950 border-emerald-400 shadow-[0_0_15px_rgba(16,185,129,0.4)]'
                : 'bg-slate-950/90 text-slate-300 border-slate-800 hover:border-slate-700'
            }`}
            title="Open Route Calculation Panel"
          >
            <RouteIcon className="w-3.5 h-3.5" />
            <span>{activeRoute ? 'Route Active' : 'Calculate Route'}</span>
          </button>

          {/* Recenter Options Menu */}
          <button
            onClick={handleRecenterBot}
            className="p-2 rounded-xl bg-slate-950/90 border border-slate-800 text-sky-400 hover:bg-slate-900 transition-colors shadow-lg"
            title="Recenter on ReckonBot GPS"
          >
            <Crosshair className="w-4 h-4" />
          </button>

          <button
            onClick={handleRecenterDevice}
            className="p-2 rounded-xl bg-slate-950/90 border border-slate-800 text-indigo-400 hover:bg-slate-900 transition-colors shadow-lg"
            title="Recenter on My Device Geolocation"
          >
            <Smartphone className="w-4 h-4" />
          </button>

          <button
            onClick={handleRecenterKEC}
            className="p-2 rounded-xl bg-slate-950/90 border border-slate-800 text-amber-400 hover:bg-slate-900 transition-colors shadow-lg text-xs font-mono font-bold"
            title="Reset to KEC Department Default"
          >
            KEC
          </button>

          <button
            onClick={() => setIsFullscreen(!isFullscreen)}
            className="p-2 rounded-xl bg-slate-950/90 border border-slate-800 text-slate-300 hover:bg-slate-900 transition-colors shadow-lg"
            title={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen Map'}
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* ── Route Planning Floating Panel ── */}
      {showRoutePanel && (
        <div className="absolute top-20 right-4 z-[400] w-80 max-w-[calc(100vw-2rem)] p-4 rounded-2xl bg-slate-950/95 border border-slate-800 shadow-2xl backdrop-blur-xl space-y-3 animate-in fade-in slide-in-from-top-2 duration-200">
          <div className="flex items-center justify-between border-b border-slate-800 pb-2">
            <span className="text-xs font-bold font-mono text-emerald-400 flex items-center gap-1.5">
              <RouteIcon className="w-4 h-4" /> TWO-POINT ROUTE PLANNER
            </span>
            <button
              onClick={() => setShowRoutePanel(false)}
              className="text-slate-500 hover:text-slate-300 text-xs"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Start Point Selection */}
          <div className="space-y-1">
            <label className="text-[10px] font-mono text-slate-400 uppercase tracking-wider">Start Location:</label>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                onClick={() => setRouteStartType('bot')}
                className={`flex items-center justify-center gap-1 py-1.5 px-2 rounded-lg text-[11px] font-mono border ${
                  routeStartType === 'bot'
                    ? 'bg-sky-500/20 text-sky-300 border-sky-500'
                    : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-slate-200'
                }`}
              >
                <Bot className="w-3 h-3" /> Bot Location
              </button>
              <button
                onClick={() => {
                  setRouteStartType('device');
                  if (!deviceLocation) startDeviceTracking();
                }}
                className={`flex items-center justify-center gap-1 py-1.5 px-2 rounded-lg text-[11px] font-mono border ${
                  routeStartType === 'device'
                    ? 'bg-indigo-500/20 text-indigo-300 border-indigo-500'
                    : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-slate-200'
                }`}
              >
                <Smartphone className="w-3 h-3" /> My Device
              </button>
            </div>
          </div>

          {/* Destination Selection */}
          <div className="space-y-1">
            <label className="text-[10px] font-mono text-slate-400 uppercase tracking-wider">Destination:</label>
            <div className="p-2 rounded-xl bg-slate-900 border border-slate-800 text-[11px] font-mono text-slate-300 flex items-center justify-between">
              <span className="truncate">
                {routeDestination ? routeDestination.label : 'Click anywhere on map to pick target'}
              </span>
              {routeDestination && (
                <button onClick={() => setRouteDestination(null)} className="text-slate-500 hover:text-rose-400 ml-1">
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* KEC Preset Targets */}
          <div className="space-y-1">
            <label className="text-[10px] font-mono text-slate-400 uppercase tracking-wider">KEC Campus Presets:</label>
            <div className="flex flex-wrap gap-1">
              {KEC_PRESET_WAYPOINTS.map((wpt, idx) => (
                <button
                  key={idx}
                  onClick={() => {
                    setRouteDestination({ lat: wpt.lat, lng: wpt.lng, label: wpt.name });
                    if (destinationMarkerRef.current) {
                      destinationMarkerRef.current.setLatLng([wpt.lat, wpt.lng]);
                    } else if (mapInstanceRef.current) {
                      destinationMarkerRef.current = L.marker([wpt.lat, wpt.lng], {
                        icon: createDestinationIcon(wpt.name.split(' ')[1] || 'DEST'),
                      }).addTo(mapInstanceRef.current);
                    }
                  }}
                  className="px-2 py-1 rounded bg-slate-900 hover:bg-slate-800 text-[10px] font-mono text-slate-300 border border-slate-800"
                >
                  {wpt.name.split(' ')[1] || wpt.name}
                </button>
              ))}
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-2 pt-1">
            <button
              onClick={handleCalculateRoute}
              disabled={isRoutingLoading || !routeDestination}
              className="flex-1 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-slate-950 font-bold font-mono text-xs shadow-lg transition-all flex items-center justify-center gap-1.5"
            >
              {isRoutingLoading ? (
                <>
                  <div className="w-3 h-3 border-2 border-slate-950 border-t-transparent rounded-full animate-spin" />
                  Calculating...
                </>
              ) : (
                <>
                  <RouteIcon className="w-3.5 h-3.5" />
                  Calculate Route
                </>
              )}
            </button>
            {activeRoute && (
              <button
                onClick={handleClearRoute}
                className="p-2 rounded-xl bg-rose-500/20 border border-rose-500/40 text-rose-400 hover:bg-rose-500/30"
                title="Clear route"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Route Metrics Summary Banner */}
          {activeRoute && (
            <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 space-y-1.5 font-mono text-xs">
              <div className="flex items-center justify-between text-emerald-300 font-bold">
                <span>Distance: {(activeRoute.distanceMeters / 1000).toFixed(2)} km</span>
                <span>ETA: ~{Math.round(activeRoute.durationSeconds / 60)} mins</span>
              </div>
              <div className="text-[10px] text-slate-400">
                Navigation Visualization Only • Vehicle motor control remains safely decoupled.
              </div>
            </div>
          )}

          {routingError && (
            <div className="p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 font-mono text-[11px]">
              {routingError}
            </div>
          )}
        </div>
      )}

      {/* ── Search Bar Overlay (Top Left) ── */}
      <div className="absolute top-20 left-4 z-[400] w-72 max-w-[calc(100vw-3rem)]">
        <div className="relative">
          <input
            type="text"
            placeholder="Search address or landmark..."
            value={searchQuery}
            onChange={(e) => handleSearch(e.target.value)}
            className="w-full px-3.5 py-2 pl-9 rounded-2xl bg-slate-950/90 border border-slate-800 shadow-xl text-xs font-mono text-slate-200 placeholder-slate-500 focus:outline-none focus:border-sky-500 backdrop-blur-md"
          />
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-3 pointer-events-none" />
          {searchQuery && (
            <button
              onClick={() => {
                setSearchQuery('');
                setSearchResults([]);
              }}
              className="absolute right-3 top-2.5 text-slate-400 hover:text-white"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {searchResults.length > 0 && (
          <div className="mt-1.5 max-h-48 overflow-y-auto rounded-2xl bg-slate-950/95 border border-slate-800 shadow-2xl p-1 font-mono text-xs space-y-0.5 backdrop-blur-xl">
            {searchResults.map((res, i) => (
              <button
                key={i}
                onClick={() => handleSelectLocation(res)}
                className="w-full text-left p-2 rounded-xl hover:bg-slate-800/60 text-slate-300 hover:text-sky-300 transition-colors truncate"
              >
                {res.displayName}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* ── Leaflet Container ── */}
      <div ref={mapContainerRef} className="flex-1 w-full h-full min-h-[380px] bg-[#070b14]" />

      {/* ── Bottom Floating HUD (Speed, Sats, Geofence, Map Layer Toggles) ── */}
      <div className="absolute bottom-4 left-4 right-4 z-[400] flex flex-wrap items-center justify-between gap-2.5 pointer-events-none">
        {/* Left: Speed & Telemetry Badges */}
        <div className="flex items-center gap-2 pointer-events-auto">
          <div className="px-3 py-1.5 rounded-xl bg-slate-950/90 border border-slate-800 text-[11px] font-mono text-slate-300 backdrop-blur-md shadow-lg flex items-center gap-2">
            <span>
              SPD: <strong className="text-sky-400">{currentSpeed.toFixed(1)} km/h</strong>
            </span>
            <span className="text-slate-600">|</span>
            <span>
              SATS: <strong className="text-emerald-400">{currentSatellites}</strong>
            </span>
            <span className="text-slate-600">|</span>
            <span>
              HDOP: <strong className="text-slate-200">{currentHdop.toFixed(2)}</strong>
            </span>
          </div>

          <div className="px-3 py-1.5 rounded-xl bg-slate-950/90 border border-slate-800 text-[11px] font-mono backdrop-blur-md shadow-lg">
            {isRestricted ? (
              <span className="text-amber-400 font-bold flex items-center gap-1.5">
                <Shield className="w-3.5 h-3.5" /> INSIDE RESTRICTED PERIMETER
              </span>
            ) : (
              <span className="text-emerald-400 font-bold flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5" /> CLEAR NAVIGATION ZONE
              </span>
            )}
          </div>
        </div>

        {/* Right: Map Style Toggles */}
        <div className="flex items-center gap-1 p-1 rounded-2xl bg-slate-950/90 border border-slate-800 shadow-xl backdrop-blur-md pointer-events-auto">
          <button
            onClick={() => handleMapTypeChange('dark')}
            className={`px-2.5 py-1 rounded-xl text-[10px] font-mono font-semibold transition-colors ${
              mapType === 'dark' ? 'bg-sky-500 text-slate-950 font-bold' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Tactical Dark
          </button>
          <button
            onClick={() => handleMapTypeChange('satellite')}
            className={`px-2.5 py-1 rounded-xl text-[10px] font-mono font-semibold transition-colors ${
              mapType === 'satellite' ? 'bg-sky-500 text-slate-950 font-bold' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Satellite
          </button>
          <button
            onClick={() => handleMapTypeChange('street')}
            className={`px-2.5 py-1 rounded-xl text-[10px] font-mono font-semibold transition-colors ${
              mapType === 'street' ? 'bg-sky-500 text-slate-950 font-bold' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            OSM Street
          </button>
        </div>
      </div>
    </div>
  );
}

export default TacticalMap;
