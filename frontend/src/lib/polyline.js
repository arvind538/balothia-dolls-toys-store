// Decodes a Google encoded polyline into [lat, lng] pairs for Leaflet.
export function decodePolyline(str = '') {
    const coords = [];
    let index = 0;
    let lat = 0;
    let lng = 0;

    while (index < str.length) {
        let result = 0;
        let shift = 0;
        let b;
        do {
            b = str.charCodeAt(index++) - 63;
            result |= (b & 0x1f) << shift;
            shift += 5;
        } while (b >= 0x20);
        lat += result & 1 ? ~(result >> 1) : result >> 1;

        result = 0;
        shift = 0;
        do {
            b = str.charCodeAt(index++) - 63;
            result |= (b & 0x1f) << shift;
            shift += 5;
        } while (b >= 0x20);
        lng += result & 1 ? ~(result >> 1) : result >> 1;

        coords.push([lat / 1e5, lng / 1e5]);
    }
    return coords;
}