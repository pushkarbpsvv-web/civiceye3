import type {
  AIAnalysisResult,
  HazardCategory,
  HazardReport,
  IndianCity,
  ReportDraft,
  SeverityLevel,
} from '../types/hazard';

export interface CategoryInfo {
  id: HazardCategory;
  label: string;
  shortLabel: string;
  description: string;
  sampleImage: string;
  defaultDepartmentSuffix: string;
}

export const HAZARD_CATEGORIES: CategoryInfo[] = [
  {
    id: 'pothole',
    label: 'Pothole',
    shortLabel: 'Pothole',
    description: 'Deep craters or waterlogged cavities on carriageways endangering two-wheelers.',
    sampleImage: '/src/assets/images/hazard_pothole_road_1795870356773.jpg',
    defaultDepartmentSuffix: 'Road Maintenance & Infrastructure Division',
  },
  {
    id: 'open-manhole',
    label: 'Open Manhole',
    shortLabel: 'Manhole',
    description: 'Missing or broken drain covers on footpaths and main streets.',
    sampleImage: '/src/assets/images/hazard_open_manhole_1795870357529.jpg',
    defaultDepartmentSuffix: 'Storm Water Drains & Sewerage Wing',
  },
  {
    id: 'exposed-wires',
    label: 'Exposed Electrical Wires',
    shortLabel: 'Exposed Wires',
    description: 'Open junction boxes or low-hanging live cables posing electrocution risk.',
    sampleImage: '/src/assets/images/hazard_exposed_wires_1795870358191.jpg',
    defaultDepartmentSuffix: 'Electrical Safety & Distribution Wing',
  },
  {
    id: 'broken-streetlight',
    label: 'Broken Streetlight',
    shortLabel: 'Streetlight',
    description: 'Tilted poles, shattered fixtures, or dark stretches affecting night safety.',
    sampleImage: '/src/assets/images/hazard_broken_streetlight_1795870358480.jpg',
    defaultDepartmentSuffix: 'Public Street Lighting Cell',
  },
  {
    id: 'damaged-road',
    label: 'Damaged Road',
    shortLabel: 'Damaged Road',
    description: 'Caved-in road shoulders, broken concrete edges, and loose debris.',
    sampleImage: '/src/assets/images/hazard_damaged_road_1795870358881.jpg',
    defaultDepartmentSuffix: 'Arterial Road Works Department',
  },
];

export const INDIAN_CITIES: IndianCity[] = [
  'Bengaluru',
  'Mumbai',
  'Delhi NCR',
  'Hyderabad',
  'Pune',
  'Chennai',
];

export interface CityInfo {
  civicBody: string;
  powerUtility: string;
  defaultWard: string;
  sampleCoords: string;
  lat: number;
  lng: number;
  zoom: number;
}

export const CITY_MUNICIPAL_CORPS: Record<IndianCity, CityInfo> = {
  Bengaluru: {
    civicBody: 'Bruhat Bengaluru Mahanagara Palike (BBMP)',
    powerUtility: 'BESCOM (Bangalore Electricity Supply Company)',
    defaultWard: 'Ward 112 · Domlur',
    sampleCoords: '12.9718° N, 77.6412° E',
    lat: 12.9716,
    lng: 77.5946,
    zoom: 12,
  },
  Mumbai: {
    civicBody: 'Brihanmumbai Municipal Corporation (BMC)',
    powerUtility: 'BEST / Adani Electricity Mumbai',
    defaultWard: 'H/West Ward · Bandra West',
    sampleCoords: '19.0596° N, 72.8295° E',
    lat: 19.076,
    lng: 72.8777,
    zoom: 12,
  },
  'Delhi NCR': {
    civicBody: 'Municipal Corporation of Delhi (MCD)',
    powerUtility: 'BSES Rajdhani / Tata Power DDL',
    defaultWard: 'Ward 144 · Lajpat Nagar',
    sampleCoords: '28.5677° N, 77.2433° E',
    lat: 28.6139,
    lng: 77.209,
    zoom: 12,
  },
  Hyderabad: {
    civicBody: 'Greater Hyderabad Municipal Corporation (GHMC)',
    powerUtility: 'TSSPDCL Electrical Circle',
    defaultWard: 'Circle 18 · Jubilee Hills',
    sampleCoords: '17.4326° N, 78.4071° E',
    lat: 17.385,
    lng: 78.4867,
    zoom: 12,
  },
  Pune: {
    civicBody: 'Pune Municipal Corporation (PMC)',
    powerUtility: 'MSEDCL Pune Urban Division',
    defaultWard: 'Ward 15 · Kothrud',
    sampleCoords: '18.5074° N, 73.8077° E',
    lat: 18.5204,
    lng: 73.8567,
    zoom: 12,
  },
  Chennai: {
    civicBody: 'Greater Chennai Corporation (GCC)',
    powerUtility: 'TANGEDCO Chennai Metro',
    defaultWard: 'Zone 13 · Adyar',
    sampleCoords: '13.0012° N, 80.2565° E',
    lat: 13.0827,
    lng: 80.2707,
    zoom: 12,
  },
};

export interface SeverityStyle {
  label: string;
  markerColorHex: string;
  markerBorderHex: string;
  markerGroupLabel: string;
  guidance: string;
  badgeClass: string;
  textClass: string;
}

/**
 * Red markers represent high-severity hazards (Critical / High),
 * while Yellow markers represent lower-severity hazards (Medium / Low).
 */
export const SEVERITY_STYLES: Record<SeverityLevel, SeverityStyle> = {
  critical: {
    label: 'Critical',
    markerColorHex: '#DC2626',
    markerBorderHex: '#991B1B',
    markerGroupLabel: 'High-Severity (Red)',
    guidance: 'Immediate life-safety hazard. Requires emergency barricading within 4 hours.',
    badgeClass: 'bg-red-50 text-red-800 border-red-200',
    textClass: 'text-red-700',
  },
  high: {
    label: 'High',
    markerColorHex: '#DC2626',
    markerBorderHex: '#991B1B',
    markerGroupLabel: 'High-Severity (Red)',
    guidance: 'Severe accident risk for commuters and pedestrians. Repair within 24–48 hours.',
    badgeClass: 'bg-red-50 text-red-800 border-red-200',
    textClass: 'text-red-700',
  },
  medium: {
    label: 'Medium',
    markerColorHex: '#EAB308',
    markerBorderHex: '#A16207',
    markerGroupLabel: 'Lower-Severity (Yellow)',
    guidance: 'Moderate road or lighting issue causing commute disruption. Schedule repair within 5 days.',
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
    textClass: 'text-amber-700',
  },
  low: {
    label: 'Low',
    markerColorHex: '#EAB308',
    markerBorderHex: '#A16207',
    markerGroupLabel: 'Lower-Severity (Yellow)',
    guidance: 'Minor pavement wear or localized fixture fault. Include in routine ward maintenance.',
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
    textClass: 'text-amber-700',
  },
};

export function getCategoryLabel(category: HazardCategory): string {
  return HAZARD_CATEGORIES.find((c) => c.id === category)?.label ?? 'Civic Hazard';
}

export function getRecommendedDepartment(city: IndianCity, category: HazardCategory): string {
  const corps = CITY_MUNICIPAL_CORPS[city];
  if (category === 'exposed-wires') {
    return `${corps.powerUtility} — Emergency Line Safety`;
  }
  const cat = HAZARD_CATEGORIES.find((c) => c.id === category);
  return `${corps.civicBody} — ${cat?.defaultDepartmentSuffix ?? 'Ward Engineering Cell'}`;
}

export const SAMPLE_HAZARDS: HazardReport[] = [
  {
    id: 'CE-BLR-1042',
    category: 'open-manhole',
    title: 'Uncovered Storm Drain Manhole on Footpath',
    severity: 'critical',
    status: 'Under Inspection',
    city: 'Bengaluru',
    ward: 'Ward 112 · Domlur',
    streetAddress: '100 Feet Road near Indiranagar Metro Pillar 48',
    coordinatesLabel: '12.9718° N, 77.6412° E',
    lat: 12.9718,
    lng: 77.6412,
    imageUrl: '/src/assets/images/hazard_open_manhole_1795870357529.jpg',
    reportedAt: '28 Nov 2026 · 08:15 AM',
    reporterName: 'Ananya Rao',
    citizenNotes: 'Cover slab has collapsed completely into the pit right beside the pedestrian curb.',
    analysis: {
      detectedCategory: 'open-manhole',
      severity: 'critical',
      confidencePercent: 96,
      summary:
        'Uncovered circular concrete manhole (~85 cm diameter) with fractured rim sitting flush with active pedestrian walkway.',
      physicalObservations: [
        'Missing cast-iron/RCC cover slab with exposed vertical drop',
        'Broken concrete collar along the road-facing edge',
        'Zero warning cones or reflective barricades visible',
      ],
      publicSafetyRisks: [
        'Severe fall hazard for pedestrians, elderly citizens, and schoolchildren',
        'High risk of submersion during waterlogging when opening becomes invisible',
        'Two-wheeler wheel-drop risk near curb lane',
      ],
      recommendedDepartment: 'Bruhat Bengaluru Mahanagara Palike (BBMP) — Storm Water Drains & Sewerage Wing',
      recommendedActionWindow: 'Immediate barricading within 4 hours; slab replacement within 24 hours',
    },
  },
  {
    id: 'CE-MUM-2089',
    category: 'exposed-wires',
    title: 'Open Junction Box with Low-Hanging Live Cables',
    severity: 'high',
    status: 'Reported',
    city: 'Mumbai',
    ward: 'H/West Ward · Bandra West',
    streetAddress: 'Hill Road opposite Mehboob Studio Lane',
    coordinatesLabel: '19.0544° N, 72.8261° E',
    lat: 19.0544,
    lng: 72.8261,
    imageUrl: '/src/assets/images/hazard_exposed_wires_1795870358191.jpg',
    reportedAt: '28 Nov 2026 · 09:40 AM',
    reporterName: 'Rohan Deshmukh',
    citizenNotes: 'Rusted feeder box door is forced open and tangled cables hang at shoulder height.',
    analysis: {
      detectedCategory: 'exposed-wires',
      severity: 'high',
      confidencePercent: 94,
      summary:
        'Corroded pole-mounted electrical distribution box with unlatched door and loose bundled cables hanging below 1.6m.',
      physicalObservations: [
        'Open rusted steel enclosure exposing internal terminal connectors',
        'Multiple uninsulated/frayed cable loops hanging into pedestrian path',
        'Heavy pedestrian and two-wheeler movement within 1 meter',
      ],
      publicSafetyRisks: [
        'Direct electrocution hazard for pedestrians and street vendors',
        'Short-circuit and spark risk during coastal humidity or rain',
        'Snagging risk for passing vehicles and auto-rickshaws',
      ],
      recommendedDepartment: 'BEST / Adani Electricity Mumbai — Emergency Line Safety',
      recommendedActionWindow: 'Power isolation & box sealing within 3 hours',
    },
  },
  {
    id: 'CE-DEL-3114',
    category: 'pothole',
    title: 'Waterlogged Carriageway Pothole Near Crossing',
    severity: 'medium',
    status: 'Repair Scheduled',
    city: 'Delhi NCR',
    ward: 'Ward 144 · Lajpat Nagar',
    streetAddress: 'Ring Road Service Lane near Moolchand Crossing',
    coordinatesLabel: '28.5642° N, 77.2348° E',
    lat: 28.5642,
    lng: 77.2348,
    imageUrl: '/src/assets/images/hazard_pothole_road_1795870356773.jpg',
    reportedAt: '27 Nov 2026 · 05:20 PM',
    reporterName: 'Vikramjit Singh',
    citizenNotes: 'Rainwater hides the depth of this pothole on the slow service lane.',
    analysis: {
      detectedCategory: 'pothole',
      severity: 'medium',
      confidencePercent: 93,
      summary:
        'Water-filled asphalt pothole (~90 cm width, estimated 12–16 cm depth) on the left service lane.',
      physicalObservations: [
        'Standing rainwater obscuring pothole depth and aggregate edges',
        'Surrounding asphalt showing radial surface cracking',
        'Moderate auto-rickshaw and two-wheeler braking zone',
      ],
      publicSafetyRisks: [
        'Sudden handlebar jolt and splash hazard for two-wheelers',
        'Suspension wear for autos and compact vehicles',
        'Localized traffic slowing as drivers steer around cavity',
      ],
      recommendedDepartment: 'Municipal Corporation of Delhi (MCD) — Road Maintenance & Infrastructure Division',
      recommendedActionWindow: 'Cold-mix patching within 3–5 days',
    },
  },
  {
    id: 'CE-HYD-4071',
    category: 'broken-streetlight',
    title: 'Tilted Pole & Shattered Streetlight Fixture',
    severity: 'low',
    status: 'Under Inspection',
    city: 'Hyderabad',
    ward: 'Circle 18 · Jubilee Hills',
    streetAddress: 'Road No. 36 near Peddamma Temple Junction',
    coordinatesLabel: '17.4301° N, 78.4098° E',
    lat: 17.4301,
    lng: 78.4098,
    imageUrl: '/src/assets/images/hazard_broken_streetlight_1795870358480.jpg',
    reportedAt: '27 Nov 2026 · 06:45 PM',
    reporterName: 'Meera Reddy',
    citizenNotes: 'Lamp head is damaged and street corner stays dim after 6:30 PM.',
    analysis: {
      detectedCategory: 'broken-streetlight',
      severity: 'low',
      confidencePercent: 91,
      summary:
        'Tilted municipal streetlight pole with damaged luminaire casing along sidewalk edge.',
      physicalObservations: [
        'Base anchor bolts slightly bent, causing minor pole lean',
        'Broken lamp housing suspended by supply bracket',
        'Short stretch experiences reduced illumination at night',
      ],
      publicSafetyRisks: [
        'Reduced nighttime visibility near footpath entrance',
        'Minor overhead debris risk from cracked luminaire cover',
      ],
      recommendedDepartment: 'Greater Hyderabad Municipal Corporation (GHMC) — Public Street Lighting Cell',
      recommendedActionWindow: 'Fixture replacement during routine weekly ward round',
    },
  },
  {
    id: 'CE-PUN-5028',
    category: 'damaged-road',
    title: 'Collapsed Asphalt Shoulder & Loose Concrete Debris',
    severity: 'high',
    status: 'Reported',
    city: 'Pune',
    ward: 'Ward 15 · Kothrud',
    streetAddress: 'Paud Road near Vanaz Corner Bus Stop',
    coordinatesLabel: '18.5089° N, 73.8031° E',
    lat: 18.5089,
    lng: 73.8031,
    imageUrl: '/src/assets/images/hazard_damaged_road_1795870358881.jpg',
    reportedAt: '26 Nov 2026 · 11:10 AM',
    reporterName: 'Siddharth Kulkarni',
    citizenNotes: 'Trench dug for utility work was never resurfaced; debris spills onto main road.',
    analysis: {
      detectedCategory: 'damaged-road',
      severity: 'high',
      confidencePercent: 92,
      summary:
        'Deeply eroded carriageway edge (~4m stretch) with exposed concrete slabs and loose gravel trench.',
      physicalObservations: [
        'Sheared asphalt edge creating a 20 cm vertical drop-off',
        'Uncompacted concrete rubble and gravel along curb lane',
        'Improvised warning tape only partially shielding outer corner',
      ],
      publicSafetyRisks: [
        'Two-wheeler skidding on loose gravel near bus stop',
        'Forced pedestrian walking on live carriageway due to blocked shoulder',
        'Progressive undermining of adjacent footpath slab',
      ],
      recommendedDepartment: 'Pune Municipal Corporation (PMC) — Arterial Road Works Department',
      recommendedActionWindow: 'Debris clearance & proper barricading within 24 hours; resurfacing within 72 hours',
    },
  },
  {
    id: 'CE-BLR-1055',
    category: 'exposed-wires',
    title: 'Exposed Feeder Pillar Wires Near Bus Shelter',
    severity: 'critical',
    status: 'Reported',
    city: 'Bengaluru',
    ward: 'Ward 151 · Koramangala',
    streetAddress: '80 Feet Road near Sony World Signal',
    coordinatesLabel: '12.9352° N, 77.6245° E',
    lat: 12.9352,
    lng: 77.6245,
    imageUrl: '/src/assets/images/hazard_exposed_wires_1795870358191.jpg',
    reportedAt: '28 Nov 2026 · 10:05 AM',
    reporterName: 'Karthik Nair',
    citizenNotes: 'Open junction panel right behind the bus waiting bench.',
    analysis: {
      detectedCategory: 'exposed-wires',
      severity: 'critical',
      confidencePercent: 95,
      summary:
        'Unsealed roadside power junction box with live cable bundles hanging beside commuter waiting area.',
      physicalObservations: [
        'Missing panel lock on steel feeder box',
        'Exposed copper splices visible along outer harness',
      ],
      publicSafetyRisks: [
        'Severe electrocution risk to waiting bus passengers',
        'Spark hazard during evening drizzle',
      ],
      recommendedDepartment: 'BESCOM (Bangalore Electricity Supply Company) — Emergency Line Safety',
      recommendedActionWindow: 'Immediate power isolation & enclosure sealing within 3 hours',
    },
  },
  {
    id: 'CE-BLR-1061',
    category: 'pothole',
    title: 'Cluster of Shallow Potholes at Crossroad',
    severity: 'medium',
    status: 'Reported',
    city: 'Bengaluru',
    ward: 'Ward 88 · Ulsoor',
    streetAddress: 'Cambridge Road near Murphy Town Market',
    coordinatesLabel: '12.9766° N, 77.6263° E',
    lat: 12.9766,
    lng: 77.6263,
    imageUrl: '/src/assets/images/hazard_pothole_road_1795870356773.jpg',
    reportedAt: '27 Nov 2026 · 02:30 PM',
    reporterName: 'Priya Menon',
    citizenNotes: 'Multiple small potholes slowing morning market traffic.',
    analysis: {
      detectedCategory: 'pothole',
      severity: 'medium',
      confidencePercent: 89,
      summary:
        'Cluster of moderate asphalt depressions (~8–10 cm deep) slowing two-wheeler turns at market intersection.',
      physicalObservations: [
        'Worn wearing-coat layer with loose gravel scatter',
        'Minor water pooling along curb edge',
      ],
      publicSafetyRisks: [
        'Minor braking slip hazard for bicycles and scooters',
        'Morning peak-hour congestion at turn',
      ],
      recommendedDepartment: 'Bruhat Bengaluru Mahanagara Palike (BBMP) — Road Maintenance & Infrastructure Division',
      recommendedActionWindow: 'Patch repair scheduled within 4–5 days',
    },
  },
];

/**
 * Simulates deterministic AI hazard analysis on the frontend when a user submits a photo.
 * Designed so beginner developers can easily swap this function with a real Gemini API call later.
 */
export function buildSimulatedAIAnalysis(draft: ReportDraft): AIAnalysisResult {
  const fileHint = `${draft.imageName} ${draft.citizenNotes}`.toLowerCase();

  let detectedCategory: HazardCategory;
  if (draft.selectedCategory !== 'auto') {
    detectedCategory = draft.selectedCategory;
  } else if (fileHint.includes('manhole') || fileHint.includes('drain') || fileHint.includes('cover')) {
    detectedCategory = 'open-manhole';
  } else if (fileHint.includes('wire') || fileHint.includes('electric') || fileHint.includes('cable') || fileHint.includes('shock')) {
    detectedCategory = 'exposed-wires';
  } else if (fileHint.includes('light') || fileHint.includes('lamp') || fileHint.includes('pole') || fileHint.includes('dark')) {
    detectedCategory = 'broken-streetlight';
  } else if (fileHint.includes('road') || fileHint.includes('crack') || fileHint.includes('debris') || fileHint.includes('shoulder')) {
    detectedCategory = 'damaged-road';
  } else {
    detectedCategory = 'pothole';
  }

  const department = getRecommendedDepartment(draft.city, detectedCategory);

  const templates: Record<HazardCategory, Omit<AIAnalysisResult, 'detectedCategory' | 'recommendedDepartment'>> = {
    'open-manhole': {
      severity: 'critical',
      confidencePercent: 95,
      summary:
        'Uncovered urban drainage manhole detected adjacent to pedestrian/traffic movement with no protective barrier.',
      physicalObservations: [
        'Missing or fractured cover exposing open vertical shaft',
        'Uneven concrete rim at surface grade',
        'No reflective warning signage or safety barricade detected',
      ],
      publicSafetyRisks: [
        'Immediate fall and injury risk to pedestrians, children, and senior citizens',
        'High danger during monsoon waterlogging when opening is hidden',
        'Severe wheel-trap risk for cyclists and two-wheelers',
      ],
      recommendedActionWindow: 'Emergency barricading within 4 hours; cover installation within 24 hours',
    },
    'exposed-wires': {
      severity: 'high',
      confidencePercent: 94,
      summary:
        'Exposed electrical cabling and unsealed distribution hardware detected within public reach height.',
      physicalObservations: [
        'Uninsulated or hanging conductors protruding from utility pole/box',
        'Damaged or open protective junction enclosure',
        'Proximity to active sidewalk and street-level commuter traffic',
      ],
      publicSafetyRisks: [
        'Life-threatening electrocution hazard upon accidental contact',
        'Heightened short-circuit and fire risk during damp or rainy weather',
        'Risk of snagging by tall vehicles or delivery carts',
      ],
      recommendedActionWindow: 'Urgent line isolation and insulation sealing within 3 hours',
    },
    pothole: {
      severity: 'medium',
      confidencePercent: 92,
      summary:
        'Surface cavity detected on asphalt carriageway impacting smooth two-wheeler and auto-rickshaw movement.',
      physicalObservations: [
        'Localized pavement failure exposing sub-base aggregate',
        'Water retention or loose gravel surrounding rim',
        'Located inside primary left-side commuter lane',
      ],
      publicSafetyRisks: [
        'Risk of two-wheeler jolts or sudden steering swerves',
        'Localized braking bottlenecks during peak traffic',
        'Undercarriage and tire wear to public and private vehicles',
      ],
      recommendedActionWindow: 'Cold-mix patching and edge sealing within 3–5 days',
    },
    'damaged-road': {
      severity: 'high',
      confidencePercent: 90,
      summary:
        'Extensive carriageway shoulder collapse and fragmented road surface obstructing safe lane passage.',
      physicalObservations: [
        'Sunken or sheared asphalt layer with steep vertical edge',
        'Scattered concrete rubble and uncompacted gravel debris',
        'Insufficient traffic channelization around damaged stretch',
      ],
      publicSafetyRisks: [
        'Severe traction loss for motorcycles and bicycles on loose debris',
        'Pedestrians forced onto live vehicle lanes to bypass rubble',
        'Rapid edge erosion during rain or heavy bus movement',
      ],
      recommendedActionWindow: 'Debris removal within 24 hours; structural resurfacing within 72 hours',
    },
    'broken-streetlight': {
      severity: 'low',
      confidencePercent: 89,
      summary:
        'Compromised municipal streetlight fixture / leaning pole creating dark spots and overhead mechanical risk.',
      physicalObservations: [
        'Tilted pole alignment or shattered luminaire glass/housing',
        'Non-functional illumination along pedestrian stretch',
        'Exposed fixture bracket subject to wind vibration',
      ],
      publicSafetyRisks: [
        'Reduced nighttime visibility at pedestrian crossings and bus stops',
        'Minor overhead debris risk from damaged lamp head',
      ],
      recommendedActionWindow: 'Secure dangling components and restore lighting during ward maintenance cycle',
    },
  };

  return {
    detectedCategory,
    recommendedDepartment: department,
    ...templates[detectedCategory],
  };
}

/**
 * Formats a formal municipal complaint letter tailored to Indian civic authorities.
 */
export function generateComplaintLetterText(
  report: HazardReport,
  citizenName: string,
  citizenPhone: string
): string {
  const corps = CITY_MUNICIPAL_CORPS[report.city];
  const categoryName = getCategoryLabel(report.category);
  const severityLabel = SEVERITY_STYLES[report.severity].label.toUpperCase();
  const senderName = citizenName.trim() || report.reporterName || 'Concerned Citizen';
  const contactLine = citizenPhone.trim() ? `\nContact Number: ${citizenPhone.trim()}` : '';

  return `Date: ${report.reportedAt.split('·')[0].trim()}
Reference ID: ${report.id}

To,
The Assistant Executive Engineer / Ward Officer,
${report.analysis.recommendedDepartment},
${corps.civicBody}, ${report.city}.

Subject: Urgent Civic Hazard Report (${severityLabel} Severity) — ${categoryName} at ${report.streetAddress}, ${report.ward}

Respected Sir / Madam,

I am writing to bring to your immediate notice a ${severityLabel}-severity civic hazard (${categoryName}) located at ${report.streetAddress} under ${report.ward}, ${report.city} (Coordinates: ${report.coordinatesLabel}).

1. Hazard Observation & Assessment:
${report.analysis.summary}
${report.citizenNotes ? `Citizen Note: ${report.citizenNotes}\n` : ''}
Key Site Findings:
${report.analysis.physicalObservations.map((item) => `- ${item}`).join('\n')}

2. Public Safety Impact:
${report.analysis.publicSafetyRisks.map((risk) => `- ${risk}`).join('\n')}

3. Requested Action:
Given the ${severityLabel} risk classification, I kindly request your office to deploy an inspection team and initiate remedial action (${report.analysis.recommendedActionWindow}) to prevent accidents and ensure public safety for commuters and pedestrians.

Photographic evidence and location pin have been logged on the CivicEye Public Hazard Map under Reference ID ${report.id}.

Thanking you,

Yours faithfully,
${senderName}${contactLine}
Resident / Commuter, ${report.city}`;
}
