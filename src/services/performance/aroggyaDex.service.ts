import { registerPlugin, Capacitor } from '@capacitor/core';

export const PerformanceLevel = {
  UNKNOWN: 0,
  LOW: 1,
  AVERAGE: 2,
  HIGH: 3,
  EXCELLENT: 4
} as const;

export type PerformanceLevel = (typeof PerformanceLevel)[keyof typeof PerformanceLevel];

export type AdaptiveMode = 'HIGH_PERFORMANCE' | 'BALANCED' | 'THERMAL_ECO_SAVE';

export interface PerformanceDimension {
  level: PerformanceLevel;
  levelName: string;
}

export interface ThermalDimension extends PerformanceDimension {
  statusString: string;
  headroom: number | null;
  isThrottling: boolean;
}

export interface BatteryDimension extends PerformanceDimension {
  percentage: number;
  isCharging: boolean;
}

export interface MemoryDimension extends PerformanceDimension {
  totalRamGb: number;
  availRamGb: number;
  heapUsedRatio: number;
  isLowRamDevice: boolean;
}

export interface NetworkDimension extends PerformanceDimension {
  transport: string;
  downstreamKbps: number;
}

export interface StorageDimension extends PerformanceDimension {
  freeGb: number;
}

export interface CpuDimension extends PerformanceDimension {
  cores: number;
}

export interface AroggyaDexProfile {
  overallLevel: PerformanceLevel;
  overallLevelName: string;
  adaptiveMode: AdaptiveMode;
  recommendedPollingIntervalSec: number;
  thermal: ThermalDimension;
  battery: BatteryDimension;
  memory: MemoryDimension;
  network: NetworkDimension;
  storage: StorageDimension;
  cpu: CpuDimension;
  timestamp: number;
}

interface NativeAroggyaDexPlugin {
  getPerformanceProfile(): Promise<Omit<AroggyaDexProfile, 'timestamp'>>;
  getThermalStatus(): Promise<{ level: number; levelName: string; statusString: string; headroom: number | null; isThrottling: boolean }>;
  getBatteryStatus(): Promise<{ level: number; levelName: string; percentage: number; isCharging: boolean }>;
}

const NativeDex = registerPlugin<NativeAroggyaDexPlugin>('AroggyaDex');

export class AroggyaDexService {
  private static instance: AroggyaDexService;
  private currentProfile: AroggyaDexProfile;
  private listeners: Set<(profile: AroggyaDexProfile) => void> = new Set();
  private pollingTimer: NodeJS.Timeout | null = null;

  // Hysteresis stability tracking (matching Grofers Droid-Dex)
  private lastReportedOverall: PerformanceLevel = PerformanceLevel.UNKNOWN;
  private upgradeCandidateLevel: PerformanceLevel = PerformanceLevel.UNKNOWN;
  private upgradeCandidateSinceMs: number = 0;
  private readonly UPGRADE_STABILITY_MS = 15000; // 15 seconds required before upgrading tier

  private constructor() {
    this.currentProfile = this.createDefaultProfile();
    this.init();
  }

  public static getInstance(): AroggyaDexService {
    if (!AroggyaDexService.instance) {
      AroggyaDexService.instance = new AroggyaDexService();
    }
    return AroggyaDexService.instance;
  }

  private createDefaultProfile(): AroggyaDexProfile {
    return {
      overallLevel: PerformanceLevel.HIGH,
      overallLevelName: 'HIGH',
      adaptiveMode: 'BALANCED',
      recommendedPollingIntervalSec: 25,
      thermal: { level: PerformanceLevel.EXCELLENT, levelName: 'EXCELLENT', statusString: 'NONE', headroom: 0.1, isThrottling: false },
      battery: { level: PerformanceLevel.HIGH, levelName: 'HIGH', percentage: 75, isCharging: false },
      memory: { level: PerformanceLevel.HIGH, levelName: 'HIGH', totalRamGb: 6.0, availRamGb: 3.2, heapUsedRatio: 0.35, isLowRamDevice: false },
      network: { level: PerformanceLevel.HIGH, levelName: 'HIGH', transport: 'WIFI', downstreamKbps: 5000 },
      storage: { level: PerformanceLevel.EXCELLENT, levelName: 'EXCELLENT', freeGb: 24.0 },
      cpu: { level: PerformanceLevel.HIGH, levelName: 'HIGH', cores: navigator.hardwareConcurrency || 8 },
      timestamp: Date.now()
    };
  }

  private async init() {
    // Initial measurement
    await this.refresh();

    // Start adaptive periodic polling
    this.scheduleNextPoll();

    // Listen to document visibility changes so we don't spin while app is in background
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') {
          this.refresh();
          this.scheduleNextPoll();
        } else if (this.pollingTimer) {
          clearTimeout(this.pollingTimer);
          this.pollingTimer = null;
        }
      });
    }
  }

  private scheduleNextPoll() {
    if (this.pollingTimer) {
      clearTimeout(this.pollingTimer);
    }

    // Interval adapts based on device performance (saves battery and CPU on stressed devices)
    const delaySec = this.currentProfile.recommendedPollingIntervalSec;
    this.pollingTimer = setTimeout(async () => {
      await this.refresh();
      this.scheduleNextPoll();
    }, delaySec * 1000);
  }

  /**
   * Measure current performance profile from native plugin or browser APIs
   */
  public async refresh(): Promise<AroggyaDexProfile> {
    try {
      if (Capacitor.isNativePlatform()) {
        const nativeProfile = await NativeDex.getPerformanceProfile();
        this.currentProfile = {
          ...nativeProfile,
          timestamp: Date.now()
        };
      } else {
        this.currentProfile = await this.measureBrowserProfile();
      }
    } catch (err) {
      console.warn('[AroggyaDex] Native measure failed, using Web API fallback:', err);
      this.currentProfile = await this.measureBrowserProfile();
    }

    // Apply global CSS class to document root for automatic animation & repaint shedding
    this.applyDomOptimizations(this.currentProfile);

    // Notify subscribers
    this.notifyListeners();
    return this.currentProfile;
  }

  /**
   * Web API Fallback when running outside native Android
   */
  private async measureBrowserProfile(): Promise<AroggyaDexProfile> {
    const nav = typeof navigator !== 'undefined' ? (navigator as any) : {};

    // 1. CPU
    const cores = nav.hardwareConcurrency || 4;
    const cpuLevel: PerformanceLevel = cores >= 8 ? PerformanceLevel.HIGH : cores >= 4 ? PerformanceLevel.AVERAGE : PerformanceLevel.LOW;

    // 2. Memory
    const totalRamGb = nav.deviceMemory || 4.0;
    let memoryLevel: PerformanceLevel = totalRamGb >= 8 ? PerformanceLevel.HIGH : totalRamGb >= 4 ? PerformanceLevel.AVERAGE : PerformanceLevel.LOW;
    let heapUsedRatio = 0.3;
    if (typeof performance !== 'undefined' && (performance as any).memory) {
      const mem = (performance as any).memory;
      heapUsedRatio = mem.usedJSHeapSize / mem.jsHeapSizeLimit;
      if (heapUsedRatio > 0.85) memoryLevel = PerformanceLevel.LOW;
    }

    // 3. Battery
    let batteryLevel: PerformanceLevel = PerformanceLevel.HIGH;
    let batteryPercentage = 80;
    let isCharging = true;
    if (nav.getBattery) {
      try {
        const b = await nav.getBattery();
        batteryPercentage = Math.round(b.level * 100);
        isCharging = b.charging;
        if (batteryPercentage >= 80 || (isCharging && batteryPercentage >= 70)) {
          batteryLevel = PerformanceLevel.EXCELLENT;
        } else if (batteryPercentage >= 50 || (isCharging && batteryPercentage >= 40)) {
          batteryLevel = PerformanceLevel.HIGH;
        } else if (batteryPercentage >= 30) {
          batteryLevel = PerformanceLevel.AVERAGE;
        } else {
          batteryLevel = PerformanceLevel.LOW;
        }
      } catch {
        // Battery API blocked
      }
    }

    // 4. Network
    let networkLevel: PerformanceLevel = PerformanceLevel.HIGH;
    let transport = 'WIFI';
    let downstreamKbps = 10000;
    if (nav.connection) {
      const conn = nav.connection;
      transport = conn.type === 'cellular' ? 'CELLULAR' : 'WIFI';
      const downlinkMbps = conn.downlink || 5;
      downstreamKbps = Math.round(downlinkMbps * 1000);
      if (conn.effectiveType === '2g' || downlinkMbps < 1) {
        networkLevel = PerformanceLevel.LOW;
      } else if (conn.effectiveType === '3g' || downlinkMbps < 3) {
        networkLevel = PerformanceLevel.AVERAGE;
      } else if (downlinkMbps >= 10) {
        networkLevel = PerformanceLevel.EXCELLENT;
      }
    }

    // 5. Thermal (Estimated by browser memory & battery)
    let thermalLevel: PerformanceLevel = PerformanceLevel.EXCELLENT;
    let statusString = 'NONE';
    if (batteryPercentage < 20 && !isCharging) {
      thermalLevel = PerformanceLevel.HIGH;
      statusString = 'LIGHT';
    }

    // Weighted Overall
    const weightedSum = thermalLevel * 3 + batteryLevel * 2 + memoryLevel * 2 + networkLevel * 2 + cpuLevel * 1;
    const measuredOverall = Math.max(PerformanceLevel.LOW, Math.floor(weightedSum / 10)) as PerformanceLevel;
    const stabilizedOverall = this.applyUpgradeHysteresis(measuredOverall);

    let adaptiveMode: AdaptiveMode = 'BALANCED';
    if (stabilizedOverall >= PerformanceLevel.HIGH) {
      adaptiveMode = 'HIGH_PERFORMANCE';
    } else if (stabilizedOverall <= PerformanceLevel.LOW || thermalLevel <= PerformanceLevel.LOW) {
      adaptiveMode = 'THERMAL_ECO_SAVE';
    }

    const pollingSec = stabilizedOverall >= PerformanceLevel.HIGH ? 12 : stabilizedOverall === PerformanceLevel.AVERAGE ? 25 : 60;

    return {
      overallLevel: stabilizedOverall,
      overallLevelName: this.getLevelName(stabilizedOverall),
      adaptiveMode,
      recommendedPollingIntervalSec: pollingSec,
      thermal: { level: thermalLevel, levelName: this.getLevelName(thermalLevel), statusString, headroom: 0.1, isThrottling: false },
      battery: { level: batteryLevel, levelName: this.getLevelName(batteryLevel), percentage: batteryPercentage, isCharging },
      memory: { level: memoryLevel, levelName: this.getLevelName(memoryLevel), totalRamGb, availRamGb: Math.round(totalRamGb * (1 - heapUsedRatio) * 10) / 10, heapUsedRatio, isLowRamDevice: totalRamGb <= 2 },
      network: { level: networkLevel, levelName: this.getLevelName(networkLevel), transport, downstreamKbps },
      storage: { level: PerformanceLevel.EXCELLENT, levelName: 'EXCELLENT', freeGb: 16.0 },
      cpu: { level: cpuLevel, levelName: this.getLevelName(cpuLevel), cores },
      timestamp: Date.now()
    };
  }

  private applyUpgradeHysteresis(measuredLevel: PerformanceLevel): PerformanceLevel {
    const now = Date.now();
    if (this.lastReportedOverall === PerformanceLevel.UNKNOWN || measuredLevel <= this.lastReportedOverall) {
      // Immediate downgrade
      this.lastReportedOverall = measuredLevel;
      this.upgradeCandidateLevel = PerformanceLevel.UNKNOWN;
      this.upgradeCandidateSinceMs = 0;
      return measuredLevel;
    }

    // Candidate upgrade needs stability hold
    if (measuredLevel !== this.upgradeCandidateLevel) {
      this.upgradeCandidateLevel = measuredLevel;
      this.upgradeCandidateSinceMs = now;
      return this.lastReportedOverall;
    }

    if (now - this.upgradeCandidateSinceMs >= this.UPGRADE_STABILITY_MS) {
      this.lastReportedOverall = measuredLevel;
      this.upgradeCandidateLevel = PerformanceLevel.UNKNOWN;
      this.upgradeCandidateSinceMs = 0;
      return measuredLevel;
    }

    return this.lastReportedOverall;
  }

  private applyDomOptimizations(profile: AroggyaDexProfile) {
    if (typeof document === 'undefined') return;
    const isEcoMode = profile.adaptiveMode === 'THERMAL_ECO_SAVE';
    if (isEcoMode) {
      document.documentElement.classList.add('thermal-eco-mode');
    } else {
      document.documentElement.classList.remove('thermal-eco-mode');
    }
  }

  private notifyListeners() {
    this.listeners.forEach((cb) => {
      try {
        cb(this.currentProfile);
      } catch (e) {
        console.error('[AroggyaDex] Listener callback error:', e);
      }
    });
  }

  public subscribe(callback: (profile: AroggyaDexProfile) => void): () => void {
    this.listeners.add(callback);
    callback(this.currentProfile);
    return () => this.listeners.delete(callback);
  }

  public getProfile(): AroggyaDexProfile {
    return this.currentProfile;
  }

  /**
   * Helper: Should non-critical animations be suppressed?
   */
  public shouldSuppressAnimations(): boolean {
    return this.currentProfile.adaptiveMode === 'THERMAL_ECO_SAVE';
  }

  /**
   * Helper: Dynamic image URL generator adapting resolution to Network & Memory
   */
  public getOptimizedImageUrl(baseUrl: string, desiredWidth: number = 800): string {
    if (!baseUrl || !baseUrl.includes('unsplash.com')) return baseUrl;

    let targetWidth = desiredWidth;
    let targetQuality = 80;

    const net = this.currentProfile.network.level;
    const mem = this.currentProfile.memory.level;

    if (net <= PerformanceLevel.LOW || mem <= PerformanceLevel.LOW) {
      targetWidth = Math.min(desiredWidth, 380);
      targetQuality = 55;
    } else if (net === PerformanceLevel.AVERAGE || mem === PerformanceLevel.AVERAGE) {
      targetWidth = Math.min(desiredWidth, 540);
      targetQuality = 70;
    }

    // Replace or append w and q params
    try {
      const url = new URL(baseUrl);
      url.searchParams.set('w', targetWidth.toString());
      url.searchParams.set('q', targetQuality.toString());
      url.searchParams.set('auto', 'format');
      return url.toString();
    } catch {
      return baseUrl;
    }
  }

  /**
   * Helper: Suggested Gemini Model based on thermal & hardware state
   */
  public getRecommendedGeminiModel(): 'gemini-2.5-flash' | 'gemini-3.6-flash' {
    if (this.currentProfile.thermal.level <= PerformanceLevel.AVERAGE || this.currentProfile.adaptiveMode === 'THERMAL_ECO_SAVE') {
      return 'gemini-2.5-flash';
    }
    return 'gemini-3.6-flash';
  }

  private getLevelName(level: PerformanceLevel): string {
    switch (level) {
      case PerformanceLevel.EXCELLENT: return 'EXCELLENT';
      case PerformanceLevel.HIGH: return 'HIGH';
      case PerformanceLevel.AVERAGE: return 'AVERAGE';
      case PerformanceLevel.LOW: return 'LOW';
      default: return 'UNKNOWN';
    }
  }
}
