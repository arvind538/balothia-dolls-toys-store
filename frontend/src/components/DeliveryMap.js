'use client';
import { useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Polyline, useMap } from 'react-leaflet';
import L from 'leaflet';

// Fixes Leaflet's default marker icons, which don't load correctly under Next.js bundling.
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
    iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
    iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
    shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

const courierIcon = L.divIcon({
    className: '',
    html: '<div style="background:#2563eb;width:16px;height:16px;border-radius:50%;border:3px solid white;box-shadow:0 0 0 2px #2563eb"></div>',
    iconSize: [16, 16],
});

function FitBounds({ points }) {
    const map = useMap();
    useEffect(() => {
        if (points.length > 1) map.fitBounds(points, { padding: [40, 40] });
        else if (points.length === 1) map.setView(points[0], 13);
    }, [JSON.stringify(points), map]);
    return null;
}

export default function DeliveryMap({ origin, destination, courier }) {
    const points = [origin, destination, courier].filter(Boolean).map((p) => [p.lat, p.lng]);
    if (points.length === 0) {
        return <div className="grid h-full place-items-center text-sm text-slate-400">Location not available yet</div>;
    }

    return (
        <MapContainer center={points[0]} zoom={12} scrollWheelZoom={false} style={{ height: '100%', width: '100%' }}>
            <TileLayer attribution="&copy; OpenStreetMap contributors" url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
            <FitBounds points={points} />
            {origin && <Marker position={[origin.lat, origin.lng]} />}
            {destination && <Marker position={[destination.lat, destination.lng]} />}
            {courier && <Marker position={[courier.lat, courier.lng]} icon={courierIcon} />}
            {origin && destination && (
                <Polyline positions={[[origin.lat, origin.lng], [destination.lat, destination.lng]]} pathOptions={{ color: '#94a3b8', dashArray: '6 8' }} />
            )}
        </MapContainer>
    );
}