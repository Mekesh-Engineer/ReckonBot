import { NextRequest, NextResponse } from 'next/server';

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const start = searchParams.get('start'); // "lng,lat"
  const end = searchParams.get('end');     // "lng,lat"
  const profile = searchParams.get('profile') || 'driving';

  if (!start || !end) {
    return NextResponse.json(
      { error: 'Start and end coordinates are required in "lng,lat" format.' },
      { status: 400 }
    );
  }

  // Validate format (float,float)
  const coordRegex = /^-?\d+(\.\d+)?,-?\d+(\.\d+)?$/;
  if (!coordRegex.test(start) || !coordRegex.test(end)) {
    return NextResponse.json(
      { error: 'Coordinates must be valid numbers in "lng,lat" format.' },
      { status: 400 }
    );
  }

  const osrmUrl = `https://router.project-osrm.org/route/v1/${profile}/${start};${end}?overview=full&geometries=geojson&steps=true`;

  try {
    const res = await fetch(osrmUrl, {
      headers: {
        'User-Agent': 'ReckonBot-MissionControl/1.0 (Autonomous Rover Routing)',
      },
      signal: AbortSignal.timeout(4000),
    });

    if (res.ok) {
      const data = await res.json();
      return NextResponse.json(data, {
        headers: {
          'Cache-Control': 'public, max-age=60, s-maxage=300',
        },
      });
    }

    return NextResponse.json(
      { error: 'OSRM routing server returned an error', status: res.status },
      { status: res.status }
    );
  } catch (error) {
    return NextResponse.json(
      {
        error: 'OSRM routing service unavailable or timed out',
        fallback: true,
      },
      { status: 503 }
    );
  }
}
