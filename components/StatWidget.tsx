import React from 'react';

interface StatWidgetProps {
  label: string;
  value: string | number;
  unit?: string;
  icon?: React.ReactNode;
  colorClass?: string;
}

export const StatWidget: React.FC<StatWidgetProps> = ({ label, value, unit, icon, colorClass = "text-ios-text" }) => {
  return (
    <div className="bg-ios-card rounded-[24px] p-5 flex flex-col justify-between h-full shadow-sm">
      <div className="flex items-center space-x-2 mb-2">
        {icon && <span className="text-ios-subtext">{icon}</span>}
        <span className="text-ios-subtext text-xs font-semibold uppercase tracking-wider">{label}</span>
      </div>
      
      <div className="flex items-baseline">
        <span className={`text-4xl md:text-5xl font-bold tracking-tight ${colorClass}`}>
          {value}
        </span>
        {unit && <span className="ml-1 text-lg font-medium text-ios-subtext">{unit}</span>}
      </div>
    </div>
  );
};