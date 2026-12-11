'use client';
import { useEffect, useState } from 'react';

// Google Map Tiles API: a session is created once, then tiles are requested with that session.
// The browser key must be restricted to Map Tiles API and to your HTTP referrers.
const KEY = process.env.NEXT_PUBLIC_GOOGLE_MAPS_KEY || '';
const SESSION_URL = `https://tile.googleapis.com/v1/createSession?key=${KEY}`;
const TILE_URL = 'https://tile.googleapis.com/v1/2dtiles/{z}/{x}/{y}';
const REFRESH_MS = 6 * 60 * 60 * 1000; // sessions are refreshed every 6 hours

const SESSION_BODY = {
    roadmap: { mapType: 'roadmap', language: 'en-IN', region: 'IN' },
    // Satellite with road and label overlay, similar to the Google Maps hybrid view.
    satellite: { mapType: 'satellite', language: 'en-IN', region: 'IN', layerTypes: ['layerRoadmap'] },
};

const cache = {};

function createSession(kind) {
    return fetch(SESSION_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(SESSION_BODY[kind]),
    }).then(async (res) => {
        if (!res.ok) {
            const text = await res.text().catch(() => '');
            throw new Error(`Google map session failed (${res.status}) ${text.slice(0, 120)}`);
        }
        const data = await res.json();
        return data.session;
    });
}

// Returns a Leaflet tile URL template for the given map type.
export function getGoogleTileUrl(kind = 'roadmap') {
    if (!KEY) return Promise.reject(new Error('NEXT_PUBLIC_GOOGLE_MAPS_KEY is missing'));

    const hit = cache[kind];
    if (hit && Date.now() - hit.at < REFRESH_MS) return hit.promise;

    const promise = createSession(kind).then((session) => `${TILE_URL}?session=${session}&key=${KEY}`);
    cache[kind] = { at: Date.now(), promise };
    promise.catch(() => {
        delete cache[kind];
    });
    return promise;
}

export function useGoogleTileUrl(kind = 'roadmap') {
    const [state, setState] = useState({ kind, url: null, error: null });

    useEffect(() => {
        let alive = true;
        getGoogleTileUrl(kind)
            .then((url) => alive && setState({ kind, url, error: null }))
            .catch((e) => alive && setState({ kind, url: null, error: e.message }));
        return () => {
            alive = false;
        };
    }, [kind]);

    return state;
}