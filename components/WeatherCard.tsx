
import React from 'react';
import { WeatherData } from '../types';

interface WeatherCardProps {
  weather: WeatherData | null;
  loading: boolean;
  onRefresh: () => void;
}

export const WeatherCard: React.FC<WeatherCardProps> = ({ weather, loading, onRefresh }) => {
  return (
    <div className="bg-ios-card rounded-[32px] p-6 relative overflow-hidden flex flex-col min-h-[140px]">
        
        {/* Header */}
        <div className="flex justify-between items-center mb-2">
            <div className="flex items-center space-x-2 text-ios-subtext">
                <span className="text-xs font-bold uppercase tracking-widest">实时天气</span>
            </div>
            <button 
                onClick={onRefresh}
                disabled={loading}
                className="text-ios-blue active:opacity-50 transition-opacity p-2 -mr-2"
            >
                {loading ? (
                    <div className="animate-spin h-5 w-5 border-2 border-ios-blue border-t-transparent rounded-full"></div>
                ) : (
                    <div className="flex items-center space-x-1">
                        <span className="text-[10px] font-medium">刷新</span>
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" /></svg>
                    </div>
                )}
            </button>
        </div>

        {weather ? (
            <div className="flex justify-between items-end">
                {/* Temp & Condition */}
                <div className="flex flex-col">
                    <div className="text-5xl font-bold text-white tracking-tight">
                        {weather.temperature}
                    </div>
                    <div className="text-ios-subtext font-medium text-lg mt-1">
                        {weather.condition}
                    </div>
                </div>

                {/* Details Column */}
                <div className="flex flex-col items-end gap-1 text-right">
                    <div className="flex items-center space-x-2 text-ios-subtext text-sm font-medium">
                        <span>湿度</span>
                        <span className="text-white">{weather.humidity}</span>
                    </div>
                    <div className="flex items-center space-x-2 text-ios-subtext text-sm font-medium">
                        <span>风速</span>
                        <span className="text-white">{weather.wind}</span>
                    </div>
                </div>
            </div>
        ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-ios-subtext py-4">
                 <span className="text-lg font-medium">{loading ? "获取中..." : "点击刷新"}</span>
            </div>
        )}
    </div>
  );
};
