import React from 'react';
import { SpecCalculator } from '../../ui/SpecCalculator';
import { FRAMING_SITEWORK_SPECS } from './framingSiteworkSpecs';

export const FramingSiteworkIsland: React.FC<{ calculatorId: string }> = ({ calculatorId }) => {
  const spec = FRAMING_SITEWORK_SPECS[calculatorId];
  if (!spec) return null;
  return <SpecCalculator spec={spec} />;
};
