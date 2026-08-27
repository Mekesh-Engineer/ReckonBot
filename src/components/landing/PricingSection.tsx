'use client';

import React from 'react';
import { motion } from 'framer-motion';
import {
    AnimatedSection,
    fadeUp,
    staggerContainer,
    scaleIn,
} from './shared';

const PRICING = [
    {
        title: 'Core Inspection Module',
        value: 'Live',
        unit: '',
        desc: 'Runs real-time camera feed, dual detections, and object overlays for pass/fail support.',
        features: [
            'Webcam and ESP32-CAM source selection',
            'Circle + line AI detections',
            'Confidence and object cards',
            'Capture, inspect, reset controls',
            'Measurement panel integration',
        ],
        cta: 'Open Live Inspection',
        featured: false,
    },
    {
        title: 'Data & Analytics Module',
        value: 'Track',
        unit: '',
        desc: 'Stores sessions, counts, and defect metrics so teams can review quality trends over time.',
        features: [
            'Firebase Authentication and protected routes',
            'Firestore inspection session persistence',
            'Dashboard KPI summary widgets',
            'History and inventory-ready backend routes',
            'Alert and settings route structure',
            'Operator-centric system health visibility',
        ],
        cta: 'View Dashboard Analytics',
        featured: true,
        badge: 'Project Backbone',
    },
    {
        title: 'Deployment & Ops Module',
        value: 'Deploy',
        unit: '',
        desc: 'Provides reproducible setup for local AI service, server runtime, and Firebase rules/indexes.',
        features: [
            'Vite + React frontend build pipeline',
            'Express server with typed shared contracts',
            'FastAPI AI engine service integration',
            'Firestore rules and index deployment files',
            'Environment-based configuration handling',
            'Operational docs for setup and troubleshooting',
        ],
        cta: 'Read Deployment Guide',
        featured: false,
    },
];

export function PricingSection() {
    return (
        <section
            id="pricing"
            className="hp-section"
            style={{ background: 'var(--sys-bg-secondary)' }}
        >
            <div className="hp-container">
                <AnimatedSection>
                    <motion.p
                        variants={fadeUp}
                        style={{
                            textAlign: 'center',
                            fontSize: '0.7rem',
                            fontWeight: 700,
                            textTransform: 'uppercase',
                            letterSpacing: '0.14em',
                            color: 'var(--sys-accent)',
                            marginBottom: '0.6rem',
                        }}
                    >
                        Platform Modules
                    </motion.p>
                    <motion.h2 variants={fadeUp} custom={0.05} className="hp-heading hp-heading--center">
                        Feature Areas in the Current Release
                    </motion.h2>
                    <motion.p
                        variants={fadeUp}
                        custom={0.1}
                        className="hp-subheading hp-subheading--center"
                        style={{ marginBottom: '3.5rem' }}
                    >
                        Structured by functional modules rather than subscription plans.
                    </motion.p>

                    <motion.div
                        variants={staggerContainer}
                        style={{
                            display: 'grid',
                            gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
                            gap: '1.5rem',
                            alignItems: 'stretch',
                        }}
                    >
                        {PRICING.map((plan, i) => (
                            <motion.div
                                key={plan.title}
                                variants={scaleIn}
                                custom={i * 0.1}
                                className={`hp-price-card${plan.featured ? ' hp-price-card--featured' : ''}`}
                            >
                                {plan.badge && <div className="hp-price-card__badge">{plan.badge}</div>}
                                <h3 className="hp-price-card__title">
                                    {plan.title}
                                </h3>
                                <p className="hp-price-card__desc">
                                    {plan.desc}
                                </p>
                                <div className="hp-price-card__value">
                                    {plan.value}
                                    {plan.unit && (
                                        <span className="hp-price-card__unit">
                                            {plan.unit}
                                        </span>
                                    )}
                                </div>
                                <ul className="hp-price-card__features">
                                    {plan.features.map((f) => (
                                        <li key={f}>
                                            <span
                                                className="material-icons-round"
                                                style={{
                                                    fontSize: '0.9rem',
                                                    color: 'var(--sys-accent)',
                                                }}
                                            >
                                                check_circle
                                            </span>
                                            {f}
                                        </li>
                                    ))}
                                </ul>
                                <a
                                    href="/admin"
                                    className="hp-price-card__cta"
                                >
                                    {plan.cta}
                                </a>
                            </motion.div>
                        ))}
                    </motion.div>
                </AnimatedSection>
            </div>
        </section>
    );
}
