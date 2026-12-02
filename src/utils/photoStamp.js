// Stamps a captured survey photo with who / when / where it was taken, written
// into the picture itself (so it travels with the photo to the DMS and AI ILA):
//   <Insurance company>
//   <dd Mon yyyy, hh:mm am/pm>
//   <place name> (<lat, lng>)
import { cachedLocation, coordsText } from './surveyLocation';
import { getCachedSurveyClaim } from '../services/surveyLinkApi';

export function stampLines(now = new Date()) {
    const loc = cachedLocation();
    const company = getCachedSurveyClaim()?.insurer?.name || '';
    const when = `${now.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}, ${now.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true })}`;
    const where = loc ? [loc.name, coordsText(loc)].filter(Boolean).join(' | ') : 'Location unavailable';
    return [company, `Date: ${when}`, `Location: ${where}`].filter(Boolean);
}

/** Draws the stamp on the bottom-left of `canvas` (already holding the photo). */
export function stampCanvas(canvas, lines = stampLines()) {
    const ctx = canvas.getContext('2d');
    const w = canvas.width;
    const h = canvas.height;
    const font = Math.max(14, Math.round(Math.min(w, h) / 30));
    const lh = Math.round(font * 1.35);
    const pad = Math.round(font * 0.6);
    ctx.save();
    ctx.font = `600 ${font}px Arial, Helvetica, sans-serif`;
    const maxText = w - pad * 4;
    const fit = (t) => {
        let s = t;
        while (s.length > 4 && ctx.measureText(s).width > maxText) s = s.slice(0, -2);
        return s === t ? t : `${s}…`;
    };
    const shown = lines.map(fit);
    const boxW = Math.min(w - pad * 2, Math.max(...shown.map((t) => ctx.measureText(t).width)) + pad * 2);
    const boxH = shown.length * lh + pad;
    const x = pad;
    const y = h - boxH - pad;
    ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
    ctx.fillRect(x, y, boxW, boxH);
    ctx.fillStyle = '#ffffff';
    ctx.textBaseline = 'top';
    shown.forEach((t, i) => {
        if (i === 0 && lines[0] && !lines[0].startsWith('Date:')) ctx.font = `700 ${font}px Arial, Helvetica, sans-serif`;
        else ctx.font = `600 ${font}px Arial, Helvetica, sans-serif`;
        ctx.fillText(t, x + pad, y + pad / 2 + i * lh + (lh - font) / 2);
    });
    ctx.restore();
    return canvas;
}

/** Stamps an image (data URL / object URL) and returns a JPEG data URL. */
export function stampImageUrl(src, { maxSide = 1280, quality = 0.8 } = {}) {
    return new Promise((resolve) => {
        const img = new Image();
        img.onload = () => {
            let w = img.naturalWidth;
            let h = img.naturalHeight;
            const k = Math.min(1, maxSide / Math.max(w, h));
            w = Math.round(w * k);
            h = Math.round(h * k);
            const c = document.createElement('canvas');
            c.width = w;
            c.height = h;
            c.getContext('2d').drawImage(img, 0, 0, w, h);
            stampCanvas(c);
            resolve(c.toDataURL('image/jpeg', quality));
        };
        img.onerror = () => resolve(src);
        img.src = src;
    });
}
