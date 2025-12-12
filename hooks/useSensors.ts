
import { useState, useEffect, useCallback } from 'react';
import { SensorData } from '../types';

export const useSensors = (isEnabled: boolean) => {
  const [data, setData] = useState<SensorData>({
    compassHeading: 0,
  });
  const [permissionGranted, setPermissionGranted] = useState<boolean | null>(null);
  const [needsPermission, setNeedsPermission] = useState(false);

  // Check if permission is needed (iOS 13+)
  useEffect(() => {
    if (typeof (DeviceOrientationEvent as any).requestPermission === 'function') {
      setNeedsPermission(true);
      setPermissionGranted(false);
    } else {
      setNeedsPermission(false);
      setPermissionGranted(true);
    }
  }, []);

  const handleOrientation = useCallback((event: DeviceOrientationEvent) => {
    let heading = 0;

    // iOS Webkit property
    if ((event as any).webkitCompassHeading) {
      heading = (event as any).webkitCompassHeading;
    } else if ((event as any).alpha !== null) {
      // Android: 'deviceorientationabsolute' provides absolute alpha relative to North.
      // Standard 'deviceorientation' might be relative.
      // Heading is clockwise, alpha is counter-clockwise rotation from North.
      heading = 360 - (event.alpha as number);
    }

    // Normalize to 0-360
    heading = (heading + 360) % 360;

    setData(prev => ({ ...prev, compassHeading: heading }));
  }, []);

  const requestAccess = async () => {
    if (typeof (DeviceOrientationEvent as any).requestPermission === 'function') {
      try {
        const response = await (DeviceOrientationEvent as any).requestPermission();
        if (response === 'granted') {
          setPermissionGranted(true);
        } else {
          alert('Compass permission denied. Please allow sensor access in settings.');
          setPermissionGranted(false);
        }
      } catch (e) {
        console.error(e);
      }
    } else {
      setPermissionGranted(true);
    }
  };

  useEffect(() => {
    if (isEnabled && permissionGranted) {
      // Prioritize absolute orientation for Android
      // Cast to any to avoid TS narrowing window to never if it thinks the property doesn't exist on Window
      const win = window as any;
      if ('ondeviceorientationabsolute' in win) {
        win.addEventListener('deviceorientationabsolute', handleOrientation as any);
      } else {
        window.addEventListener('deviceorientation', handleOrientation);
      }

      return () => {
        if ('ondeviceorientationabsolute' in win) {
          win.removeEventListener('deviceorientationabsolute', handleOrientation as any);
        } else {
          window.removeEventListener('deviceorientation', handleOrientation);
        }
      };
    }
  }, [isEnabled, permissionGranted, handleOrientation]);

  return { sensorData: data, requestSensorAccess: requestAccess, permissionGranted, needsPermission };
};
