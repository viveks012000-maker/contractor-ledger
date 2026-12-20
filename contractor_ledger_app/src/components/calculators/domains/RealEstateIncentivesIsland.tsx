import React from 'react';
import { SpecCalculator } from '../../ui/SpecCalculator';
import { REAL_ESTATE_SPECS } from './realEstateIncentivesSpecs';

export const RealEstateIncentivesIsland: React.FC<{ calculatorId: string }> = ({ calculatorId }) => {
  const spec = REAL_ESTATE_SPECS[calculatorId];
  if (!spec) return null;
  return <SpecCalculator spec={spec} />;
};
