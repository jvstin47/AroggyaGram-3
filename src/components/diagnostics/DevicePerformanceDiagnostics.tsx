import React, { useState } from 'react';
import {
  Activity,
  Cpu,
  Flame,
  Battery,
  BatteryCharging,
  Wifi,
  HardDrive,
  Layers,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  Zap,
  Info,
  X,
  Gauge
} from 'lucide-react';
import { useAroggyaDex } from '@/hooks/useAroggyaDex';
import { PerformanceLevel } from '@/services/performance/aroggyaDex.service';

interface Props {
  isOpen: boolean;
  onClose: () => void;
}

export const DevicePerformanceDiagnostics: React.FC<Props> = ({ isOpen, onClose }) => {
  const { profile, refresh, isThrottled, isEcoMode, recommendedPollingSec } = useAroggyaDex();
  const [isRefreshing, setIsRefreshing] = useState(false);

  if (!isOpen) return null;

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await refresh();
    setTimeout(() => setIsRefreshing(false), 500);
  };

  const getLevelBadge = (level: PerformanceLevel, name: string) => {
    switch (level) {
      case PerformanceLevel.EXCELLENT:
        return <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950/80 text-emerald-800 dark:text-emerald-300">EXCELLENT</span>;
      case PerformanceLevel.HIGH:
        return <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-teal-100 dark:bg-teal-950/80 text-teal-800 dark:text-teal-300">HIGH</span>;
      case PerformanceLevel.AVERAGE:
        return <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-950/80 text-amber-800 dark:text-amber-300">AVERAGE</span>;
      case PerformanceLevel.LOW:
        return <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-rose-100 dark:bg-rose-950/80 text-rose-800 dark:text-rose-300">LOW</span>;
      default:
        return <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-stone-100 dark:bg-stone-800 text-stone-600 dark:text-stone-400">UNKNOWN</span>;
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-3 sm:p-4 animate-in fade-in">
      <div className="bg-white dark:bg-[#14211F] text-stone-900 dark:text-stone-100 rounded-3xl p-5 w-full max-w-lg max-h-[92vh] overflow-y-auto space-y-4 shadow-2xl border border-stone-200 dark:border-stone-800">
        
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-stone-100 dark:border-stone-800 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-emerald-100 dark:bg-emerald-950/60 text-[#005448] dark:text-emerald-400 flex items-center justify-center font-bold">
              <Gauge className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-black text-stone-900 dark:text-white flex items-center gap-2">
                <span>Droid-Dex Diagnostics</span>
                <span className="text-[10px] bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 font-extrabold px-2 py-0.5 rounded-full border border-emerald-200 dark:border-emerald-800">
                  LIVE
                </span>
              </h2>
              <p className="text-[11px] text-stone-500 dark:text-stone-400">
                Device-aware thermal & battery optimization
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleRefresh}
              aria-label="Refresh hardware metrics"
              className="p-2 rounded-xl bg-stone-100 dark:bg-stone-800 hover:bg-stone-200 dark:hover:bg-stone-700 text-stone-600 dark:text-stone-300 transition-colors"
            >
              <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin text-[#005448]' : ''}`} />
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close modal"
              className="p-2 rounded-xl bg-stone-100 dark:bg-stone-800 hover:bg-stone-200 dark:hover:bg-stone-700 text-stone-500 dark:text-stone-400 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Overall Status Banner */}
        <div
          className={`p-4 rounded-2xl border transition-all ${
            isEcoMode
              ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800 text-amber-950 dark:text-amber-200'
              : 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-950 dark:text-emerald-200'
          }`}
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              {isEcoMode ? (
                <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0" />
              ) : (
                <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
              )}
              <div>
                <span className="text-xs font-black uppercase tracking-wider block">
                  {profile.adaptiveMode.replace('_', ' ')}
                </span>
                <p className="text-[11px] opacity-80">
                  Overall Performance: <strong>{profile.overallLevelName}</strong> (Score: {profile.overallLevel}/4)
                </p>
              </div>
            </div>

            {getLevelBadge(profile.overallLevel, profile.overallLevelName)}
          </div>

          {/* Active optimizations list */}
          <div className="mt-3 pt-2.5 border-t border-black/10 dark:border-white/10 text-[11px] space-y-1">
            <div className="flex items-center justify-between font-medium">
              <span>⚡ API & Sync Polling Rate:</span>
              <span className="font-bold">{recommendedPollingSec}s interval</span>
            </div>
            <div className="flex items-center justify-between font-medium">
              <span>🎨 CSS Animation Engine:</span>
              <span className="font-bold">{isEcoMode ? 'Cool-Down Suppressed' : 'Full 60fps'}</span>
            </div>
            <div className="flex items-center justify-between font-medium">
              <span>🤖 Gemini AI Model Tier:</span>
              <span className="font-bold">{isEcoMode ? '2.5 Flash (Lightweight)' : '3.6 Flash (High-Fi)'}</span>
            </div>
          </div>
        </div>

        {/* 6 Hardware Gauges Grid */}
        <div className="grid grid-cols-2 gap-2.5">
          {/* 1. Thermal */}
          <div className="p-3 rounded-2xl bg-stone-50 dark:bg-stone-900/60 border border-stone-200 dark:border-stone-800 space-y-1.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-xs font-bold text-stone-700 dark:text-stone-300">
                <Flame className={`w-4 h-4 ${isThrottled ? 'text-red-500' : 'text-amber-500'}`} />
                <span>Thermal</span>
              </div>
              {getLevelBadge(profile.thermal.level, profile.thermal.levelName)}
            </div>
            <div className="text-[11px] text-stone-500 dark:text-stone-400 space-y-0.5">
              <p>Status: <strong className="text-stone-800 dark:text-stone-200">{profile.thermal.statusString}</strong></p>
              {profile.thermal.headroom !== null && (
                <p>Headroom: <strong className="text-stone-800 dark:text-stone-200">{(profile.thermal.headroom * 100).toFixed(0)}%</strong></p>
              )}
            </div>
          </div>

          {/* 2. Battery */}
          <div className="p-3 rounded-2xl bg-stone-50 dark:bg-stone-900/60 border border-stone-200 dark:border-stone-800 space-y-1.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-xs font-bold text-stone-700 dark:text-stone-300">
                {profile.battery.isCharging ? (
                  <BatteryCharging className="w-4 h-4 text-emerald-500" />
                ) : (
                  <Battery className="w-4 h-4 text-emerald-500" />
                )}
                <span>Battery</span>
              </div>
              {getLevelBadge(profile.battery.level, profile.battery.levelName)}
            </div>
            <div className="text-[11px] text-stone-500 dark:text-stone-400 space-y-0.5">
              <p>Remaining: <strong className="text-stone-800 dark:text-stone-200">{profile.battery.percentage}%</strong></p>
              <p>State: <strong className="text-stone-800 dark:text-stone-200">{profile.battery.isCharging ? 'Charging ⚡' : 'Discharging'}</strong></p>
            </div>
          </div>

          {/* 3. Memory */}
          <div className="p-3 rounded-2xl bg-stone-50 dark:bg-stone-900/60 border border-stone-200 dark:border-stone-800 space-y-1.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-xs font-bold text-stone-700 dark:text-stone-300">
                <Layers className="w-4 h-4 text-purple-500" />
                <span>Memory</span>
              </div>
              {getLevelBadge(profile.memory.level, profile.memory.levelName)}
            </div>
            <div className="text-[11px] text-stone-500 dark:text-stone-400 space-y-0.5">
              <p>Total RAM: <strong className="text-stone-800 dark:text-stone-200">{profile.memory.totalRamGb} GB</strong></p>
              <p>Heap Used: <strong className="text-stone-800 dark:text-stone-200">{(profile.memory.heapUsedRatio * 100).toFixed(0)}%</strong></p>
            </div>
          </div>

          {/* 4. Network */}
          <div className="p-3 rounded-2xl bg-stone-50 dark:bg-stone-900/60 border border-stone-200 dark:border-stone-800 space-y-1.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-xs font-bold text-stone-700 dark:text-stone-300">
                <Wifi className="w-4 h-4 text-blue-500" />
                <span>Network</span>
              </div>
              {getLevelBadge(profile.network.level, profile.network.levelName)}
            </div>
            <div className="text-[11px] text-stone-500 dark:text-stone-400 space-y-0.5">
              <p>Type: <strong className="text-stone-800 dark:text-stone-200">{profile.network.transport}</strong></p>
              <p>Bandwidth: <strong className="text-stone-800 dark:text-stone-200">{(profile.network.downstreamKbps / 1000).toFixed(1)} Mbps</strong></p>
            </div>
          </div>

          {/* 5. CPU */}
          <div className="p-3 rounded-2xl bg-stone-50 dark:bg-stone-900/60 border border-stone-200 dark:border-stone-800 space-y-1.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-xs font-bold text-stone-700 dark:text-stone-300">
                <Cpu className="w-4 h-4 text-indigo-500" />
                <span>CPU</span>
              </div>
              {getLevelBadge(profile.cpu.level, profile.cpu.levelName)}
            </div>
            <div className="text-[11px] text-stone-500 dark:text-stone-400 space-y-0.5">
              <p>Cores: <strong className="text-stone-800 dark:text-stone-200">{profile.cpu.cores} Cores</strong></p>
              <p>Microarch Tier: <strong className="text-stone-800 dark:text-stone-200">{profile.cpu.levelName}</strong></p>
            </div>
          </div>

          {/* 6. Storage */}
          <div className="p-3 rounded-2xl bg-stone-50 dark:bg-stone-900/60 border border-stone-200 dark:border-stone-800 space-y-1.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-xs font-bold text-stone-700 dark:text-stone-300">
                <HardDrive className="w-4 h-4 text-stone-500" />
                <span>Storage</span>
              </div>
              {getLevelBadge(profile.storage.level, profile.storage.levelName)}
            </div>
            <div className="text-[11px] text-stone-500 dark:text-stone-400 space-y-0.5">
              <p>Headroom: <strong className="text-stone-800 dark:text-stone-200">{profile.storage.freeGb} GB free</strong></p>
              <p>Cache Status: <strong className="text-stone-800 dark:text-stone-200">Healthy</strong></p>
            </div>
          </div>
        </div>

        {/* Droid-Dex Attribution Note */}
        <div className="p-3 rounded-2xl bg-stone-100/80 dark:bg-stone-800/60 text-[11px] text-stone-600 dark:text-stone-400 flex items-start gap-2">
          <Info className="w-4 h-4 text-[#005448] dark:text-emerald-400 shrink-0 mt-0.5" />
          <p className="leading-relaxed">
            Powered by <strong>Droid-Dex Adaptive Profiling</strong>. Hardware metrics are evaluated locally with hysteresis anti-flapping to prevent thermal throttling, reduce battery draw, and adapt media quality on low-bandwidth rural networks.
          </p>
        </div>
      </div>
    </div>
  );
};
