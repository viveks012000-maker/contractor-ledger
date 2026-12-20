import React from 'react';
import { SpecCalculator } from '../../ui/SpecCalculator';
import { GENERATORS_BACKUP_SPECS } from './generatorsBackupSpecs';

export const GeneratorsBackupIsland: React.FC<{ calculatorId: string }> = ({ calculatorId }) => {
  const spec = GENERATORS_BACKUP_SPECS[calculatorId];
  if (!spec) return null;
  return <SpecCalculator spec={spec} />;
};
