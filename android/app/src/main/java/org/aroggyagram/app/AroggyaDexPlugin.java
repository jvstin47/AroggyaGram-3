package org.aroggyagram.app;

import android.app.ActivityManager;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.net.ConnectivityManager;
import android.net.NetworkCapabilities;
import android.os.BatteryManager;
import android.os.Build;
import android.os.Environment;
import android.os.PowerManager;
import android.telephony.TelephonyManager;
import android.util.Log;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/**
 * AroggyaDex Native Plugin
 * Inspired by Grofers/Blinkit Droid-Dex (https://github.com/grofers/droid-dex)
 * Provides real-time device performance classification across CPU, Memory, Network,
 * Storage, Battery, and Thermal headroom to prevent thermal overheating and battery drain.
 */
@CapacitorPlugin(name = "AroggyaDex")
public class AroggyaDexPlugin extends Plugin {

    private static final String TAG = "AroggyaDex";

    // Performance Levels matching Droid-Dex
    public static final int LEVEL_UNKNOWN = 0;
    public static final int LEVEL_LOW = 1;
    public static final int LEVEL_AVERAGE = 2;
    public static final int LEVEL_HIGH = 3;
    public static final int LEVEL_EXCELLENT = 4;

    private int lastReportedOverall = LEVEL_UNKNOWN;
    private long upgradeCandidateSinceMs = 0L;
    private int upgradeCandidateLevel = LEVEL_UNKNOWN;
    private static final long UPGRADE_STABILITY_MS = 15000L; // 15 seconds hysteresis

    @PluginMethod
    public void getPerformanceProfile(PluginCall call) {
        try {
            JSObject profile = buildPerformanceProfile();
            call.resolve(profile);
        } catch (Exception e) {
            Log.e(TAG, "Error generating performance profile", e);
            call.reject("Failed to measure device performance: " + e.getMessage());
        }
    }

    @PluginMethod
    public void getThermalStatus(PluginCall call) {
        try {
            JSObject result = new JSObject();
            ThermalResult thermal = measureThermal();
            result.put("level", thermal.level);
            result.put("levelName", getLevelName(thermal.level));
            result.put("statusString", thermal.statusString);
            result.put("headroom", Float.isNaN(thermal.headroom) ? null : (double) thermal.headroom);
            result.put("isThrottling", thermal.level <= LEVEL_AVERAGE);
            call.resolve(result);
        } catch (Exception e) {
            call.reject("Thermal measurement failed: " + e.getMessage());
        }
    }

    @PluginMethod
    public void getBatteryStatus(PluginCall call) {
        try {
            JSObject result = new JSObject();
            BatteryResult battery = measureBattery();
            result.put("level", battery.level);
            result.put("levelName", getLevelName(battery.level));
            result.put("percentage", battery.percentage);
            result.put("isCharging", battery.isCharging);
            call.resolve(result);
        } catch (Exception e) {
            call.reject("Battery measurement failed: " + e.getMessage());
        }
    }

    private JSObject buildPerformanceProfile() {
        Context context = getContext();

        // 1. Thermal
        ThermalResult thermal = measureThermal();

        // 2. Battery
        BatteryResult battery = measureBattery();

        // 3. Memory
        MemoryResult memory = measureMemory(context);

        // 4. Network
        NetworkResult network = measureNetwork(context);

        // 5. Storage
        StorageResult storage = measureStorage();

        // 6. CPU
        CpuResult cpu = measureCpu(context);

        // Weighted Overall Aggregation:
        // Thermal(3x) + Battery(2x) + Memory(2x) + Network(2x) + CPU(1x)
        float weightedSum = 0f;
        float totalWeight = 0f;

        if (thermal.level != LEVEL_UNKNOWN) {
            weightedSum += thermal.level * 3.0f;
            totalWeight += 3.0f;
        }
        if (battery.level != LEVEL_UNKNOWN) {
            weightedSum += battery.level * 2.0f;
            totalWeight += 2.0f;
        }
        if (memory.level != LEVEL_UNKNOWN) {
            weightedSum += memory.level * 2.0f;
            totalWeight += 2.0f;
        }
        if (network.level != LEVEL_UNKNOWN) {
            weightedSum += network.level * 2.0f;
            totalWeight += 2.0f;
        }
        if (cpu.level != LEVEL_UNKNOWN) {
            weightedSum += cpu.level * 1.0f;
            totalWeight += 1.0f;
        }

        int measuredOverall = totalWeight > 0 ? Math.max(LEVEL_LOW, (int) Math.floor(weightedSum / totalWeight)) : LEVEL_UNKNOWN;
        int stabilizedOverall = applyUpgradeHysteresis(measuredOverall);

        JSObject profile = new JSObject();
        profile.put("overallLevel", stabilizedOverall);
        profile.put("overallLevelName", getLevelName(stabilizedOverall));

        // Suggested Adaptive Profile
        String mode = "BALANCED";
        if (stabilizedOverall >= LEVEL_HIGH) {
            mode = "HIGH_PERFORMANCE";
        } else if (stabilizedOverall <= LEVEL_LOW || thermal.level <= LEVEL_LOW) {
            mode = "THERMAL_ECO_SAVE";
        }
        profile.put("adaptiveMode", mode);

        // Recommended polling delay in seconds
        int pollingIntervalSec = 15;
        if (stabilizedOverall >= LEVEL_HIGH && thermal.level >= LEVEL_HIGH) {
            pollingIntervalSec = 10;
        } else if (stabilizedOverall == LEVEL_AVERAGE) {
            pollingIntervalSec = 25;
        } else {
            pollingIntervalSec = 60; // Throttled / Low Battery
        }
        profile.put("recommendedPollingIntervalSec", pollingIntervalSec);

        // Sub-dimension objects
        JSObject thermalObj = new JSObject();
        thermalObj.put("level", thermal.level);
        thermalObj.put("levelName", getLevelName(thermal.level));
        thermalObj.put("statusString", thermal.statusString);
        thermalObj.put("headroom", Float.isNaN(thermal.headroom) ? null : (double) thermal.headroom);
        profile.put("thermal", thermalObj);

        JSObject batteryObj = new JSObject();
        batteryObj.put("level", battery.level);
        batteryObj.put("levelName", getLevelName(battery.level));
        batteryObj.put("percentage", battery.percentage);
        batteryObj.put("isCharging", battery.isCharging);
        profile.put("battery", batteryObj);

        JSObject memoryObj = new JSObject();
        memoryObj.put("level", memory.level);
        memoryObj.put("levelName", getLevelName(memory.level));
        memoryObj.put("totalRamGb", memory.totalRamGb);
        memoryObj.put("availRamGb", memory.availRamGb);
        memoryObj.put("heapUsedRatio", (double) memory.heapUsedRatio);
        memoryObj.put("isLowRamDevice", memory.isLowRamDevice);
        profile.put("memory", memoryObj);

        JSObject networkObj = new JSObject();
        networkObj.put("level", network.level);
        networkObj.put("levelName", getLevelName(network.level));
        networkObj.put("transport", network.transport);
        networkObj.put("downstreamKbps", network.downstreamKbps);
        profile.put("network", networkObj);

        JSObject storageObj = new JSObject();
        storageObj.put("level", storage.level);
        storageObj.put("levelName", getLevelName(storage.level));
        storageObj.put("freeGb", storage.freeGb);
        profile.put("storage", storageObj);

        JSObject cpuObj = new JSObject();
        cpuObj.put("level", cpu.level);
        cpuObj.put("levelName", getLevelName(cpu.level));
        cpuObj.put("cores", cpu.cores);
        profile.put("cpu", cpuObj);

        return profile;
    }

    private int applyUpgradeHysteresis(int measuredLevel) {
        long now = System.currentTimeMillis();
        if (lastReportedOverall == LEVEL_UNKNOWN || measuredLevel <= lastReportedOverall) {
            // Immediate downgrade on thermal or resource drop
            lastReportedOverall = measuredLevel;
            upgradeCandidateLevel = LEVEL_UNKNOWN;
            upgradeCandidateSinceMs = 0L;
            return measuredLevel;
        }

        // Candidate upgrade requires stability hold
        if (measuredLevel != upgradeCandidateLevel) {
            upgradeCandidateLevel = measuredLevel;
            upgradeCandidateSinceMs = now;
            return lastReportedOverall;
        }

        if (now - upgradeCandidateSinceMs >= UPGRADE_STABILITY_MS) {
            lastReportedOverall = measuredLevel;
            upgradeCandidateLevel = LEVEL_UNKNOWN;
            upgradeCandidateSinceMs = 0L;
            return measuredLevel;
        }

        return lastReportedOverall;
    }

    private static class ThermalResult {
        int level = LEVEL_UNKNOWN;
        String statusString = "UNKNOWN";
        float headroom = Float.NaN;
    }

    private ThermalResult measureThermal() {
        ThermalResult res = new ThermalResult();
        Context context = getContext();
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.Q) {
            res.level = LEVEL_UNKNOWN;
            res.statusString = "UNAVAILABLE_BELOW_API_29";
            return res;
        }

        PowerManager pm = (PowerManager) context.getSystemService(Context.POWER_SERVICE);
        if (pm == null) return res;

        try {
            int thermalStatus = pm.getCurrentThermalStatus();
            switch (thermalStatus) {
                case PowerManager.THERMAL_STATUS_NONE:
                    res.level = LEVEL_EXCELLENT;
                    res.statusString = "NONE";
                    break;
                case PowerManager.THERMAL_STATUS_LIGHT:
                    res.level = LEVEL_HIGH;
                    res.statusString = "LIGHT";
                    break;
                case PowerManager.THERMAL_STATUS_MODERATE:
                    res.level = LEVEL_AVERAGE;
                    res.statusString = "MODERATE";
                    break;
                case PowerManager.THERMAL_STATUS_SEVERE:
                    res.level = LEVEL_LOW;
                    res.statusString = "SEVERE";
                    break;
                case PowerManager.THERMAL_STATUS_CRITICAL:
                    res.level = LEVEL_LOW;
                    res.statusString = "CRITICAL";
                    break;
                case PowerManager.THERMAL_STATUS_EMERGENCY:
                    res.level = LEVEL_LOW;
                    res.statusString = "EMERGENCY";
                    break;
                case PowerManager.THERMAL_STATUS_SHUTDOWN:
                    res.level = LEVEL_LOW;
                    res.statusString = "SHUTDOWN";
                    break;
                default:
                    res.level = LEVEL_UNKNOWN;
                    res.statusString = "UNKNOWN";
            }

            // Android 11+ getThermalHeadroom forecast (Droid-Dex style headroom cap)
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
                try {
                    float headroom = pm.getThermalHeadroom(10);
                    res.headroom = headroom;
                    if (!Float.isNaN(headroom)) {
                        if (headroom >= 1.0f) {
                            res.level = Math.min(res.level, LEVEL_LOW);
                        } else if (headroom >= 0.95f) {
                            res.level = Math.min(res.level, LEVEL_AVERAGE);
                        } else if (headroom >= 0.85f) {
                            res.level = Math.min(res.level, LEVEL_HIGH);
                        }
                    }
                } catch (Exception ignored) {}
            }
        } catch (Exception e) {
            Log.w(TAG, "Thermal check error: " + e.getMessage());
        }
        return res;
    }

    private static class BatteryResult {
        int level = LEVEL_UNKNOWN;
        float percentage = -1f;
        boolean isCharging = false;
    }

    private BatteryResult measureBattery() {
        BatteryResult res = new BatteryResult();
        try {
            IntentFilter ifilter = new IntentFilter(Intent.ACTION_BATTERY_CHANGED);
            Intent batteryStatus = getContext().registerReceiver(null, ifilter);
            if (batteryStatus != null) {
                int level = batteryStatus.getIntExtra(BatteryManager.EXTRA_LEVEL, -1);
                int scale = batteryStatus.getIntExtra(BatteryManager.EXTRA_SCALE, -1);
                if (level >= 0 && scale > 0) {
                    res.percentage = (level * 100f) / scale;
                }

                int status = batteryStatus.getIntExtra(BatteryManager.EXTRA_STATUS, -1);
                res.isCharging = (status == BatteryManager.BATTERY_STATUS_CHARGING || status == BatteryManager.BATTERY_STATUS_FULL);

                if (res.percentage >= 80 || (res.isCharging && res.percentage >= 70)) {
                    res.level = LEVEL_EXCELLENT;
                } else if (res.percentage >= 55 || (res.isCharging && res.percentage >= 50)) {
                    res.level = LEVEL_HIGH;
                } else if (res.percentage >= 40 || (res.isCharging && res.percentage >= 35)) {
                    res.level = LEVEL_AVERAGE;
                } else if (res.percentage >= 0) {
                    res.level = LEVEL_LOW;
                }
            }
        } catch (Exception e) {
            Log.w(TAG, "Battery check error: " + e.getMessage());
        }
        return res;
    }

    private static class MemoryResult {
        int level = LEVEL_UNKNOWN;
        double totalRamGb = 0.0;
        double availRamGb = 0.0;
        float heapUsedRatio = 0.0f;
        boolean isLowRamDevice = false;
    }

    private MemoryResult measureMemory(Context context) {
        MemoryResult res = new MemoryResult();
        try {
            ActivityManager am = (ActivityManager) context.getSystemService(Context.ACTIVITY_SERVICE);
            if (am != null) {
                ActivityManager.MemoryInfo mi = new ActivityManager.MemoryInfo();
                am.getMemoryInfo(mi);

                res.totalRamGb = Math.round((mi.totalMem / (1024.0 * 1024.0 * 1024.0)) * 10.0) / 10.0;
                res.availRamGb = Math.round((mi.availMem / (1024.0 * 1024.0 * 1024.0)) * 10.0) / 10.0;
                res.isLowRamDevice = am.isLowRamDevice();

                // Base hardware tier
                if (res.totalRamGb >= 10.5) {
                    res.level = LEVEL_EXCELLENT;
                } else if (res.totalRamGb >= 6.9) {
                    res.level = LEVEL_HIGH;
                } else if (res.totalRamGb >= 2.8) {
                    res.level = LEVEL_AVERAGE;
                } else {
                    res.level = LEVEL_LOW;
                }

                // Runtime heap pressure adjustment
                Runtime rt = Runtime.getRuntime();
                long maxMem = rt.maxMemory();
                long usedMem = rt.totalMemory() - rt.freeMemory();
                if (maxMem > 0) {
                    res.heapUsedRatio = (float) usedMem / maxMem;
                    if (res.heapUsedRatio >= 0.90f || mi.lowMemory) {
                        res.level = LEVEL_LOW;
                    } else if (res.heapUsedRatio >= 0.75f) {
                        res.level = Math.max(LEVEL_LOW, res.level - 1);
                    }
                }
            }
        } catch (Exception e) {
            Log.w(TAG, "Memory check error: " + e.getMessage());
        }
        return res;
    }

    private static class NetworkResult {
        int level = LEVEL_UNKNOWN;
        String transport = "UNKNOWN";
        int downstreamKbps = 0;
    }

    private NetworkResult measureNetwork(Context context) {
        NetworkResult res = new NetworkResult();
        try {
            ConnectivityManager cm = (ConnectivityManager) context.getSystemService(Context.CONNECTIVITY_SERVICE);
            if (cm != null && Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                NetworkCapabilities nc = cm.getNetworkCapabilities(cm.getActiveNetwork());
                if (nc != null) {
                    res.downstreamKbps = nc.getLinkDownstreamBandwidthKbps();
                    if (nc.hasTransport(NetworkCapabilities.TRANSPORT_WIFI)) {
                        res.transport = "WIFI";
                        res.level = res.downstreamKbps >= 10000 ? LEVEL_EXCELLENT :
                                   res.downstreamKbps >= 4000 ? LEVEL_HIGH :
                                   res.downstreamKbps >= 1000 ? LEVEL_AVERAGE : LEVEL_LOW;
                    } else if (nc.hasTransport(NetworkCapabilities.TRANSPORT_CELLULAR)) {
                        res.transport = "CELLULAR";
                        res.level = res.downstreamKbps >= 15000 ? LEVEL_EXCELLENT :
                                   res.downstreamKbps >= 5000 ? LEVEL_HIGH :
                                   res.downstreamKbps >= 1500 ? LEVEL_AVERAGE : LEVEL_LOW;
                    } else {
                        res.transport = "OTHER";
                        res.level = LEVEL_AVERAGE;
                    }
                } else {
                    res.transport = "DISCONNECTED";
                    res.level = LEVEL_LOW;
                }
            }
        } catch (Exception e) {
            Log.w(TAG, "Network check error: " + e.getMessage());
        }
        return res;
    }

    private static class StorageResult {
        int level = LEVEL_UNKNOWN;
        double freeGb = 0.0;
    }

    private StorageResult measureStorage() {
        StorageResult res = new StorageResult();
        try {
            long usableBytes = Environment.getDataDirectory().getUsableSpace();
            res.freeGb = Math.round((usableBytes / (1024.0 * 1024.0 * 1024.0)) * 10.0) / 10.0;
            if (res.freeGb > 16) {
                res.level = LEVEL_EXCELLENT;
            } else if (res.freeGb > 8) {
                res.level = LEVEL_HIGH;
            } else if (res.freeGb > 4) {
                res.level = LEVEL_AVERAGE;
            } else if (res.freeGb > 0) {
                res.level = LEVEL_LOW;
            }
        } catch (Exception e) {
            Log.w(TAG, "Storage check error: " + e.getMessage());
        }
        return res;
    }

    private static class CpuResult {
        int level = LEVEL_AVERAGE;
        int cores = 1;
    }

    private CpuResult measureCpu(Context context) {
        CpuResult res = new CpuResult();
        try {
            res.cores = Runtime.getRuntime().availableProcessors();
            if (res.cores >= 8) {
                res.level = LEVEL_HIGH;
            } else if (res.cores >= 4) {
                res.level = LEVEL_AVERAGE;
            } else {
                res.level = LEVEL_LOW;
            }
        } catch (Exception ignored) {}
        return res;
    }

    private String getLevelName(int level) {
        switch (level) {
            case LEVEL_EXCELLENT: return "EXCELLENT";
            case LEVEL_HIGH: return "HIGH";
            case LEVEL_AVERAGE: return "AVERAGE";
            case LEVEL_LOW: return "LOW";
            default: return "UNKNOWN";
        }
    }
}
