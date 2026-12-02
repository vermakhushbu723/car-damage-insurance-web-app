import React, { useEffect, useState } from 'react';

/**
 * Photo / video screens are laid out for landscape. When the phone is upright
 * (or auto-rotate is off) the browser stays portrait -- instead of asking the
 * user to rotate, the screen is turned by 90° by itself: the user just holds
 * the phone sideways.
 *
 * useViewport() -> { portrait, w, h } of the browser window (settles after a turn).
 */
export function useViewport() {
    const read = () => ({ w: window.innerWidth, h: window.innerHeight, portrait: window.innerHeight > window.innerWidth });
    const [view, setView] = useState(read);
    useEffect(() => {
        let t = null;
        const update = () => {
            clearTimeout(t);
            t = setTimeout(() => setView(read()), 200);
        };
        window.addEventListener('resize', update);
        window.addEventListener('orientationchange', update);
        return () => {
            clearTimeout(t);
            window.removeEventListener('resize', update);
            window.removeEventListener('orientationchange', update);
        };
    }, []);
    return view;
}

/**
 * Full-screen landscape area. `rotate` (portrait window): the area is the
 * window turned 90° clockwise -- its width is the window height. Children
 * with position: fixed / absolute fill this area.
 */
export default function LandscapeStage({ rotate, w, h, style, children }) {
    if (!rotate) return <div style={{ position: 'fixed', inset: 0, overflow: 'hidden', ...style }}>{children}</div>;
    return (
        <div
            style={{
                position: 'fixed',
                top: 0,
                left: 0,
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
