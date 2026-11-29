'use client';
import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import toast from 'react-hot-toast';
import { api } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import { deliveryEstimate } from '@/lib/location';
import LocationModal from '@/components/LocationModal';

const Ctx = createContext(null);
export const useDeliveryLocation = () => useContext(Ctx);

const storeKey = (uid) => `bt_loc_${uid || 'guest'}`;
const AUTH_PAGES = ['/login', '/register', '/forgot-password'];

// Turns a saved address into the "selected delivery location".
const fromAddress = (a) => ({
    source: 'address',
    addressId: a._id,
    name: a.name,
    phone: a.phone,
    line1: a.line1,
    area: a.area,
    landmark: a.landmark,
    type: a.type,
    pincode: a.pincode,
    city: a.city,
    state: a.state,
});

export function LocationProvider({ children }) {
    const { user, loading } = useAuth();
    const path = usePathname();
    const uid = user?._id || null;

    const [selected, setSelectedState] = useState(null); // the delivery location shown in the header
    const [addresses, setAddresses] = useState([]); // saved addresses of the signed-in customer
    const [loaded, setLoaded] = useState(false);
    const [open, setOpen] = useState(false);
    const [view, setView] = useState('choose'); // 'choose' | 'form'
    const [editing, setEditing] = useState(null);

    const selectedRef = useRef(null); // always holds the latest location, so a delayed action never sees an old value
    const pendingRef = useRef(null); // an action (for example "add to cart") waiting for the customer to choose a location

    const setSelected = useCallback((loc) => {
        selectedRef.current = loc;
        setSelectedState(loc);
    }, []);

    const persist = useCallback(
        (loc) => {
            try {
                if (loc) localStorage.setItem(storeKey(uid), JSON.stringify(loc));
                else localStorage.removeItem(storeKey(uid));
            } catch { }
        },
        [uid]
    );

    // Load the remembered location and the saved addresses whenever the signed-in user changes.
    useEffect(() => {
        if (loading) return;
        let alive = true;
        setLoaded(false);

        let stored = null;
        try { stored = JSON.parse(localStorage.getItem(storeKey(uid)) || 'null'); } catch { }
        setSelected(stored);

        if (!uid) {
            setAddresses([]);
            setLoaded(true);
            return;
        }

        api('/addresses')
            .then((list) => {
                if (!alive) return;
                setAddresses(list);
                const fallback = list.find((a) => a.isDefault) || list[0];
                if (!stored && fallback) {
                    setSelected(fromAddress(fallback)); // no choice yet: use the default address
                } else if (stored?.addressId) {
                    // Keep a selected saved address up to date (it may have been edited or deleted elsewhere).
                    const fresh = list.find((a) => a._id === stored.addressId);
                    const next = fresh ? fromAddress(fresh) : fallback ? fromAddress(fallback) : null;
                    setSelected(next);
                    persist(next);
                }
            })
            .catch(() => { })
            .finally(() => alive && setLoaded(true));

        return () => { alive = false; };
    }, [uid, loading, persist, setSelected]);

    // After login, ask for the delivery location once per browser session.
    useEffect(() => {
        if (!loaded || !uid || selected) return;
        if (path.startsWith('/admin') || AUTH_PAGES.some((p) => path.startsWith(p))) return;
        const t = setTimeout(() => {
            const flag = `bt_loc_asked_${uid}`;
            if (sessionStorage.getItem(flag)) return;
            sessionStorage.setItem(flag, '1');
            setView('choose');
            setOpen(true);
        }, 900);
        return () => clearTimeout(t);
    }, [loaded, uid, selected, path]);

    const commit = useCallback(
        (loc) => {
            setSelected(loc);
            persist(loc);
            setOpen(false);
            toast.success(
                `Delivering to ${loc.city || 'your location'}${loc.pincode ? ` ${loc.pincode}` : ''} · ${deliveryEstimate(loc.state, loc.city)}`,
                { duration: 3500 }
            );
            // Finish the action that was waiting for a location (for example "add to cart").
            const run = pendingRef.current;
            pendingRef.current = null;
            if (run) setTimeout(run, 0);
        },
        [persist, setSelected]
    );

    const openPicker = useCallback((v = 'choose', addr = null) => {
        setView(v);
        setEditing(addr);
        setOpen(true);
    }, []);

    const closePicker = useCallback(() => {
        pendingRef.current = null; // the customer closed the popup without choosing, so the waiting action is cancelled
        setOpen(false);
    }, []);

    // Runs the action only when a delivery location is selected. Otherwise it opens the location popup first.
    const requireLocation = useCallback((action) => {
        if (selectedRef.current) {
            action?.();
            return true;
        }
        pendingRef.current = action || null;
        toast('Please choose your delivery location to continue.', { icon: '📍', id: 'need-location' });
        setView('choose');
        setEditing(null);
        setOpen(true);
        return false;
    }, []);

    const selectAddress = (a) => commit(fromAddress(a));
    const selectPincode = (info, source = 'pincode') =>
        commit({
            source,
            pincode: info.pincode,
            city: info.city,
            state: info.state,
            area: info.area || info.areas?.[0] || '',
        });

    const reloadAddresses = async () => {
        const list = await api('/addresses');
        setAddresses(list);
        return list;
    };

    const saveAddress = async (payload, id) => {
        const saved = id
            ? await api(`/addresses/${id}`, { method: 'PUT', body: payload })
            : await api('/addresses', { method: 'POST', body: payload });
        await reloadAddresses();
        return saved;
    };

    const deleteAddress = async (id) => {
        await api(`/addresses/${id}`, { method: 'DELETE' });
        const list = await reloadAddresses();
        if (selectedRef.current?.addressId === id) {
            const next = list.find((a) => a.isDefault) || list[0];
            const loc = next ? fromAddress(next) : null;
            setSelected(loc);
            persist(loc);
        }
    };

    const setDefaultAddress = async (id) => {
        await api(`/addresses/${id}/default`, { method: 'PATCH' });
        await reloadAddresses();
    };

    const value = {
        selected, addresses, loaded, open, view, editing,
        setView, setEditing, openPicker, closePicker, requireLocation,
        selectAddress, selectPincode, saveAddress, deleteAddress, setDefaultAddress,
    };

    return (
        <Ctx.Provider value={value}>
            {children}
            <LocationModal ctx={value} />
            {/* {open && <LocationModal ctx={value} />} */}
        </Ctx.Provider>
    );
}