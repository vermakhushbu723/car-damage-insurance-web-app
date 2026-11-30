// Location of the survey, fetched ONCE and reused on every camera / video page.
//
// - The GPS fix is taken when the customer allows location on Inspection
//   Details (LocationModal) and kept for the session, so a camera page never
//   waits for GPS again (before, every angle asked for a fresh fix).
// - The lat / long stay in the background (sessionStorage, sent with the
//   survey); the pages show the place name instead, e.g. "Sector 63, Noida",
//   from OpenStreetMap's reverse geocoder (cached per ~100 m).

const KEY = 'survey_location';
const NAME_KEY = 'survey_location_names';
const MAX_AGE_MS = 10 * 60 * 1000;

let inflight = null;

const read = (key) => {
    try {
        return JSON.parse(sessionStorage.getItem(key) || 'null');
    } catch {
        return null;
    }
};
const write = (key, value) => {
    try {
        sessionStorage.setItem(key, JSON.stringify(value));
    } catch {
        /* ignore */
    }
};

/** Last known survey location { lat, lng, accuracy, at, name? } (or null). */
export const cachedLocation = () => read(KEY);

export const coordsText = (loc) => (loc ? `${loc.lat.toFixed(4)}°N, ${loc.lng.toFixed(4)}°E` : '');

/** What the pages show: the place name, else the coordinates. */
export const placeLabel = (loc) => (loc ? loc.name || coordsText(loc) : '');

/** "Sector 63, Noida" from an OpenStreetMap address. */
function nameOf(address = {}) {
    const local = address.neighbourhood || address.suburb || address.quarter || address.city_district || address.residential || address.hamlet || address.village;
    const city = address.city || address.town || address.municipality || address.county || address.state_district || address.village;
    const parts = [local, city].filter(Boolean).filter((v, i, a) => a.indexOf(v) === i);
    if (!parts.length && address.state) parts.push(address.state);
    return parts.join(', ');
}

/** Place name of a position (cached per ~100 m); null when it cannot be found. */
export async function placeName(lat, lng) {
    const key = `${lat.toFixed(3)},${lng.toFixed(3)}`;
    const names = read(NAME_KEY) || {};
    if (names[key]) return names[key];
    try {
        const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=16&addressdetails=1&accept-language=en&lat=${lat}&lon=${lng}`;
        const res = await fetch(url, { headers: { Accept: 'application/json' } });
        if (!res.ok) return null;
        const body = await res.json();
        const name = nameOf(body?.address) || (body?.display_name || '').split(',').slice(0, 2).join(',').trim();
        if (!name) return null;
        write(NAME_KEY, { ...names, [key]: name });
        return name;
    } catch {
        return null;
    }
}

/** Saves a GPS fix and looks up its place name (in the background). */
export function rememberPosition(pos) {
    const loc = { lat: pos.coords.latitude, lng: pos.coords.longitude, accuracy: Math.round(pos.coords.accuracy || 0), at: Date.now() };
    const old = cachedLocation();
    if (old?.name && Math.abs(old.lat - loc.lat) < 0.001 && Math.abs(old.lng - loc.lng) < 0.001) loc.name = old.name;
    write(KEY, loc);
    if (!loc.name) {
        placeName(loc.lat, loc.lng).then((name) => {
            if (name) write(KEY, { ...(cachedLocation() || loc), name });
        });
    }
    return loc;
}

/**
 * The survey location: the cached one when it is recent (instant), else one
 * GPS request shared by every caller. Resolves null when unavailable.
 */
export function getSurveyLocation() {
    const loc = cachedLocation();
    if (loc && Date.now() - loc.at < MAX_AGE_MS) {
        if (!loc.name) {
            return placeName(loc.lat, loc.lng).then((name) => {
                if (!name) return loc;
                const named = { ...loc, name };
                write(KEY, named);
                return named;
            });
        }
        return Promise.resolve(loc);
    }
    if (!navigator.geolocation) return Promise.resolve(loc);
    if (!inflight) {
        inflight = new Promise((resolve) => {
            navigator.geolocation.getCurrentPosition(
                async (pos) => {
                    const fresh = rememberPosition(pos);
                    const name = fresh.name || (await placeName(fresh.lat, fresh.lng));
                    const named = name ? { ...fresh, name } : fresh;
                    if (name) write(KEY, named);
                    resolve(named);
                },
                () => resolve(loc),
                { enableHighAccuracy: false, maximumAge: MAX_AGE_MS, timeout: 10000 }
            );
        }).finally(() => {
            inflight = null;
        });
    }
    return inflight;
}
