import React from 'react';
import {
  CalculatorIcon,
  ClockIcon,
  PercentIcon,
  ScaleIcon,
  LayersIcon,
  ReceiptIcon,
  ZapIcon,
  BatteryIcon,
  HomeIcon,
  GridIcon,
  WrenchIcon,
  BarChartIcon,
  TruckIcon,
  BuildingIcon,
  TrendingIcon,
  CubeIcon,
  DropletIcon,
  FileDiffIcon,
  LockIcon,
  CalendarIcon,
  FlameIcon,
  ActivityIcon,
  CableIcon,
} from './Icons';

export const CalculatorIconByName: React.FC<{ name: string; size?: number; className?: string }> = ({
  name,
  size = 22,
  className = '',
}) => {
  switch (name) {
    case 'clock':
      return <ClockIcon size={size} className={className} />;
    case 'percent':
      return <PercentIcon size={size} className={className} />;
    case 'scale':
      return <ScaleIcon size={size} className={className} />;
    case 'layers':
      return <LayersIcon size={size} className={className} />;
    case 'receipt':
      return <ReceiptIcon size={size} className={className} />;
    case 'zap':
      return <ZapIcon size={size} className={className} />;
    case 'battery':
      return <BatteryIcon size={size} className={className} />;
    case 'home':
      return <HomeIcon size={size} className={className} />;
    case 'grid':
      return <GridIcon size={size} className={className} />;
    case 'wrench':
      return <WrenchIcon size={size} className={className} />;
    case 'barchart':
      return <BarChartIcon size={size} className={className} />;
    case 'truck':
      return <TruckIcon size={size} className={className} />;
    case 'building':
      return <BuildingIcon size={size} className={className} />;
    case 'trending':
      return <TrendingIcon size={size} className={className} />;
    case 'cube':
      return <CubeIcon size={size} className={className} />;
    case 'droplet':
      return <DropletIcon size={size} className={className} />;
    case 'filediff':
      return <FileDiffIcon size={size} className={className} />;
    case 'lock':
      return <LockIcon size={size} className={className} />;
    case 'calendar':
      return <CalendarIcon size={size} className={className} />;
    case 'flame':
      return <FlameIcon size={size} className={className} />;
    case 'activity':
      return <ActivityIcon size={size} className={className} />;
    case 'cable':
      return <CableIcon size={size} className={className} />;
    case 'calculator':
    default:
      return <CalculatorIcon size={size} className={className} />;
  }
};
