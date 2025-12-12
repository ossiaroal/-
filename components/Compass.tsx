
import React from 'react';

interface CompassProps {
  heading: number;
  className?: string;
  needsPermission?: boolean;
  permissionGranted?: boolean | null;
  onRequestPermission?: () => void;
}

export const Compass: React.FC<CompassProps> = ({ 
  heading, 
  className = "", 
  needsPermission, 
  permissionGranted, 
  onRequestPermission 
}) => {
  const normalizedHeading = (heading + 360) % 360;
  const direction = getCardinalDirection(normalizedHeading);

  // Determine if we should show the "Tap to Enable" overlay
  const showPermissionOverlay = needsPermission && permissionGranted === false;

  return (
    <div 
      className={`bg-ios-card rounded-[32px] p-6 flex flex-col items-center justify-center shadow-sm relative overflow-hidden ${className}`}
      onClick={showPermissionOverlay ? onRequestPermission : undefined}
    >
      {showPermissionOverlay && (
        <div className="absolute inset-0 bg-ios-blue/90 z-20 flex flex-col items-center justify-center text-center p-4 cursor-pointer animate-pulse">
          <svg className="w-8 h-8 text-white mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" /></svg>
          <span className="text-white font-bold text-sm">点击开启指南针</span>
        </div>
      )}

      <div className="text-ios-subtext text-xs font-semibold uppercase tracking-widest mb-1">方向</div>
      <div className="flex flex-col items-center">
        <span className="text-5xl md:text-6xl font-bold text-ios-text tracking-tighter">
          {direction}
        </span>
        <span className="text-lg text-ios-subtext font-mono mt-1">
          {Math.round(normalizedHeading)}°
        </span>
      </div>
    </div>
  );
};

function getCardinalDirection(angle: number) {
  // Chinese cardinal directions
  const directions = ['北', '东北', '东', '东南', '南', '西南', '西', '西北'];
  return directions[Math.round(angle / 45) % 8];
}
