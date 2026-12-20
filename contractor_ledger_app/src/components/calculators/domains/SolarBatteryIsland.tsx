import React from 'react';
import { SpecCalculator } from '../../ui/SpecCalculator';
import { SOLAR_BATTERY_SPECS } from './solarBatterySpecs';

export const SolarBatteryIsland: React.FC<{ calculatorId: string }> = ({ calculatorId }) => {
  const spec = SOLAR_BATTERY_SPECS[calculatorId];
  if (!spec) return null;
  return <SpecCalculator spec={spec} />;
};
