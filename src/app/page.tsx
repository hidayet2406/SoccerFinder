import React from 'react';
import { getInitialLandingData } from '@/lib/data';
import { LandingPageClient } from '@/components/LandingPageClient';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const { matches, pitches, metrics, usingSupabase } = await getInitialLandingData();

  return (
    <LandingPageClient
      initialMatches={matches}
      initialPitches={pitches}
      initialMetrics={metrics}
      usingSupabase={usingSupabase}
    />
  );
}
