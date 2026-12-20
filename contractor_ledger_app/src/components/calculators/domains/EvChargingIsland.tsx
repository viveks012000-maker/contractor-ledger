import React from 'react';
import { SpecCalculator } from '../../ui/SpecCalculator';
import { EV_CHARGING_SPECS } from './evChargingSpecs';

export const EvChargingIsland: React.FC<{ calculatorId: string }> = ({ calculatorId }) => {
  const spec = EV_CHARGING_SPECS[calculatorId];
  if (!spec) return null;
  return <SpecCalculator spec={spec} />;
};
