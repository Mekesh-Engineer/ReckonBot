'use client';

import dynamic from 'next/dynamic';
import React from 'react';
import type { TacticalMapProps } from './TacticalMap';

const TacticalMapDynamic = dynamic(
  () => import('./TacticalMap').then((mod) => mod.TacticalMap),
  {
    ssr: false,
    loading: () => (
      <div className="w-full h-full min-h-[440px] rounded-3xl bg-[#070b14] border border-slate-800 flex flex-col items-center justify-center font-mono text-xs text-slate-400 gap-3">
        <div className="w-8 h-8 border-2 border-sky-400 border-t-transparent rounded-full animate-spin" />
        <span className="animate-pulse tracking-wider">INITIALIZING OPEN-SOURCE GIS ENGINE...</span>
      </div>
    ),
  }
);

export function TacticalMapWrapper(props: TacticalMapProps) {
  return <TacticalMapDynamic {...props} />;
}

export default TacticalMapWrapper;
