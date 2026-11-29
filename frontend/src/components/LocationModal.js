'use client';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import {
    X, MapPin, LocateFixed, Plus, Check, Loader2, ChevronLeft, Home, Briefcase,
    Building2, AlertCircle, Truck, Search,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { api } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import { deliveryEstimate, isPin } from '@/lib/location';
import { isPhone } from '@/lib/validators';

const TYPES = [['home', 'Home', Home], ['work', 'Work', Briefcase], ['other', 'Other', Building2]];
const typeLabel = (t) => TYPES.find(([v]) => v === t)?.[1] || 'Home';

/* ---------- Detect the current location (browser GPS, then the server turns it into an address) ---------- */
const getPosition = () =>
    new Promise((resolve, reject) => {
        if (!navigator.geolocation) {
            return reject(new Error('Your browser does not support location access. Please enter your PIN code.'));
        }
        navigator.geolocation.getCurrentPosition(
            (p) => resolve(p.coords),
            (err) =>
                reject(
                    new Error(
                        err.code === 1
                            ? 'Location access was blocked. Please allow it in your browser settings, or enter your PIN code.'
                            : err.code === 2
                                ? 'Your location could not be detected. Please enter your PIN code.'
                                : 'Detecting your location took too long. Please try again, or enter your PIN code.'
                    )
                ),
            { enableHighAccuracy: true, timeout: 12000, maximumAge: 60000 }
        );
    });

const detectLocation = async () => {
    const c = await getPosition();
    return api(`/location/reverse?lat=${c.latitude}&lng=${c.longitude}`);
};

/* ---------- View 1: choose a location ---------- */
function ChooseView({ ctx }) {
    const { user } = useAuth();
    const { addresses, selected, selectAddress, selectPincode, deleteAddress, setDefaultAddress, openPicker } = ctx;

    const [q, setQ] = useState('');
    const [results, setResults] = useState([]);
    const [searching, setSearching] = useState(false);
    const [searchError, setSearchError] = useState('');
    const [geoBusy, setGeoBusy] = useState(false);
    const [geoError, setGeoError] = useState('');
    const [busyId, setBusyId] = useState(null);

    const term = q.trim();
    const numeric = /^\d+$/.test(term);
    const ready = numeric ? term.length === 6 : term.length >= 3;

    useEffect(() => {
        setSearchError('');
        if (!ready) {
            setResults([]);
            setSearching(false);
            return;
        }
        let alive = true;
        setSearching(true);
        const t = setTimeout(() => {
            api(`/location/search?q=${encodeURIComponent(term)}`)
                .then((d) => alive && setResults(d.results || []))
                .catch((e) => {
                    if (!alive) return;
                    setResults([]);
                    setSearchError(e.message);
                })
                .finally(() => alive && setSearching(false));
        }, 400);
        return () => { alive = false; clearTimeout(t); };
    }, [term, ready]);

    const onType = (v) => setQ(/^\d*$/.test(v) ? v.slice(0, 6) : v.slice(0, 60));

    const useCurrent = async () => {
        setGeoBusy(true);
        setGeoError('');
        try {
            const d = await detectLocation();
            if (d.pincode && d.city) {
                selectPincode({ pincode: d.pincode, city: d.city, state: d.state, area: d.area }, 'gps');
            } else {
                setQ(d.city || '');
                const found = [d.area, d.city, d.state].filter(Boolean).join(', ') || 'your area';
                setGeoError(`We found ${found}, but not the PIN code. Please enter it above.`);
            }
        } catch (e) {
            setGeoError(e.message);
        } finally {
            setGeoBusy(false);
        }
    };

    const remove = async (a) => {
        if (!confirm('Remove this address?')) return;
        setBusyId(a._id);
        try {
            await deleteAddress(a._id);
            toast.success('Address removed');
        } catch (e) {
            toast.error(e.message);
        } finally {
            setBusyId(null);
        }
    };

    const makeDefault = async (a) => {
        setBusyId(a._id);
        try {
            await setDefaultAddress(a._id);
            toast.success('Default address updated');
        } catch (e) {
            toast.error(e.message);
        } finally {
            setBusyId(null);
        }
    };

    return (
        <div className="space-y-5">
            {/* Current location */}
            <div>
                <button
                    type="button"
                    onClick={useCurrent}
                    disabled={geoBusy}
                    className="flex w-full items-center gap-3 rounded-xl border border-blue-200 bg-blue-50 px-4 py-3 text-left transition hover:border-blue-400 hover:bg-blue-100/70 disabled:opacity-70"
                >
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-white text-blue-600 shadow-sm">
                        {geoBusy ? <Loader2 size={18} className="animate-spin" /> : <LocateFixed size={18} />}
                    </span>
                    <span>
                        <span className="block text-sm font-bold text-blue-900">{geoBusy ? 'Detecting your location…' : 'Use my current location'}</span>
                        <span className="block text-xs text-blue-700/80">Your browser will ask for your permission</span>
                    </span>
                </button>
                {geoError && (
                    <p role="alert" className="mt-2 flex items-start gap-1.5 text-xs font-medium text-red-600">
                        <AlertCircle size={14} className="mt-0.5 shrink-0" /> {geoError}
                    </p>
                )}
            </div>

            {/* PIN code or area */}
            <div>
                <div className="mb-2 flex items-center gap-3 text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                    <span className="h-px flex-1 bg-slate-200" /> or enter a PIN code or area <span className="h-px flex-1 bg-slate-200" />
                </div>

                <div className="flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 transition focus-within:border-blue-600 focus-within:shadow-[0_0_0_3px_rgba(59,130,246,0.15)]">
                    <Search size={16} className="shrink-0 text-slate-400" />
                    <input
                        value={q}
                        onChange={(e) => onType(e.target.value)}
                        onKeyDown={(e) => {
                            if (e.key === 'Enter' && results[0]) { e.preventDefault(); selectPincode(results[0]); }
                        }}
                        inputMode="search"
                        placeholder="Enter a PIN code or an area name"
                        aria-label="PIN code or area name"
                        className="w-full py-2.5 text-sm outline-none placeholder:text-slate-400"
                    />
                    {searching && <Loader2 size={16} className="shrink-0 animate-spin text-slate-400" />}
                    {q && !searching && (
                        <button type="button" onClick={() => setQ('')} aria-label="Clear" className="shrink-0 rounded p-0.5 text-slate-400 transition hover:text-slate-700"><X size={14} /></button>
                    )}
                </div>

                {numeric && term.length < 6 && <p className="mt-2 text-xs text-slate-500">Enter all 6 digits of your PIN code.</p>}
                {!numeric && term && term.length < 3 && <p className="mt-2 text-xs text-slate-500">Type at least 3 letters.</p>}
                {searchError && <p role="alert" className="mt-2 text-xs font-medium text-red-600">{searchError}</p>}
                {ready && !searching && !searchError && results.length === 0 && (
                    <p className="mt-2 text-xs font-medium text-amber-700">
                        {numeric ? 'We could not find this PIN code. Please check it and try again.' : 'No area found. Try another name, or enter your PIN code.'}
                    </p>
                )}

                {results.length > 0 && (
                    <ul className="anim-fade mt-2 divide-y overflow-hidden rounded-lg border">
                        {results.map((r) => (
                            <li key={`${r.pincode}-${r.area}`}>
                                <button type="button" onClick={() => selectPincode(r)} className="flex w-full items-start gap-3 px-3.5 py-2.5 text-left transition hover:bg-blue-50">
                                    <MapPin size={16} className="mt-0.5 shrink-0 text-blue-600" />
                                    <span className="min-w-0">
                                        <span className="block truncate text-sm font-semibold text-slate-900">
                                            {r.pincode} · {r.areas ? r.areas.slice(0, 2).join(', ') : r.area}
                                        </span>
                                        <span className="block text-xs text-slate-500">{r.city}, {r.state}</span>
                                        <span className="mt-0.5 flex items-center gap-1 text-[11px] font-medium text-emerald-700">
                                            <Truck size={12} /> Delivery in {deliveryEstimate(r.state, r.city)}
                                        </span>
                                    </span>
                                </button>
                            </li>
                        ))}
                    </ul>
                )}
            </div>

            {/* Saved addresses */}
            <div>
                <div className="mb-2 flex items-center justify-between">
                    <p className="text-sm font-bold text-slate-900">Your saved addresses</p>
                    {user && <button type="button" onClick={() => openPicker('form')} className="flex items-center gap-1 text-xs font-semibold text-blue-700 hover:underline"><Plus size={14} /> Add new</button>}
                </div>

                {!user ? (
                    <p className="rounded-lg bg-slate-50 px-3 py-3 text-sm text-slate-600">
                        <Link href="/login" className="font-semibold text-blue-700 hover:underline">Login</Link> to see and save your delivery addresses.
                    </p>
                ) : addresses.length === 0 ? (
                    <button type="button" onClick={() => openPicker('form')} className="flex w-full items-center justify-center gap-2 rounded-xl border-2 border-dashed border-slate-300 py-5 text-sm font-semibold text-slate-600 transition hover:border-blue-500 hover:bg-blue-50 hover:text-blue-700">
                        <Plus size={18} /> Add your first address
                    </button>
                ) : (
                    <div className="space-y-2.5">
                        {addresses.map((a) => {
                            const isSel = selected?.addressId === a._id;
                            return (
                                <div key={a._id} className={`rounded-xl border p-3.5 transition ${isSel ? 'border-blue-600 bg-blue-50/60' : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50'} ${busyId === a._id ? 'opacity-60' : ''}`}>
                                    <button type="button" onClick={() => selectAddress(a)} className="flex w-full items-start gap-3 text-left">
                                        <span className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full border-2 transition ${isSel ? 'border-blue-600 bg-blue-600 text-white' : 'border-slate-300'}`}>
                                            {isSel && <Check size={12} strokeWidth={3} />}
                                        </span>
                                        <span className="min-w-0 flex-1">
                                            <span className="flex flex-wrap items-center gap-2">
                                                <b className="text-sm text-slate-900">{a.name}</b>
                                                <span className="rounded bg-slate-200 px-1.5 py-0.5 text-[10px] font-bold uppercase text-slate-600">{typeLabel(a.type)}</span>
                                                {a.isDefault && <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-bold uppercase text-emerald-700">Default</span>}
                                            </span>
                                            <span className="mt-1 block text-[13px] leading-5 text-slate-600">
                                                {[a.line1, a.area, a.landmark].filter(Boolean).join(', ')}, {a.city}, {a.state} - {a.pincode}
                                            </span>
                                            <span className="mt-0.5 block text-xs text-slate-500">Mobile: {a.phone}</span>
                                        </span>
                                    </button>
                                    <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 pl-8 text-xs font-semibold">
                                        <button type="button" onClick={() => openPicker('form', a)} className="text-blue-700 hover:underline">Edit</button>
                                        <button type="button" onClick={() => remove(a)} className="text-red-600 hover:underline">Remove</button>
                                        {!a.isDefault && <button type="button" onClick={() => makeDefault(a)} className="text-slate-600 hover:underline">Set as default</button>}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>
        </div>
    );
}

/* ---------- View 2: add or edit an address ---------- */
function F({ label, error, children }) {
    return (
        <label className="block text-xs font-semibold text-slate-700">
            {label}
            {children}
            {error && (
                <span className="mt-1 flex items-center gap-1 text-[11px] font-medium text-red-600"><AlertCircle size={12} /> {error}</span>
            )}
        </label>
    );
}

function AddressForm({ ctx }) {
    const { user } = useAuth();
    const { editing, addresses, saveAddress, selectAddress, setView, setEditing } = ctx;

    const [f, setF] = useState(() => ({
        name: editing?.name || user?.name || '',
        phone: editing?.phone || user?.phone || '',
        pincode: editing?.pincode || '',
        city: editing?.city || '',
        state: editing?.state || '',
        line1: editing?.line1 || '',
        area: editing?.area || '',
        landmark: editing?.landmark || '',
        type: editing?.type || 'home',
        isDefault: editing ? !!editing.isDefault : addresses.length === 0,
    }));
    const [pinStatus, setPinStatus] = useState('idle'); // idle | checking | ok | notfound | error
    const [areas, setAreas] = useState([]);
    const [geoBusy, setGeoBusy] = useState(false);
    const [tried, setTried] = useState(false);
    const [saving, setSaving] = useState(false);
    const [serverError, setServerError] = useState('');
    const lastPin = useRef(editing?.pincode || '');

    const set = (k, v) => { setF((s) => ({ ...s, [k]: v })); setServerError(''); };

    useEffect(() => {
        if (!isPin(f.pincode)) { setPinStatus('idle'); return; }
        if (f.pincode === lastPin.current) return;
        lastPin.current = f.pincode;

        let alive = true;
        setPinStatus('checking');
        api(`/location/search?q=${f.pincode}`)
            .then((d) => {
                if (!alive) return;
                const hit = d.results?.[0];
                if (!hit) return setPinStatus('notfound');
                setF((s) => ({ ...s, city: hit.city, state: hit.state }));
                setAreas(hit.areas || []);
                setPinStatus('ok');
            })
            .catch(() => alive && setPinStatus('error'));
        return () => { alive = false; };
    }, [f.pincode]);

    const fillFromGps = async () => {
        setGeoBusy(true);
        setServerError('');
        try {
            const d = await detectLocation();
            lastPin.current = d.pincode || '';
            setF((s) => ({ ...s, pincode: d.pincode || s.pincode, city: d.city || s.city, state: d.state || s.state, area: d.area || s.area }));
            setPinStatus(d.pincode ? 'ok' : 'idle');
            if (!d.pincode) setServerError('We found your area, but not the PIN code. Please enter it.');
            else toast.success('Location detected. Please add your house number.');
        } catch (e) {
            setServerError(e.message);
        } finally {
            setGeoBusy(false);
        }
    };

    const errors = {};
    if (f.name.trim().length < 2) errors.name = 'Please enter the full name';
    if (!isPhone(f.phone)) errors.phone = 'Enter a valid 10-digit mobile number';
    if (!isPin(f.pincode)) errors.pincode = 'Enter a valid 6-digit PIN code';
    if (f.city.trim().length < 2) errors.city = 'Enter the city';
    if (f.state.trim().length < 2) errors.state = 'Enter the state';
    if (f.line1.trim().length < 3) errors.line1 = 'Enter your house number, flat or building';
    const show = (k) => (tried ? errors[k] : '');

    const submit = async (e) => {
        e.preventDefault();
        setTried(true);
        if (Object.keys(errors).length) return;
        setSaving(true);
        setServerError('');
        try {
            const saved = await saveAddress(
                { ...f, name: f.name.trim(), city: f.city.trim(), state: f.state.trim(), line1: f.line1.trim(), area: f.area.trim(), landmark: f.landmark.trim() },
                editing?._id
            );
            selectAddress(saved);
        } catch (err) {
            setServerError(err.message);
            setSaving(false);
        }
    };

    return (
        <form onSubmit={submit} noValidate className="space-y-4">
            <button
                type="button"
                onClick={fillFromGps}
                disabled={geoBusy}
                className="flex items-center gap-2 rounded-lg border border-blue-200 bg-blue-50 px-3.5 py-2 text-sm font-semibold text-blue-800 transition hover:bg-blue-100 disabled:opacity-60"
            >
                {geoBusy ? <Loader2 size={16} className="animate-spin" /> : <LocateFixed size={16} />}
                {geoBusy ? 'Detecting…' : 'Use my current location'}
            </button>

            {serverError && (
                <p role="alert" className="flex items-start gap-1.5 rounded-lg bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
                    <AlertCircle size={14} className="mt-0.5 shrink-0" /> {serverError}
                </p>
            )}

            <div className="grid gap-3.5 sm:grid-cols-2">
                <F label="Full name *" error={show('name')}>
                    <input value={f.name} onChange={(e) => set('name', e.target.value)} autoComplete="name" className="input mt-1.5" />
                </F>
                <F label="Mobile number *" error={show('phone')}>
                    <input value={f.phone} onChange={(e) => set('phone', e.target.value.replace(/\D/g, '').slice(0, 10))} inputMode="numeric" autoComplete="tel-national" placeholder="10-digit mobile number" className="input mt-1.5" />
                </F>
                <F label="PIN code *" error={show('pincode')}>
                    <input value={f.pincode} onChange={(e) => set('pincode', e.target.value.replace(/\D/g, '').slice(0, 6))} inputMode="numeric" autoComplete="postal-code" placeholder="6-digit PIN code" className="input mt-1.5" />
                    {pinStatus === 'checking' && <span className="mt-1 flex items-center gap-1 text-[11px] text-slate-500"><Loader2 size={12} className="animate-spin" /> Checking the PIN code…</span>}
                    {pinStatus === 'ok' && <span className="mt-1 flex items-center gap-1 text-[11px] font-medium text-emerald-700"><Check size={12} /> {f.city}, {f.state} · Delivery in {deliveryEstimate(f.state, f.city)}</span>}
                    {pinStatus === 'notfound' && <span className="mt-1 block text-[11px] font-medium text-amber-700">We could not find this PIN code. Please check it.</span>}
                    {pinStatus === 'error' && <span className="mt-1 block text-[11px] font-medium text-amber-700">We could not verify the PIN code right now. You can type the city and state yourself.</span>}
                </F>
                <F label="City / district *" error={show('city')}>
                    <input value={f.city} onChange={(e) => set('city', e.target.value)} autoComplete="address-level2" className="input mt-1.5" />
                </F>
                <F label="State *" error={show('state')}>
                    <input value={f.state} onChange={(e) => set('state', e.target.value)} autoComplete="address-level1" className="input mt-1.5" />
                </F>
                <F label="Area / street / locality">
                    <input value={f.area} onChange={(e) => set('area', e.target.value)} list="area-options" className="input mt-1.5" />
                    <datalist id="area-options">{areas.map((a) => <option key={a} value={a} />)}</datalist>
                </F>
            </div>

            <F label="House no., flat, building *" error={show('line1')}>
                <input value={f.line1} onChange={(e) => set('line1', e.target.value)} autoComplete="address-line1" placeholder="For example, 12, Shanti Apartments" className="input mt-1.5" />
            </F>
            <F label="Landmark (optional)">
                <input value={f.landmark} onChange={(e) => set('landmark', e.target.value)} placeholder="For example, near City Mall" className="input mt-1.5" />
            </F>

            <div>
                <p className="text-xs font-semibold text-slate-700">Address type</p>
                <div className="mt-1.5 grid grid-cols-3 gap-2">
                    {TYPES.map(([v, label, Icon]) => (
                        <button key={v} type="button" onClick={() => set('type', v)} className={`flex items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-sm font-semibold transition ${f.type === v ? 'border-blue-600 bg-blue-50 text-blue-800' : 'text-slate-600 hover:bg-slate-50'}`}>
                            <Icon size={15} /> {label}
                        </button>
                    ))}
                </div>
            </div>

            <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-700">
                <input type="checkbox" checked={f.isDefault} onChange={(e) => set('isDefault', e.target.checked)} />
                Make this my default address
            </label>

            <div className="flex gap-2.5 border-t pt-4">
                <button type="button" onClick={() => { setEditing(null); setView('choose'); }} className="rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50">Cancel</button>
                <button disabled={saving} className="btn flex-1 !py-2.5">
                    {saving && <Loader2 size={16} className="animate-spin" />}
                    {saving ? 'Saving…' : 'Save and deliver here'}
                </button>
            </div>
        </form>
    );
}

/* ---------- The popup: a real enter/exit animation, however it is closed ---------- */
export default function LocationModal({ ctx }) {
    const { open, view, editing, closePicker, setView, setEditing } = ctx;
    const [mounted, setMounted] = useState(open);
    const [show, setShow] = useState(false);

    // Stays mounted a little longer than "open" so the closing animation can finish, no matter how it was closed.
    useEffect(() => {
        if (open) {
            setMounted(true);
            const raf = requestAnimationFrame(() => setShow(true));
            return () => cancelAnimationFrame(raf);
        }
        setShow(false);
        const t = setTimeout(() => setMounted(false), 220);
        return () => clearTimeout(t);
    }, [open]);

    useEffect(() => {
        if (!mounted) return;
        const onKey = (e) => e.key === 'Escape' && closePicker();
        document.addEventListener('keydown', onKey);
        document.body.style.overflow = 'hidden';
        return () => {
            document.removeEventListener('keydown', onKey);
            document.body.style.overflow = '';
        };
    }, [mounted, closePicker]);

    if (!mounted) return null;

    return (
        <div
            className={`fixed inset-0 z-[60] flex items-end justify-center bg-slate-900/60 backdrop-blur-sm transition-opacity duration-[280ms] ease-out sm:items-center sm:p-4 ${show ? 'opacity-100' : 'opacity-0'}`}
            onMouseDown={(e) => { if (e.target === e.currentTarget) closePicker(); }}
        >
            <div
                role="dialog"
                aria-modal="true"
                aria-label="Choose your location"
                className={`flex max-h-[92vh] w-full max-w-lg flex-col overflow-hidden rounded-t-2xl bg-white shadow-2xl transition-all duration-[280ms] ease-out sm:rounded-2xl ${show ? 'translate-y-0 scale-100 opacity-100' : 'translate-y-6 scale-95 opacity-0 sm:translate-y-3'}`}
            >
                <div className="flex items-center gap-2 border-b bg-slate-50 px-5 py-4">
                    {view === 'form' && (
                        <button type="button" onClick={() => { setEditing(null); setView('choose'); }} aria-label="Back" className="-ml-1.5 rounded-lg p-1.5 text-slate-500 transition hover:bg-slate-200"><ChevronLeft size={20} /></button>
                    )}
                    <div className="min-w-0 flex-1">
                        <h2 className="text-lg font-extrabold text-[#0b2a5b]">
                            {view === 'form' ? (editing ? 'Edit address' : 'Add a new address') : 'Choose your location'}
                        </h2>
                        <p className="text-xs text-slate-500">
                            {view === 'form' ? 'Your order will be delivered to this address.' : 'Select a delivery location to see delivery times and place your order.'}
                        </p>
                    </div>
                    <button type="button" onClick={closePicker} aria-label="Close" className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-200 hover:text-slate-700"><X size={20} /></button>
                </div>

                <div className="flex-1 overflow-y-auto px-5 py-5">
                    {view === 'form' ? <AddressForm ctx={ctx} key={editing?._id || 'new'} /> : <ChooseView ctx={ctx} />}
                </div>
            </div>
        </div>
    );
}