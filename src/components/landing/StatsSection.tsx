'use client';

import React from 'react';
import { motion } from 'framer-motion';
import {
    AnimatedSection,
    staggerContainer,
    scaleIn,
    AnimatedCounter,
} from './shared';

const STATS = [
    { value: 2, suffix: '', label: 'Detection Pipelines', icon: 'ads_click' },
    { value: 2, suffix: '', label: 'Camera Input Modes', icon: 'videocam' },
    { value: 3, suffix: '', label: 'Core Quality KPIs', icon: 'query_stats' },
    { value: 1, suffix: '', label: 'Unified Operator Dashboard', icon: 'dashboard' },
];

export function StatsSection() {
    return (
        <section
            className="hp-section hp-section--tight"
            style={{
                background:
                    'linear-gradient(135deg, color-mix(in srgb, var(--sys-accent) 6%, var(--sys-bg-secondary)), var(--sys-bg-secondary))',
                borderTop: '1px solid var(--sys-border)',
                borderBottom: '1px solid var(--sys-border)',
            }}
        >
            <div className="hp-container">
                <AnimatedSection>
                    <motion.div
                        variants={staggerContainer}
                        style={{
                            display: 'grid',
                            gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))',
                            gap: '2rem',
                            textAlign: 'center',
                        }}
                    >
                        {STATS.map((s) => (
                            <motion.div key={s.label} variants={scaleIn}>
                                <div
                                    style={{
                                        display: 'flex',
                                        justifyContent: 'center',
                                        marginBottom: '0.5rem',
                                    }}
                                >
                                    <span
                                        className="material-icons-round"
                                        style={{ color: 'var(--sys-accent)', fontSize: '1.5rem' }}
                                    >
                                        {s.icon}
                                    </span>
                                </div>
                                <p className="hp-stat__value">
                                    <AnimatedCounter to={parseFloat(String(s.value))} suffix={s.suffix} />
                                </p>
                                <p className="hp-stat__label">{s.label}</p>
                            </motion.div>
                        ))}
                    </motion.div>
                </AnimatedSection>
            </div>
        </section>
    );
}
