const USER_AGENT = `BalothiaStore/1.0 (${process.env.SUPPORT_EMAIL || process.env.SMTP_USER || 'support@balothia.com'})`;

// Turns a PIN code into approximate coordinates, so the customer's address can be shown on the map.
exports.geocodePincode = async (pincode) => {
    try {
        const url = `https://nominatim.openstreetmap.org/search?postalcode=${pincode}&country=India&format=jsonv2&limit=1`;
        const r = await fetch(url, { headers: { 'User-Agent': USER_AGENT, Accept: 'application/json' } });
        const data = await r.json();
        if (data?.[0]) return { lat: Number(data[0].lat), lng: Number(data[0].lon) };
    } catch (e) {
        console.error('Geocode error:', e.message);
    }
    return null;
};