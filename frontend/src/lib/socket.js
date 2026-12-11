'use client';
import { io } from 'socket.io-client';

// Backend origin without the /api suffix.
const SOCKET_URL = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api').replace(/\/api\/?$/, '');

let socket = null;
let tokenUsed = null;

// Use the same key your api.js reads the token from. If yours is different, change it here.
const getToken = () => (typeof window !== 'undefined' ? localStorage.getItem('bt_token') : null);

export function getSocket() {
    const token = getToken();
    if (!token) return null;

    // A different logged-in user gets a new connection.
    if (socket && tokenUsed !== token) {
        socket.disconnect();
        socket = null;
    }

    if (!socket) {
        tokenUsed = token;
        socket = io(SOCKET_URL, {
            auth: { token },
            transports: ['websocket', 'polling'],
            reconnection: true,
            reconnectionDelay: 1000,
            reconnectionDelayMax: 5000,
        });
    }
    return socket;
}

// Call this on logout.
export function dropSocket() {
    socket?.disconnect();
    socket = null;
    tokenUsed = null;
}