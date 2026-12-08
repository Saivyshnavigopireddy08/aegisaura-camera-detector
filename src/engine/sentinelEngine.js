export const ROOM_PROFILES = Object.freeze({
  trial_room: {
    name: 'Trial / Changing Room',
    sensitivity: 1.3,
    threshold: 20,
    hotspots: ['mirror edges', 'clothing hooks', 'screw heads']
  },
  washroom: {
    name: 'Washroom / Restroom',
    sensitivity: 1.35,
    threshold: 18,
    hotspots: ['exhaust vents', 'tissue holders', 'under-sink pipes']
  },
  hotel: {
    name: 'Hotel Bedroom / Airbnb',
    sensitivity: 1.15,
    threshold: 25,
    hotspots: ['smoke detectors', 'alarm clocks', 'wall outlets']
  },
  office: {
    name: 'Office / Conference Room',
    sensitivity: 1.0,
    threshold: 32,
    hotspots: ['router casings', 'desk lamps', 'AC vents']
  }
});

export class AegisSentinelEngine {
  constructor(maxCacheEntries = 200) {
    this.cache = new Map();
    this.maxCacheEntries = maxCacheEntries;
    this.stats = { cacheHits: 0, cacheMisses: 0, totalScans: 0 };
  }

  clamp(val, min = 0, max = 100) {
    const num = Number(val);
    if (!Number.isFinite(num) || num < min) return min;
    if (num > max) return max;
    return Math.round(num);
  }

  analyzeEnvironment(payload = {}) {
    this.stats.totalScans += 1;
    const envKey = ROOM_PROFILES[payload.environment] ? payload.environment : 'hotel';
    const clean = {
      environment: envKey,
      rf: this.clamp(payload.rf),
      em: this.clamp(payload.em),
      ir: this.clamp(payload.ir),
      thermal: this.clamp(payload.thermal),
      proximity: this.clamp(payload.proximity)
    };

    const cacheKey = `${clean.environment}:${clean.rf}:${clean.em}:${clean.ir}:${clean.thermal}:${clean.proximity}`;
    if (this.cache.has(cacheKey)) {
      this.stats.cacheHits += 1;
      const cachedVal = this.cache.get(cacheKey);
      this.cache.delete(cacheKey);
      this.cache.set(cacheKey, cachedVal);
      return { ...cachedVal, cacheHit: true };
    }

    this.stats.cacheMisses += 1;
    const profile = ROOM_PROFILES[clean.environment];

    const baseSignal = (clean.rf * 0.3) + (clean.em * 0.25) + (clean.ir * 0.25) + (clean.thermal * 0.2);
    const proximityFactor = 1 + (clean.proximity / 200);
    const threatScore = Math.min(99, Math.round(baseSignal * profile.sensitivity * proximityFactor));

    const status = threatScore >= 70
      ? 'CRITICAL_THREAT'
      : threatScore >= profile.threshold
        ? 'SUSPICIOUS_SIGNAL'
        : 'ROOM_CLEAR';

    const vibrationIntensity = status === 'ROOM_CLEAR'
      ? 0
      : Math.min(100, Math.round(25 + (threatScore * 0.75)));

    const assistant = this.buildSmartDecision({
      profile,
      clean,
      threatScore,
      status
    });

    const output = {
      environmentName: profile.name,
      threatScore,
      status,
      vibrationIntensity,
      assistant,
      cacheHit: false
    };

    if (this.cache.size >= this.maxCacheEntries) {
      const firstKey = this.cache.keys().next().value;
      this.cache.delete(firstKey);
    }
    this.cache.set(cacheKey, output);
    return output;
  }

  buildSmartDecision({ profile, clean, threatScore, status }) {
    const signals = [
      { name: '2.4/5.8 GHz Wireless Video', val: clean.rf },
      { name: 'CMOS Oscillator EM Leak', val: clean.em },
      { name: '850/940nm Night-Vision IR', val: clean.ir },
      { name: 'Micro-Thermal Camera Circuit', val: clean.thermal }
    ].sort((a, b) => b.val - a.val);

    if (status === 'ROOM_CLEAR') {
      return {
        riskLevel: 'LOW',
        headline: `${profile.name} verified clear — no covert spy-camera emissions detected.`,
        recommendations: [
          'Keep AegisAura in silent passive guard mode.',
          'Zero light emission and zero audio alert maintained for total privacy.'
        ]
      };
    }

    const movementGuidance = clean.proximity >= 60
      ? 'STOP — You are within 1 meter of the suspected hidden lens.'
      : 'Walk slowly around the perimeter to pinpoint the peak signal.';

    return {
      riskLevel: status === 'CRITICAL_THREAT' ? 'HIGH' : 'MEDIUM',
      headline: `Alert (${threatScore}%): Possible ${signals[0].name} near ${profile.hotspots[0]}.`,
      recommendations: [
        movementGuidance,
        `Check high-risk concealment zones: ${profile.hotspots.join(', ')}.`,
        'Shield any suspected lens immediately and inspect closely.'
      ]
    };
  }

  getEfficiencyMetrics() {
    const total = this.stats.cacheHits + this.stats.cacheMisses;
    return {
      ...this.stats,
      cacheSize: this.cache.size,
      hitRatePercent: total === 0 ? 0 : Math.round((this.stats.cacheHits / total) * 100)
    };
  }
    }
