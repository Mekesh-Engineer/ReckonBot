'use client';

import React, { useEffect, useRef, useState, useCallback } from 'react';
import {
  MapPin,
  Navigation,
  Compass,
  Crosshair,
  Shield,
  Maximize2,
  Minimize2,
  Play,
  Pause,
  Plus,
  Minus,
  Smartphone,
  Bot,
  Route as RouteIcon,
  AlertTriangle,
  Radio,
} from 'lucide-react';
import type { GPSData, GeofenceStatus } from '@/shared/types';
import {
  DEFAULT_LOCATION,
  validateCoordinates,
  formatCoordinates,
} from '@/lib/gis/locationConfig';
import { useLocationStore } from '@/store/locationStore';

export interface GeofenceZoneDef {
  id: string;
  name: string;
  center: { lat: number; lng: number };
  radiusM: number;
  type: 'speed_clamp' | 'restricted_stop' | 'depot';
  speedLimitPWM: number;
  color: string;
  description: string;
}

export const ACTIVE_GEOFENCE_ZONES: GeofenceZoneDef[] = [
  {
    id: 'zone-1',
    name: 'KEC EEE & EIE Department',
    center: { lat: 11.27433137163663, lng: 77.60776507670889 },
    radiusM: 70,
    type: 'speed_clamp',
    speedLimitPWM: 100,
    color: '#fbbf24', // Amber
    description: 'Academic quiet zone & 100 PWM speed clamp',
  },
  {
    id: 'zone-2',
    name: 'KEC IT Park & Kongu TBI Centre',
    center: { lat: 11.27358246213858, lng: 77.60712068618346 },
    radiusM: 60,
    type: 'speed_clamp',
    speedLimitPWM: 120,
    color: '#38bdf8', // Sky Blue
    description: 'Technology Business Incubator active perimeter (120 PWM)',
  },
  {
    id: 'zone-3',
    name: 'Kongu Bus Stand',
    center: { lat: 11.273336035444302, lng: 77.60783613039241 },
    radiusM: 50,
    type: 'speed_clamp',
    speedLimitPWM: 80,
    color: '#f97316', // Orange
    description: 'High-density transit zone (80 PWM speed clamp)',
  },
  {
    id: 'zone-4',
    name: 'KVITT Trust Building',
    center: { lat: 11.273800223997624, lng: 77.60768977182664 },
    radiusM: 45,
    type: 'restricted_stop',
    speedLimitPWM: 0,
    color: '#ef4444', // Red
    description: 'Administrative Trust Perimeter — Quiet Zone & Zero Speed',
  },
];

export interface GoogleLiveMapProps {
  gps?: GPSData;
  geofence?: GeofenceStatus;
  height?: string;
  zoom?: number;
  showControls?: boolean;
  vehicleId?: string;
  onPositionChange?: (lat: number, lng: number, heading: number) => void;
}

// Haversine distance in meters
export function calculateHaversineDistance(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371000;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

// Web Mercator Coordinate Calculations
function latLngToTileXY(lat: number, lng: number, zoom: number) {
  const n = Math.pow(2, zoom);
  const x = ((lng + 180) / 360) * n;
  const latRad = (lat * Math.PI) / 180;
  const y = ((1 - Math.log(Math.tan(latRad) + 1 / Math.cos(latRad)) / Math.PI) / 2) * n;
  return { x, y };
}

function tileXYToLatLng(x: number, y: number, zoom: number) {
  const n = Math.pow(2, zoom);
  const lng = (x / n) * 360 - 180;
  const latRad = Math.atan(Math.sinh(Math.PI * (1 - (2 * y) / n)));
  const lat = (latRad * 180) / Math.PI;
  return { lat, lng };
}

export function GoogleLiveMap({
  gps,
  geofence,
  height = '100%',
  zoom: initialZoom = 17,
  showControls = true,
  vehicleId = 'BOT_01',
  onPositionChange,
}: GoogleLiveMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Store bindings
  const {
    deviceLocation,
    startDeviceTracking,
    isTrackingBot,
    setTrackingBot,
    toggleTrackingBot,
    activeRoute,
  } = useLocationStore();

  // Map Navigation & Interaction State
  const [mapType, setMapType] = useState<'dark' | 'satellite' | 'street' | 'radar'>('dark');
  const [zoom, setZoom] = useState(initialZoom);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showInfo, setShowInfo] = useState(true);

  // Viewport Coordinates - canonical KEC default
  const [viewCenter, setViewCenter] = useState({ lat: DEFAULT_LOCATION.lat, lng: DEFAULT_LOCATION.lng });

  const isDraggingRef = useRef(false);
  const dragStartRef = useRef<{ x: number; y: number; centerLat: number; centerLng: number }>({
    x: 0,
    y: 0,
    centerLat: DEFAULT_LOCATION.lat,
    centerLng: DEFAULT_LOCATION.lng,
  });

  const motionTrailRef = useRef<Array<{ lat: number; lng: number }>>([]);
  const tileCacheRef = useRef<Map<string, HTMLImageElement>>(new Map());

  // GPS Telemetry Validation
  const isValidGps = validateCoordinates(gps?.latitude, gps?.longitude);
  const hasFix = Boolean(gps?.hasFix && isValidGps);

  // Active Vehicle Coordinates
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
    }
  }, [gps, hasFix]);
  const isStale = !hasFix || Date.now() - lastTelemetryTimestamp > 5000;

  // Stable callback ref
  const onPositionChangeRef = useRef(onPositionChange);
  useEffect(() => {
    onPositionChangeRef.current = onPositionChange;
  }, [onPositionChange]);

  // Keep auto-follow updated
  useEffect(() => {
    if (isTrackingBot && hasFix) {
      setViewCenter({ lat: currentLat, lng: currentLng });
    }
  }, [currentLat, currentLng, isTrackingBot, hasFix]);

  // Record Motion Breadcrumbs
  useEffect(() => {
    const pos = { lat: currentLat, lng: currentLng };
    const trail = motionTrailRef.current;
    if (
      trail.length === 0 ||
      Math.abs(trail[trail.length - 1].lat - currentLat) > 0.000002 ||
      Math.abs(trail[trail.length - 1].lng - currentLng) > 0.000002
    ) {
      motionTrailRef.current = [...trail, pos].slice(-150);
    }
    if (onPositionChangeRef.current) {
      onPositionChangeRef.current(currentLat, currentLng, currentHeading);
    }
  }, [currentLat, currentLng, currentHeading]);

  // Geofence Evaluation
  const evaluatedZones = ACTIVE_GEOFENCE_ZONES.map((zone) => {
    const dist = calculateHaversineDistance(currentLat, currentLng, zone.center.lat, zone.center.lng);
    return {
      ...zone,
      currentDistanceM: dist,
      isInside: dist <= zone.radiusM,
    };
  });
  const activeViolation = evaluatedZones.find((z) => z.isInside);
  const isRestricted = Boolean(activeViolation || geofence?.insideRestrictedZone);

  // Get Tile URL based on current map theme
  const getTileUrl = useCallback((x: number, y: number, z: number, type: string) => {
    const maxTile = Math.pow(2, z);
    const wrapX = ((x % maxTile) + maxTile) % maxTile;
    const subdomains = ['a', 'b', 'c', 'd'];
    const s = subdomains[Math.abs(wrapX + y) % subdomains.length];

    if (type === 'satellite') {
      return `https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/${z}/${y}/${wrapX}`;
    }
    if (type === 'street') {
      return `https://${s}.tile.openstreetmap.org/${z}/${wrapX}/${y}.png`;
    }
    // Default: CartoDB Dark Matter
    return `https://${s}.basemaps.cartocdn.com/rastertiles/dark_all/${z}/${wrapX}/${y}.png`;
  }, []);

  // ─── Interactive Canvas Render Loop ───────────────────────────────────────
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId: number;

    const render = () => {
      const w = canvas.width;
      const h = canvas.height;
      if (w === 0 || h === 0) return;

      // 1. Clear Viewport
      ctx.fillStyle = '#070b14';
      ctx.fillRect(0, 0, w, h);

      const centerTile = latLngToTileXY(viewCenter.lat, viewCenter.lng, zoom);
      const tileSize = 256;
      const centerPixelX = centerTile.x * tileSize;
      const centerPixelY = centerTile.y * tileSize;

      const viewportLeftPixel = centerPixelX - w / 2;
      const viewportTopPixel = centerPixelY - h / 2;

      // 2. Render Map Tiles (if not pure radar)
      if (mapType !== 'radar') {
        const startTileX = Math.floor(viewportLeftPixel / tileSize);
        const endTileX = Math.floor((viewportLeftPixel + w) / tileSize);
        const startTileY = Math.floor(viewportTopPixel / tileSize);
        const endTileY = Math.floor((viewportTopPixel + h) / tileSize);

        for (let tx = startTileX; tx <= endTileX; tx++) {
          for (let ty = startTileY; ty <= endTileY; ty++) {
            const tileKey = `${mapType}_${zoom}_${tx}_${ty}`;
            let img = tileCacheRef.current.get(tileKey);

            if (!img) {
              img = new Image();
              img.crossOrigin = 'anonymous';
              img.src = getTileUrl(tx, ty, zoom, mapType);
              tileCacheRef.current.set(tileKey, img);
            }

            const dx = tx * tileSize - viewportLeftPixel;
            const dy = ty * tileSize - viewportTopPixel;

            if (img.complete && img.naturalWidth !== 0) {
              ctx.drawImage(img, dx, dy, tileSize, tileSize);
            } else {
              ctx.fillStyle = '#090e1a';
              ctx.fillRect(dx, dy, tileSize, tileSize);
              ctx.strokeStyle = 'rgba(56, 189, 248, 0.05)';
              ctx.strokeRect(dx, dy, tileSize, tileSize);
            }
          }
        }
      }

      // Convert any lat/lng to screen pixels
      const worldToScreen = (lat: number, lng: number) => {
        const t = latLngToTileXY(lat, lng, zoom);
        const px = t.x * tileSize - viewportLeftPixel;
        const py = t.y * tileSize - viewportTopPixel;
        return { x: px, y: py };
      };

      // 3. Render Tactical Grid & Radar Rings (if Radar Mode)
      if (mapType === 'radar') {
        const cx = w / 2;
        const cy = h / 2;

        ctx.strokeStyle = 'rgba(56, 189, 248, 0.1)';
        ctx.lineWidth = 1;
        for (let x = 0; x < w; x += 40) {
          ctx.beginPath();
          ctx.moveTo(x, 0);
          ctx.lineTo(x, h);
          ctx.stroke();
        }
        for (let y = 0; y < h; y += 40) {
          ctx.beginPath();
          ctx.moveTo(0, y);
          ctx.lineTo(w, y);
          ctx.stroke();
        }

        [70, 140, 210, 280].forEach((r, idx) => {
          ctx.beginPath();
          ctx.arc(cx, cy, r, 0, 2 * Math.PI);
          ctx.strokeStyle = idx === 1 ? 'rgba(56, 189, 248, 0.35)' : 'rgba(56, 189, 248, 0.18)';
          ctx.setLineDash(idx % 2 === 0 ? [5, 5] : []);
          ctx.stroke();
          ctx.setLineDash([]);
        });
      }

      // Ground resolution (meters per pixel) for geofence circle radius
      const metersPerPixel = (156543.03392 * Math.cos((viewCenter.lat * Math.PI) / 180)) / Math.pow(2, zoom);

      // 4. Render Active Geofence Zones around KEC
      ACTIVE_GEOFENCE_ZONES.forEach((zone) => {
        const screenPos = worldToScreen(zone.center.lat, zone.center.lng);
        const radiusPx = zone.radiusM / metersPerPixel;

        ctx.beginPath();
        ctx.arc(screenPos.x, screenPos.y, radiusPx, 0, 2 * Math.PI);
        ctx.fillStyle =
          zone.type === 'restricted_stop'
            ? 'rgba(239, 68, 68, 0.16)'
            : zone.type === 'speed_clamp'
            ? 'rgba(251, 191, 36, 0.16)'
            : 'rgba(168, 85, 247, 0.16)';
        ctx.fill();

        ctx.strokeStyle = zone.color;
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 4]);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.font = 'bold 10px monospace';
        ctx.fillStyle = zone.color;
        ctx.textAlign = 'center';
        ctx.fillText(`${zone.name.toUpperCase()} (${zone.radiusM}m)`, screenPos.x, screenPos.y - radiusPx - 6);
      });

      // 5. Render Active Route Polyline (if calculated)
      if (activeRoute && activeRoute.geometry.length > 1) {
        ctx.beginPath();
        ctx.strokeStyle = '#10b981';
        ctx.lineWidth = 4;
        ctx.setLineDash([6, 6]);

        activeRoute.geometry.forEach((pt, i) => {
          const sp = worldToScreen(pt[0], pt[1]);
          if (i === 0) ctx.moveTo(sp.x, sp.y);
          else ctx.lineTo(sp.x, sp.y);
        });
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // 6. Render Breadcrumb Motion Trail
      const trail = motionTrailRef.current;
      if (trail.length > 1) {
        ctx.beginPath();
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.85)';
        ctx.lineWidth = 3;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';

        trail.forEach((pt, i) => {
          const sp = worldToScreen(pt.lat, pt.lng);
          if (i === 0) ctx.moveTo(sp.x, sp.y);
          else ctx.lineTo(sp.x, sp.y);
        });
        ctx.stroke();
      }

      // 7. Render User / Device Location Marker (if available)
      if (deviceLocation && validateCoordinates(deviceLocation.lat, deviceLocation.lng)) {
        const devScreen = worldToScreen(deviceLocation.lat, deviceLocation.lng);
        ctx.beginPath();
        ctx.arc(devScreen.x, devScreen.y, 8, 0, 2 * Math.PI);
        ctx.fillStyle = '#6366f1';
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.font = 'bold 9px monospace';
        ctx.fillStyle = '#a5b4fc';
        ctx.textAlign = 'center';
        ctx.fillText('MY DEVICE', devScreen.x, devScreen.y + 18);
      }

      // 8. Render Vehicle Robot Marker
      const roverScreen = worldToScreen(currentLat, currentLng);
      const isVisible =
        roverScreen.x >= -50 && roverScreen.x <= w + 50 && roverScreen.y >= -50 && roverScreen.y <= h + 50;

      if (isVisible) {
        // Accuracy radius circle
        const accuracyPx = Math.max((currentHdop * 4) / metersPerPixel, 12);
        ctx.beginPath();
        ctx.arc(roverScreen.x, roverScreen.y, accuracyPx, 0, 2 * Math.PI);
        ctx.fillStyle = isRestricted ? 'rgba(251, 191, 36, 0.15)' : 'rgba(56, 189, 248, 0.15)';
        ctx.fill();
        ctx.strokeStyle = isRestricted ? 'rgba(251, 191, 36, 0.5)' : 'rgba(56, 189, 248, 0.5)';
        ctx.lineWidth = 1;
        ctx.stroke();

        // Pulsing radar glow
        const pulse = 16 + (Math.sin(Date.now() / 200) + 1) * 3;
        ctx.beginPath();
        ctx.arc(roverScreen.x, roverScreen.y, pulse, 0, 2 * Math.PI);
        ctx.fillStyle = isRestricted ? 'rgba(251, 191, 36, 0.25)' : 'rgba(56, 189, 248, 0.25)';
        ctx.fill();

        // Directional Vehicle Arrow
        ctx.save();
        ctx.translate(roverScreen.x, roverScreen.y);
        ctx.rotate((currentHeading * Math.PI) / 180);

        ctx.beginPath();
        ctx.moveTo(0, -15);
        ctx.lineTo(10, 10);
        ctx.lineTo(0, 5);
        ctx.lineTo(-10, 10);
        ctx.closePath();

        ctx.fillStyle = isRestricted ? '#fbbf24' : '#38bdf8';
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.restore();

        // Vehicle ID Label Chip
        ctx.font = 'bold 10px monospace';
        ctx.fillStyle = '#f8fafc';
        ctx.textAlign = 'center';
        ctx.fillText(vehicleId, roverScreen.x, roverScreen.y + 26);
      }

      animId = requestAnimationFrame(render);
    };

    render();
    return () => cancelAnimationFrame(animId);
  }, [
    mapType,
    zoom,
    viewCenter,
    currentLat,
    currentLng,
    currentHeading,
    currentHdop,
    isRestricted,
    getTileUrl,
    vehicleId,
    deviceLocation,
    activeRoute,
  ]);

  // Sync canvas size with container
  useEffect(() => {
    const handleResize = () => {
      if (containerRef.current && canvasRef.current) {
        canvasRef.current.width = containerRef.current.clientWidth;
        canvasRef.current.height = containerRef.current.clientHeight;
      }
    };
    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [height, isFullscreen]);

  // ─── Mouse & Touch Dragging Handlers ─────────────────────────────────────
  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    isDraggingRef.current = true;
    setTrackingBot(false);
    dragStartRef.current = {
      x: e.clientX,
      y: e.clientY,
      centerLat: viewCenter.lat,
      centerLng: viewCenter.lng,
    };
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isDraggingRef.current) return;
    const dx = e.clientX - dragStartRef.current.x;
    const dy = e.clientY - dragStartRef.current.y;

    const startTile = latLngToTileXY(dragStartRef.current.centerLat, dragStartRef.current.centerLng, zoom);
    const newTileX = startTile.x - dx / 256;
    const newTileY = startTile.y - dy / 256;

    const newCenter = tileXYToLatLng(newTileX, newTileY, zoom);
    setViewCenter(newCenter);
  };

  const handleMouseUp = () => {
    isDraggingRef.current = false;
  };

  const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    if (e.deltaY < 0) {
      setZoom((z) => Math.min(z + 1, 19));
    } else {
      setZoom((z) => Math.max(z - 1, 13));
    }
  };

  const handleRecenterBot = () => {
    setViewCenter({ lat: currentLat, lng: currentLng });
    setTrackingBot(true);
    setZoom(17);
  };

  const handleRecenterDevice = () => {
    if (deviceLocation) {
      setViewCenter({ lat: deviceLocation.lat, lng: deviceLocation.lng });
      setTrackingBot(false);
      setZoom(17);
    } else {
      startDeviceTracking();
    }
  };

  const handleRecenterKEC = () => {
    setViewCenter({ lat: DEFAULT_LOCATION.lat, lng: DEFAULT_LOCATION.lng });
    setTrackingBot(false);
    setZoom(17);
  };

  return (
    <div
      ref={containerRef}
      className={`relative flex flex-col w-full rounded-3xl overflow-hidden border border-slate-700/80 bg-[#070b14] shadow-2xl transition-all duration-300 select-none ${
        isFullscreen ? 'fixed inset-4 z-[500]' : ''
      }`}
      style={{ height: isFullscreen ? 'calc(100vh - 2rem)' : height }}
    >
      {/* ─── Top Control Toolbar ─── */}
      <div className="absolute top-3.5 inset-x-3.5 z-20 flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-2xl bg-[#0c1222]/95 border border-slate-700 text-xs shadow-xl backdrop-blur-md pointer-events-auto">
        {/* Left: Telematics Chip */}
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-xl bg-sky-500/20 text-sky-400">
            <Compass className="w-4 h-4 animate-spin-slow" />
          </div>
          <div>
            <div className="font-mono font-bold text-slate-200 flex items-center gap-1.5">
              <span>{vehicleId} TACTICAL RADAR</span>
              {hasFix && !isStale ? (
                <span className="text-[9px] font-bold px-1.5 py-0.2 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/40">
                  LIVE GPS
                </span>
              ) : (
                <span className="text-[9px] font-bold px-1.5 py-0.2 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/40">
                  {isStale ? 'STALE (KEC DEFAULT)' : 'KEC DEFAULT'}
                </span>
              )}
            </div>
            <div className="text-[10px] font-mono text-slate-400">
              {formatCoordinates(currentLat, currentLng)} • KEC EEE/EIE Campus
            </div>
          </div>
        </div>

        {/* Right: Controls & Toggles */}
        <div className="flex items-center gap-1.5">
          {/* Follow Bot Toggle */}
          <button
            onClick={toggleTrackingBot}
            className={`flex items-center gap-1 px-2.5 py-1.5 rounded-xl font-mono text-xs font-semibold border transition-all ${
              isTrackingBot
                ? 'bg-sky-500 text-slate-950 border-sky-400 shadow-md font-bold'
                : 'bg-slate-900 text-slate-300 border-slate-700 hover:text-white'
            }`}
          >
            <Bot className="w-3.5 h-3.5" />
            <span>Follow Bot: {isTrackingBot ? 'ON' : 'OFF'}</span>
          </button>

          {/* Recenter Options */}
          <button
            onClick={handleRecenterBot}
            className="p-1.5 rounded-xl bg-slate-900 border border-slate-700 text-sky-400 hover:bg-slate-800"
            title="Recenter on Bot GPS"
          >
            <Crosshair className="w-4 h-4" />
          </button>

          <button
            onClick={handleRecenterDevice}
            className="p-1.5 rounded-xl bg-slate-900 border border-slate-700 text-indigo-400 hover:bg-slate-800"
            title="Recenter on My Device"
          >
            <Smartphone className="w-4 h-4" />
          </button>

          <button
            onClick={handleRecenterKEC}
            className="px-2 py-1 rounded-xl bg-slate-900 border border-slate-700 text-amber-400 font-mono text-xs font-bold hover:bg-slate-800"
            title="Reset to KEC Department Default"
          >
            KEC
          </button>

          {/* Map Layer Switcher */}
          <div className="flex items-center gap-1 p-0.5 rounded-xl bg-slate-900 border border-slate-800">
            {(['dark', 'satellite', 'street', 'radar'] as const).map((t) => (
              <button
                key={t}
                onClick={() => setMapType(t)}
                className={`px-2 py-1 rounded-lg text-[10px] font-mono capitalize transition-colors ${
                  mapType === t ? 'bg-sky-500 text-slate-950 font-bold' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {t}
              </button>
            ))}
          </div>

          <button
            onClick={() => setIsFullscreen(!isFullscreen)}
            className="p-1.5 rounded-xl bg-slate-900 border border-slate-700 text-slate-300 hover:bg-slate-800"
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* ─── Canvas Render Engine ─── */}
      <canvas
        ref={canvasRef}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onWheel={handleWheel}
        className="flex-1 w-full h-full cursor-grab active:cursor-grabbing bg-[#070b14]"
      />

      {/* ─── Bottom HUD (Speed, Sats, Status) ─── */}
      <div className="absolute bottom-3 inset-x-3 z-20 flex items-center justify-between pointer-events-none">
        <div className="flex items-center gap-2 pointer-events-auto">
          <div className="px-3 py-1.5 rounded-xl bg-[#0c1222]/90 border border-slate-800 font-mono text-[11px] text-slate-300 shadow-xl backdrop-blur-md flex items-center gap-2">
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

          <div className="px-3 py-1.5 rounded-xl bg-[#0c1222]/90 border border-slate-800 font-mono text-[11px] shadow-xl backdrop-blur-md">
            {isRestricted ? (
              <span className="text-amber-400 font-bold flex items-center gap-1">
                <Shield className="w-3 h-3" /> RESTRICTED ZONE
              </span>
            ) : (
              <span className="text-emerald-400 font-bold flex items-center gap-1">
                <MapPin className="w-3 h-3" /> CLEAR ZONE
              </span>
            )}
          </div>
        </div>

        {/* Zoom Controls */}
        <div className="flex items-center gap-1 p-1 rounded-xl bg-[#0c1222]/90 border border-slate-800 pointer-events-auto shadow-xl">
          <button
            onClick={() => setZoom((z) => Math.min(z + 1, 19))}
            className="p-1 rounded-lg hover:bg-slate-800 text-slate-300"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => setZoom((z) => Math.max(z - 1, 13))}
            className="p-1 rounded-lg hover:bg-slate-800 text-slate-300"
          >
            <Minus className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}

export default GoogleLiveMap;
