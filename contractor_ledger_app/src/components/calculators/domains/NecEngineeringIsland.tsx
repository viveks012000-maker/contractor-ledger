import React from 'react';
import { SpecCalculator } from '../../ui/SpecCalculator';
import { NEC_ENGINEERING_SPECS } from './necEngineeringSpecs';

export const NecEngineeringIsland: React.FC<{ calculatorId: string }> = ({ calculatorId }) => {
  const spec = NEC_ENGINEERING_SPECS[calculatorId];
  if (!spec) return null;
  return <SpecCalculator spec={spec} />;
};
