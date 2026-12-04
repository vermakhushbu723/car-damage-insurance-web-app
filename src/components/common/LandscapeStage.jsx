import React, { useEffect, useState } from 'react';

/**
 * Photo / video screens are laid out for landscape. When the phone is upright
 * (or auto-rotate is off) the browser stays portrait -- instead of asking the
 * user to rotate, the screen is turned by 90° by itself: the user just holds
 * the phone sideways.
 *
 * The stage covers only the part of the screen the browser really shows
 * (visualViewport): on iPhone Safari in landscape the address / tab bar sits
 * over the top of the window, so laying out on window.innerHeight cut the top
 * of the board off.
 *
 * useViewport() -> { portrait, w, h, top, left } of that visible area (settles after a turn).
 */
const readView = () => {
    const vv = window.visualViewport;
    const w = Math.round(vv?.width || window.innerWidth);
    const h = Math.round(vv?.height || window.innerHeight);
    return { w, h, top: Math.round(vv?.offsetTop || 0), left: Math.round(vv?.offsetLeft || 0), portrait: h > w };
};

export function useViewport() {
    const [view, setView] = useState(readView);
    useEffect(() => {
        let t = null;
        const update = () => {
            clearTimeout(t);
            t = setTimeout(() => setView(readView()), 150);
        };
        const vv = window.visualViewport;
        window.addEventListener('resize', update);
        window.addEventListener('orientationchange', update);
        vv?.addEventListener('resize', update);
        vv?.addEventListener('scroll', update);
        return () => {
            clearTimeout(t);
            window.removeEventListener('resize', update);
            window.removeEventListener('orientationchange', update);
            vv?.removeEventListener('resize', update);
            vv?.removeEventListener('scroll', update);
        };
    }, []);
    return view;
}

/**
 * Full screen on the first tap where the browser allows it (Android Chrome):
 * the address bar goes away. iPhone Safari has no full-screen mode for web
 * pages, there the stage just fits the visible area.
 */
function useFullscreenOnTap() {
    useEffect(() => {
        const el = document.documentElement;
        if (!el.requestFullscreen || !window.matchMedia?.('(pointer: coarse)').matches) return undefined;
        const go = () => {
            if (!document.fullscreenElement) el.requestFullscreen({ navigationUI: 'hide' }).catch(() => {});
        };
        window.addEventListener('pointerup', go, { once: true });
        return () => window.removeEventListener('pointerup', go);
    }, []);
}

/**
 * Full-screen landscape area. `rotate` (portrait window): the area is the
 * visible window turned 90° clockwise -- its width is the window height.
 * Children with position: fixed / absolute fill this area.
 */
export default function LandscapeStage({ rotate, w, h, top = 0, left = 0, style, children }) {
    useFullscreenOnTap();
    if (!rotate) {
        return <div style={{ position: 'fixed', top, left, width: w, height: h, overflow: 'hidden', ...style }}>{children}</div>;
    }
    return (
        <div
            style={{
                position: 'fixed',
                top,
                left,
                width: h,
                height: w,
                overflow: 'hidden',
                transformOrigin: 'top left',
                transform: `translateX(${w}px) rotate(90deg)`,
                ...style,
            }}
        >
            {children}
        </div>
    );
}
