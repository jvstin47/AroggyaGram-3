import { useState, useEffect } from 'react';
import { AroggyaDexService, type AroggyaDexProfile, PerformanceLevel } from '@/services/performance/aroggyaDex.service';

export const useAroggyaDex = () => {
  const service = AroggyaDexService.getInstance();
  const [profile, setProfile] = useState<AroggyaDexProfile>(service.getProfile());

  useEffect(() => {
    const unsubscribe = service.subscribe((newProfile) => {
      setProfile(newProfile);
    });
    return unsubscribe;
  }, [service]);

  return {
    profile,
    refresh: () => service.refresh(),
    isThrottled: profile.thermal.level <= PerformanceLevel.AVERAGE || profile.adaptiveMode === 'THERMAL_ECO_SAVE',
    isEcoMode: profile.adaptiveMode === 'THERMAL_ECO_SAVE',
    shouldSuppressAnimations: service.shouldSuppressAnimations(),
    getOptimizedImageUrl: (url: string, width?: number) => service.getOptimizedImageUrl(url, width),
    recommendedPollingSec: profile.recommendedPollingIntervalSec
  };
};
