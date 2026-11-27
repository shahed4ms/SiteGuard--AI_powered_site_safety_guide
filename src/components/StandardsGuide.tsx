import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Building2,
  ClipboardCheck,
  HardHat,
  Hospital,
  Search,
  ShieldAlert,
  X,
} from 'lucide-react';
import { BIOMEDICAL_WASTE_RULES } from '../data/standards';

type GuideTab = 'duties' | 'field-rules' | 'workplace';

interface PracticalDutyItem {
  id: string;
  sector: 'Construction' | 'Healthcare';
  workArea: string;
  whatToVerify: string;
}

interface PracticalFieldRule {
  id: string;
  title: string;
  keyLimit: string;
  summary: string;
  requirements: string[];
  stopWorkTriggers: string[];
}

interface PracticalHazardCategory {
  id: string;
  name: string;
  description: string;
  commonSiteExamples: string[];
  primaryControls: string[];
}

const QUICK_TOPICS = [
  'Fall Protection',
  'Scaffold',
  'Trench',
  'Crane',
  'Electrical',
  'Hospital',
  'Biomedical Waste',
  'Oxygen',
  'Radiation',
  'Fire',
];

const CORE_DUTY_RULE =
  'A safety engineer’s main job is to verify that hazards are controlled before work starts, inspect those controls during work, and track corrective actions to closure. If you find an immediate danger, pause the work, secure the area, escalate through the site or hospital emergency procedure, and verify controls before resuming.';

const CONSTRUCTION_READINESS_CHECKS = [
  'Appoint dedicated qualified safety officers for building or construction sites employing 250 or more workers.',
  'Confirm applicable local jurisdiction permits, legal registers, and authority reporting deadlines before work starts.',
  'Review risk assessments and work method statements, verify contractor induction, and confirm workers understand the task in a language they follow.',
  'Maintain a single register of risk assessments, permits, inspections, training, incidents, and corrective actions tracked to closure.',
];

const HEALTHCARE_READINESS_CHECKS = [
  'Verify active facility registration, building fire safety approvals, and authorized biomedical waste disposal arrangements.',
  'Confirm valid radiation safety consent and designated safety oversight before operating X-ray, CT, or radiation equipment.',
  'Maintain updated fire evacuation, life-safety, and infection prevention protocols with clinical and engineering teams.',
  'Keep clear post-exposure procedures so staff know how to report a needlestick or splash and receive prompt assessment.',
];

const HOSPITAL_DUAL_CONTROL_RULE =
  'When construction takes place inside an operating hospital, apply both construction and healthcare controls. Coordinate dust barriers and ventilation precautions with infection control, keep patient and emergency routes clear, and agree on any fire-system, power, or medical-gas interruption with hospital engineering and clinical teams before work begins.';

const PRACTICAL_DUTIES: PracticalDutyItem[] = [
  {
    id: 'const-before',
    sector: 'Construction',
    workArea: 'Before work starts',
    whatToVerify:
      'Review the risk assessment and safe work method. Confirm contractors completed induction, workers understand the task in a language they can follow, and permits are issued for high-risk work.',
  },
  {
    id: 'const-height',
    sector: 'Construction',
    workArea: 'Work at height',
    whatToVerify:
      'Check scaffold inspection records, safe access, guardrails, toe boards, and secured floor-opening covers. Where personal fall protection is needed, verify suitable anchor points and a rescue plan before work begins.',
  },
  {
    id: 'const-excavation',
    sector: 'Construction',
    workArea: 'Excavation and demolition',
    whatToVerify:
      'Locate underground services, barricade the area, and verify safe access and collapse protection. Recheck excavations after rain or changes in ground conditions. Confirm the approved demolition sequence and temporary supports before work begins.',
  },
  {
    id: 'const-cranes',
    sector: 'Construction',
    workArea: 'Lifting and mobile equipment',
    whatToVerify:
      'Verify crane and lifting gear inspection records, operator and rigger competence, and the lifting plan. Keep people outside the lifting zone, clear of suspended loads, and physically separate pedestrian routes from vehicles.',
  },
  {
    id: 'const-electrical',
    sector: 'Construction',
    workArea: 'Electrical, hot work and confined spaces',
    whatToVerify:
      'Check temporary power protection, earthing, and lockout isolation before maintenance. For hot work, verify ignition controls and a fire watch. For confined spaces, verify the entry permit, atmospheric gas testing, attendant, and rescue plan before entry.',
  },
  {
    id: 'const-welfare',
    sector: 'Construction',
    workArea: 'Worker health and welfare',
    whatToVerify:
      'Control silica dust, noise, heat, and chemical exposure at the source before relying on PPE. Check task-specific protective equipment, safe drinking water, toilets, first aid, and clear emergency access.',
  },
  {
    id: 'const-incidents',
    sector: 'Construction',
    workArea: 'Incidents and records',
    whatToVerify:
      'Record inspections, permits, training, and corrective actions. Investigate incidents and near misses, and ensure reportable events are notified within applicable deadlines.',
  },
  {
    id: 'hosp-fire',
    sector: 'Healthcare',
    workArea: 'Fire safety and patient evacuation',
    whatToVerify:
      'Keep exits, corridors, and fire vehicle access clear. Check fire doors, alarms, emergency lighting, and firefighting systems. Run drills with clinical teams covering how to move ICU, neonatal, and life-support patients.',
  },
  {
    id: 'hosp-oxygen',
    sector: 'Healthcare',
    workArea: 'Medical oxygen and critical utilities',
    whatToVerify:
      'Check cylinder storage and securing, ignition control, medical gas alarms, and system maintenance. Coordinate any shutdown affecting patient care with clinical and engineering teams, and verify backup power testing for critical areas.',
  },
  {
    id: 'hosp-infection',
    sector: 'Healthcare',
    workArea: 'Infection prevention and staff exposure',
    whatToVerify:
      'Coordinate with the infection control team on hand hygiene, task-specific PPE, sharps disposal, isolation precautions, and cleaning. Verify staff know how to report a needlestick or splash for prompt clinical assessment.',
  },
  {
    id: 'hosp-waste',
    sector: 'Healthcare',
    workArea: 'Biomedical and healthcare waste',
    whatToVerify:
      'Verify segregation right at the point of generation using colour-coded bins and puncture-resistant sharps containers. Check locked storage, transfer records, and handover to an authorized treatment facility.',
  },
  {
    id: 'hosp-radiation',
    sector: 'Healthcare',
    workArea: 'Radiation safety',
    whatToVerify:
      'Verify current regulatory consent and coordinate with designated radiation safety personnel on shielding integrity, warning signs, controlled access, and staff dose monitoring.',
  },
  {
    id: 'hosp-other',
    sector: 'Healthcare',
    workArea: 'Other health worker hazards',
    whatToVerify:
      'Assess manual patient handling, hazardous chemicals, wet-floor slips, and workplace violence risks. Check that all staff know how to report hazards and obtain immediate help.',
  },
];

const FIELD_SAFETY_RULES: PracticalFieldRule[] = [
  {
    id: 'fall-protection',
    title: 'Fall Protection',
    keyLimit: '6 ft (1.8 m) trigger height · 5,000 lbf anchorage',
    summary:
      'Requires guardrails, covers, safety nets, or personal fall arrest systems whenever workers are exposed to fall hazards of 6 ft or more, or above dangerous equipment.',
    requirements: [
      'Full-body harness with shock-absorbing lanyard or self-retracting lifeline anchored at 5,000 lbf (22.2 kN) per attached worker; body belts are prohibited.',
      '100% continuous tie-off during vertical or horizontal movement and calculate total fall clearance before tie-off.',
      'Standard guardrail height 42 in (+/- 3 in) with mid-rail at 21 in and 3.5 in minimum toe-board; cover and mark floor holes to support 2x maximum intended load.',
      'Keep a documented fall protection and prompt rescue plan in place before work at height begins.',
    ],
    stopWorkTriggers: [
      'Worker at 6 ft or higher elevation without a secured harness or compliant guardrail.',
      'Unsecured floor openings, skylight holes, or missing edge protection.',
    ],
  },
  {
    id: 'scaffolding-lifts',
    title: 'Work Platforms, Scaffolds & Aerial Lifts',
    keyLimit: '<= 1 in plank gap · 4:1 height-to-base tie rule',
    summary:
      'Governs erection, tagging, daily pre-shift checks, and safe use of supported scaffolds and mobile elevating work platforms.',
    requirements: [
      'Full planking across working levels (plank gaps <= 1 in, structure gap <= 14 in) capable of supporting 4x maximum intended load.',
      'Base plates and mudsills on firm level footing; update Green/Yellow/Red inspection tags before each shift.',
      'Guardrails and toe-boards on all open sides; use safe ladder or stair tower access (never climb cross-braces).',
      'Wear a full-body harness tied to the manufacturer anchor inside all boom lifts and keep guardrails closed.',
    ],
    stopWorkTriggers: [
      'Missing guardrails, missing mid-rails, incomplete deck planking, or Red/missing scaffold tag.',
      'Scaffold missing base plates, damaged frames, or operating boom lifts above wind limits (28 mph).',
    ],
  },
  {
    id: 'concrete-rebar',
    title: 'Concrete, Masonry & Reinforcing Steel',
    keyLimit: '100% rebar impalement caps · Masonry zone = wall + 4 ft',
    summary:
      'Controls exposed protruding rebar, vertical column stability, formwork shoring, and concrete pours.',
    requirements: [
      'Guard all protruding rebar onto or into which workers could fall using steel-reinforced impalement caps or wooden troughs.',
      'Guy or brace vertical rebar walls and cages taller than 6 ft to prevent overturning.',
      'Establish a limited access zone equal to wall height + 4 ft around masonry walls taller than 8 ft.',
      'Have a qualified person inspect formwork shoring and reshoring before and during pours.',
    ],
    stopWorkTriggers: [
      'Uncapped vertical or horizontal rebar within fall-zone or walkway reach.',
      'Unbraced tall rebar columns or uninspected formwork under pour loads.',
    ],
  },
  {
    id: 'ppe',
    title: 'Personal Protective Equipment (PPE)',
    keyLimit: 'Class 2/3 high-vis near plant · Impact eye & foot wear',
    summary:
      'Baseline and task-specific protective equipment required after eliminating or engineering out hazards at the source.',
    requirements: [
      'Approved Type I/II safety helmets (with chin straps where overhead or wind drop hazards exist); replace after any impact.',
      'Class 2 or Class 3 retroreflective high-visibility vests wherever vehicles, cranes, or plant operate.',
      'Impact-rated safety glasses or face shields for grinding, chipping, and rebar cutting; safety-toe boots and cut/chemical gloves.',
    ],
    stopWorkTriggers: [
      'Entering active overhead lift, crane, or rebar zones without a hard hat or high-visibility vest.',
      'Using damaged, expired, or frayed fall arrest harnesses or lanyards.',
    ],
  },
  {
    id: 'electrical-loto',
    title: 'Electrical Safety & Lockout / Tagout',
    keyLimit: '100% GFCI on 120V circuits · 10–20 ft powerline buffer',
    summary:
      'Protects workers from shock, arc flash, wet circuits, overhead powerlines, and unexpected machinery startup.',
    requirements: [
      'Protect all 120V temporary circuits and portable cord tools with tested ground-fault circuit interrupters (GFCI) and proper earthing.',
      'Elevate flexible cords away from sharp edges, traffic, and standing water; remove taped or spliced cords from service.',
      'Maintain at least 10–20 ft clearance from energized overhead powerlines (more for high voltage).',
      'Apply personal locks, signed danger tags, and verify zero energy before servicing electrical or mechanical equipment.',
    ],
    stopWorkTriggers: [
      'Exposed live conductors, bypassed GFCIs, or cords submerged in water.',
      'Servicing energized machinery without personal locks, tags, and voltage verification.',
    ],
  },
  {
    id: 'cranes-vehicles',
    title: 'Cranes, Rigging & Mobile Equipment',
    keyLimit: 'Zero personnel under loads · Swing radius barricaded',
    summary:
      'Prevents struck-by, tip-over, and blind-spot incidents involving cranes, rigging gear, excavators, and site vehicles.',
    requirements: [
      'Verify firm ground with engineered outrigger pads/cribbing and barricade the crane swing radius.',
      'Inspect cranes and rigging daily; verify certified operators, qualified riggers/signalpersons, and lift plans.',
      'Use tag lines to steady suspended loads; keep all personnel outside the lift zone and clear of suspended loads.',
      'Use functional rollover structures, seatbelts, reverse alarms, high-vis ground spotters, and separate pedestrian walkways.',
    ],
    stopWorkTriggers: [
      'Workers walking or standing beneath suspended crane loads.',
      'Reversing heavy equipment in tight areas without a spotter or working backup alarm.',
    ],
  },
  {
    id: 'excavations-demolition',
    title: 'Excavations, Trenching & Demolition',
    keyLimit: '>= 5 ft depth shoring · >= 4 ft ladder within 25 ft · 2 ft setback',
    summary:
      'Protects crews against cave-ins, buried utility strikes, water seepage, and uncontrolled structural collapse.',
    requirements: [
      'Locate and mark underground utilities before digging; protect or support exposed pipes and cables.',
      'Provide sloping, benching, shoring, or trench boxes for trenches >= 5 ft deep (or shallower in unstable soil).',
      'Keep spoil piles, tools, and machinery at least 2 ft back from edges; place ladders within 25 ft travel for trenches >= 4 ft.',
      'Inspect daily and after rainstorms or vibration; verify approved demolition sequence and temporary supports before teardown.',
    ],
    stopWorkTriggers: [
      'Worker inside an unshored trench >= 5 ft deep or showing cracks, bulging, or water seepage.',
      'Heavy machinery operating beside unsupported trench walls or unverified demolition cuts.',
    ],
  },
  {
    id: 'ladders-access',
    title: 'Ladders, Stairs & Safe Access',
    keyLimit: '3 ft top extension · 4:1 ladder pitch · 3-point contact',
    summary:
      'Specifies safe access for elevation changes of 19 inches or more using ladders, stairways, and ramps.',
    requirements: [
      'Extend extension ladders at least 3 ft above the upper landing and secure them at the top.',
      'Set non-self-supporting ladders at a 4:1 vertical-to-horizontal slope and maintain 3-point contact while climbing.',
      'Provide handrails on stairways with 4 or more risers; never stand on the top two steps of a stepladder.',
    ],
    stopWorkTriggers: [
      'Damaged ladder rails/rungs, missing non-slip feet, or unsecured extension ladders.',
      'Standing on the top cap of a stepladder or carrying heavy tools while climbing.',
    ],
  },
  {
    id: 'health-silica-hotwork',
    title: 'Dust, Noise, Confined Space & Hot Work',
    keyLimit: '35 ft hot-work clearance · 30–60 min fire watch · 4-gas test',
    summary:
      'Controls respirable silica dust, high noise, heat stress, chemical hazards, hot work sparks, and confined spaces.',
    requirements: [
      'Control concrete silica dust at the source using wet suppression or HEPA vacuum shrouds plus fitted N95/P100 respirators.',
      'Enforce hearing protection above 85 dBA, provide shade/water/rest for heat stress, and label all chemical containers with Safety Data Sheets.',
      'Issue Hot Work Permits with 35 ft combustible clearance, charged ABC fire extinguishers, and 30–60 min post-work fire watch.',
      'Before entering vaults, tanks, or deep pits: complete 4-gas atmospheric testing (O2, LEL, H2S, CO), entry permit, standby attendant, and retrieval rescue gear.',
    ],
    stopWorkTriggers: [
      'Dry cutting concrete indoors without dust suppression or respiratory PPE.',
      'Entering a confined space without gas testing, permit, and standby attendant, or gas monitor alarm.',
    ],
  },
];

const HAZARD_CATEGORIES: PracticalHazardCategory[] = [
  {
    id: 'heights-falls',
    name: 'Working at Heights & Fall Hazards',
    description:
      'Elevated scaffolds, unprotected slab edges, floor openings, ladders, and steel erection zones.',
    commonSiteExamples: [
      'Missing full-body harness or unclipped lanyard on scaffold decks',
      'Incomplete guardrails or missing mid-rails and toe-boards',
      'Improper ladder pitch or climbing scaffold cross-bracing',
    ],
    primaryControls: [
      'Eliminate height work where prefabricated ground assembly is feasible',
      'Install engineered perimeter guardrails before deck access',
      'Enforce 100% tie-off personal fall arrest with verified anchorages',
    ],
  },
  {
    id: 'struck-by',
    name: 'Struck-By & Falling Object Hazards',
    description:
      'Dropped tools, crane loads, reversing plant equipment, and unbraced vertical materials.',
    commonSiteExamples: [
      'Lack of toe-boards or debris netting above lower-level workers',
      'Working beneath suspended crane picks or rebar bundles',
      'Missing spotters or high-visibility vests near mobile machinery',
    ],
    primaryControls: [
      'Establish exclusion zones and barricade overhead work areas',
      'Require tool lanyards and toe-boards on all multi-tier scaffolds',
      'Mandate high-visibility vests and dedicated spotter protocols',
    ],
  },
  {
    id: 'impalement-caught',
    name: 'Impalement & Caught-In / Between',
    description:
      'Exposed reinforcing steel, trench walls, rotating equipment, and formwork pinch points.',
    commonSiteExamples: [
      'Uncapped vertical rebar dowels adjacent to walkways or ladders',
      'Unshored trenches deeper than 5 ft with spoil piles at the rim',
      'Unprotected pinch points during crane rigging and precast placement',
    ],
    primaryControls: [
      'Install steel-reinforced impalement caps or timber troughs on all rebar',
      'Deploy trench boxes or sloping per soil conditions before entry',
      'Use tag lines and keep hands clear of pinch zones during rigging',
    ],
  },
  {
    id: 'electrical-energy',
    name: 'Electrical & Hazardous Energy',
    description:
      'Temporary site wiring, wet-area power tools, underground utilities, and overhead lines.',
    commonSiteExamples: [
      'Damaged extension cords running through standing water or rebar mats',
      'Missing GFCI protection on portable grinders and vibrators',
      'Lack of Lockout/Tagout (LOTO) during panel maintenance',
    ],
    primaryControls: [
      'Enforce elevated cord routing and daily GFCI testing logs',
      'Verify underground utility locates and permit-to-dig before excavating',
      'Apply individual locks and tags on all isolated energy sources',
    ],
  },
  {
    id: 'ergonomic-env',
    name: 'Physical, Ergonomic & Environmental',
    description:
      'Silica dust, high-decibel rebar cutting, heat stress, and repetitive manual handling.',
    commonSiteExamples: [
      'Dry cutting concrete without wet suppression or HEPA vacuum',
      'Manual lifting of heavy rebar bundles without team lift or mechanical aid',
      'Heat exhaustion on unshaded elevated decks during peak sun hours',
    ],
    primaryControls: [
      'Use wet-cut saws and respiratory protection per dust control plan',
      'Provide drinking water, toilets, shade breaks, and mechanical hoists',
      'Enforce hearing protection in high-noise grinding and chipping zones',
    ],
  },
  {
    id: 'housekeeping-fire',
    name: 'Housekeeping, Slips/Trips & Fire Prevention',
    description:
      'Cluttered walkways, protruding nails, unguarded hot work sparks, and blocked exits.',
    commonSiteExamples: [
      'Scrap lumber with exposed nails and loose rebar ties on access paths',
      'Welding or grinding near cardboard or fuel cans without an extinguisher',
      'Obstructed stairwells or missing emergency exit signage',
    ],
    primaryControls: [
      'Keep walkways clear of debris, cords, and materials; bend or pull protruding nails',
      'Maintain charged ABC extinguishers within 25 ft of hot work',
      'Designate material laydown zones separate from pedestrian paths',
    ],
  },
  {
    id: 'healthcare-clinical',
    name: 'Healthcare Facilities: Oxygen, Infection, Waste & Radiation',
    description:
      'Hospital, clinic, and diagnostic hazards covering medical oxygen, fire evacuation, biomedical waste, sharps exposure, and radiation.',
    commonSiteExamples: [
      'Unsecured medical oxygen cylinders or ignition sources near gas manifolds',
      'Obstructed hospital corridors/exits or unsegregated biomedical sharps waste',
      'Missing radiation warning signs, dose badges, or needlestick reporting workflow',
    ],
    primaryControls: [
      'Chain and secure cylinders away from heat; keep ICU and neonatal evacuation routes clear',
      'Enforce Yellow/Red/White/Blue biomedical waste segregation at point of generation',
      'Verify radiation consent, shielding, staff dose monitoring, and prompt exposure care',
    ],
  },
  {
    id: 'hospital-construction-dual',
    name: 'Operating Hospital Construction (Dual-Control Hazards)',
    description:
      'Active construction, renovation, or utility work inside an operating hospital requiring both construction and clinical life-safety controls.',
    commonSiteExamples: [
      'Concrete drilling or demolition dust migrating into patient or sterile clinical zones',
      'Unannounced shutdown of fire alarms, backup power, or medical gas lines',
      'Construction materials blocking ambulance bays, corridors, or emergency exits',
    ],
    primaryControls: [
      'Erect sealed dust barriers and HEPA negative-pressure ventilation agreed with infection control',
      'Obtain pre-work sign-off from hospital engineering & clinical teams before any utility, fire, or gas cutover',
      'Maintain unobstructed patient transport and fire vehicle access at all times',
    ],
  },
];

export const StandardsGuide: React.FC = () => {
  const [tab, setTab] = useState<GuideTab>('duties');
  const [query, setQuery] = useState('');

  const q = query.trim().toLowerCase();

  const filteredDuties = useMemo(() => {
    if (!q) return PRACTICAL_DUTIES;
    return PRACTICAL_DUTIES.filter(
      (item) =>
        item.workArea.toLowerCase().includes(q) ||
        item.whatToVerify.toLowerCase().includes(q) ||
        item.sector.toLowerCase().includes(q)
    );
  }, [q]);

  const filteredConstructionDuties = useMemo(
    () => filteredDuties.filter((d) => d.sector === 'Construction'),
    [filteredDuties]
  );

  const filteredHealthcareDuties = useMemo(
    () => filteredDuties.filter((d) => d.sector === 'Healthcare'),
    [filteredDuties]
  );

  const filteredBmwRules = useMemo(() => {
    if (!q) return BIOMEDICAL_WASTE_RULES;
    return BIOMEDICAL_WASTE_RULES.filter(
      (rule) =>
        rule.colour.toLowerCase().includes(q) ||
        rule.wasteType.toLowerCase().includes(q) ||
        rule.containerSpec.toLowerCase().includes(q) ||
        'biomedical waste hospital sharps'.includes(q)
    );
  }, [q]);

  const filteredFieldRules = useMemo(() => {
    if (!q) return FIELD_SAFETY_RULES;
    return FIELD_SAFETY_RULES.filter(
      (rule) =>
        rule.title.toLowerCase().includes(q) ||
        rule.keyLimit.toLowerCase().includes(q) ||
        rule.summary.toLowerCase().includes(q) ||
        rule.requirements.some((r) => r.toLowerCase().includes(q)) ||
        rule.stopWorkTriggers.some((t) => t.toLowerCase().includes(q))
    );
  }, [q]);

  const filteredHazards = useMemo(() => {
    if (!q) return HAZARD_CATEGORIES;
    return HAZARD_CATEGORIES.filter(
      (cat) =>
        cat.name.toLowerCase().includes(q) ||
        cat.description.toLowerCase().includes(q) ||
        cat.commonSiteExamples.some((ex) => ex.toLowerCase().includes(q)) ||
        cat.primaryControls.some((c) => c.toLowerCase().includes(q))
    );
  }, [q]);

  const showReadinessCards =
    !q ||
    '250 workers safety officer construction hospital clinic diagnostic fire waste radiation consent induction'.includes(
      q
    ) ||
    filteredDuties.length > 0;

  return (
    <div className="max-w-[1400px] mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6 sm:space-y-8">
      <div className="space-y-4 border-b border-slate-200 pb-5 sm:pb-6">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5">
          <div className="space-y-2 max-w-2xl">
            <p className="text-xs font-mono text-slate-500">
              Construction Sites · Hospitals &amp; Clinics · Operating Hospital Renovations
            </p>
            <h1 className="text-xl sm:text-3xl font-display font-bold text-slate-900 tracking-tight">
              Safety Rules &amp; Engineer Checklists
            </h1>
            <p className="text-sm text-slate-600 leading-relaxed">
              Practical field checks, mandatory clearances, hospital &amp; biomedical waste
              controls, and immediate stop-work triggers for safety engineers.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <div className="relative">
              <Search
                className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search rule, 6 ft, oxygen, trench..."
                className="w-full sm:w-64 min-h-[44px] pl-9 pr-8 py-2 text-sm bg-white border border-slate-200 rounded-md text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-amber-600"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  aria-label="Clear search"
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              )}
            </div>

            <div className="grid grid-cols-3 sm:flex items-center p-1 bg-slate-100 rounded-md border border-slate-200 gap-1 sm:gap-0">
              <button
                type="button"
                onClick={() => setTab('duties')}
                className={`min-h-[38px] px-2.5 sm:px-3 py-1.5 text-xs font-semibold rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  tab === 'duties'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Site &amp; Hospital ({filteredDuties.length})
              </button>
              <button
                type="button"
                onClick={() => setTab('field-rules')}
                className={`min-h-[38px] px-2.5 sm:px-3 py-1.5 text-xs font-semibold rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  tab === 'field-rules'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Field Rules ({filteredFieldRules.length})
              </button>
              <button
                type="button"
                onClick={() => setTab('workplace')}
                className={`min-h-[38px] px-2.5 sm:px-3 py-1.5 text-xs font-semibold rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  tab === 'workplace'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Hazards ({filteredHazards.length})
              </button>
            </div>
          </div>
        </div>

        {/* Quick-filter topic bar for 1-tap field lookup */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-slate-500 mr-1">Quick topics:</span>
          {QUICK_TOPICS.map((topic) => {
            const active = query.toLowerCase() === topic.toLowerCase();
            return (
              <button
                key={topic}
                type="button"
                onClick={() => setQuery(active ? '' : topic)}
                className={`min-h-[34px] px-3 py-1 text-xs font-medium rounded-md border transition-colors cursor-pointer ${
                  active
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300 hover:bg-slate-50'
                }`}
              >
                {topic}
              </button>
            );
          })}
        </div>
      </div>

      {tab === 'duties' && (
        <div className="space-y-6">
          {/* Core Safety Engineer Duty & Stop-Work Protocol */}
          <div className="bg-red-50/70 border border-red-200 rounded-lg p-4 sm:p-5 flex items-start gap-3">
            <ShieldAlert className="w-5 h-5 text-red-700 shrink-0 mt-0.5" aria-hidden="true" />
            <div className="space-y-1">
              <h2 className="text-sm font-bold text-red-900">
                Core Safety Engineer Duty &amp; Immediate Stop-Work Rule
              </h2>
              <p className="text-xs sm:text-sm text-red-900/90 leading-relaxed">
                {CORE_DUTY_RULE}
              </p>
            </div>
          </div>

          {showReadinessCards && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              <article className="bg-white border border-slate-200 rounded-lg p-5 space-y-3">
                <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
                  <div className="flex items-center gap-2">
                    <HardHat className="w-4 h-4 text-amber-600" aria-hidden="true" />
                    <h2 className="text-base font-display font-bold text-slate-900">
                      1. Construction Site Readiness
                    </h2>
                  </div>
                  <span className="text-xs font-mono text-amber-700">250+ Workers Check</span>
                </div>
                <ul className="space-y-2 text-xs sm:text-sm text-slate-700 leading-relaxed">
                  {CONSTRUCTION_READINESS_CHECKS.map((line, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <span className="font-mono text-xs text-slate-400 mt-0.5">
                        {String(i + 1).padStart(2, '0')}.
                      </span>
                      <span>{line}</span>
                    </li>
                  ))}
                </ul>
              </article>

              <article className="bg-white border border-slate-200 rounded-lg p-5 space-y-3">
                <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
                  <div className="flex items-center gap-2">
                    <Hospital className="w-4 h-4 text-emerald-700" aria-hidden="true" />
                    <h2 className="text-base font-display font-bold text-slate-900">
                      2. Hospitals, Clinics &amp; Diagnostic Centres
                    </h2>
                  </div>
                  <span className="text-xs font-mono text-emerald-700">Facility Approvals</span>
                </div>
                <ul className="space-y-2 text-xs sm:text-sm text-slate-700 leading-relaxed">
                  {HEALTHCARE_READINESS_CHECKS.map((line, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <span className="font-mono text-xs text-slate-400 mt-0.5">
                        {String(i + 1).padStart(2, '0')}.
                      </span>
                      <span>{line}</span>
                    </li>
                  ))}
                </ul>
              </article>
            </div>
          )}

          {/* Construction inside an operating hospital dual-control notice */}
          <div className="bg-amber-50/70 border border-amber-200 rounded-lg p-4 sm:p-5 flex items-start gap-3">
            <Building2 className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
            <div className="space-y-1">
              <h2 className="text-sm font-bold text-amber-950">
                Dual-Control Rule: Construction Inside an Operating Hospital
              </h2>
              <p className="text-xs sm:text-sm text-amber-900 leading-relaxed">
                {HOSPITAL_DUAL_CONTROL_RULE}
              </p>
            </div>
          </div>

          {/* Construction Duties Table/Grid */}
          {filteredConstructionDuties.length > 0 && (
            <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-200 bg-slate-50/80 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <ClipboardCheck className="w-4 h-4 text-slate-700" aria-hidden="true" />
                  <h2 className="text-base font-display font-bold text-slate-900">
                    Construction Site Inspection Duties
                  </h2>
                </div>
                <span className="text-xs font-mono text-slate-500">
                  {filteredConstructionDuties.length} work areas
                </span>
              </div>
              <div className="divide-y divide-slate-100">
                {filteredConstructionDuties.map((item) => (
                  <div
                    key={item.id}
                    className="p-4 sm:p-5 grid grid-cols-1 md:grid-cols-12 gap-2 md:gap-6 items-start"
                  >
                    <div className="md:col-span-3">
                      <div className="text-sm font-semibold text-slate-900">{item.workArea}</div>
                    </div>
                    <p className="md:col-span-9 text-xs sm:text-sm text-slate-700 leading-relaxed">
                      {item.whatToVerify}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Healthcare Duties Table/Grid */}
          {filteredHealthcareDuties.length > 0 && (
            <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-200 bg-slate-50/80 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Hospital className="w-4 h-4 text-emerald-700" aria-hidden="true" />
                  <h2 className="text-base font-display font-bold text-slate-900">
                    Hospital, Clinic &amp; Diagnostic Duties
                  </h2>
                </div>
                <span className="text-xs font-mono text-slate-500">
                  {filteredHealthcareDuties.length} work areas
                </span>
              </div>
              <div className="divide-y divide-slate-100">
                {filteredHealthcareDuties.map((item) => (
                  <div
                    key={item.id}
                    className="p-4 sm:p-5 grid grid-cols-1 md:grid-cols-12 gap-2 md:gap-6 items-start"
                  >
                    <div className="md:col-span-3">
                      <div className="text-sm font-semibold text-slate-900">{item.workArea}</div>
                    </div>
                    <p className="md:col-span-9 text-xs sm:text-sm text-slate-700 leading-relaxed">
                      {item.whatToVerify}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Biomedical Waste 4-Colour Segregation Matrix */}
          {filteredBmwRules.length > 0 && (
            <section className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
              <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-slate-100 pb-3">
                <h2 className="text-base font-display font-bold text-slate-900">
                  Biomedical Waste Segregation Colour Codes
                </h2>
                <span className="text-xs font-mono text-slate-500">
                  Verify segregation at point of generation &amp; handover records
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {filteredBmwRules.map((rule) => (
                  <div
                    key={rule.colour}
                    className="border border-slate-200 rounded-md p-4 bg-slate-50/60 space-y-2"
                  >
                    <div className="flex items-center gap-2">
                      <span
                        className={`w-3 h-3 rounded-xs shrink-0 ${rule.accentDotClass}`}
                        aria-hidden="true"
                      />
                      <span className="text-sm font-bold text-slate-900">{rule.colour}</span>
                    </div>
                    <div className="text-xs font-semibold text-slate-800">{rule.wasteType}</div>
                    <p className="text-xs text-slate-600 leading-relaxed">{rule.containerSpec}</p>
                  </div>
                ))}
              </div>
            </section>
          )}

          {filteredDuties.length === 0 && filteredBmwRules.length === 0 && (
            <div className="bg-white border border-slate-200 rounded-lg p-10 text-center">
              <AlertTriangle className="w-6 h-6 text-slate-400 mx-auto mb-2" aria-hidden="true" />
              <p className="text-sm font-medium text-slate-900">
                No matching construction or healthcare duties
              </p>
              <p className="text-xs text-slate-500 mt-1">
                Try searching for hospital, biomedical waste, oxygen, radiation, trench, or clear
                your filter.
              </p>
            </div>
          )}
        </div>
      )}

      {tab === 'field-rules' &&
        (filteredFieldRules.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-lg p-10 text-center">
            <p className="text-sm font-medium text-slate-900">No matching field safety rules</p>
            <p className="text-xs text-slate-500 mt-1">
              Try searching for fall protection, scaffold, rebar, crane, ladder, or trench.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {filteredFieldRules.map((rule) => (
              <article
                key={rule.id}
                className="bg-white border border-slate-200 rounded-lg p-5 sm:p-6 flex flex-col justify-between gap-5"
              >
                <div className="space-y-3">
                  <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-slate-100 pb-3">
                    <h2 className="text-lg font-display font-semibold text-slate-900">
                      {rule.title}
                    </h2>
                    <span className="font-mono text-xs font-medium text-amber-700">
                      {rule.keyLimit}
                    </span>
                  </div>
                  <p className="text-sm text-slate-700 leading-relaxed">{rule.summary}</p>

                  <div className="pt-2 space-y-2">
                    <h3 className="text-xs font-semibold text-slate-900">
                      Mandatory Field Requirements
                    </h3>
                    <ul className="space-y-1.5 text-sm text-slate-600">
                      {rule.requirements.map((req, i) => (
                        <li key={i} className="flex items-start gap-2">
                          <span className="text-slate-400 font-mono text-xs mt-0.5 tabular-nums">
                            {String(i + 1).padStart(2, '0')}.
                          </span>
                          <span>{req}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-100 space-y-1.5">
                  <h3 className="text-xs font-semibold text-red-700">Stop-Work Triggers</h3>
                  <ul className="space-y-1 text-xs text-slate-700">
                    {rule.stopWorkTriggers.map((trig, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <span className="text-red-600 font-semibold" aria-hidden="true">
                          ×
                        </span>
                        <span>{trig}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </article>
            ))}
          </div>
        ))}

      {tab === 'workplace' &&
        (filteredHazards.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-lg p-10 text-center">
            <p className="text-sm font-medium text-slate-900">No matching workplace hazard groups</p>
            <p className="text-xs text-slate-500 mt-1">
              Clear the search filter to view all categories.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {filteredHazards.map((cat) => (
              <article
                key={cat.id}
                className="bg-white border border-slate-200 rounded-lg p-5 sm:p-6 space-y-4"
              >
                <div className="border-b border-slate-100 pb-3">
                  <h2 className="text-lg font-display font-semibold text-slate-900">{cat.name}</h2>
                  <p className="text-sm text-slate-600 mt-1">{cat.description}</p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <h3 className="text-xs font-semibold text-slate-900">
                      Common Site Observations
                    </h3>
                    <ul className="space-y-1.5 text-xs text-slate-600 leading-relaxed">
                      {cat.commonSiteExamples.map((ex, idx) => (
                        <li key={idx}>· {ex}</li>
                      ))}
                    </ul>
                  </div>
                  <div className="space-y-2">
                    <h3 className="text-xs font-semibold text-emerald-700">Primary Controls</h3>
                    <ul className="space-y-1.5 text-xs text-slate-700 leading-relaxed">
                      {cat.primaryControls.map((ctrl, idx) => (
                        <li key={idx}>· {ctrl}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              </article>
            ))}
          </div>
        ))}
    </div>
  );
};


