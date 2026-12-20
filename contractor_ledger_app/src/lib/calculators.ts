import { EXPANDED_CALCULATORS } from './calculatorsExpanded';

export type CalculatorCategoryId =
  | 'pricing-profitability'
  | 'construction-materials'
  | 'trade-service-pricing'
  | 'project-financial'
  | 'electrical-energy'
  | 'ev-charging'
  | 'solar-battery'
  | 'generators-backup'
  | 'hvac-envelope'
  | 'nec-engineering'
  | 'framing-sitework'
  | 'real-estate-incentives';

export interface CalculatorCategoryMeta {
  id: CalculatorCategoryId;
  title: string;
  shortTitle: string;
  description: string;
}

export interface CalculatorMeta {
  number: number;
  id: string;
  title: string;
  shortTitle: string;
  href: string;
  categoryId: CalculatorCategoryId;
  description: string;
  breadcrumbLabel: string;
  keywords: string[];
  iconName: string;
  isSafetySensitive?: boolean;
  isExistingCore?: boolean;
}

export const CALCULATOR_CATEGORIES: CalculatorCategoryMeta[] = [
  {
    id: 'pricing-profitability',
    title: 'Contractor Pricing & Profitability',
    shortTitle: 'Pricing & Profit',
    description: 'Price jobs from costs and target gross margin, calculate burdened crew wages, allocate shop overhead, and set minimum service-call rates.',
  },
  {
    id: 'construction-materials',
    title: 'Construction Materials & Estimating',
    shortTitle: 'Materials & Estimating',
    description: 'Estimate lumber, concrete volume, roofing squares, fencing runs, drywall sheets, and flooring quantities with waste allowances and pricing.',
  },
  {
    id: 'trade-service-pricing',
    title: 'Trade & Service Pricing',
    shortTitle: 'Trades & Services',
    description: 'Build reliable quotes and hourly targets for pressure washing, painting, handyman work, lawn mowing, house cleaning, and HVAC flat-rate repairs.',
  },
  {
    id: 'project-financial',
    title: 'Project Financial Management',
    shortTitle: 'Project Finance',
    description: 'Track change orders, retainage, estimated vs. actual job variances, equipment buy-vs-rent decisions, project cash flow, and payment schedules.',
  },
  {
    id: 'electrical-energy',
    title: 'Electrical, Energy & Backup Power',
    shortTitle: 'Electrical & Energy',
    description: 'Preliminary planning estimators for residential panel capacity, outage battery runtime, heat-pump payback, generator surge loads, and low-voltage DC wiring.',
  },
  {
    id: 'ev-charging',
    title: 'EV Charging & Electrification',
    shortTitle: 'EV Charging',
    description: 'Model EV load-shedding ROI, winter charging losses, L1/L2 recovery, TOU windows, dual-EV circuit splitters, V2H outage runtime, and excess-solar charging.',
  },
  {
    id: 'solar-battery',
    title: 'Solar, Battery & Storage',
    shortTitle: 'Solar & Battery',
    description: 'Evaluate NEM 3.0 payback, inverter clipping, cold-weather string Voc, shading losses, battery cycle cost, winter oversizing, AC voltage drop, and SRECs.',
  },
  {
    id: 'generators-backup',
    title: 'Backup Power, Generators & UPS',
    shortTitle: 'Generators & Backup',
    description: 'Size conduit fill, generator fuel/LP vaporization, natural gas piping, neutral-bond matching, sump pumps, RV AC soft-starts, SPDs, phase converters, and UPS.',
  },
  {
    id: 'hvac-envelope',
    title: 'HVAC, Envelope & Water Heating',
    shortTitle: 'HVAC & Envelope',
    description: 'Estimate dual-fuel balance points, Manual D friction rates, mini-split trim charges, SEER2/HSPF2 savings, U-factor/R-value loss, ERV/HRV CFM, and radiant heat.',
  },
  {
    id: 'nec-engineering',
    title: 'NEC Code & Electrical Engineering',
    shortTitle: 'NEC & Code',
    description: 'Preliminary NEC tables for 314.16 box fill, 250.66/122 grounding, 310.15 derating, garage feeders, transformers, motors, 120% busbar rule, arc-flash, and NEMA.',
  },
  {
    id: 'framing-sitework',
    title: 'Structural Framing, Concrete & Sitework',
    shortTitle: 'Framing & Sitework',
    description: 'Plan rafters, IRC stairs, R507 deck joists, rebar lap splices, board feet, attic NFA vents, retaining walls, driveways, French drains, and vinyl siding.',
  },
  {
    id: 'real-estate-incentives',
    title: 'Real Estate Investing, Bidding & Rebates',
    shortTitle: 'Real Estate & Bids',
    description: 'Model BRRRR deals, OBBBA cost segregation, STR yield, sub bid leveling, DSCR/debt yield, RUBS splits, ADU payback, tax appeals, solar leases, and HOMES/HEAR.',
  },
];

export const CALCULATORS: CalculatorMeta[] = [
  // Existing 6 Core Calculators (Preserved exactly)
  {
    number: 1,
    id: 'job-pricing',
    title: 'Job Pricing',
    shortTitle: 'Job Pricing',
    href: '/calculators/job-pricing/',
    categoryId: 'pricing-profitability',
    description: 'Find what to charge for a job from its costs and your target margin.',
    breadcrumbLabel: 'Job Pricing',
    keywords: ['bid', 'selling price', 'margin', 'overhead', 'quote'],
    iconName: 'calculator',
    isExistingCore: true,
  },
  {
    number: 2,
    id: 'labor-cost',
    title: 'Labor Cost',
    shortTitle: 'Labor Cost',
    href: '/calculators/labor-cost/',
    categoryId: 'pricing-profitability',
    description: 'Calculate what your crew really costs per hour, including burden and overtime.',
    breadcrumbLabel: 'Labor Cost',
    keywords: ['payroll', 'burden', 'overtime', 'crew', 'wages', 'loaded rate'],
    iconName: 'clock',
    isExistingCore: true,
  },
  {
    number: 3,
    id: 'profit-margin',
    title: 'Profit Margin',
    shortTitle: 'Profit Margin',
    href: '/calculators/profit-margin/',
    categoryId: 'pricing-profitability',
    description: 'See how price, profit, margin, and markup compare.',
    breadcrumbLabel: 'Profit Margin',
    keywords: ['markup', 'gross margin', 'profit', 'conversion'],
    iconName: 'percent',
    isExistingCore: true,
  },
  {
    number: 4,
    id: 'break-even',
    title: 'Break-Even',
    shortTitle: 'Break-Even',
    href: '/calculators/break-even/',
    categoryId: 'pricing-profitability',
    description: 'Find the monthly revenue and hourly rate needed to cover costs.',
    breadcrumbLabel: 'Break-Even',
    keywords: ['fixed costs', 'billable hours', 'minimum rate', 'overhead recovery'],
    iconName: 'scale',
    isExistingCore: true,
  },
  {
    number: 5,
    id: 'material-markup',
    title: 'Material Markup',
    shortTitle: 'Material Markup',
    href: '/calculators/material-markup/',
    categoryId: 'pricing-profitability',
    description: 'Set a selling price for materials, including an allowance for waste.',
    breadcrumbLabel: 'Material Markup',
    keywords: ['scrap', 'waste', 'supply markup', 'procurement'],
    iconName: 'layers',
    isExistingCore: true,
  },
  {
    number: 6,
    id: 'project-estimate',
    title: 'Project Estimate',
    shortTitle: 'Project Estimate',
    href: '/calculators/project-estimate/',
    categoryId: 'pricing-profitability',
    description: 'Build one project estimate from labor, materials, equipment, and subcontractors.',
    breadcrumbLabel: 'Project Estimate',
    keywords: ['itemized bid', 'line items', 'subcontractors', 'proposal'],
    iconName: 'receipt',
    isExistingCore: true,
  },
  {
    number: 15,
    id: 'contractor-overhead',
    title: 'Contractor Overhead',
    shortTitle: 'Contractor Overhead',
    href: '/calculators/contractor-overhead/',
    categoryId: 'pricing-profitability',
    description: 'Total annual and monthly indirect business expenses, overhead per billable hour, and revenue ratio.',
    breadcrumbLabel: 'Contractor Overhead',
    keywords: ['indirect costs', 'shop rent', 'insurance', 'admin', 'hourly overhead'],
    iconName: 'building',
  },
  {
    number: 24,
    id: 'service-call-trip-charge',
    title: 'Service Call & Trip Charge',
    shortTitle: 'Trip Charge',
    href: '/calculators/service-call-trip-charge/',
    categoryId: 'pricing-profitability',
    description: 'Calculate travel expense, minimum labor recovery, and recommended minimum service-call charge.',
    breadcrumbLabel: 'Service Call & Trip Charge',
    keywords: ['minimum charge', 'mileage', 'truck roll', 'dispatch', 'trip fee'],
    iconName: 'truck',
  },

  // Construction Materials & Estimating (6)
  {
    number: 7,
    id: 'deck-material-cost',
    title: 'Deck Material & Cost',
    shortTitle: 'Deck Material & Cost',
    href: '/calculators/deck-material-cost/',
    categoryId: 'construction-materials',
    description: 'Estimate deck boards, fastener counts, waste-adjusted material costs, and job selling price.',
    breadcrumbLabel: 'Deck Material & Cost',
    keywords: ['decking', 'lumber', 'boards', 'screws', 'outdoor'],
    iconName: 'grid',
  },
  {
    number: 11,
    id: 'roofing-estimate',
    title: 'Roofing Estimate',
    shortTitle: 'Roofing Estimate',
    href: '/calculators/roofing-estimate/',
    categoryId: 'construction-materials',
    description: 'Calculate sloped roof area, roofing squares, bundles, underlayment, tear-off, and bid price.',
    breadcrumbLabel: 'Roofing Estimate',
    keywords: ['roof', 'pitch', 'squares', 'shingles', 'metal roof', 'underlayment'],
    iconName: 'home',
  },
  {
    number: 12,
    id: 'concrete-quantity-cost',
    title: 'Concrete Quantity & Cost',
    shortTitle: 'Concrete Quantity & Cost',
    href: '/calculators/concrete-quantity-cost/',
    categoryId: 'construction-materials',
    description: 'Calculate cubic yards, cubic feet, bag counts, and project cost for slabs, footings, and columns.',
    breadcrumbLabel: 'Concrete Quantity & Cost',
    keywords: ['slab', 'footing', 'sonotube', 'cubic yards', 'ready-mix', 'bags'],
    iconName: 'cube',
  },
  {
    number: 13,
    id: 'fence-material-cost',
    title: 'Fence Material & Cost',
    shortTitle: 'Fence Material & Cost',
    href: '/calculators/fence-material-cost/',
    categoryId: 'construction-materials',
    description: 'Estimate posts, panels, pickets, rails, gates, and installation pricing across multiple fence runs.',
    breadcrumbLabel: 'Fence Material & Cost',
    keywords: ['fencing', 'posts', 'pickets', 'panels', 'gates', 'corners'],
    iconName: 'fence',
  },
  {
    number: 16,
    id: 'drywall-material-cost',
    title: 'Drywall Material & Cost',
    shortTitle: 'Drywall Material & Cost',
    href: '/calculators/drywall-material-cost/',
    categoryId: 'construction-materials',
    description: 'Estimate drywall sheets, fasteners, joint compound, tape, hanging labor, and finishing cost.',
    breadcrumbLabel: 'Drywall Material & Cost',
    keywords: ['sheetrock', 'gypsum', 'mud', 'tape', 'walls', 'ceilings'],
    iconName: 'layers',
  },
  {
    number: 17,
    id: 'flooring-installation-cost',
    title: 'Flooring Installation Cost',
    shortTitle: 'Flooring Installation',
    href: '/calculators/flooring-installation-cost/',
    categoryId: 'construction-materials',
    description: 'Total multi-room square footage, boxes rounded up with waste, underlayment, disposal, and bid price.',
    breadcrumbLabel: 'Flooring Installation Cost',
    keywords: ['lvp', 'hardwood', 'tile', 'carpet', 'boxes', 'underlayment'],
    iconName: 'grid',
  },

  // Trade & Service Pricing (6)
  {
    number: 8,
    id: 'pressure-washing-pricing',
    title: 'Pressure Washing Pricing',
    shortTitle: 'Pressure Washing',
    href: '/calculators/pressure-washing-pricing/',
    categoryId: 'trade-service-pricing',
    description: 'Price residential and commercial washing jobs from speed, chemicals, rig cost, minimum charge, and margin.',
    breadcrumbLabel: 'Pressure Washing Pricing',
    keywords: ['soft wash', 'power washing', 'driveway', 'siding', 'price per sq ft'],
    iconName: 'droplet',
  },
  {
    number: 9,
    id: 'painting-estimate',
    title: 'Painting Estimate',
    shortTitle: 'Painting Estimate',
    href: '/calculators/painting-estimate/',
    categoryId: 'trade-service-pricing',
    description: 'Calculate net paintable wall and ceiling area, primer and paint gallons, prep labor, and bid price.',
    breadcrumbLabel: 'Painting Estimate',
    keywords: ['interior paint', 'primer', 'coats', 'gallons', 'walls'],
    iconName: 'brush',
  },
  {
    number: 10,
    id: 'handyman-hourly-rate',
    title: 'Handyman Hourly Rate',
    shortTitle: 'Handyman Hourly Rate',
    href: '/calculators/handyman-hourly-rate/',
    categoryId: 'trade-service-pricing',
    description: 'Determine break-even and profitable hourly rates from owner income goals, utilization, and overhead.',
    breadcrumbLabel: 'Handyman Hourly Rate',
    keywords: ['owner operator', 'utilization', 'billable hours', 'solo rate'],
    iconName: 'wrench',
  },
  {
    number: 14,
    id: 'lawn-mowing-pricing',
    title: 'Lawn Mowing Pricing',
    shortTitle: 'Lawn Mowing Pricing',
    href: '/calculators/lawn-mowing-pricing/',
    categoryId: 'trade-service-pricing',
    description: 'Estimate mowing duration with realistic field efficiency, crew cost per visit, and recurring revenue.',
    breadcrumbLabel: 'Lawn Mowing Pricing',
    keywords: ['landscaping', 'acres', 'mower width', 'recurring', 'turf'],
    iconName: 'leaf',
  },
  {
    number: 18,
    id: 'house-cleaning-pricing',
    title: 'House Cleaning Pricing',
    shortTitle: 'House Cleaning',
    href: '/calculators/house-cleaning-pricing/',
    categoryId: 'trade-service-pricing',
    description: 'Calculate total person-hours, service cost, customer price, and recurring revenue across cleaning tiers.',
    breadcrumbLabel: 'House Cleaning Pricing',
    keywords: ['maid service', 'deep clean', 'move out', 'person-hours'],
    iconName: 'sparkles',
  },
  {
    number: 25,
    id: 'hvac-flat-rate-pricing',
    title: 'HVAC Flat Rate Pricing',
    shortTitle: 'HVAC Flat Rate',
    href: '/calculators/hvac-flat-rate-pricing/',
    categoryId: 'trade-service-pricing',
    description: 'Build flat-rate repair quotes from burdened tech hours, parts, warranty reserve, overhead, and margin.',
    breadcrumbLabel: 'HVAC Flat Rate Pricing',
    keywords: ['repair quote', 'parts', 'warranty reserve', 'flat rate', 'service tech'],
    iconName: 'thermometer',
  },

  // Project Financial Management (6)
  {
    number: 19,
    id: 'construction-change-order',
    title: 'Construction Change Order',
    shortTitle: 'Change Order',
    href: '/calculators/construction-change-order/',
    categoryId: 'project-financial',
    description: 'Calculate net additions or deductive credits, contract-permitted overhead and markup, and revised contract total.',
    breadcrumbLabel: 'Construction Change Order',
    keywords: ['co', 'scope change', 'deductive credit', 'revised contract'],
    iconName: 'filediff',
  },
  {
    number: 20,
    id: 'construction-retainage',
    title: 'Construction Retainage',
    shortTitle: 'Retainage',
    href: '/calculators/construction-retainage/',
    categoryId: 'project-financial',
    description: 'Track gross earned billing, retainage withheld, current net progress payment, and remaining holdback.',
    breadcrumbLabel: 'Construction Retainage',
    keywords: ['holdback', 'progress billing', 'stored materials', 'release'],
    iconName: 'lock',
  },
  {
    number: 21,
    id: 'estimated-vs-actual-job-cost',
    title: 'Estimated vs. Actual Job Cost',
    shortTitle: 'Est. vs. Actual Cost',
    href: '/calculators/estimated-vs-actual-job-cost/',
    categoryId: 'project-financial',
    description: 'Compare estimated vs. actual job expenses across categories, spot overruns, and measure real profit margin.',
    breadcrumbLabel: 'Estimated vs. Actual Job Cost',
    keywords: ['job costing', 'variance', 'overrun', 'post-mortem', 'actual profit'],
    iconName: 'barchart',
  },
  {
    number: 22,
    id: 'equipment-rental-vs-purchase',
    title: 'Equipment Rental vs. Purchase',
    shortTitle: 'Rental vs. Purchase',
    href: '/calculators/equipment-rental-vs-purchase/',
    categoryId: 'project-financial',
    description: 'Compare net ownership cost (including financing and resale) against rental charges and break-even utilization.',
    breadcrumbLabel: 'Equipment Rental vs. Purchase',
    keywords: ['buy vs rent', 'financing', 'utilization', 'resale', 'fleet'],
    iconName: 'truck',
  },
  {
    number: 23,
    id: 'construction-cash-flow',
    title: 'Construction Cash Flow',
    shortTitle: 'Cash Flow',
    href: '/calculators/construction-cash-flow/',
    categoryId: 'project-financial',
    description: 'Project period-by-period cash inflows, payment delays, outflows, closing balances, and maximum funding gap.',
    breadcrumbLabel: 'Construction Cash Flow',
    keywords: ['working capital', 'cash shortage', 'payment delay', 'draw schedule'],
    iconName: 'trending',
  },
  {
    number: 26,
    id: 'contractor-payment-schedule',
    title: 'Deposit & Payment Schedule',
    shortTitle: 'Payment Schedule',
    href: '/calculators/contractor-payment-schedule/',
    categoryId: 'project-financial',
    description: 'Structure deposits, progress milestones, retainage, and final balance reconciled to the total contract value.',
    breadcrumbLabel: 'Deposit & Payment Schedule',
    keywords: ['draw schedule', 'deposit', 'milestones', 'progress payments'],
    iconName: 'calendar',
  },

  // Electrical, Energy & Backup Power (5)
  {
    number: 27,
    id: 'electrical-panel-load',
    title: 'Electrical Panel Capacity & EV/Heat Pump Load Check',
    shortTitle: 'Panel Load Check',
    href: '/calculators/electrical-panel-load/',
    categoryId: 'electrical-energy',
    description: 'Preliminary dwelling service demand check under NEC 220.82/220.83 optional methods when adding EV chargers or heat pumps.',
    breadcrumbLabel: 'Electrical Panel Load Check',
    keywords: ['nec 220.82', 'nec 220.83', 'service amps', 'ev charger', 'heat pump'],
    iconName: 'zap',
    isSafetySensitive: true,
  },
  {
    number: 28,
    id: 'backup-battery-runtime',
    title: 'Outage & Medical Equipment Battery Runtime',
    shortTitle: 'Battery Runtime',
    href: '/calculators/backup-battery-runtime/',
    categoryId: 'electrical-energy',
    description: 'Estimate backup battery runtime, inverter load, and startup surge headroom for outage essentials and medical devices.',
    breadcrumbLabel: 'Backup Battery Runtime',
    keywords: ['cpap', 'power station', 'watt-hours', 'inverter', 'outage', 'medical'],
    iconName: 'battery',
    isSafetySensitive: true,
  },
  {
    number: 29,
    id: 'heat-pump-induction-payback',
    title: 'Gas-to-Heat-Pump & Induction Payback',
    shortTitle: 'Heat Pump Payback',
    href: '/calculators/heat-pump-induction-payback/',
    categoryId: 'electrical-energy',
    description: 'Compare annual energy costs and simple payback when switching gas heating, water heating, or cooking to electric.',
    breadcrumbLabel: 'Heat Pump & Induction Payback',
    keywords: ['electrification', 'therms', 'kwh', 'cop', 'hspf2', 'induction'],
    iconName: 'flame',
    isSafetySensitive: true,
  },
  {
    number: 30,
    id: 'generator-surge-sizing',
    title: 'Generator Inrush Surge & Soft-Start',
    shortTitle: 'Generator Surge Sizing',
    href: '/calculators/generator-surge-sizing/',
    categoryId: 'electrical-energy',
    description: 'Compare running watts, VA, and motor starting surge against generator continuous and peak capacities.',
    breadcrumbLabel: 'Generator Surge Sizing',
    keywords: ['lra', 'inrush', 'soft start', 'watts vs va', 'generator sizing'],
    iconName: 'activity',
    isSafetySensitive: true,
  },
  {
    number: 31,
    id: 'off-grid-wire-battery',
    title: '12V/24V/48V Off-Grid & RV Wire/Battery',
    shortTitle: 'Off-Grid Wire & Battery',
    href: '/calculators/off-grid-wire-battery/',
    categoryId: 'electrical-energy',
    description: 'Plan DC battery bank capacity and estimate conductor voltage drop and power loss using NEC Table 8 resistances.',
    breadcrumbLabel: 'Off-Grid Wire & Battery',
    keywords: ['dc voltage drop', 'awg', 'solar battery', 'rv', '12v', '24v', '48v'],
    iconName: 'cable',
    isSafetySensitive: true,
  },
  ...EXPANDED_CALCULATORS,
];

export const TOTAL_CALCULATORS = CALCULATORS.length;

export function getCalculatorById(id: string): CalculatorMeta | undefined {
  return CALCULATORS.find(c => c.id === id);
}

export function getCalculatorsByCategory(categoryId: CalculatorCategoryId): CalculatorMeta[] {
  return CALCULATORS.filter(c => c.categoryId === categoryId);
}
