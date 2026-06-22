'use client';

import * as React from 'react';
import dynamic from 'next/dynamic';
import { useTranslations } from 'next-intl';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

const MapContainer = dynamic(
  () => import('react-leaflet').then((mod) => mod.MapContainer),
  { ssr: false }
);

const TileLayer = dynamic(
  () => import('react-leaflet').then((mod) => mod.TileLayer),
  { ssr: false }
);

export default function MapPage() {
  const t = useTranslations('nav');
  const [isClient, setIsClient] = React.useState(false);

  React.useEffect(() => {
    setIsClient(true);
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">{t('map')}</h1>
      </div>

      <Card className="overflow-hidden">
        <CardContent className="p-0">
          {isClient ? (
            <div className="h-[calc(100vh-12rem)]">
              <MapContainer
                center={[41.2995, 69.2401]}
                zoom={7}
                className="h-full w-full"
              >
                <TileLayer
                  attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                  url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                />
              </MapContainer>
            </div>
          ) : (
            <div className="flex h-[calc(100vh-12rem)] items-center justify-center">
              <p className="text-sm text-muted-foreground">Loading map...</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
