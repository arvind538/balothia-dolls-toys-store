'use client';
import { useEffect, useRef, useState } from 'react';
import { api } from '@/lib/api';
import { getSocket } from '@/lib/socket';

const ACTIVE = ['assigned', 'accepted', 'picked_up', 'out_for_delivery'];
const FALLBACK_MS = 15000;

// Live rider position for one order.
// Socket first. If the socket is down, a slower HTTP snapshot keeps the map correct.
export function useLiveRider(orderId, { admin = false, enabled = true } = {}) {
    const [rider, setRider] = useState(null); // { lat, lng, vehicle, at }
    const [connected, setConnected] = useState(false);
    const [active, setActive] = useState(false);
    const orderRef = useRef(orderId);

    useEffect(() => {
        if (!orderId || !enabled) return undefined;
        orderRef.current = orderId;

        const s = getSocket();
        if (!s) return undefined;

        const onPosition = (p) => {
            if (p.orderId !== orderRef.current) return;
            setRider({ lat: p.lat, lng: p.lng, vehicle: p.vehicle, at: p.at });
        };

        const onConnect = () => {
            setConnected(true);
            s.emit('order:subscribe', orderId, (ack) => {
                if (!ack?.ok) return;
                setActive(ack.active);
                if (ack.rider) {
                    setRider({
                        lat: ack.rider.lat,
                        lng: ack.rider.lng,
                        vehicle: ack.rider.vehicle,
                        at: new Date(ack.rider.at).getTime(),
                    });
                }
            });
        };

        const onDisconnect = () => setConnected(false);

        s.on('rider:position', onPosition);
        s.on('connect', onConnect);
        s.on('disconnect', onDisconnect);
        if (s.connected) onConnect();

        return () => {
            s.emit('order:unsubscribe', orderId);
            s.off('rider:position', onPosition);
            s.off('connect', onConnect);
            s.off('disconnect', onDisconnect);
        };
    }, [orderId, enabled]);

    // Safety net: only runs while the socket is not connected.
    useEffect(() => {
        if (!orderId || !enabled || connected) return undefined;

        const base = admin ? '/admin/orders' : '/orders';
        const load = () =>
            api(`${base}/${orderId}/track`)
                .then((t) => {
                    setActive(ACTIVE.includes(t.deliveryStatus));
                    const loc = t.deliveryBoy?.location;
                    if (loc?.lat) {
                        setRider({
                            lat: loc.lat,
                            lng: loc.lng,
                            vehicle: t.deliveryBoy.vehicleType,
                            at: new Date(loc.updatedAt).getTime(),
                        });
                    }
                })
                .catch(() => { });

        load();
        const t = setInterval(load, FALLBACK_MS);
        return () => clearInterval(t);
    }, [orderId, admin, enabled, connected]);

    return { rider, connected, active };
}