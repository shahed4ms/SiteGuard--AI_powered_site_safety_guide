export type InspectionInputMode = 'image' | 'video' | 'use-case';

export type HazardSeverity = 'Critical' | 'High' | 'Moderate';

export type ResolutionStatus = 'Open' | 'In Progress' | 'Resolved';

export type StandardFramework = string;

export interface BoundingBox {
  ymin: number;
  xmin: number;
  ymax: number;
  xmax: number;
}

export interface HazardItem {
  id: string;
  title: string;
  severity: HazardSeverity;
  category: string;
  description: string;
  regulationRef: string;
  regulationDetail?: string;
  correctiveAction: string;
  responsibleRole: string;
  boundingBox?: BoundingBox;
  timestampSeconds?: number;
  timestampLabel?: string;
  status: ResolutionStatus;
}

export type InspectorRole =
  | 'Safety Engineer'
  | 'HSE Manager'
  | 'Site Supervisor'
  | 'Project Engineer'
  | 'Healthcare Safety Officer'
  | 'Auditor / Inspector'
  | 'Others';

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  photoURL: string;
  role: InspectorRole;
  customRole?: string;
  country: string;
  organization?: string;
}

export interface InspectionReport {
  id: string;
  createdAt: string;
  mode: InspectionInputMode;
  country?: string;
  inspectorRole?: string;
  siteZone: string;
  standardFramework: StandardFramework;
  sourceLabel: string;
  mediaPreviewUrl?: string;
  useCaseText?: string;
  engineerNotes?: string;
  overallRisk: 'Critical' | 'High' | 'Moderate' | 'Low';
  stopWorkRequired: boolean;
  stopWorkReason?: string;
  executiveSummary: string;
  compliantObservations: string[];
  requiredPpe: string[];
  hazards: HazardItem[];
}

export interface FollowUpMessage {
  id: string;
  role: 'engineer' | 'advisor';
  content: string;
  createdAt: string;
}

export interface StandardChapter {
  code: string;
  title: string;
  effectiveNote: string;
  summary: string;
  keyRequirements: string[];
  stopWorkTriggers: string[];
}

export interface OfficialRegulationEntry {
  code: string;
  authority:
    | 'OSHA 29 CFR 1926'
    | 'ANSI / ISEA / ASSP'
    | 'NFPA / ISO'
    | 'ILO / CDM / WHO / IAEA';
  title: string;
  scope: string;
  mandatoryControls: string[];
  criticalThresholds: string;
}

export interface WorkplaceHazardCategory {
  id: string;
  name: string;
  description: string;
  commonSiteExamples: string[];
  primaryControls: string[];
}

export interface ScenarioPreset {
  id: string;
  title: string;
  siteZone: string;
  category: string;
  description: string;
}

export interface EngineerDutyItem {
  id: string;
  sector: 'Construction' | 'Healthcare' | 'Dual-Control';
  framework: 'Tamil Nadu, India' | 'International';
  workArea: string;
  whatToVerify: string;
  reference: string;
}

export interface BiomedicalWasteColourRule {
  colour: 'Yellow' | 'Red' | 'White (Translucent)' | 'Blue';
  wasteType: string;
  containerSpec: string;
  accentDotClass: string;
}

