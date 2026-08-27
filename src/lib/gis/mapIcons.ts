/**
 * Custom Leaflet Map Icons & SVG Markers
 * Provides directional rover markers with pulse aura, depot pins, waypoints, and hazard icons.
 */

import L from 'leaflet';

/**
 * Creates an interactive SVG rover marker that supports heading rotation and pulsing aura.
 */
export function createRoverIcon(headingDeg: number, vehicleId = 'BOT_01', isRestricted = false): L.DivIcon {
  const accentColor = isRestricted ? '#fbbf24' : '#38bdf8';
  const pulseColor = isRestricted ? 'rgba(251, 191, 36, 0.35)' : 'rgba(56, 189, 248, 0.35)';

  const html = `
    <div class="relative flex flex-col items-center justify-center -translate-x-1/2 -translate-y-1/2 select-none group" style="width: 48px; height: 48px;">
      <!-- Glowing Pulse Radar Aura -->
      <div class="absolute inset-0 rounded-full animate-ping pointer-events-none" style="background-color: ${pulseColor}; opacity: 0.6;"></div>
      
      <!-- Directional Chevron Container (Rotates with Heading) -->
      <div class="relative flex items-center justify-center w-8 h-8 rounded-full border-2 border-white shadow-[0_0_15px_${accentColor}] transition-transform duration-150" style="background-color: ${accentColor}; transform: rotate(${headingDeg}deg);">
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" class="w-5 h-5 text-slate-950">
          <path d="M12 2L4.5 20.29l.71.71L12 18l6.79 3 .71-.71z"/>
        </svg>
      </div>

      <!-- Rover ID Badge -->
      <div class="absolute -bottom-2.5 px-1.5 py-0.5 rounded-full bg-slate-950/95 border border-sky-500/60 text-[9px] font-mono font-bold text-sky-200 tracking-wider shadow-md whitespace-nowrap">
        ${vehicleId}
      </div>
    </div>
  `;

  return L.divIcon({
    html,
    className: 'custom-rover-marker',
    iconSize: [48, 48],
    iconAnchor: [24, 24],
  });
}

/**
 * Creates a designated waypoint marker for routing.
 */
export function createWaypointIcon(index: number, label?: string): L.DivIcon {
  const html = `
    <div class="relative flex items-center justify-center -translate-x-1/2 -translate-y-1/2 select-none" style="width: 32px; height: 32px;">
      <div class="w-7 h-7 rounded-full bg-emerald-500 border-2 border-white shadow-lg flex items-center justify-center text-slate-950 font-bold font-mono text-xs">
        ${index}
      </div>
      ${label ? `<span class="absolute -bottom-4 px-1.5 py-0.2 rounded bg-slate-900 border border-slate-700 text-[8px] font-mono text-emerald-300 whitespace-nowrap">${label}</span>` : ''}
    </div>
  `;

  return L.divIcon({
    html,
    className: 'custom-waypoint-marker',
    iconSize: [32, 32],
    iconAnchor: [16, 16],
  });
}

/**
 * Creates a depot / docking yard marker.
 */
export function createDepotIcon(name: string): L.DivIcon {
  const html = `
    <div class="relative flex flex-col items-center justify-center -translate-x-1/2 -translate-y-1/2 select-none" style="width: 36px; height: 36px;">
      <div class="w-8 h-8 rounded-xl bg-purple-600/90 border-2 border-purple-300 shadow-[0_0_12px_rgba(168,85,247,0.5)] flex items-center justify-center text-white">
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="w-4 h-4">
          <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path>
          <polyline points="9 22 9 12 15 12 15 22"></polyline>
        </svg>
      </div>
      <span class="mt-1 px-1.5 py-0.5 rounded bg-slate-950/90 border border-purple-500/50 text-[8px] font-mono font-bold text-purple-200 whitespace-nowrap">
        ${name}
      </span>
    </div>
  `;

  return L.divIcon({
    html,
    className: 'custom-depot-marker',
    iconSize: [36, 36],
    iconAnchor: [18, 18],
  });
}

/**
 * Creates a distinct user browser / device location marker.
 */
export function createDeviceIcon(): L.DivIcon {
  const html = `
    <div class="relative flex flex-col items-center justify-center -translate-x-1/2 -translate-y-1/2 select-none" style="width: 36px; height: 36px;">
      <div class="absolute inset-0 rounded-full animate-ping pointer-events-none bg-indigo-500/30"></div>
      <div class="w-6 h-6 rounded-full bg-indigo-500 border-2 border-white shadow-[0_0_12px_rgba(99,102,241,0.8)] flex items-center justify-center text-white">
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" class="w-3.5 h-3.5">
          <circle cx="12" cy="12" r="8"/>
        </svg>
      </div>
      <span class="absolute -bottom-3 px-1.5 py-0.2 rounded bg-slate-950/90 border border-indigo-500/50 text-[8px] font-mono font-bold text-indigo-300 whitespace-nowrap">
        MY DEVICE
      </span>
    </div>
  `;

  return L.divIcon({
    html,
    className: 'custom-device-marker',
    iconSize: [36, 36],
    iconAnchor: [18, 18],
  });
}

/**
 * Creates a route destination / finish pin marker.
 */
export function createDestinationIcon(label = 'DESTINATION'): L.DivIcon {
  const html = `
    <div class="relative flex flex-col items-center justify-center -translate-x-1/2 -translate-y-1/2 select-none" style="width: 40px; height: 40px;">
      <div class="absolute inset-0 rounded-full animate-ping pointer-events-none bg-emerald-500/30"></div>
      <div class="w-7 h-7 rounded-full bg-emerald-500 border-2 border-white shadow-[0_0_15px_rgba(16,185,129,0.8)] flex items-center justify-center text-slate-950 font-bold">
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" class="w-4 h-4 text-slate-950">
          <path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/>
          <line x1="4" y1="22" x2="4" y2="15"/>
        </svg>
      </div>
      <span class="absolute -bottom-3.5 px-1.5 py-0.2 rounded bg-slate-950/90 border border-emerald-500/50 text-[8px] font-mono font-bold text-emerald-300 whitespace-nowrap">
        ${label}
      </span>
    </div>
  `;

  return L.divIcon({
    html,
    className: 'custom-destination-marker',
    iconSize: [40, 40],
    iconAnchor: [20, 20],
  });
}
