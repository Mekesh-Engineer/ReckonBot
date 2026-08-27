'use client';

import React, { useRef, useState, useEffect } from 'react';
import {
    motion,
    useInView,
    useMotionValue,
    useSpring,
    AnimatePresence,
    type Variants,
} from 'framer-motion';

// ─── Framer Motion Variants ───────────────────────────────────────────────────

export const fadeUp: Variants = {
    hidden: { opacity: 0, y: 28 },
    visible: (delay = 0) => ({
        opacity: 1,
        y: 0,
        transition: { duration: 0.6, ease: [0.22, 1, 0.36, 1], delay },
    }),
};

export const fadeIn: Variants = {
    hidden: { opacity: 0 },
    visible: (delay = 0) => ({
        opacity: 1,
        transition: { duration: 0.5, ease: 'easeOut', delay },
    }),
};

export const staggerContainer: Variants = {
    hidden: {},
    visible: { transition: { staggerChildren: 0.1 } },
};

export const scaleIn: Variants = {
    hidden: { opacity: 0, scale: 0.88 },
    visible: (delay = 0) => ({
        opacity: 1,
        scale: 1,
        transition: { duration: 0.55, ease: [0.22, 1, 0.36, 1], delay },
    }),
};

export const titleStagger: Variants = {
    hidden: {},
    visible: { transition: { staggerChildren: 0.026, delayChildren: 0.05 } },
};

export const charReveal: Variants = {
    hidden: { opacity: 0, y: 20 },
    visible: {
        opacity: 1,
        y: 0,
        transition: { duration: 0.5, ease: [0.22, 1, 0.36, 1] },
    },
};

export const wordReveal: Variants = {
    hidden: { opacity: 0, y: 14 },
    visible: {
        opacity: 1,
        y: 0,
        transition: { duration: 0.55, ease: [0.22, 1, 0.36, 1] },
    },
};

// ─── Shared UI Helpers & Primitives ──────────────────────────────────────────

export function AnimatedSection({
    children,
    className = '',
}: {
    children: React.ReactNode;
    className?: string;
}) {
    const ref = useRef<HTMLDivElement>(null);
    const inView = useInView(ref, { once: true, margin: '-80px' });
    return (
        <motion.div
            ref={ref}
            initial="hidden"
            animate={inView ? 'visible' : 'hidden'}
            className={className}
        >
            {children}
        </motion.div>
    );
}

export function MagneticBtn({
    children,
    className = '',
    onClick,
}: {
    children: React.ReactNode;
    className?: string;
    onClick?: () => void;
}) {
    const ref = useRef<HTMLButtonElement>(null);
    const x = useMotionValue(0);
    const y = useMotionValue(0);
    const sx = useSpring(x, { stiffness: 200, damping: 18 });
    const sy = useSpring(y, { stiffness: 200, damping: 18 });

    const handleMouseMove = (e: React.MouseEvent<HTMLButtonElement>) => {
        const rect = ref.current!.getBoundingClientRect();
        const cx = rect.left + rect.width / 2;
        const cy = rect.top + rect.height / 2;
        x.set((e.clientX - cx) * 0.3);
        y.set((e.clientY - cy) * 0.3);
    };

    const handleMouseLeave = () => {
        x.set(0);
        y.set(0);
    };

    return (
        <motion.button
            ref={ref}
            style={{ x: sx, y: sy }}
            onMouseMove={handleMouseMove}
            onMouseLeave={handleMouseLeave}
            onClick={onClick}
            className={className}
        >
            {children}
        </motion.button>
    );
}

export function FloatingOrb({
    style,
    delay = 0,
    parallaxY,
}: {
    style: React.CSSProperties;
    delay?: number;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    parallaxY?: any;
}) {
    const {
        top, left, right, bottom, width, height,
        background, filter,
    } = style as Record<string, string>;

    return (
        <motion.div
            style={{
                position: 'absolute',
                top, left, right, bottom,
                width, height,
                y: parallaxY,
                pointerEvents: 'none',
                zIndex: 0,
            }}
        >
            <motion.div
                style={{ width: '100%', height: '100%', borderRadius: '9999px', background, filter }}
                animate={{ y: [0, -24, 0], scale: [1, 1.07, 1] }}
                transition={{
                    duration: 7 + delay,
                    repeat: Infinity,
                    ease: 'easeInOut',
                    delay,
                }}
            />
        </motion.div>
    );
}

export function SplitChars({ text }: { text: string }) {
    return (
        <>
            {text.split('').map((char, i) => (
                <motion.span
                    key={i}
                    variants={charReveal}
                    style={{ display: char === ' ' ? 'inline' : 'inline-block' }}
                >
                    {char === ' ' ? '\u00A0' : char}
                </motion.span>
            ))}
        </>
    );
}

export function SplitWords({
    text,
    className = '',
}: {
    text: string;
    className?: string;
}) {
    return (
        <span className={className} style={{ display: 'inline' }}>
            {text.split(' ').map((word, i) => (
                <motion.span
                    key={i}
                    variants={wordReveal}
                    style={{ display: 'inline-block', marginRight: '0.28em' }}
                >
                    {word}
                </motion.span>
            ))}
        </span>
    );
}

const SCRAMBLE_CHARS = '0123456789';
const SCRAMBLE_MS = 300;
const COUNT_MS = 1400;

export function AnimatedCounter({ to, suffix = '' }: { to: number; suffix?: string }) {
    const [display, setDisplay] = useState('0');
    const ref = useRef<HTMLSpanElement>(null);
    const inView = useInView(ref, { once: true });
    const rafRef = useRef<number>(0);

    useEffect(() => {
        if (!inView) return;

        const targetStr = String(Math.floor(to));
        const digitCount = targetStr.length;
        const startTime = performance.now();

        const tick = (now: number) => {
            const elapsed = now - startTime;

            if (elapsed < SCRAMBLE_MS) {
                const noise = Array.from({ length: digitCount }, () =>
                    SCRAMBLE_CHARS[Math.floor(Math.random() * SCRAMBLE_CHARS.length)]
                ).join('');
                setDisplay(noise);
                rafRef.current = requestAnimationFrame(tick);
            } else {
                const countElapsed = elapsed - SCRAMBLE_MS;
                const progress = Math.min(countElapsed / COUNT_MS, 1);
                const eased = 1 - Math.pow(1 - progress, 3);
                const current = Math.floor(eased * to);
                setDisplay(String(current));
                if (progress < 1) {
                    rafRef.current = requestAnimationFrame(tick);
                } else {
                    setDisplay(String(to));
                }
            }
        };

        rafRef.current = requestAnimationFrame(tick);
        return () => {
            cancelAnimationFrame(rafRef.current);
            setDisplay('0');
        };
    }, [inView, to]);

    return (
        <span
            ref={ref}
            style={{
                fontVariantNumeric: 'tabular-nums',
                display: 'inline-block',
                minWidth: `${String(Math.floor(to)).length}ch`,
                textAlign: 'right',
            }}
        >
            {display}{suffix}
        </span>
    );
}

export function LiveBadge() {
    return (
        <div className="hp-viewport__hud-chip">
            <span
                style={{
                    width: 6,
                    height: 6,
                    borderRadius: '50%',
                    background: 'var(--sys-error)',
                    display: 'inline-block',
                    animation: 'hp-ping 1.5s infinite',
                }}
            />
            LIVE · 60 FPS
        </div>
    );
}

export function CursorGlow() {
    const x = useMotionValue(-200);
    const y = useMotionValue(-200);
    const sx = useSpring(x, { stiffness: 80, damping: 18 });
    const sy = useSpring(y, { stiffness: 80, damping: 18 });

    useEffect(() => {
        const move = (e: MouseEvent) => {
            x.set(e.clientX);
            y.set(e.clientY);
        };
        window.addEventListener('mousemove', move);
        return () => window.removeEventListener('mousemove', move);
    }, [x, y]);

    return (
        <motion.div
            style={{
                position: 'fixed',
                top: 0,
                left: 0,
                x: sx,
                y: sy,
                width: 320,
                height: 320,
                borderRadius: '50%',
                background: 'radial-gradient(circle, color-mix(in srgb, var(--sys-accent) 8%, transparent) 0%, transparent 70%)',
                pointerEvents: 'none',
                zIndex: 9999,
                translateX: '-50%',
                translateY: '-50%',
                mixBlendMode: 'normal',
            }}
        />
    );
}

export function ScrollToTop() {
    const [visible, setVisible] = useState(false);

    useEffect(() => {
        const handle = () => setVisible(window.scrollY > 600);
        window.addEventListener('scroll', handle, { passive: true });
        return () => window.removeEventListener('scroll', handle);
    }, []);

    return (
        <AnimatePresence>
            {visible && (
                <motion.button
                    initial={{ opacity: 0, scale: 0.7 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.7 }}
                    onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                    style={{
                        position: 'fixed',
                        bottom: '2rem',
                        right: '2rem',
                        zIndex: 50,
                        width: 44,
                        height: 44,
                        borderRadius: '50%',
                        background: 'var(--sys-accent)',
                        color: '#fff',
                        border: 'none',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        boxShadow: '0 4px 20px color-mix(in srgb, var(--sys-accent) 35%, transparent)',
                    }}
                >
                    <span className="material-icons-round" style={{ fontSize: '1.1rem' }}>
                        keyboard_arrow_up
                    </span>
                </motion.button>
            )}
        </AnimatePresence>
    );
}
