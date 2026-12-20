import { formatCurrency } from '../../../lib/financial/formatters';
import { num, str, type CalculatorSpec } from '../../../lib/spec/types';
import {
  calcAtticVentilationNfa,
  calcBoardFeetLumber,
  calcDeckJoistIrc,
  calcDrivewayTonnage,
  calcFrenchDrain,
  calcRafterGeometry,
  calcRebarMaterial,
  calcRetainingWall,
  calcStairStringerIrc,
  calcVinylSiding,
} from '../../../lib/calculators/domains/framingSitework';

const STRUCT_NOTE = {
  title: 'Quantity & Code Screening — Not Structural Engineering',
  points: [
    'Confirm snow loads, wind uplift, soil bearing capacity, local IRC amendments, and engineered lumber specs with your building department or PE.',
  ],
};

export const FRAMING_SITEWORK_SPECS: Record<string, CalculatorSpec> = {
  'roof-pitch-rafter-length': {
    id: 'roof-pitch-rafter-length',
    iconName: 'home',
    headerTitle: 'Roof Pitch, Rafter Length & Framing-Square Angle',
    headerSubtitle: 'Calculate run, common rafter length, tail overhang, slope angle, and plumb-cut bevel angle.',
    safetyBanner: STRUCT_NOTE,
    exportTitle: 'Rafter Geometry & Angle Estimate',
    exportMode: 'planning',
    sections: [
      {
        fields: [
          { key: 'buildingSpanFt', kind: 'number', label: 'Total Building Span', defaultValue: 24, min: 4, unitLabel: 'ft' },
          { key: 'ridgeThicknessIn', kind: 'number', label: 'Ridge Board Thickness', defaultValue: 1.5, min: 0, step: 0.25, unitLabel: 'in' },
          { key: 'overhangHorizontalIn', kind: 'number', label: 'Horizontal Overhang (Projection)', defaultValue: 18, min: 0, unitLabel: 'in' },
          { key: 'pitchRisePer12', kind: 'number', label: 'Roof Pitch Rise (per 12" run)', defaultValue: 6, min: 0, max: 24, step: 0.5, unitLabel: '/ 12' },
        ],
      },
    ],
    compute: v => {
      const r = calcRafterGeometry({
        buildingSpanFt: num(v, 'buildingSpanFt'),
        ridgeThicknessIn: num(v, 'ridgeThicknessIn'),
        overhangHorizontalIn: num(v, 'overhangHorizontalIn'),
        pitchRisePer12: num(v, 'pitchRisePer12'),
      });
      if (!r.isValid) return { isValid: false, errorMessage: r.errorMessage, primary: { label: '' } };
      return {
        isValid: true,
        primary: {
          label: 'Total Rafter Length (Incl. Tail)',
          textValue: `${r.totalRafterWithTailFt}`,
          unitSuffix: 'ft',
          subLabel: 'Common Rafter (No Tail):',
          subValue: `${r.commonRafterFt} ft`,
        },
        subKpis: [
          { label: 'Pitch Angle (Seat)', value: `${r.pitchAngleDeg}°` },
          { label: 'Plumb Cut Angle', value: `${r.plumbCutDeg}°` },
        ],
        rows: [
          { label: 'Effective Run', value: `${r.effectiveRunFt} ft` },
          { label: 'Slope Multiplier', value: `${r.slopeMultiplier}×` },
          { label: 'Birdsmouth Guideline', value: r.birdsmouthSeatMaxNote },
        ],
      };
    },
  },

  'stair-stringer-irc-compliance': {
    id: 'stair-stringer-irc-compliance',
    iconName: 'layers',
    headerTitle: 'Stair Stringer Rise, Run & IRC Code Check',
    headerSubtitle: 'Check riser count, riser height (≤ 7.75"), tread depth (≥ 10"), total run, and headroom (≥ 80") per IRC R311.7.',
    safetyBanner: STRUCT_NOTE,
    exportTitle: 'Stair Stringer IRC Check',
    exportMode: 'planning',
    sections: [
      {
        fields: [
          { key: 'totalRiseIn', kind: 'number', label: 'Finished Floor-to-Floor Rise', defaultValue: 108, min: 12, unitLabel: 'in' },
          { key: 'treadDepthIn', kind: 'number', label: 'Tread Run (Depth)', hint: 'IRC min 10" (11" if no nosing)', defaultValue: 10.5, min: 6, step: 0.25, unitLabel: 'in' },
          { key: 'headroomClearanceIn', kind: 'number', label: 'Measured Headroom Clearance', hint: 'IRC min 80"', defaultValue: 82, min: 50, unitLabel: 'in', colSpan: 2 },
        ],
      },
    ],
    compute: v => {
      const r = calcStairStringerIrc({
        totalRiseIn: num(v, 'totalRiseIn'),
        treadDepthIn: num(v, 'treadDepthIn'),
        headroomClearanceIn: num(v, 'headroomClearanceIn'),
      });
      if (!r.isValid) return { isValid: false, errorMessage: r.errorMessage, primary: { label: '' } };
      return {
        isValid: true,
        isAlert: !r.compliant,
        primary: {
          label: 'Riser Height',
          textValue: `${r.riserHeightIn}"`,
          subLabel: 'IRC R311.7 Check:',
          subValue: r.compliant ? 'COMPLIANT (Base Geometry)' : 'CHECK VIOLATIONS',
          subTone: r.compliant ? 'positive' : 'negative',
        },
        subKpis: [
          { label: 'Risers / Treads', value: `${r.risers} / ${r.treads}` },
          { label: 'Total Run', value: `${r.totalRunFt} ft` },
        ],
        rows: [
          { label: 'Approx. Diagonal Stringer', value: `${r.stringerLengthFt} ft` },
          { label: 'Max Riser (7.75") / Min Tread (10") / Headroom (80")', value: `${r.riserOk ? 'OK' : 'FAIL'} / ${r.treadOk ? 'OK' : 'FAIL'} / ${r.headroomOk ? 'OK' : 'FAIL'}` },
        ],
      };
    },
  },

  'deck-joist-span-irc-r507': {
    id: 'deck-joist-span-irc-r507',
    iconName: 'grid',
    headerTitle: 'Deck Joist Span & Footing Load (IRC Table R507)',
    headerSubtitle: 'Check No. 2 PT lumber spans (40 psf live / 10 psf dead, wet service) and minimum round footing diameter.',
    safetyBanner: STRUCT_NOTE,
    exportTitle: 'Deck Joist Span & Footing Check',
    exportMode: 'planning',
    sections: [
      {
        fields: [
          { key: 'species', kind: 'toggle', label: 'Lumber Species (No. 2 PT)', defaultValue: 'southern-pine', options: [
            { value: 'southern-pine', label: 'Southern Pine' },
            { value: 'df-hf-spf', label: 'Douglas Fir / HF / SPF' },
          ] },
          { key: 'joistSize', kind: 'select', label: 'Joist Size', defaultValue: '2x8', options: ['2x6', '2x8', '2x10', '2x12'].map(s => ({ value: s, label: s })) },
          { key: 'spacingOcIn', kind: 'select', label: 'Joist Spacing O.C.', defaultValue: '16', options: ['12', '16', '24'].map(s => ({ value: s, label: `${s}" O.C.` })) },
          { key: 'actualSpanFt', kind: 'number', label: 'Actual Joist Span', defaultValue: 11, min: 2, unitLabel: 'ft' },
          { key: 'tributaryPostAreaSqFt', kind: 'number', label: 'Tributary Load Area / Post', defaultValue: 48, min: 4, unitLabel: 'sq ft' },
          { key: 'totalLoadPsf', kind: 'number', label: 'Total Load (Live + Dead)', hint: 'Standard IRC residential = 50 psf', defaultValue: 50, min: 30, unitLabel: 'psf' },
          { key: 'soilBearingPsf', kind: 'number', label: 'Allowable Soil Bearing', hint: 'Typical conservative default = 1,500 psf', defaultValue: 1500, min: 1000, unitLabel: 'psf' },
        ],
      },
    ],
    compute: v => {
      const r = calcDeckJoistIrc({
        species: str(v, 'species') === 'df-hf-spf' ? 'df-hf-spf' : 'southern-pine',
        joistSize: str(v, 'joistSize') as '2x6' | '2x8' | '2x10' | '2x12',
        spacingOcIn: str(v, 'spacingOcIn') as '12' | '16' | '24',
        actualSpanFt: num(v, 'actualSpanFt'),
        tributaryPostAreaSqFt: num(v, 'tributaryPostAreaSqFt'),
        totalLoadPsf: num(v, 'totalLoadPsf'),
        soilBearingPsf: num(v, 'soilBearingPsf'),
      });
      if (!r.isValid) return { isValid: false, errorMessage: r.errorMessage, primary: { label: '' } };
      return {
        isValid: true,
        isAlert: !r.spanOk,
        primary: {
          label: 'Max Allowable Span (IRC R507.6)',
          textValue: r.maxAllowableSpanDisplay,
          subLabel: 'Span Check:',
          subValue: r.spanOk ? 'PASS' : 'OVERSPANNED — Upsize joist or tighten spacing',
          subTone: r.spanOk ? 'positive' : 'negative',
        },
        subKpis: [
          { label: 'Post Load', value: `${r.footingLoadLbs.toLocaleString('en-US')} lbs` },
          { label: 'Min Round Footing', value: `${r.minRoundFootingDiaIn}" dia` },
        ],
        rows: [
          { label: 'Max L/4 Cantilever Limit', value: `${r.maxCantileverIn}" (also verify Table R507.6)` },
        ],
      };
    },
  },

  'rebar-weight-lap-splice': {
    id: 'rebar-weight-lap-splice',
    iconName: 'cube',
    headerTitle: 'Rebar Weight, Lap Splice & Stirrup Spacing',
    headerSubtitle: 'Estimate stock bar quantities including lap-splice overlap, tonnage, material cost, and beam stirrups.',
    safetyBanner: STRUCT_NOTE,
    exportTitle: 'Rebar Takeoff Estimate',
    exportMode: 'quote',
    sections: [
      {
        fields: [
          { key: 'barSize', kind: 'select', label: 'Rebar Size', defaultValue: '#4', options: ['#3', '#4', '#5', '#6', '#7', '#8'].map(s => ({ value: s, label: s })) },
          { key: 'totalRunFeet', kind: 'number', label: 'Total Net Run Feet', defaultValue: 240, min: 1, unitLabel: 'LF' },
          { key: 'barStockLengthFt', kind: 'number', label: 'Stock Bar Length', defaultValue: 20, min: 4, unitLabel: 'ft' },
          { key: 'lapMultiplierDiameters', kind: 'number', label: 'Lap Splice Rule (× dia)', hint: 'e.g. 40d common estimating rule', defaultValue: 40, min: 20, max: 80, step: 1 },
          { key: 'pricePerStockBar', kind: 'currency', label: 'Price / Stock Bar ($)', defaultValue: 13.50 },
          { key: 'beamLengthForStirrupsFt', kind: 'number', label: 'Beam Length for Stirrups', hint: 'Optional (0 to skip)', defaultValue: 20, min: 0, unitLabel: 'ft' },
          { key: 'stirrupSpacingIn', kind: 'number', label: 'Stirrup Spacing O.C.', defaultValue: 12, min: 3, unitLabel: 'in', colSpan: 2 },
        ],
      },
    ],
    compute: v => {
      const r = calcRebarMaterial({
        barSize: str(v, 'barSize'),
        totalRunFeet: num(v, 'totalRunFeet'),
        barStockLengthFt: num(v, 'barStockLengthFt'),
        lapMultiplierDiameters: num(v, 'lapMultiplierDiameters'),
        pricePerStockBar: num(v, 'pricePerStockBar'),
        beamLengthForStirrupsFt: num(v, 'beamLengthForStirrupsFt'),
        stirrupSpacingIn: num(v, 'stirrupSpacingIn'),
      });
      if (!r.isValid) return { isValid: false, errorMessage: r.errorMessage, primary: { label: '' } };
      return {
        isValid: true,
        primary: {
          label: 'Stock Rebar Bars to Order',
          textValue: `${r.barsNeeded}`,
          unitSuffix: 'bars',
          subLabel: 'Est. Material Cost:',
          subValue: formatCurrency(r.materialCost),
        },
        subKpis: [
          { label: 'Total Weight', value: `${r.totalWeightLbs} lbs`, note: `${r.totalWeightTons} tons` },
          { label: 'Lap Splice Length', value: `${r.lapSpliceIn}"` },
        ],
        rows: r.stirrupCount > 0 ? [{ label: 'Estimated Stirrup Count', value: `${r.stirrupCount} stirrups` }] : [],
        exportFinalPrice: r.materialCost,
        exportLineItems: [{ label: `${str(v, 'barSize')} Rebar (${r.barsNeeded} × ${num(v, 'barStockLengthFt')} ft)`, amount: r.materialCost }],
      };
    },
  },

  'board-feet-lumber-kerf': {
    id: 'board-feet-lumber-kerf',
    iconName: 'layers',
    headerTitle: 'Board Feet, Nominal-to-Actual & Saw-Kerf Waste',
    headerSubtitle: 'Convert nominal framing dimensions to actual dressed sizes, total board feet, kerf loss, and lumber cost.',
    exportTitle: 'Board Feet & Kerf Estimate',
    exportMode: 'quote',
    sections: [
      {
        fields: [
          { key: 'nominalSize', kind: 'select', label: 'Nominal Lumber Size', defaultValue: '2x6', options: ['1x4', '1x6', '2x4', '2x6', '2x8', '2x10', '2x12', '4x4', '4x6'].map(s => ({ value: s, label: s })) },
          { key: 'lengthFt', kind: 'number', label: 'Piece Length', defaultValue: 12, min: 1, unitLabel: 'ft' },
          { key: 'pieces', kind: 'number', label: 'Number of Pieces', defaultValue: 20, min: 1, step: 1 },
          { key: 'pricePerBoardFoot', kind: 'currency', label: 'Price per Board Foot ($/BF)', defaultValue: 1.85 },
          { key: 'cutsPerPiece', kind: 'number', label: 'Cross-Cuts per Piece', defaultValue: 3, min: 0, step: 1 },
          { key: 'kerfIn', kind: 'number', label: 'Saw Blade Kerf', defaultValue: 0.125, min: 0.05, max: 0.5, step: 0.01, unitLabel: 'in' },
        ],
      },
    ],
    compute: v => {
      const r = calcBoardFeetLumber({
        nominalSize: str(v, 'nominalSize'),
        lengthFt: num(v, 'lengthFt'),
        pieces: num(v, 'pieces'),
        cutsPerPiece: num(v, 'cutsPerPiece'),
        kerfIn: num(v, 'kerfIn'),
        pricePerBoardFoot: num(v, 'pricePerBoardFoot'),
      });
      if (!r.isValid) return { isValid: false, errorMessage: r.errorMessage, primary: { label: '' } };
      return {
        isValid: true,
        primary: {
          label: 'Total Board Feet',
          textValue: `${r.totalBoardFeet}`,
          unitSuffix: 'BF',
          subLabel: 'Total Lumber Cost:',
          subValue: formatCurrency(r.totalCost),
        },
        subKpis: [
          { label: 'Actual Dressed Size', value: r.actualDimensions },
          { label: 'Total Kerf Waste', value: `${r.kerfWasteTotalLf} LF` },
        ],
        rows: [
          { label: 'Board Feet per Piece', value: `${r.bfPerPiece} BF` },
        ],
        exportFinalPrice: r.totalCost,
      };
    },
  },

  'attic-ridge-soffit-nfa-vent': {
    id: 'attic-ridge-soffit-nfa-vent',
    iconName: 'home',
    headerTitle: 'Attic Ridge-Vent & Soffit Net Free Area (NFA)',
    headerSubtitle: 'Calculate balanced intake and exhaust Net Free Area (sq in) and linear feet of ridge/soffit vent per IRC R806.2.',
    exportTitle: 'Attic Ventilation NFA Sizing',
    exportMode: 'planning',
    sections: [
      {
        fields: [
          { key: 'atticFloorSqFt', kind: 'number', label: 'Attic Floor Area', defaultValue: 1800, min: 100, unitLabel: 'sq ft' },
          { key: 'ventRatio', kind: 'toggle', label: 'IRC R806.2 Ratio', defaultValue: '300', options: [
            { value: '300', label: '1:300 (Balanced / Vapor Ret.)' },
            { value: '150', label: '1:150 (Baseline)' },
          ] },
          { key: 'ridgeVentNfaSqInPerLf', kind: 'number', label: 'Ridge Vent NFA / LF', hint: 'Typical 18 sq in/LF (check label)', defaultValue: 18, min: 1, unitLabel: 'in²/LF' },
          { key: 'soffitVentNfaSqInPerLf', kind: 'number', label: 'Soffit Vent NFA / LF', hint: 'Typical 9–12 sq in/LF', defaultValue: 10, min: 1, unitLabel: 'in²/LF' },
        ],
      },
    ],
    compute: v => {
      const r = calcAtticVentilationNfa({
        atticFloorSqFt: num(v, 'atticFloorSqFt'),
        ventRatio: str(v, 'ventRatio') === '150' ? '150' : '300',
        ridgeVentNfaSqInPerLf: num(v, 'ridgeVentNfaSqInPerLf'),
        soffitVentNfaSqInPerLf: num(v, 'soffitVentNfaSqInPerLf'),
      });
      if (!r.isValid) return { isValid: false, errorMessage: r.errorMessage, primary: { label: '' } };
      return {
        isValid: true,
        primary: {
          label: 'Total Required NFA',
          textValue: `${r.totalNfaSqIn.toLocaleString('en-US')}`,
          unitSuffix: 'sq in',
          subLabel: 'Balanced Split:',
          subValue: `${r.intakeSqIn} intake / ${r.exhaustSqIn} exhaust`,
        },
        subKpis: [
          { label: 'Ridge Vent Needed', value: `${r.ridgeLfNeeded} LF` },
          { label: 'Soffit Vent Needed', value: `${r.soffitLfNeeded} LF` },
        ],
      };
    },
  },

  'retaining-wall-block-geogrid': {
    id: 'retaining-wall-block-geogrid',
    iconName: 'cube',
    headerTitle: 'Segmental Retaining Wall, Geogrid & Gravel',
    headerSubtitle: 'Estimate wall block count (incl. embedded base + 5% waste), cap blocks, drainage gravel, and geogrid fabric.',
    safetyBanner: STRUCT_NOTE,
    exportTitle: 'Retaining Wall Takeoff',
    exportMode: 'quote',
    sections: [
      {
        fields: [
          { key: 'wallLengthFt', kind: 'number', label: 'Wall Length', defaultValue: 40, min: 2, unitLabel: 'ft' },
          { key: 'exposedWallHeightFt', kind: 'number', label: 'Exposed Wall Height', defaultValue: 3.5, min: 0.5, unitLabel: 'ft' },
          { key: 'blockLengthIn', kind: 'number', label: 'Block Face Length', defaultValue: 16, min: 6, unitLabel: 'in' },
          { key: 'blockHeightIn', kind: 'number', label: 'Block Height', defaultValue: 6, min: 3, unitLabel: 'in' },
          { key: 'drainageGravelWidthFt', kind: 'number', label: 'Backfill Gravel Width', defaultValue: 1, min: 0.5, unitLabel: 'ft' },
          { key: 'costPerBlock', kind: 'currency', label: 'Cost per Wall Block ($)', defaultValue: 5.50 },
          { key: 'geogridLayers', kind: 'number', label: 'Geogrid Layers', defaultValue: 2, min: 0, step: 1 },
          { key: 'geogridEmbedmentDepthFt', kind: 'number', label: 'Geogrid Depth per Layer', defaultValue: 4, min: 0, unitLabel: 'ft' },
        ],
      },
    ],
    compute: v => {
      const r = calcRetainingWall({
        wallLengthFt: num(v, 'wallLengthFt'),
        exposedWallHeightFt: num(v, 'exposedWallHeightFt'),
        blockLengthIn: num(v, 'blockLengthIn'),
        blockHeightIn: num(v, 'blockHeightIn'),
        drainageGravelWidthFt: num(v, 'drainageGravelWidthFt'),
        costPerBlock: num(v, 'costPerBlock'),
        geogridLayers: num(v, 'geogridLayers'),
        geogridEmbedmentDepthFt: num(v, 'geogridEmbedmentDepthFt'),
      });
      if (!r.isValid) return { isValid: false, errorMessage: r.errorMessage, primary: { label: '' } };
      return {
        isValid: true,
        isAlert: r.requiresEngineering,
        primary: {
          label: 'Total Wall Blocks (+5% Waste)',
          textValue: `${r.totalBlocks}`,
          unitSuffix: 'blocks',
          subLabel: 'Cap Blocks + Courses:',
          subValue: `${r.capBlocks} caps (${r.courses} courses)`,
        },
        subKpis: [
          { label: 'Drainage Gravel', value: `${r.gravelCuYd} cu yd` },
          { label: 'Geogrid Area', value: `${r.geogridSqFt} sq ft` },
        ],
        rows: [
          { label: 'Est. Wall Block Cost', value: formatCurrency(r.blockMaterialCost) },
        ],
        alerts: r.requiresEngineering ? [{ level: 'warning', text: 'Exposed walls > 4 ft typically require permits and licensed structural engineering in U.S. jurisdictions.' }] : undefined,
      };
    },
  },

  'asphalt-gravel-driveway-tonnage': {
    id: 'asphalt-gravel-driveway-tonnage',
    iconName: 'truck',
    headerTitle: 'Asphalt & Gravel Driveway Tonnage & Cost',
    headerSubtitle: 'Calculate compacted surface and crushed base tonnage plus material expenditure from driveway area and layer depths.',
    exportTitle: 'Driveway Tonnage Estimate',
    exportMode: 'quote',
    sections: [
      {
        fields: [
          { key: 'surfaceMaterial', kind: 'toggle', label: 'Surface Material', defaultValue: 'asphalt', options: [
            { value: 'asphalt', label: 'Hot-Mix Asphalt (~150 lb/ft³)' },
            { value: 'gravel', label: 'Crushed Gravel (~107 lb/ft³)' },
          ] },
          { key: 'lengthFt', kind: 'number', label: 'Driveway Length', defaultValue: 60, min: 5, unitLabel: 'ft' },
          { key: 'widthFt', kind: 'number', label: 'Driveway Width', defaultValue: 16, min: 4, unitLabel: 'ft' },
          { key: 'surfaceThicknessIn', kind: 'number', label: 'Surface Thickness', defaultValue: 3, min: 1, unitLabel: 'in' },
          { key: 'baseDepthIn', kind: 'number', label: 'Crushed Base Depth', defaultValue: 6, min: 0, unitLabel: 'in' },
          { key: 'surfaceCostPerTon', kind: 'currency', label: 'Surface Cost ($/ton)', defaultValue: 115 },
          { key: 'baseCostPerTon', kind: 'currency', label: 'Base Cost ($/ton)', defaultValue: 32 },
        ],
      },
    ],
    compute: v => {
      const r = calcDrivewayTonnage({
        lengthFt: num(v, 'lengthFt'),
        widthFt: num(v, 'widthFt'),
        surfaceThicknessIn: num(v, 'surfaceThicknessIn'),
        baseDepthIn: num(v, 'baseDepthIn'),
        surfaceMaterial: str(v, 'surfaceMaterial') === 'gravel' ? 'gravel' : 'asphalt',
        surfaceCostPerTon: num(v, 'surfaceCostPerTon'),
        baseCostPerTon: num(v, 'baseCostPerTon'),
      });
      if (!r.isValid) return { isValid: false, errorMessage: r.errorMessage, primary: { label: '' } };
      return {
        isValid: true,
        primary: {
          label: 'Total Material Tonnage',
          textValue: `${r.totalTons}`,
          unitSuffix: 'tons',
          subLabel: 'Total Material Cost:',
          subValue: formatCurrency(r.totalMaterialCost),
        },
        subKpis: [
          { label: 'Surface Layer', value: `${r.surfaceTons} tons` },
          { label: 'Base Aggregate', value: `${r.baseTons} tons` },
        ],
        rows: [{ label: 'Driveway Area', value: `${r.areaSqFt.toLocaleString('en-US')} sq ft` }],
        exportFinalPrice: r.totalMaterialCost,
      };
    },
  },

  'french-drain-slope-gravel': {
    id: 'french-drain-slope-gravel',
    iconName: 'droplet',
    headerTitle: 'French Drain Trench Slope, Pipe & Aggregate',
    headerSubtitle: 'Calculate total elevation drop, washed gravel volume/tons subtracting pipe displacement, and geotextile fabric.',
    exportTitle: 'French Drain Material Estimate',
    exportMode: 'quote',
    sections: [
      {
        fields: [
          { key: 'trenchLengthFt', kind: 'number', label: 'Trench Length', defaultValue: 50, min: 5, unitLabel: 'ft' },
          { key: 'trenchWidthIn', kind: 'number', label: 'Trench Width', defaultValue: 12, min: 6, unitLabel: 'in' },
          { key: 'trenchDepthIn', kind: 'number', label: 'Trench Depth', defaultValue: 18, min: 6, unitLabel: 'in' },
          { key: 'slopePct', kind: 'number', label: 'Trench Slope (%)', hint: '1% ≈ 1/8" per foot min.', defaultValue: 1.5, min: 0, max: 15, step: 0.1, unitLabel: '%' },
          { key: 'pipeDiameterIn', kind: 'number', label: 'Perforated Pipe Dia.', defaultValue: 4, min: 2, max: 12, unitLabel: 'in' },
          { key: 'gravelPricePerTon', kind: 'currency', label: 'Washed Gravel ($/ton)', defaultValue: 42 },
        ],
      },
    ],
    compute: v => {
      const r = calcFrenchDrain({
        trenchLengthFt: num(v, 'trenchLengthFt'),
        trenchWidthIn: num(v, 'trenchWidthIn'),
        trenchDepthIn: num(v, 'trenchDepthIn'),
        slopePct: num(v, 'slopePct'),
        pipeDiameterIn: num(v, 'pipeDiameterIn'),
        gravelPricePerTon: num(v, 'gravelPricePerTon'),
      });
      if (!r.isValid) return { isValid: false, errorMessage: r.errorMessage, primary: { label: '' } };
      return {
        isValid: true,
        isAlert: !r.slopeAdequate,
        primary: {
          label: 'Washed Gravel Needed (+10%)',
          textValue: `${r.gravelTons}`,
          unitSuffix: 'tons',
          subLabel: 'Total Elevation Drop:',
          subValue: `${r.totalDropIn}" (${r.slopeAdequate ? '≥1% OK' : '<1% shallow'})`,
          subTone: r.slopeAdequate ? 'positive' : 'negative',
        },
        subKpis: [
          { label: 'Gravel Volume', value: `${r.netGravelCuYd} cu yd` },
          { label: 'Fabric Wrap', value: `${r.geotextileFabricSqFt} sq ft` },
        ],
        rows: [{ label: 'Est. Gravel Cost', value: formatCurrency(r.gravelCost) }],
      };
    },
  },

  'vinyl-siding-trim-estimator': {
    id: 'vinyl-siding-trim-estimator',
    iconName: 'home',
    headerTitle: 'Vinyl Siding, Fascia & J-Channel Estimator',
    headerSubtitle: 'Estimate siding squares (rounded up with waste), J-channel pieces around openings, and fascia pieces.',
    exportTitle: 'Vinyl Siding Takeoff',
    exportMode: 'quote',
    sections: [
      {
        fields: [
          { key: 'grossWallSqFt', kind: 'number', label: 'Gross Exterior Wall Area', defaultValue: 2200, min: 100, unitLabel: 'sq ft' },
          { key: 'openingsSqFt', kind: 'number', label: 'Window & Door Area', defaultValue: 280, min: 0, unitLabel: 'sq ft' },
          { key: 'wastePct', kind: 'percent', label: 'Siding Waste Allowance (%)', defaultValue: 10, max: 35 },
          { key: 'costPerSquare', kind: 'currency', label: 'Siding Cost / Square ($)', defaultValue: 165 },
          { key: 'perimeterOpeningsLf', kind: 'number', label: 'Window/Door Perimeter', defaultValue: 220, min: 0, unitLabel: 'LF' },
          { key: 'fasciaAndSoffitLf', kind: 'number', label: 'Fascia / Soffit Trim Run', defaultValue: 160, min: 0, unitLabel: 'LF' },
          { key: 'jChannelLengthFt', kind: 'number', label: 'J-Channel Piece Length', defaultValue: 12.5, min: 8, unitLabel: 'ft', colSpan: 2 },
        ],
      },
    ],
    compute: v => {
      const r = calcVinylSiding({
        grossWallSqFt: num(v, 'grossWallSqFt'),
        openingsSqFt: num(v, 'openingsSqFt'),
        wastePct: num(v, 'wastePct'),
        costPerSquare: num(v, 'costPerSquare'),
        perimeterOpeningsLf: num(v, 'perimeterOpeningsLf'),
        fasciaAndSoffitLf: num(v, 'fasciaAndSoffitLf'),
        jChannelLengthFt: num(v, 'jChannelLengthFt'),
      });
      if (!r.isValid) return { isValid: false, errorMessage: r.errorMessage, primary: { label: '' } };
      return {
        isValid: true,
        primary: {
          label: 'Siding Squares to Order',
          textValue: `${r.squaresToOrder}`,
          unitSuffix: 'squares',
          subLabel: 'Est. Siding Material Cost:',
          subValue: formatCurrency(r.sidingMaterialCost),
        },
        subKpis: [
          { label: 'J-Channel Pieces', value: `${r.jChannelPieces}` },
          { label: 'Fascia Pieces (12 ft)', value: `${r.fasciaPieces}` },
        ],
        rows: [
          { label: 'Net Wall Area', value: `${r.netWallSqFt.toLocaleString('en-US')} sq ft` },
          { label: 'Trim Note', value: r.estTrimNote },
        ],
        exportFinalPrice: r.sidingMaterialCost,
      };
    },
  },
};
