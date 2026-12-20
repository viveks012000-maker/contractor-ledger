import { roundCurrency, roundPrecision } from '../../financial/formatters';

function allFinite(vals: unknown[]): boolean {
  return vals.filter(v => typeof v === 'number').every(v => Number.isFinite(v));
}

// 50. Roof Pitch, Rafter Length, Birdsmouth Cut & Framing-Square Angle
export function calcRafterGeometry(input: {
  buildingSpanFt: number;
  ridgeThicknessIn: number;
  overhangHorizontalIn: number;
  pitchRisePer12: number;
}) {
  if (!allFinite(Object.values(input)) || input.buildingSpanFt <= 0 || input.pitchRisePer12 < 0) {
    return { isValid: false as const, errorMessage: 'Enter positive building span and non-negative pitch rise.' };
  }
  const runIn = (input.buildingSpanFt * 12) / 2 - input.ridgeThicknessIn / 2;
  const unitFactor = Math.sqrt(1 + Math.pow(input.pitchRisePer12 / 12, 2));
  const commonRafterIn = runIn * unitFactor;
  const tailIn = input.overhangHorizontalIn * unitFactor;
  const totalRafterFt = (commonRafterIn + tailIn) / 12;
  const angleDeg = (Math.atan(input.pitchRisePer12 / 12) * 180) / Math.PI;
  return {
    isValid: true as const,
    effectiveRunFt: roundPrecision(runIn / 12, 2),
    commonRafterFt: roundPrecision(commonRafterIn / 12, 2),
    totalRafterWithTailFt: roundPrecision(totalRafterFt, 2),
    pitchAngleDeg: roundPrecision(angleDeg, 1),
    plumbCutDeg: roundPrecision(90 - angleDeg, 1),
    slopeMultiplier: roundPrecision(unitFactor, 4),
    birdsmouthSeatMaxNote: 'Max plumb depth notch <= 1/3 rafter depth (typical 2x6/2x8 heel)',
  };
}

// 51. Stair Stringer Rise, Run & IRC Building Code Compliance (IRC R311.7)
export function calcStairStringerIrc(input: {
  totalRiseIn: number;
  treadDepthIn: number;
  headroomClearanceIn: number;
}) {
  if (!allFinite(Object.values(input)) || input.totalRiseIn <= 0 || input.treadDepthIn <= 0) {
    return { isValid: false as const, errorMessage: 'Enter positive total rise and tread depth (inches).' };
  }
  const risers = Math.ceil(input.totalRiseIn / 7.75); // IRC max riser 7-3/4" (7.75")
  const riserHeightIn = input.totalRiseIn / risers;
  const treads = Math.max(0, risers - 1);
  const totalRunIn = treads * input.treadDepthIn;
  const stringerLengthIn = Math.sqrt(Math.pow(input.totalRiseIn, 2) + Math.pow(totalRunIn, 2));
  const riserOk = riserHeightIn <= 7.75;
  const treadOk = input.treadDepthIn >= 10; // IRC R311.7.5.2 min 10"
  const headroomOk = input.headroomClearanceIn >= 80; // IRC R311.7.2 min 80"
  const compliant = riserOk && treadOk && headroomOk;
  return {
    isValid: true as const,
    risers,
    treads,
    riserHeightIn: roundPrecision(riserHeightIn, 3),
    totalRunFt: roundPrecision(totalRunIn / 12, 2),
    stringerLengthFt: roundPrecision(stringerLengthIn / 12, 2),
    riserOk,
    treadOk,
    headroomOk,
    compliant,
  };
}

// 52. Deck Joist Span, Beam Size & Footing Load (IRC Table R507.6 — 40 psf LL + 10 psf DL)
const JOIST_SPANS_IN: Record<'southern-pine' | 'df-hf-spf', Record<string, Record<string, number>>> = {
  'southern-pine': {
    '2x6': { '12': 119, '16': 108, '24': 91 },
    '2x8': { '12': 157, '16': 142, '24': 116 },
    '2x10': { '12': 194, '16': 168, '24': 137 },
    '2x12': { '12': 216, '16': 198, '24': 162 },
  },
  'df-hf-spf': {
    '2x6': { '12': 114, '16': 104, '24': 86 },
    '2x8': { '12': 150, '16': 133, '24': 109 },
    '2x10': { '12': 188, '16': 163, '24': 133 },
    '2x12': { '12': 216, '16': 189, '24': 154 },
  },
};

export function calcDeckJoistIrc(input: {
  species: 'southern-pine' | 'df-hf-spf';
  joistSize: '2x6' | '2x8' | '2x10' | '2x12';
  spacingOcIn: '12' | '16' | '24';
  actualSpanFt: number;
  tributaryPostAreaSqFt: number;
  totalLoadPsf: number;
  soilBearingPsf: number;
}) {
  if (!allFinite([input.actualSpanFt, input.tributaryPostAreaSqFt, input.totalLoadPsf, input.soilBearingPsf]) || input.actualSpanFt <= 0 || input.soilBearingPsf <= 0) {
    return { isValid: false as const, errorMessage: 'Enter positive span and soil bearing capacity (psf).' };
  }
  const maxSpanIn = JOIST_SPANS_IN[input.species][input.joistSize][input.spacingOcIn];
  const actualSpanIn = input.actualSpanFt * 12;
  const spanOk = actualSpanIn <= maxSpanIn;
  const footingLoadLbs = input.tributaryPostAreaSqFt * input.totalLoadPsf;
  const minFootingSqFt = footingLoadLbs / input.soilBearingPsf;
  const minRoundDiaIn = Math.ceil(Math.sqrt((minFootingSqFt * 144 * 4) / Math.PI));
  return {
    isValid: true as const,
    maxAllowableSpanDisplay: `${Math.floor(maxSpanIn / 12)}' ${maxSpanIn % 12}"`,
    maxCantileverIn: Math.min(Math.round(actualSpanIn / 4), Math.round(maxSpanIn / 4)),
    spanOk,
    footingLoadLbs: Math.round(footingLoadLbs),
    minRoundFootingDiaIn: Math.max(12, minRoundDiaIn),
  };
}

// 53. Rebar Weight, Lap Splice & Stirrup Spacing
const REBAR_LB_PER_FT: Record<string, { dia: number; lbFt: number }> = {
  '#3': { dia: 0.375, lbFt: 0.376 },
  '#4': { dia: 0.5, lbFt: 0.668 },
  '#5': { dia: 0.625, lbFt: 1.043 },
  '#6': { dia: 0.75, lbFt: 1.502 },
  '#7': { dia: 0.875, lbFt: 2.044 },
  '#8': { dia: 1.0, lbFt: 2.67 },
};

export function calcRebarMaterial(input: {
  barSize: string;
  totalRunFeet: number;
  barStockLengthFt: number;
  lapMultiplierDiameters: number; // e.g., 40d common estimating rule
  pricePerStockBar: number;
  beamLengthForStirrupsFt: number;
  stirrupSpacingIn: number;
}) {
  if (!allFinite([input.totalRunFeet, input.barStockLengthFt, input.lapMultiplierDiameters, input.pricePerStockBar, input.beamLengthForStirrupsFt, input.stirrupSpacingIn]) || input.totalRunFeet <= 0 || input.barStockLengthFt <= 2) {
    return { isValid: false as const, errorMessage: 'Enter positive rebar run length and stock bar length (> 2 ft).' };
  }
  const spec = REBAR_LB_PER_FT[input.barSize] ?? REBAR_LB_PER_FT['#4'];
  const lapSpliceIn = spec.dia * input.lapMultiplierDiameters;
  const lapSpliceFt = lapSpliceIn / 12;
  const effectiveBarGainFt = Math.max(1, input.barStockLengthFt - lapSpliceFt);
  const barsNeeded = Math.ceil(input.totalRunFeet / effectiveBarGainFt);
  const totalWeightLbs = barsNeeded * input.barStockLengthFt * spec.lbFt;
  const stirrupCount = input.beamLengthForStirrupsFt > 0 && input.stirrupSpacingIn > 0
    ? Math.floor((input.beamLengthForStirrupsFt * 12) / input.stirrupSpacingIn) + 1
    : 0;
  return {
    isValid: true as const,
    lapSpliceIn: roundPrecision(lapSpliceIn, 1),
    barsNeeded,
    totalWeightLbs: roundPrecision(totalWeightLbs, 1),
    totalWeightTons: roundPrecision(totalWeightLbs / 2000, 3),
    materialCost: roundCurrency(barsNeeded * input.pricePerStockBar),
    stirrupCount,
  };
}

// 54. Board Feet, Nominal-to-Actual Lumber & Saw-Kerf Waste
const NOMINAL_ACTUAL: Record<string, [number, number]> = {
  '1x4': [0.75, 3.5], '1x6': [0.75, 5.5], '2x4': [1.5, 3.5], '2x6': [1.5, 5.5],
  '2x8': [1.5, 7.25], '2x10': [1.5, 9.25], '2x12': [1.5, 11.25], '4x4': [3.5, 3.5], '4x6': [3.5, 5.5],
};

export function calcBoardFeetLumber(input: {
  nominalSize: string;
  lengthFt: number;
  pieces: number;
  cutsPerPiece: number;
  kerfIn: number;
  pricePerBoardFoot: number;
}) {
  if (!allFinite([input.lengthFt, input.pieces, input.cutsPerPiece, input.kerfIn, input.pricePerBoardFoot]) || input.lengthFt <= 0 || input.pieces < 1) {
    return { isValid: false as const, errorMessage: 'Enter positive length and piece count >= 1.' };
  }
  const [nomT, nomW] = input.nominalSize.split('x').map(Number);
  const actual = NOMINAL_ACTUAL[input.nominalSize] ?? [nomT - 0.5, nomW - 0.5];
  const bfPerPiece = (nomT * nomW * input.lengthFt) / 12;
  const totalBf = bfPerPiece * input.pieces;
  const kerfWasteInPerPiece = input.cutsPerPiece * input.kerfIn;
  const kerfWasteTotalLf = (kerfWasteInPerPiece * input.pieces) / 12;
  const totalCost = roundCurrency(totalBf * input.pricePerBoardFoot);
  return {
    isValid: true as const,
    actualDimensions: `${actual[0]}" × ${actual[1]}"`,
    bfPerPiece: roundPrecision(bfPerPiece, 2),
    totalBoardFeet: roundPrecision(totalBf, 2),
    kerfWasteTotalLf: roundPrecision(kerfWasteTotalLf, 2),
    totalCost,
  };
}

// 55. Attic Ridge-Vent & Soffit Net Free Area (NFA — IRC R806.2)
export function calcAtticVentilationNfa(input: {
  atticFloorSqFt: number;
  ventRatio: '300' | '150'; // 1:300 w/ vapor retarder or balanced intake/exhaust, 1:150 baseline
  ridgeVentNfaSqInPerLf: number;
  soffitVentNfaSqInPerLf: number;
}) {
  if (!allFinite([input.atticFloorSqFt, input.ridgeVentNfaSqInPerLf, input.soffitVentNfaSqInPerLf]) || input.atticFloorSqFt <= 0) {
    return { isValid: false as const, errorMessage: 'Enter positive attic floor area.' };
  }
  const ratio = input.ventRatio === '300' ? 300 : 150;
  const totalNfaSqFt = input.atticFloorSqFt / ratio;
  const totalNfaSqIn = totalNfaSqFt * 144;
  const intakeSqIn = totalNfaSqIn / 2;
  const exhaustSqIn = totalNfaSqIn / 2;
  const ridgeLfNeeded = input.ridgeVentNfaSqInPerLf > 0 ? Math.ceil(exhaustSqIn / input.ridgeVentNfaSqInPerLf) : 0;
  const soffitLfNeeded = input.soffitVentNfaSqInPerLf > 0 ? Math.ceil(intakeSqIn / input.soffitVentNfaSqInPerLf) : 0;
  return {
    isValid: true as const,
    totalNfaSqIn: Math.round(totalNfaSqIn),
    intakeSqIn: Math.round(intakeSqIn),
    exhaustSqIn: Math.round(exhaustSqIn),
    ridgeLfNeeded,
    soffitLfNeeded,
  };
}

// 56. Segmental Retaining Wall Block, Geogrid Layer & Gravel
export function calcRetainingWall(input: {
  wallLengthFt: number;
  exposedWallHeightFt: number;
  blockLengthIn: number;
  blockHeightIn: number;
  drainageGravelWidthFt: number;
  costPerBlock: number;
  geogridLayers: number;
  geogridEmbedmentDepthFt: number;
}) {
  if (!allFinite(Object.values(input)) || input.wallLengthFt <= 0 || input.exposedWallHeightFt <= 0 || input.blockLengthIn <= 0 || input.blockHeightIn <= 0) {
    return { isValid: false as const, errorMessage: 'Enter positive wall and block dimensions.' };
  }
  const courses = Math.ceil((input.exposedWallHeightFt * 12) / input.blockHeightIn) + 1; // +1 embedded base course
  const blocksPerCourse = Math.ceil((input.wallLengthFt * 12) / input.blockLengthIn);
  const totalBlocks = Math.ceil(courses * blocksPerCourse * 1.05); // 5% waste
  const capBlocks = Math.ceil((input.wallLengthFt * 12) / input.blockLengthIn);
  const gravelCuYd = (input.wallLengthFt * (input.exposedWallHeightFt + 0.5) * input.drainageGravelWidthFt) / 27;
  const geogridSqFt = Math.max(0, input.geogridLayers) * input.wallLengthFt * input.geogridEmbedmentDepthFt;
  return {
    isValid: true as const,
    courses,
    totalBlocks,
    capBlocks,
    gravelCuYd: roundPrecision(gravelCuYd, 2),
    geogridSqFt: Math.round(geogridSqFt),
    blockMaterialCost: roundCurrency(totalBlocks * input.costPerBlock),
    requiresEngineering: input.exposedWallHeightFt > 4,
  };
}

// 57. Asphalt & Gravel Driveway Tonnage, Base Depth & Cost
export function calcDrivewayTonnage(input: {
  lengthFt: number;
  widthFt: number;
  surfaceThicknessIn: number;
  baseDepthIn: number;
  surfaceMaterial: 'asphalt' | 'gravel';
  surfaceCostPerTon: number;
  baseCostPerTon: number;
}) {
  if (!allFinite([input.lengthFt, input.widthFt, input.surfaceThicknessIn, input.baseDepthIn, input.surfaceCostPerTon, input.baseCostPerTon]) || input.lengthFt <= 0 || input.widthFt <= 0) {
    return { isValid: false as const, errorMessage: 'Enter positive driveway length and width.' };
  }
  const areaSqFt = input.lengthFt * input.widthFt;
  const surfCuYd = (areaSqFt * (input.surfaceThicknessIn / 12)) / 27;
  const baseCuYd = (areaSqFt * (input.baseDepthIn / 12)) / 27;
  const surfTons = surfCuYd * (input.surfaceMaterial === 'asphalt' ? 2.025 : 1.45);
  const baseTons = baseCuYd * 1.4;
  const totalMaterialCost = roundCurrency(surfTons * input.surfaceCostPerTon + baseTons * input.baseCostPerTon);
  return {
    isValid: true as const,
    areaSqFt: Math.round(areaSqFt),
    surfaceTons: roundPrecision(surfTons, 2),
    baseTons: roundPrecision(baseTons, 2),
    totalTons: roundPrecision(surfTons + baseTons, 2),
    totalMaterialCost,
  };
}

// 58. French Drain Trench Slope, Pipe & Aggregate
export function calcFrenchDrain(input: {
  trenchLengthFt: number;
  trenchWidthIn: number;
  trenchDepthIn: number;
  slopePct: number;
  pipeDiameterIn: number;
  gravelPricePerTon: number;
}) {
  if (!allFinite(Object.values(input)) || input.trenchLengthFt <= 0 || input.trenchWidthIn <= 0 || input.trenchDepthIn <= 0) {
    return { isValid: false as const, errorMessage: 'Enter positive trench dimensions.' };
  }
  const totalDropIn = (input.trenchLengthFt * 12) * (input.slopePct / 100);
  const trenchCuFt = input.trenchLengthFt * (input.trenchWidthIn / 12) * (input.trenchDepthIn / 12);
  const pipeCuFt = input.trenchLengthFt * Math.PI * Math.pow((input.pipeDiameterIn / 2) / 12, 2);
  const netGravelCuYd = Math.max(0, (trenchCuFt - pipeCuFt) / 27) * 1.1; // +10% compaction/waste
  const gravelTons = netGravelCuYd * 1.35;
  const fabricSqFt = input.trenchLengthFt * ((input.trenchDepthIn * 2 + input.trenchWidthIn * 2) / 12);
  return {
    isValid: true as const,
    totalDropIn: roundPrecision(totalDropIn, 1),
    netGravelCuYd: roundPrecision(netGravelCuYd, 2),
    gravelTons: roundPrecision(gravelTons, 2),
    gravelCost: roundCurrency(gravelTons * input.gravelPricePerTon),
    geotextileFabricSqFt: Math.ceil(fabricSqFt),
    slopeAdequate: input.slopePct >= 1,
  };
}

// 59. Vinyl Siding, Soffit, Fascia & J-Channel Estimator
export function calcVinylSiding(input: {
  grossWallSqFt: number;
  openingsSqFt: number;
  wastePct: number;
  costPerSquare: number;
  perimeterOpeningsLf: number;
  fasciaAndSoffitLf: number;
  jChannelLengthFt: number;
}) {
  if (!allFinite(Object.values(input)) || input.grossWallSqFt <= 0 || input.jChannelLengthFt <= 0) {
    return { isValid: false as const, errorMessage: 'Enter positive wall area and J-channel piece length.' };
  }
  const netWallSqFt = Math.max(0, input.grossWallSqFt - input.openingsSqFt);
  const wasteSqFt = netWallSqFt * (1 + input.wastePct / 100);
  const squares = Math.ceil(wasteSqFt / 100);
  const jChannelPieces = Math.ceil((input.perimeterOpeningsLf * 1.1) / input.jChannelLengthFt);
  const fasciaPieces = Math.ceil(input.fasciaAndSoffitLf / 12);
  const sidingCost = roundCurrency(squares * input.costPerSquare);
  return {
    isValid: true as const,
    netWallSqFt: Math.round(netWallSqFt),
    squaresToOrder: squares,
    jChannelPieces,
    fasciaPieces,
    sidingMaterialCost: sidingCost,
    estTrimNote: `Includes 10% waste on J-channel (${roundPrecision(input.perimeterOpeningsLf * 1.1, 0)} LF)`,
  };
}
