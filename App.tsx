
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useGeolocation } from './hooks/useGeolocation';
import { useSensors } from './hooks/useSensors';
import { fetchWeatherAndPressure, resolveNavigationRequest, analyzeChargingBill, diagnoseVehicleIssue, getTirePressureAdvice, getExtremeWeatherAlert, BillAnalysisResult } from './services/geminiService';
import { playStartupSound, playShutterSound, playSuccessSound, playErrorSound, playNotificationSound } from './services/audioService';
import { WeatherData, AppState, TripLog, ChargingLog, VehicleProfile, NavigationResult, TrafficStatus, DiagnosticRecord } from './types';
import { VehicleSetupModal } from './components/VehicleSetupModal';
import { StatWidget } from './components/StatWidget';
import { Compass } from './components/Compass';
import { WeatherCard } from './components/WeatherCard';

// --- Icons ---
const Icons = {
  Record: () => <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" /></svg>,
  Charge: () => <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>,
  History: () => <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" /></svg>,
  Trash: () => <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1-1z" /></svg>,
  Close: () => <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>,
  Car: () => <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" /></svg>,
  Mic: () => <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" /></svg>,
  Nav: () => <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" /></svg>,
  Tool: () => <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /></svg>,
  Alert: () => <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>,
  Camera: () => <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" /></svg>,
  Stop: () => <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 10a1 1 0 011-1h4a1 1 0 011 1v4a1 1 0 01-1 1h-4a1 1 0 01-1-1v-4z" /></svg>,
  Edit: () => <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" /></svg>,
  Map: () => <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" /></svg>,
  Trip: () => <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>
};

const TrafficPill: React.FC<{ status: TrafficStatus }> = ({ status }) => {
  const colors = {
    clear: 'bg-green-500 shadow-[0_0_15px_rgba(34,197,94,0.6)]',
    slow: 'bg-yellow-500 shadow-[0_0_15px_rgba(234,179,8,0.6)]',
    congested: 'bg-red-500 shadow-[0_0_15px_rgba(239,68,68,0.6)]'
  };
  const labels = {
      clear: '畅通',
      slow: '缓慢',
      congested: '拥堵'
  }
  return <div className={`w-2 h-16 rounded-full ${colors[status]} transition-all duration-500`} title={`路况: ${labels[status]}`}></div>;
};

// Helper for throttling
function calcDist(lat1: number, lon1: number, lat2: number, lon2: number) {
  const R = 6371; 
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
            Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * 
            Math.sin(dLon/2) * Math.sin(dLon/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
  return R * c; // Distance in km
}

interface ActiveTrip {
  startTime: number;
  startLat: number;
  startLng: number;
  startAddress: string;
}

// --- Main App ---
export default function App() {
  const [appState, setAppState] = useState<AppState>(AppState.IDLE);
  const [weather, setWeather] = useState<WeatherData | null>(null);
  const [weatherLoading, setWeatherLoading] = useState(false);
  const [logs, setLogs] = useState<TripLog[]>([]);
  const [chargingLogs, setChargingLogs] = useState<ChargingLog[]>([]);
  const [vehicleProfile, setVehicleProfile] = useState<VehicleProfile | null>(null);
  const [showSetup, setShowSetup] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [showServiceCenter, setShowServiceCenter] = useState(false);
  const [trafficStatus, setTrafficStatus] = useState<TrafficStatus>('clear');
  const [navDestination, setNavDestination] = useState<NavigationResult | null>(null);
  const [weatherAlert, setWeatherAlert] = useState<string | null>(null);
  
  // Trip Automation State
  const [activeTrip, setActiveTrip] = useState<ActiveTrip | null>(null);
  const autoStopTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Voice recording state
  const [isRecording, setIsRecording] = useState(false);
  const [isProcessingVoice, setIsProcessingVoice] = useState(false);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);

  // Optimization: Track last update to throttle API calls
  const lastWeatherRef = useRef<{lat: number, lng: number, time: number} | null>(null);

  const { coords } = useGeolocation(true);
  const { sensorData, requestSensorAccess, needsPermission, permissionGranted } = useSensors(true);

  // Load Data
  useEffect(() => {
    const savedProfile = localStorage.getItem('vehicle_profile');
    if (savedProfile) {
        try {
            setVehicleProfile(JSON.parse(savedProfile));
        } catch (e) {
            console.error("Failed to load profile", e);
        }
    }
    
    const savedLogs = localStorage.getItem('trip_logs');
    if (savedLogs) setLogs(JSON.parse(savedLogs));

    const savedCharges = localStorage.getItem('charging_logs');
    if (savedCharges) setChargingLogs(JSON.parse(savedCharges));

    playStartupSound();
  }, []);

  // Weather & Alerts - Throttled
  const updateWeather = useCallback(async (force = false) => {
    if (!coords) return;
    
    const now = Date.now();
    let shouldUpdate = force || !weather;

    if (!shouldUpdate && lastWeatherRef.current) {
        const dist = calcDist(coords.latitude, coords.longitude, lastWeatherRef.current.lat, lastWeatherRef.current.lng);
        const timeDiff = now - lastWeatherRef.current.time;
        // Update if moved > 0.5km or elapsed > 5 mins (300,000ms)
        if (dist > 0.5 || timeDiff > 300000) {
            shouldUpdate = true;
        }
    } else if (!lastWeatherRef.current) {
        shouldUpdate = true;
    }

    if (!shouldUpdate) return;

    setWeatherLoading(true);
    try {
      const data = await fetchWeatherAndPressure(coords.latitude, coords.longitude);
      setWeather(data);
      lastWeatherRef.current = { lat: coords.latitude, lng: coords.longitude, time: now };
      
      const alertMsg = getExtremeWeatherAlert(data.condition);
      setWeatherAlert(alertMsg);

      if (data.traffic) {
          const t = data.traffic.toLowerCase();
          if (t.includes('congested') || t.includes('heavy') || t.includes('jam') || t.includes('拥堵') || t.includes('堵')) setTrafficStatus('congested');
          else if (t.includes('busy') || t.includes('slow') || t.includes('moderate') || t.includes('缓行') || t.includes('忙')) setTrafficStatus('slow');
          else setTrafficStatus('clear');
      }

    } catch (e) {
      console.error(e);
    } finally {
      setWeatherLoading(false);
    }
  }, [coords, weather]);

  useEffect(() => {
    if (coords) updateWeather();
  }, [coords, updateWeather]);

  // --- Automatic Trip Logic ---
  useEffect(() => {
    if (!coords || !coords.speed) return;

    const speedKmh = coords.speed * 3.6;

    // 1. Auto Start: Speed >= 10 km/h (approx 2.78 m/s)
    if (!activeTrip && speedKmh >= 10) {
        const locationName = weather?.locationName || `纬度: ${coords.latitude.toFixed(4)}, 经度: ${coords.longitude.toFixed(4)}`;
        setActiveTrip({
            startTime: Date.now(),
            startLat: coords.latitude,
            startLng: coords.longitude,
            startAddress: locationName
        });
        playNotificationSound(); // Notify user trip started
        // Force weather update to get fresh start address
        updateWeather(true);
    }

    // 2. Auto Stop Monitoring: If active, monitor for low speed
    if (activeTrip) {
        if (speedKmh < 5) {
            // If dropping below 5km/h, ensure timer is running
            if (!autoStopTimerRef.current) {
                // console.log("Speed low, starting 5m auto-stop timer");
                autoStopTimerRef.current = setTimeout(() => {
                    finishTrip();
                }, 5 * 60 * 1000); // 5 minutes
            }
        } else {
            // If speed recovers above 5km/h, clear any pending stop timer
            if (autoStopTimerRef.current) {
                // console.log("Speed recovered, clearing timer");
                clearTimeout(autoStopTimerRef.current);
                autoStopTimerRef.current = null;
            }
        }
    }
  }, [coords?.speed, activeTrip, weather, coords]); // Dependencies essential for monitoring

  const finishTrip = (manual = false) => {
      if (!activeTrip || !coords) return;
      
      // Clear timer if exists
      if (autoStopTimerRef.current) {
          clearTimeout(autoStopTimerRef.current);
          autoStopTimerRef.current = null;
      }

      const endTime = Date.now();
      const distance = calcDist(activeTrip.startLat, activeTrip.startLng, coords.latitude, coords.longitude);
      const endLocation = weather?.locationName || `纬度: ${coords.latitude.toFixed(4)}, 经度: ${coords.longitude.toFixed(4)}`;

      const newLog: TripLog = {
          id: crypto.randomUUID(),
          timestamp: activeTrip.startTime,
          endTime: endTime,
          type: 'TRIP',
          address: activeTrip.startAddress, // Start Location
          endAddress: endLocation,          // End Location
          latitude: activeTrip.startLat,    // Keep start coords for reference
          longitude: activeTrip.startLng,
          altitude: coords.altitude,
          temperature: weather?.temperature || '--',
          condition: weather?.condition || '--',
          pressure: weather?.pressure || '--',
          heading: String(Math.round(sensorData.compassHeading)),
          speed: 0, // Finished
          distanceKm: parseFloat(distance.toFixed(1)),
          durationSeconds: Math.floor((endTime - activeTrip.startTime) / 1000),
          vehicleModel: vehicleProfile?.model
      };

      const updatedLogs = [newLog, ...logs];
      setLogs(updatedLogs);
      localStorage.setItem('trip_logs', JSON.stringify(updatedLogs));
      setActiveTrip(null);
      
      if (manual) playSuccessSound();
      else playNotificationSound(); // Distinct sound for auto-stop? Re-using notification for now.
      
      // Refresh weather for accurate end location name
      updateWeather(true);
  };

  const updateLogNote = (id: string, note: string) => {
      const updated = logs.map(l => l.id === id ? { ...l, notes: note } : l);
      setLogs(updated);
      localStorage.setItem('trip_logs', JSON.stringify(updated));
  };

  // Battery Drain Simulation (based on speed)
  useEffect(() => {
    if (vehicleProfile && coords?.speed && coords.speed > 0) {
       const timer = setInterval(() => {
           // Reduce 0.1% every 5 seconds if moving > 10km/h
           if (coords.speed! > 2.7) { 
               setVehicleProfile(prev => {
                   if (!prev) return null;
                   const newPct = Math.max(0, prev.currentBatteryPercent - 0.1);
                   const newProfile = { ...prev, currentBatteryPercent: Number(newPct.toFixed(1)) };
                   localStorage.setItem('vehicle_profile', JSON.stringify(newProfile));
                   return newProfile;
               });
           }
       }, 5000);
       return () => clearInterval(timer);
    }
  }, [vehicleProfile, coords?.speed]);

  // Actions
  const handleSaveProfile = (profile: VehicleProfile) => {
    try {
        setVehicleProfile(profile);
        localStorage.setItem('vehicle_profile', JSON.stringify(profile));
        setShowSetup(false);
        playSuccessSound();
    } catch (e) {
        console.error("Save failed", e);
        alert("保存失败，请重试");
    }
  };

  const handleSnapshot = () => {
    // 1. Check if GPS is ready
    if (!coords) {
        playErrorSound();
        alert("GPS 尚未锁定，无法记录位置。请稍等或移动到开阔地带。");
        return;
    }
    
    playShutterSound();
    
    // 2. Safe Fallback for address if weather API hasn't returned yet
    const currentAddress = weather?.locationName || `纬度: ${coords.latitude.toFixed(4)}, 经度: ${coords.longitude.toFixed(4)}`;

    const newLog: TripLog = {
      id: crypto.randomUUID(),
      timestamp: Date.now(),
      type: 'SNAPSHOT',
      address: currentAddress,
      latitude: coords.latitude,
      longitude: coords.longitude,
      altitude: coords.altitude,
      temperature: weather?.temperature || '--',
      condition: weather?.condition || '--',
      pressure: weather?.pressure || '--',
      heading: String(Math.round(sensorData.compassHeading)),
      speed: coords.speed || 0,
      vehicleModel: vehicleProfile?.model
    };
    
    const updatedLogs = [newLog, ...logs];
    setLogs(updatedLogs);
    localStorage.setItem('trip_logs', JSON.stringify(updatedLogs));
    
    // 3. Force update to refine the address for next time or UI
    updateWeather(true);
  };

  // --- Voice Nav Logic ---
  const handleNavClick = async () => {
    if (isRecording) {
        stopRecording();
    } else {
        startRecording();
    }
  };

  const startRecording = async () => {
    try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        const mediaRecorder = new MediaRecorder(stream);
        mediaRecorderRef.current = mediaRecorder;
        audioChunksRef.current = [];

        mediaRecorder.ondataavailable = (event) => {
            if (event.data.size > 0) {
                audioChunksRef.current.push(event.data);
            }
        };

        mediaRecorder.onstop = processAudio;
        mediaRecorder.start();
        setIsRecording(true);
        playNotificationSound();
    } catch (err) {
        console.error("Mic access error:", err);
        alert("无法访问麦克风，请在浏览器设置中允许权限。");
    }
  };

  const stopRecording = () => {
      if (mediaRecorderRef.current && isRecording) {
          mediaRecorderRef.current.stop();
          mediaRecorderRef.current.stream.getTracks().forEach(track => track.stop());
          setIsRecording(false);
          playSuccessSound(); // Feedback for stop
      }
  };

  const processAudio = async () => {
      if (!coords) {
          alert("GPS信号不足，无法导航");
          return;
      }
      setIsProcessingVoice(true);
      const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
      
      const reader = new FileReader();
      reader.readAsDataURL(audioBlob);
      reader.onloadend = async () => {
          const base64Audio = reader.result as string;
          try {
              const result = await resolveNavigationRequest(base64Audio, coords.latitude, coords.longitude, audioBlob.type);
              setNavDestination(result);
              playSuccessSound();
          } catch (e) {
              console.error("Nav Error", e);
              playErrorSound();
              alert("无法识别指令，请重试");
          } finally {
              setIsProcessingVoice(false);
          }
      };
  };

  // Add Charging Log
  const addChargingLog = (log: ChargingLog) => {
      const updated = [log, ...chargingLogs];
      setChargingLogs(updated);
      localStorage.setItem('charging_logs', JSON.stringify(updated));
      // Auto top up battery if charged recently
      if (vehicleProfile) {
          const newProfile = { ...vehicleProfile, currentBatteryPercent: 100 }; // Assume full charge
          setVehicleProfile(newProfile);
          localStorage.setItem('vehicle_profile', JSON.stringify(newProfile));
      }
      playSuccessSound();
  };

  const handleServiceCenterClick = () => {
      if (!vehicleProfile) {
          alert("请先设置车辆信息");
          setShowSetup(true);
      } else {
          setShowServiceCenter(true);
      }
  };

  const speedKmh = coords?.speed ? Math.round(coords.speed * 3.6) : 0;
  const altitude = coords?.altitude ? Math.round(coords.altitude) : 0;
  const battery = vehicleProfile?.currentBatteryPercent || 0;
  const range = vehicleProfile ? Math.round(vehicleProfile.maxRangeKm * (battery / 100)) : 0;
  const pressure = weather?.pressure ? weather.pressure.replace(' hPa', '') : '--';
  const speedLimit = weather?.speedLimit || 0;
  const isOverspeed = speedLimit > 0 && speedKmh > speedLimit;

  return (
    <div className="h-screen w-screen bg-black text-white overflow-hidden relative font-sans selection:bg-ios-green/30 flex flex-col">
      
      <div className="absolute inset-0 z-0 opacity-20 pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] rounded-full bg-ios-blue blur-[120px]" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] rounded-full bg-ios-green blur-[120px]" />
      </div>

      {/* --- Recording Overlay --- */}
      {isRecording && (
          <div className="absolute inset-x-0 top-24 z-50 flex justify-center animate-fade-in pointer-events-none">
              <div className="bg-red-500 text-white px-6 py-2 rounded-full shadow-lg flex items-center space-x-3 animate-pulse">
                  <div className="w-2 h-2 bg-white rounded-full"></div>
                  <span className="font-bold">正在聆听... (再次点击停止)</span>
              </div>
          </div>
      )}
       {isProcessingVoice && (
          <div className="absolute inset-x-0 top-24 z-50 flex justify-center animate-fade-in pointer-events-none">
              <div className="bg-ios-blue text-white px-6 py-2 rounded-full shadow-lg flex items-center space-x-3">
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  <span className="font-bold">分析指令中...</span>
              </div>
          </div>
      )}

      {/* --- Active Trip Indicator --- */}
      {activeTrip && (
          <div className="absolute inset-x-0 top-28 z-40 flex justify-center animate-fade-in">
              <div className="bg-green-600/90 backdrop-blur text-white pl-4 pr-2 py-1.5 rounded-full shadow-glow flex items-center space-x-3 border border-green-400/30">
                   <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse-fast shadow-glow-red"></div>
                   <span className="text-xs font-bold tracking-wide">录制中</span>
                   <div className="h-4 w-[1px] bg-white/30"></div>
                   <span className="text-xs font-mono">{Math.floor((Date.now() - activeTrip.startTime) / 60000)} 分钟</span>
                   <button onClick={() => finishTrip(true)} className="bg-white/20 hover:bg-white/30 rounded-full p-1 ml-2">
                      <Icons.Stop />
                   </button>
              </div>
          </div>
      )}

      {/* --- Header --- */}
      <div className="flex-none relative z-20 pt-10 px-6 flex justify-between items-center bg-black/40 backdrop-blur-sm border-b border-white/5 pb-2">
        <div>
           <h1 className="text-sm font-bold text-ios-subtext uppercase tracking-[0.2em]">智驾助手</h1>
           <div className="flex items-center space-x-2 mt-1">
             <div className={`w-2 h-2 rounded-full ${coords ? 'bg-green-500 animate-pulse' : 'bg-red-500'}`} />
             <span className="text-xs text-ios-subtext font-mono">
                {coords ? `GPS: ${Math.round(coords.accuracy)}米` : '定位中...'}
             </span>
           </div>
        </div>
        
        <div className="flex items-center space-x-3">
            <button 
                onClick={() => setShowHistory(true)}
                className="p-2.5 bg-ios-card/80 backdrop-blur-md rounded-full text-white active:scale-95 transition-transform"
            >
                <Icons.History />
            </button>
            <button onClick={handleServiceCenterClick} className="p-2.5 bg-ios-card/80 backdrop-blur-md rounded-full text-white active:scale-95 transition-transform border border-white/5 relative">
                <Icons.Tool />
                {battery < 20 && <div className="absolute top-0 right-0 w-3 h-3 bg-red-500 rounded-full animate-ping"></div>}
            </button>
            <button onClick={() => setShowSetup(true)} className="p-2.5 bg-ios-card/80 backdrop-blur-md rounded-full text-white active:scale-95 transition-transform border border-white/5">
                {vehicleProfile?.photoUrl ? (
                    <img src={vehicleProfile.photoUrl} className="w-6 h-6 rounded-full object-cover" alt="car" />
                ) : <Icons.Car />}
            </button>
        </div>
      </div>

      {/* --- Telemetry Status Bar --- */}
      <div className="flex-none relative z-20 grid grid-cols-3 gap-1 px-4 py-3 bg-white/5 border-b border-white/5">
          <div className="flex flex-col items-center border-r border-white/5">
              <span className="text-[10px] text-ios-subtext uppercase tracking-wider">海拔</span>
              <span className="text-xl font-mono font-bold text-ios-blue">{altitude}<small className="text-xs text-gray-500 ml-0.5">m</small></span>
          </div>
          <div className="flex flex-col items-center border-r border-white/5">
              <span className="text-[10px] text-ios-subtext uppercase tracking-wider">气压</span>
              <span className="text-xl font-mono font-bold text-white">{pressure}<small className="text-xs text-gray-500 ml-0.5">hPa</small></span>
          </div>
          <div className="flex flex-col items-center">
              <span className="text-[10px] text-ios-subtext uppercase tracking-wider">方向</span>
              <span className="text-xl font-mono font-bold text-orange-400">{Math.round(sensorData.compassHeading)}°</span>
          </div>
      </div>

      {/* --- Alert Banners --- */}
      <div className="flex-none relative z-10 px-6 pt-2 space-y-2">
          {weatherAlert && (
              <div className="bg-red-900/40 border border-red-500/30 p-2 rounded-lg flex items-center space-x-3 animate-fade-in">
                  <Icons.Alert />
                  <span className="text-xs font-bold text-red-100">{weatherAlert}</span>
              </div>
          )}
          {battery < 20 && vehicleProfile && (
              <div className="bg-yellow-900/40 border border-yellow-500/30 p-2 rounded-lg flex items-center space-x-3 animate-pulse">
                  <Icons.Charge />
                  <span className="text-xs font-bold text-yellow-100">电量低 ({battery}%).</span>
              </div>
          )}
      </div>

      {/* --- Main Dashboard --- */}
      <main className="flex-1 relative z-10 overflow-y-auto px-6 pb-48 no-scrollbar space-y-6 pt-4">
        
        {/* Speedometer & Speed Limit */}
        <div className="flex flex-col justify-center items-center py-6 relative">
            {/* Speed Limit Indicator - Positioned relative to speedo */}
            {speedLimit > 0 && (
                <div className={`absolute top-4 right-8 w-16 h-16 rounded-full border-[6px] border-red-600 bg-white flex items-center justify-center shadow-lg ${isOverspeed ? 'animate-pulse' : ''}`}>
                    <span className="text-2xl font-bold text-black tracking-tighter">{speedLimit}</span>
                </div>
            )}
            
            <h1 className={`text-[9rem] leading-none font-black tracking-tighter tabular-nums bg-gradient-to-b from-white to-white/50 bg-clip-text text-transparent drop-shadow-2xl landscape:text-[7rem] transition-all duration-300 ${isOverspeed ? 'drop-shadow-[0_0_30px_rgba(239,68,68,0.8)]' : ''}`}>
                {speedKmh}
            </h1>
            <span className={`text-xl font-medium tracking-widest mt-[-10px] ${isOverspeed ? 'text-red-500 font-bold' : 'text-ios-subtext'}`}>
                KM/H
            </span>
        </div>

        {/* Navigation Info */}
        {navDestination && (
            <div className="bg-ios-blue/20 border border-ios-blue/30 rounded-2xl p-4 flex items-center justify-between animate-fade-in">
                <div>
                    <div className="text-xs text-ios-blue font-bold uppercase mb-1">正在导航至</div>
                    <div className="font-bold text-lg">{navDestination.destinationName}</div>
                    <div className="text-xs text-ios-blue/80 truncate max-w-[200px]">{navDestination.address}</div>
                </div>
                <div className="p-3 bg-ios-blue rounded-xl"><Icons.Nav /></div>
            </div>
        )}

        {/* --- MOVED UP: Animated Battery Widget --- */}
        {vehicleProfile && (
            <div className="bg-ios-card rounded-[24px] p-5 border border-white/5 relative overflow-hidden group">
                <div className="absolute inset-0 bg-white/5 z-0">
                    <div 
                        className={`h-full transition-all duration-1000 ease-out ${battery < 20 ? 'bg-red-500/20' : 'bg-green-500/20'}`} 
                        style={{ width: `${battery}%` }}
                    />
                </div>
                <div className="relative z-10 flex items-center justify-between">
                    <div>
                        <div className="text-xs text-ios-subtext font-bold uppercase mb-1">续航预估</div>
                        <div className={`text-3xl font-bold ${battery < 20 ? 'text-red-500' : 'text-ios-green'}`}>
                            {range} <span className="text-lg text-white/50">km</span>
                        </div>
                    </div>
                    <div className="h-10 w-[1px] bg-white/10 mx-4"></div>
                    <div className="text-right">
                        <div className="text-xs text-ios-subtext font-bold uppercase mb-1">电量</div>
                        <div className="text-3xl font-bold">{battery}%</div>
                    </div>
                </div>
            </div>
        )}

        {/* Info Grid - Compass & Weather */}
        <div className="flex flex-col gap-4">
             {/* Compass reduced height since number is in top bar */}
             <div className="bg-ios-card rounded-[24px] p-4 flex items-center justify-between border border-white/5" onClick={requestSensorAccess}>
                <div className="flex flex-col">
                    <span className="text-xs text-ios-subtext font-bold uppercase">指南针</span>
                    {!permissionGranted && needsPermission && <span className="text-[10px] text-blue-400">点击授权</span>}
                    <span className="text-2xl font-bold text-white mt-1">
                        {sensorData.compassHeading > 337.5 || sensorData.compassHeading <= 22.5 ? '北' :
                         sensorData.compassHeading > 22.5 && sensorData.compassHeading <= 67.5 ? '东北' :
                         sensorData.compassHeading > 67.5 && sensorData.compassHeading <= 112.5 ? '东' :
                         sensorData.compassHeading > 112.5 && sensorData.compassHeading <= 157.5 ? '东南' :
                         sensorData.compassHeading > 157.5 && sensorData.compassHeading <= 202.5 ? '南' :
                         sensorData.compassHeading > 202.5 && sensorData.compassHeading <= 247.5 ? '西南' :
                         sensorData.compassHeading > 247.5 && sensorData.compassHeading <= 292.5 ? '西' : '西北'}
                    </span>
                </div>
                <div className="w-16 h-16 rounded-full border-2 border-ios-subtext/30 flex items-center justify-center relative">
                    <div className="absolute w-1 h-2 bg-red-500 top-0 -mt-1"></div>
                    <div 
                        className="w-10 h-1 bg-white rounded-full transition-transform duration-300"
                        style={{ transform: `rotate(${sensorData.compassHeading}deg)` }}
                    ></div>
                </div>
            </div>

            {/* --- MOVED DOWN: Weather --- */}
            <WeatherCard weather={weather} loading={weatherLoading} onRefresh={() => updateWeather(true)} />
        </div>
      </main>

      {/* --- Thumb Controls --- */}
      <div className="fixed right-0 top-1/2 -translate-y-1/2 z-30 flex flex-col items-end pr-1 gap-2">
         <TrafficPill status={trafficStatus} />
      </div>

      <div className="fixed bottom-0 left-0 right-0 z-30 px-6 pb-8 pt-12 bg-gradient-to-t from-black via-black/90 to-transparent pointer-events-none">
         <div className="flex justify-between items-end pointer-events-auto">
             <button 
                onClick={handleNavClick} 
                className={`w-14 h-14 rounded-full border border-white/10 flex items-center justify-center text-white shadow-lg active:scale-90 transition-all ${isRecording ? 'bg-red-500 animate-pulse' : 'bg-ios-cardLight'}`}
            >
                 <Icons.Mic />
             </button>
             <button onClick={handleSnapshot} className="group flex items-center justify-center space-x-2 bg-white text-black pl-5 pr-6 py-4 rounded-full shadow-[0_0_30px_rgba(255,255,255,0.3)] active:scale-95 transition-all">
                <div className="w-3 h-3 rounded-full bg-red-500 animate-pulse-fast"></div>
                <span className="font-bold text-lg tracking-wide">位置打卡</span>
             </button>
         </div>
      </div>

      {/* --- Modals --- */}
      <VehicleSetupModal isOpen={showSetup} onClose={() => setShowSetup(false)} onSave={handleSaveProfile} initialProfile={vehicleProfile}/>
      
      {showServiceCenter && vehicleProfile && (
          <ServiceCenter 
            onClose={() => setShowServiceCenter(false)} 
            profile={vehicleProfile} 
            setProfile={setVehicleProfile}
            chargingLogs={chargingLogs}
            addChargingLog={addChargingLog}
            weatherTemp={weather?.temperature}
          />
      )}

      {showHistory && (
        <HistoryView 
            logs={logs} 
            onClose={() => setShowHistory(false)} 
            onClear={() => { setLogs([]); localStorage.removeItem('trip_logs'); }} 
            onUpdateNote={updateLogNote}
        />
      )}
    </div>
  );
}

// --- History Sub-component ---
function HistoryView({ logs, onClose, onClear, onUpdateNote }: { logs: TripLog[], onClose: () => void, onClear: () => void, onUpdateNote: (id: string, n: string) => void }) {
    const [editingId, setEditingId] = useState<string | null>(null);
    const [tempNote, setTempNote] = useState('');
    const [activeTab, setActiveTab] = useState<'trips' | 'snapshots'>('trips');

    const startEdit = (log: TripLog) => {
        setEditingId(log.id);
        setTempNote(log.notes || '');
    };

    const saveEdit = (id: string) => {
        onUpdateNote(id, tempNote);
        setEditingId(null);
    };

    const filteredLogs = logs.filter(l => activeTab === 'trips' ? l.type === 'TRIP' : l.type === 'SNAPSHOT');

    return (
        <div className="fixed inset-0 z-50 bg-black/95 backdrop-blur-xl animate-fade-in flex flex-col">
            <div className="flex justify-between items-center p-6 border-b border-white/10 bg-[#1C1C1E]">
                <h2 className="text-xl font-bold">历史记录</h2>
                <div className="flex space-x-4">
                     {logs.length > 0 && (
                        <button onClick={onClear} className="text-red-500 p-2">
                            <Icons.Trash />
                        </button>
                     )}
                     <button onClick={onClose} className="p-2 bg-ios-card rounded-full">
                        <Icons.Close />
                     </button>
                </div>
            </div>

            {/* Tabs */}
            <div className="flex p-4 gap-4 bg-[#121212]">
                <button 
                    onClick={() => setActiveTab('trips')} 
                    className={`flex-1 py-3 rounded-xl font-bold transition-all ${activeTab === 'trips' ? 'bg-green-600 text-white shadow-glow' : 'bg-white/5 text-gray-500'}`}
                >
                    <div className="flex items-center justify-center gap-2">
                        <Icons.Trip /> 行程记录
                    </div>
                </button>
                <button 
                    onClick={() => setActiveTab('snapshots')} 
                    className={`flex-1 py-3 rounded-xl font-bold transition-all ${activeTab === 'snapshots' ? 'bg-ios-blue text-white shadow-glow' : 'bg-white/5 text-gray-500'}`}
                >
                     <div className="flex items-center justify-center gap-2">
                        <Icons.Map /> 位置快照
                    </div>
                </button>
            </div>
            
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
                {filteredLogs.length === 0 ? (
                    <div className="text-center text-ios-subtext mt-20">
                        <p>{activeTab === 'trips' ? '暂无行程记录' : '暂无位置快照'}</p>
                        {activeTab === 'trips' ? (
                             <p className="text-sm mt-2 text-gray-500">驾驶速度超过 10km/h 时自动开始记录。</p>
                        ) : (
                             <p className="text-sm mt-2 text-gray-500">点击主页下方的 位置打卡 按钮记录当前位置。</p>
                        )}
                    </div>
                ) : (
                    filteredLogs.map(log => (
                        <div key={log.id} className={`bg-ios-card rounded-2xl p-4 border-l-4 ${log.type === 'TRIP' ? 'border-green-500' : 'border-ios-blue'} shadow-lg`}>
                            <div className="flex justify-between items-start mb-2">
                                <span className="text-xs font-mono text-ios-subtext">
                                    {new Date(log.timestamp).toLocaleString()}
                                </span>
                                {log.type === 'SNAPSHOT' && log.altitude && (
                                    <span className="text-xs font-mono bg-white/5 px-2 py-0.5 rounded text-ios-blue">海拔: {Math.round(log.altitude)}m</span>
                                )}
                            </div>
                            
                            <div className="font-bold text-lg mb-1">{log.address}</div>
                            {log.type === 'TRIP' && log.endAddress && (
                                <div className="text-sm text-ios-subtext mb-2 flex items-center">
                                    <span className="mr-2">➔</span>
                                    {log.endAddress}
                                </div>
                            )}

                            {/* Note Section */}
                            {editingId === log.id ? (
                                <div className="mt-2 flex flex-col gap-2">
                                    <textarea 
                                        value={tempNote}
                                        onChange={(e) => setTempNote(e.target.value)}
                                        className="w-full bg-white/5 rounded-lg p-2 text-sm text-white focus:outline-none focus:ring-1 focus:ring-green-500"
                                        placeholder="添加备注..."
                                        rows={2}
                                    />
                                    <div className="flex justify-end gap-2">
                                        <button onClick={() => setEditingId(null)} className="text-xs text-gray-400 px-3 py-1">取消</button>
                                        <button onClick={() => saveEdit(log.id)} className="text-xs bg-green-600 px-3 py-1 rounded text-white">保存</button>
                                    </div>
                                </div>
                            ) : (
                                <div className="mt-2">
                                    {log.notes ? (
                                        <p className="text-sm text-gray-300 bg-white/5 p-2 rounded-lg italic cursor-pointer" onClick={() => startEdit(log)}>"{log.notes}"</p>
                                    ) : (
                                        <button onClick={() => startEdit(log)} className="text-xs text-ios-subtext flex items-center gap-1 hover:text-white transition-colors">
                                            <Icons.Edit /> 添加备注
                                        </button>
                                    )}
                                </div>
                            )}

                            {/* Data Grid based on Type */}
                            <div className="grid grid-cols-3 gap-2 mt-3 text-sm border-t border-white/5 pt-3">
                                {log.type === 'TRIP' ? (
                                    <>
                                        <div className="text-center">
                                            <div className="text-xs text-ios-subtext">距离</div>
                                            <div className="font-mono">{log.distanceKm || 0} km</div>
                                        </div>
                                        <div className="text-center">
                                            <div className="text-xs text-ios-subtext">时长</div>
                                            <div className="font-mono">{log.durationSeconds ? Math.floor(log.durationSeconds / 60) : 0} 分</div>
                                        </div>
                                        <div className="text-center">
                                            <div className="text-xs text-ios-subtext">最高速</div>
                                            <div className="font-mono">--</div>
                                        </div>
                                    </>
                                ) : (
                                    <>
                                        <div className="text-center">
                                            <div className="text-xs text-ios-subtext">经纬度</div>
                                            <div className="font-mono text-[10px] leading-tight mt-1">{log.latitude.toFixed(4)}<br/>{log.longitude.toFixed(4)}</div>
                                        </div>
                                        <div className="text-center">
                                            <div className="text-xs text-ios-subtext">气压</div>
                                            <div className="font-mono">{log.pressure.replace(' hPa', '')}</div>
                                        </div>
                                        <div className="text-center">
                                            <div className="text-xs text-ios-subtext">当时速度</div>
                                            <div className="font-mono">{Math.round(log.speed * 3.6)} km/h</div>
                                        </div>
                                    </>
                                )}
                            </div>
                        </div>
                    ))
                )}
            </div>
        </div>
    );
}

// --- Service Center Component (New Feature) ---
function ServiceCenter({ onClose, profile, setProfile, chargingLogs, addChargingLog, weatherTemp }: any) {
    const [tab, setTab] = useState<'energy' | 'health'>('energy');
    const [isScanning, setIsScanning] = useState(false);
    const [scanResult, setScanResult] = useState<BillAnalysisResult | null>(null);
    const [diagProcessing, setDiagProcessing] = useState(false);
    const [diagResult, setDiagResult] = useState<{analysis: string, severity: string} | null>(null);
    
    // Group logs by Month
    const groupedLogs = chargingLogs.reduce((acc: any, log: ChargingLog) => {
        // Assuming dateStr format "YYYY/MM/DD" or "YYYY-MM-DD"
        // Safe substring roughly YYYY-MM
        let monthKey = "未知";
        if (log.dateStr) {
             // Handle locale string differences roughly
             const parts = log.dateStr.split(/[-/]/);
             if (parts.length >= 2) {
                 monthKey = `${parts[0]}年${parts[1]}月`;
             } else {
                 monthKey = log.dateStr.substring(0, 7);
             }
        }
        if (!acc[monthKey]) acc[monthKey] = [];
        acc[monthKey].push(log);
        return acc;
    }, {});
    
    // Sort keys descending (newest month first)
    const sortedMonths = Object.keys(groupedLogs).sort().reverse();

    // Tire Pressure Advice
    const tireAdvice = weatherTemp ? getTirePressureAdvice(weatherTemp) : "加载气温数据中...";

    // Battery Handler
    const handleBatteryChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const val = Number(e.target.value);
        setProfile({ ...profile, currentBatteryPercent: val });
        localStorage.setItem('vehicle_profile', JSON.stringify({ ...profile, currentBatteryPercent: val }));
    };

    // Charging Bill Upload
    const handleBillUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        setIsScanning(true);
        const reader = new FileReader();
        reader.onloadend = async () => {
            const res = await analyzeChargingBill(reader.result as string);
            setScanResult(res);
            setIsScanning(false);
        };
        reader.readAsDataURL(file);
    };

    const saveBill = () => {
        if (!scanResult) return;
        // Construct dateStr. If AI returned year/month/day use it, else use today
        let dStr = new Date().toLocaleDateString();
        if (scanResult.year && scanResult.month && scanResult.day) {
            dStr = `${scanResult.year}/${scanResult.month}/${scanResult.day}`;
        }
        
        addChargingLog({
            id: crypto.randomUUID(),
            timestamp: Date.now(),
            cost: scanResult.cost,
            energy: scanResult.energy,
            stationName: scanResult.stationName,
            dateStr: dStr
        });
        setScanResult(null);
    };

    // Fault Diagnosis
    const handleFaultUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        setDiagProcessing(true);
        const reader = new FileReader();
        reader.onloadend = async () => {
            const res = await diagnoseVehicleIssue(reader.result as string, "仪表盘亮起警告灯", profile.model);
            setDiagResult(res);
            setDiagProcessing(false);
        };
        reader.readAsDataURL(file);
    };

    // PDF Generation (Print View)
    const handlePrintReport = () => {
        const printWindow = window.open('', '_blank');
        if (printWindow) {
            printWindow.document.write(`
                <html>
                <head><title>EV 充电报告</title><style>body{font-family:sans-serif; padding:20px;} table{width:100%;border-collapse:collapse;} th,td{border:1px solid #ddd;padding:8px;text-align:left;} th{background-color:#f2f2f2;}</style></head>
                <body>
                    <h1>充电报告: ${profile.make} ${profile.model}</h1>
                    <p>生成时间: ${new Date().toLocaleString()}</p>
                    <table>
                        <thead><tr><th>日期</th><th>站点</th><th>电量 (kWh)</th><th>金额 (元)</th></tr></thead>
                        <tbody>
                            ${chargingLogs.map((log: any) => `<tr><td>${log.dateStr}</td><td>${log.stationName}</td><td>${log.energy}</td><td>${log.cost}</td></tr>`).join('')}
                        </tbody>
                    </table>
                    <p><strong>总费用: ¥${chargingLogs.reduce((acc: number, cur: any) => acc + cur.cost, 0).toFixed(2)}</strong></p>
                </body>
                </html>
            `);
            printWindow.document.close();
            printWindow.print();
        }
    };

    return (
        <div className="fixed inset-0 z-50 bg-[#121212] flex flex-col animate-fade-in text-white overflow-hidden">
            {/* Header */}
            <div className="flex items-center justify-between p-6 border-b border-white/10 bg-[#1C1C1E]">
                <h2 className="text-xl font-bold flex items-center gap-2">
                    <span className="text-green-500"><Icons.Charge /></span> 车辆服务中心
                </h2>
                <button onClick={onClose} className="p-2 bg-white/10 rounded-full"><Icons.Close /></button>
            </div>

            {/* Tabs */}
            <div className="flex p-4 gap-4">
                <button onClick={() => setTab('energy')} className={`flex-1 py-3 rounded-xl font-bold transition-colors ${tab === 'energy' ? 'bg-green-600 text-white' : 'bg-white/5 text-gray-400'}`}>能源与账单</button>
                <button onClick={() => setTab('health')} className={`flex-1 py-3 rounded-xl font-bold transition-colors ${tab === 'health' ? 'bg-blue-600 text-white' : 'bg-white/5 text-gray-400'}`}>健康与诊断</button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-6">
                
                {tab === 'energy' && (
                    <>
                        {/* Battery Manager */}
                        <div className="bg-[#1C1C1E] p-5 rounded-2xl border border-white/5">
                            <div className="flex justify-between mb-4">
                                <span className="font-bold">当前剩余电量</span>
                                <span className="text-green-400 font-mono text-xl">{profile.currentBatteryPercent}%</span>
                            </div>
                            <input 
                                type="range" 
                                min="0" max="100" 
                                value={profile.currentBatteryPercent} 
                                onChange={handleBatteryChange}
                                className="w-full h-4 bg-gray-700 rounded-lg appearance-none cursor-pointer accent-green-500"
                            />
                            <p className="text-xs text-gray-500 mt-2">如果仪表盘显示不同步，请拖动滑块校准。</p>
                        </div>

                        {/* Bill Scanner */}
                        <div className="bg-[#1C1C1E] p-5 rounded-2xl border border-white/5">
                            <h3 className="font-bold mb-4 flex items-center gap-2"><Icons.Camera /> 上传充电账单</h3>
                            
                            {!scanResult ? (
                                <label className="block w-full h-32 border-2 border-dashed border-white/20 rounded-xl flex flex-col items-center justify-center cursor-pointer hover:bg-white/5 active:bg-white/10 transition-colors">
                                    {isScanning ? (
                                        <span className="animate-pulse text-green-400">AI 正在分析账单...</span>
                                    ) : (
                                        <span className="text-gray-400">点击拍摄/上传账单截图</span>
                                    )}
                                    <input type="file" accept="image/*" onChange={handleBillUpload} className="hidden" />
                                </label>
                            ) : (
                                <div className="space-y-3">
                                    <div className="grid grid-cols-2 gap-2 text-sm">
                                        <div className="bg-black/30 p-2 rounded">金额: ¥{scanResult.cost}</div>
                                        <div className="bg-black/30 p-2 rounded">电量: {scanResult.energy} kWh</div>
                                        <div className="col-span-2 bg-black/30 p-2 rounded">站点: {scanResult.stationName}</div>
                                    </div>
                                    <div className="flex gap-2">
                                        <button onClick={saveBill} className="flex-1 bg-green-600 py-2 rounded-lg font-bold">保存记录</button>
                                        <button onClick={() => setScanResult(null)} className="flex-1 bg-red-500/20 text-red-400 py-2 rounded-lg">取消</button>
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* History & PDF */}
                        <div className="bg-[#1C1C1E] p-5 rounded-2xl border border-white/5">
                            <div className="flex justify-between items-center mb-4">
                                <h3 className="font-bold">充电账单存档</h3>
                                <button onClick={handlePrintReport} className="text-xs bg-white/10 px-3 py-1 rounded text-blue-400">导出 PDF</button>
                            </div>
                            
                            <div className="space-y-4 max-h-[300px] overflow-y-auto pr-1">
                                {chargingLogs.length === 0 ? <p className="text-gray-500 text-sm">暂无记录。</p> : 
                                  sortedMonths.map(month => (
                                    <div key={month}>
                                        <div className="text-xs font-bold text-ios-subtext uppercase mb-2 bg-white/5 p-1 rounded inline-block">{month}</div>
                                        <div className="space-y-2">
                                            {groupedLogs[month].map((log: ChargingLog) => (
                                                <div key={log.id} className="flex justify-between text-sm border-b border-white/5 pb-2 ml-2">
                                                    <div>
                                                        <div className="text-white">{log.stationName}</div>
                                                        <div className="text-xs text-gray-500">{log.dateStr}</div>
                                                    </div>
                                                    <div className="text-right">
                                                        <div className="text-green-400">-¥{log.cost}</div>
                                                        <div className="text-xs text-gray-500">{log.energy} kWh</div>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                  ))
                                }
                            </div>
                        </div>
                    </>
                )}

                {tab === 'health' && (
                    <>
                         {/* Tire Pressure */}
                         <div className="bg-gradient-to-br from-blue-900/20 to-blue-600/10 p-5 rounded-2xl border border-blue-500/20">
                             <h3 className="font-bold mb-2 flex items-center gap-2">胎压建议 (基于当前气温)</h3>
                             <p className="text-blue-100 text-sm">{tireAdvice}</p>
                         </div>

                         {/* AI Diagnostics */}
                         <div className="bg-[#1C1C1E] p-5 rounded-2xl border border-white/5">
                            <h3 className="font-bold mb-4 flex items-center gap-2"><Icons.Alert /> AI 故障诊断</h3>
                            <p className="text-xs text-gray-400 mb-4">请拍摄仪表盘故障灯，或描述异常情况。</p>
                            
                            <label className="block w-full py-6 border-2 border-dashed border-yellow-500/30 rounded-xl text-center cursor-pointer mb-4 hover:bg-white/5 transition-colors">
                                {diagProcessing ? (
                                    <span className="text-yellow-400 animate-pulse">诊断分析中...</span>
                                ) : (
                                    <span className="text-gray-300">点击拍摄故障灯</span>
                                )}
                                <input type="file" accept="image/*" onChange={handleFaultUpload} className="hidden" />
                            </label>

                            {diagResult && (
                                <div className={`p-4 rounded-xl border ${diagResult.severity === 'high' ? 'bg-red-900/20 border-red-500' : 'bg-yellow-900/20 border-yellow-500'} animate-fade-in`}>
                                    <div className="font-bold uppercase mb-1 text-xs">风险等级：{diagResult.severity === 'high' ? '高危' : diagResult.severity === 'medium' ? '中等' : '低'}</div>
                                    <p className="text-sm leading-relaxed">{diagResult.analysis}</p>
                                </div>
                            )}
                         </div>

                         {/* Maintenance Tips */}
                         <div className="bg-[#1C1C1E] p-5 rounded-2xl border border-white/5">
                             <h3 className="font-bold mb-2">保养贴士</h3>
                             <ul className="list-disc pl-5 text-sm text-gray-300 space-y-2">
                                 <li>基于您当前的里程，建议近期检查刹车油液位。</li>
                                 <li>低温环境下续航可能衰减约 20%，建议充电时开启电池预热。</li>
                                 <li>每行驶 10,000 公里建议进行一次轮胎换位。</li>
                             </ul>
                         </div>
                    </>
                )}

            </div>
        </div>
    );
}
