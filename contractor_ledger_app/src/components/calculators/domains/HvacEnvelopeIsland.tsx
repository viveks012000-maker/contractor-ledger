import React from 'react';
import { SpecCalculator } from '../../ui/SpecCalculator';
import { HVAC_ENVELOPE_SPECS } from './hvacEnvelopeSpecs';

export const HvacEnvelopeIsland: React.FC<{ calculatorId: string }> = ({ calculatorId }) => {
  const spec = HVAC_ENVELOPE_SPECS[calculatorId];
  if (!spec) return null;
  return <SpecCalculator spec={spec} />;
};
