import type {
  BiomedicalWasteColourRule,
  EngineerDutyItem,
  OfficialRegulationEntry,
  ScenarioPreset,
  StandardChapter,
  WorkplaceHazardCategory,
} from '../types/safety';

export const EM385_CHAPTERS: StandardChapter[] = [
  {
    code: 'EM 385-1-1 §21',
    title: 'Fall Protection',
    effectiveNote: 'Effective 15 March 2024 · Mandatory 6 ft (1.8 m) trigger height',
    summary:
      'Requires fall protection systems (guardrails, safety nets, or personal fall arrest systems) whenever personnel are exposed to fall hazards of 6 ft or more, or when working above dangerous equipment regardless of height.',
    keyRequirements: [
      'Full-body harness with shock-absorbing lanyard or self-retracting lifeline anchored at >= 5,000 lbf (22.2 kN) per attached worker.',
      '100% continuous tie-off during vertical/horizontal movement and rebar cage climbing.',
      'Standard guardrail height 42 in (+/- 3 in) with mid-rail at 21 in and 3.5 in minimum toe-board.',
      'Site-specific Fall Protection and Prevention Plan (FPPP) plus documented rescue plan prior to work at height.',
    ],
    stopWorkTriggers: [
      'Worker at >= 6 ft elevation without personal fall arrest harness or compliant guardrail.',
      'Unsecured floor openings, skylight holes, or incomplete scaffold edge protection.',
    ],
  },
  {
    code: 'EM 385-1-1 §22',
    title: 'Work Platforms & Scaffolding',
    effectiveNote: 'Effective 15 March 2024 · Competent Person inspection required',
    summary:
      'Governs erection, alteration, tagging, and daily pre-shift inspection of supported and suspended scaffolds by a Qualified/Competent Person.',
    keyRequirements: [
      'Full planking across working levels with gaps between planks <= 1 in and edge-to-structure gap <= 14 in.',
      'Scaffold tags (Green/Yellow/Red) updated before each shift by a Competent Person.',
      'Base plates and mudsills installed on firm, level foundations; cross-bracing and wall ties secured.',
      'Safe ladder or stair tower access; climbing cross-braces is strictly prohibited.',
    ],
    stopWorkTriggers: [
      'Missing guardrails, missing mid-rails, or incomplete working deck planking.',
      'Scaffold erected without base plates, damaged standards/ledgers, or Red/missing inspection tag.',
    ],
  },
  {
    code: 'EM 385-1-1 §27',
    title: 'Concrete, Masonry & Reinforcing Steel',
    effectiveNote: 'Effective 15 March 2024 · Impalement protection & formwork',
    summary:
      'Establishes controls for exposed protruding rebar, vertical column stability, formwork shoring, and concrete placement operations.',
    keyRequirements: [
      'All protruding reinforcing steel onto or into which employees could fall must be guarded with engineered impalement caps or wooden troughs.',
      'Vertical rebar cages and columns > 6 ft must be adequately guyed or braced to prevent collapse.',
      'Workers tying vertical rebar at height must maintain 100% fall protection with positioning and arrest lanyards.',
      'Formwork shoring and reshoring inspected by a Qualified Person before and during concrete pours.',
    ],
    stopWorkTriggers: [
      'Uncapped vertical or horizontal rebar within fall-zone or walkway reach.',
      'Unbraced tall rebar columns exposed to wind or lateral loads.',
    ],
  },
  {
    code: 'EM 385-1-1 §05',
    title: 'Personal Protective Equipment (PPE)',
    effectiveNote: 'Effective 15 March 2024 · ANSI/ISEA compliance',
    summary:
      'Defines baseline and task-specific PPE requirements determined through the Activity Hazard Analysis (AHA).',
    keyRequirements: [
      'ANSI Z89.1 Type I/II hard hats (with chin straps where overhead or wind drop hazards exist).',
      'ANSI/ISEA 107 Class 2 or Class 3 high-visibility apparel in active work zones and crane/equipment corridors.',
      'ANSI Z87.1+ impact-rated eye protection, ASTM F2413 safety-toe footwear, and task-specific cut/chemical gloves.',
    ],
    stopWorkTriggers: [
      'Entry into active overhead lift or rebar/formwork zone without hard hat or high-vis vest.',
      'Damaged, expired, or uncertified fall arrest harnesses and shock-absorbing lanyards.',
    ],
  },
  {
    code: 'EM 385-1-1 §11',
    title: 'Electrical Safety',
    effectiveNote: 'Effective 15 March 2024 · GFCI & Assured Equipment Grounding',
    summary:
      'Mandates Ground-Fault Circuit-Interrupter (GFCI) protection, lockout/tagout (LOTO), and overhead powerline clearances across all temporary site power.',
    keyRequirements: [
      'All 120V, 15A–20A temporary receptacles and cord sets must have tested GFCI protection.',
      'Flexible cords protected from sharp edges, vehicular traffic, and standing water; no taped or spliced outer jackets.',
      'Minimum 10 ft clearance from energized overhead lines up to 50 kV (greater for higher voltages).',
    ],
    stopWorkTriggers: [
      'Exposed energized conductors, bypassed GFCI breakers, or submerged temporary distribution boxes.',
      'Cranes, boom lifts, or rebar hoisting encroaching minimum approach distances.',
    ],
  },
  {
    code: 'EM 385-1-1 §12',
    title: 'Control of Hazardous Energy (LOTO)',
    effectiveNote: 'Effective 15 March 2024 · Zero-energy verification',
    summary:
      'Requires positive isolation, locking, tagging, and voltage/pressure testing before servicing electrical, mechanical, hydraulic, or pneumatic systems.',
    keyRequirements: [
      'Each exposed worker applies their own personal lock and signed danger tag on every isolating device.',
      'Verify zero-energy state using calibrated test instruments before touching conductors or machinery.',
      'Bleed or block stored gravitational, spring, hydraulic, and pneumatic energy.',
    ],
    stopWorkTriggers: [
      'Maintenance or clearing jams on energized or unisolated equipment.',
      'Shared single lock without group lockbox or missing personal danger tags.',
    ],
  },
  {
    code: 'EM 385-1-1 §16',
    title: 'Load Handling Equipment, Cranes & Rigging',
    effectiveNote: 'Effective 15 March 2024 · Lift plan & certified operators',
    summary:
      'Governs mobile cranes, tower cranes, hoists, slings, shackles, and critical lift planning.',
    keyRequirements: [
      'Firm level ground with engineered outrigger pads/cribbing; swing radius barricaded against pinch hazards.',
      'Daily pre-operational crane and rigging inspection; damaged slings or latches removed immediately.',
      'Dedicated qualified signalperson and tag lines used to control suspended loads; zero personnel under loads.',
    ],
    stopWorkTriggers: [
      'Workers walking or working underneath suspended crane loads.',
      'Outriggers unpinned/uncribbed or crane operating without swing radius exclusion barrier.',
    ],
  },
  {
    code: 'EM 385-1-1 §18',
    title: 'Motor Vehicles, Machinery & Heavy Equipment',
    effectiveNote: 'Effective 15 March 2024 · Spotters & ROPS',
    summary:
      'Prevents struck-by, roll-over, and blind-spot incidents involving excavators, loaders, haul trucks, and site vehicles.',
    keyRequirements: [
      'Functional rollover protective structures (ROPS), seatbelts worn at all times, and audible reverse alarms.',
      'Dedicated ground spotters with high-visibility vests during backing or congested swing operations.',
      'Positive physical separation between pedestrian walkways and heavy equipment haul routes.',
    ],
    stopWorkTriggers: [
      'Reversing heavy machinery in tight work zones without a visible spotter or working backup alarm.',
      'Operator failing to wear seatbelt or carrying riders outside designated cab seats.',
    ],
  },
  {
    code: 'EM 385-1-1 §24',
    title: 'Safe Access, Ladders, Stairs & Ramps',
    effectiveNote: 'Effective 15 March 2024 · 3-point contact & 4:1 slope',
    summary:
      'Specifies safe access standards for portable ladders, job-made ladders, stair towers, and temporary ramps.',
    keyRequirements: [
      'Extension ladders extend at least 3 ft (0.9 m) above the upper landing and are tied off at the top.',
      'Set non-self-supporting ladders at a 4:1 vertical-to-horizontal pitch (75.5 degrees).',
      'Maintain 3-point contact while climbing; never carry tools/materials in hands or stand on top two rungs.',
    ],
    stopWorkTriggers: [
      'Damaged ladder side rails/rungs, unsecured extension ladder, or standing on top cap of stepladder.',
      'Stairways with >= 4 risers missing standard handrails.',
    ],
  },
  {
    code: 'EM 385-1-1 §25',
    title: 'Excavations & Trenching',
    effectiveNote: 'Effective 15 March 2024 · Competent Person daily soil & shoring check',
    summary:
      'Protects workers from cave-ins, hazardous atmospheres, and struck-by hazards in trenches and open excavations.',
    keyRequirements: [
      'Protective systems (sloping, benching, shoring, or trench shields) mandatory for trenches >= 5 ft deep (or shallower if unstable soil).',
      'Spoil piles, tools, and heavy equipment kept at least 2 ft back from excavation edges.',
      'Safe egress (ladders/ramps) within 25 ft of lateral travel for every worker in trenches >= 4 ft deep.',
    ],
    stopWorkTriggers: [
      'Worker inside an unshored/unsloped trench >= 5 ft deep or showing fissuring/water seepage.',
      'Heavy equipment operating adjacent to unsupported trench walls.',
    ],
  },
  {
    code: 'EM 385-1-1 §06',
    title: 'Hazardous & Toxic Agents (Silica, Lead, Chemicals)',
    effectiveNote: 'Effective 15 March 2024 · Exposure control & SDS',
    summary:
      'Controls airborne respirable crystalline silica, chemical vapors, noise, and hazardous material storage.',
    keyRequirements: [
      'Use integrated water delivery or HEPA vacuum dust collection when cutting, grinding, or drilling concrete.',
      'Maintain accessible Safety Data Sheets (SDS) and GHS-labeled secondary containers for all site chemicals.',
      'Enforce hearing protection in > 85 dBA noise zones and fit-tested respirators where engineering controls are insufficient.',
    ],
    stopWorkTriggers: [
      'Dry concrete cutting or grinding indoors/uncontrolled creating visible silica dust clouds without respiratory PPE.',
      'Unlabeled chemical containers or missing eye-wash station near corrosive hazards.',
    ],
  },
  {
    code: 'EM 385-1-1 §34',
    title: 'Confined Space Entry',
    effectiveNote: 'Effective 15 March 2024 · Permit, gas monitoring & rescue',
    summary:
      'Establishes permit-required entry procedures for vaults, manholes, tanks, pits, and poorly ventilated enclosures.',
    keyRequirements: [
      'Continuous 4-gas atmospheric testing (O2 19.5–23.5%, LEL < 10%, H2S, CO) before and during entry.',
      'Signed Confined Space Entry Permit, trained top-side attendant, and non-entry retrieval tripod/winch.',
      'Forced mechanical ventilation whenever atmospheric hazards or hot work/fumes exist.',
    ],
    stopWorkTriggers: [
      'Entry into any vault, tank, or deep pit without atmospheric gas test, permit, and standby attendant.',
      'Alarm on personal/area gas monitor during entry.',
    ],
  },
];

export const OFFICIAL_REGULATIONS: OfficialRegulationEntry[] = [
  {
    code: '29 CFR 1926 Subpart M (§1926.500–.503)',
    authority: 'OSHA 29 CFR 1926',
    title: 'Fall Protection in Construction',
    scope: 'Unprotected sides/edges, leading edges, hoist areas, holes, and roofs >= 6 ft above lower levels.',
    mandatoryControls: [
      'Guardrail systems, safety net systems, or personal fall arrest systems (PFAS) at 6 ft+.',
      'Cover and mark all floor holes capable of supporting 2x the maximum intended load.',
      'Anchorages independent of work platforms capable of supporting 5,000 lbf per worker.',
    ],
    criticalThresholds: '6 ft trigger height · 5,000 lbf anchorage · 1,800 lbf max arrest force',
  },
  {
    code: '29 CFR 1926 Subpart L (§1926.450–.454)',
    authority: 'OSHA 29 CFR 1926',
    title: 'Scaffolds',
    scope: 'Supported tubular frame, system, mobile, and suspended scaffolds.',
    mandatoryControls: [
      'Support 4x maximum intended load; base plates and mudsills on firm footing.',
      'Fully planked working deck; guardrails and toe-boards on all open sides >= 10 ft (6 ft under USACE).',
      'Inspected for visible defects by a Competent Person before each work shift.',
    ],
    criticalThresholds: '4:1 height-to-base tie rule · <= 1 in plank gap · 10 ft OSHA / 6 ft USACE guardrail',
  },
  {
    code: '29 CFR 1926 Subpart P (§1926.650–.652)',
    authority: 'OSHA 29 CFR 1926',
    title: 'Excavations & Trenching',
    scope: 'All open excavations, utility trenches, and foundation cuts.',
    mandatoryControls: [
      'Daily Competent Person inspection plus inspections after rainstorms or vibration events.',
      'Locate underground utilities prior to digging; support/protect exposed pipes and cables.',
      'Sloping, benching, shoring, or trench shield for depths >= 5 ft.',
    ],
    criticalThresholds: '>= 5 ft shoring required · >= 4 ft ladder within 25 ft · 2 ft spoil setback',
  },
  {
    code: '29 CFR 1926 Subpart Q (§1926.700–.706)',
    authority: 'OSHA 29 CFR 1926',
    title: 'Concrete & Masonry Construction',
    scope: 'Reinforcing steel, cast-in-place formwork, precast tilt-up, and masonry walls.',
    mandatoryControls: [
      'Guard all protruding reinforcing steel onto which employees could fall to eliminate impalement hazards.',
      'Guy or brace vertical rebar walls/columns to prevent overturning.',
      'Establish limited access zones (LAZ) equal to wall height + 4 ft for masonry walls > 8 ft.',
    ],
    criticalThresholds: '100% rebar impalement caps · LAZ = wall height + 4 ft',
  },
  {
    code: '29 CFR 1926 Subpart CC (§1926.1400–.1442)',
    authority: 'OSHA 29 CFR 1926',
    title: 'Cranes & Derricks in Construction',
    scope: 'Mobile, lattice boom, tower cranes, and overhead powerline operations.',
    mandatoryControls: [
      'Certified crane operator and qualified rigger/signalperson.',
      'Minimum 20 ft clearance (up to 350 kV) or dedicated spotter + table A clearances from powerlines.',
      'Ground conditions verified capable of supporting crane outrigger loads.',
    ],
    criticalThresholds: '20 ft default powerline buffer (10 ft min under 50 kV with table A controls)',
  },
  {
    code: '29 CFR 1926 Subpart X (§1926.1050–.1060)',
    authority: 'OSHA 29 CFR 1926',
    title: 'Stairways & Ladders',
    scope: 'Portable extension/step ladders, job-made ladders, and temporary stairs.',
    mandatoryControls: [
      'Provide stairway or ladder at all personnel points of access with elevation breaks >= 19 in.',
      'Side rails extend >= 3 ft above landing; secure ladder to prevent displacement.',
      'Remove defective ladders with broken rungs, split rails, or missing non-slip feet.',
    ],
    criticalThresholds: '>= 19 in break requires access · 3 ft top extension · 4:1 pitch',
  },
  {
    code: '29 CFR 1926 Subpart Z (§1926.1153)',
    authority: 'OSHA 29 CFR 1926',
    title: 'Respirable Crystalline Silica',
    scope: 'Concrete cutting, grinding, jackhammering, core drilling, and masonry sawing.',
    mandatoryControls: [
      'Follow Table 1 engineering controls (continuous water spray or HEPA vacuum shroud).',
      'Written Exposure Control Plan and Competent Person oversight.',
      'Assigned Protection Factor (APF 10) N95/half-mask respirators when required by Table 1.',
    ],
    criticalThresholds: 'PEL 50 ug/m3 (8-hr TWA) · Action Level 25 ug/m3',
  },
  {
    code: '29 CFR 1926 Subpart K & E (§1926.404 / .95)',
    authority: 'OSHA 29 CFR 1926',
    title: 'Electrical & Personal Protective Equipment',
    scope: 'Temporary wiring, GFCIs, head/eye/foot protection, and high-visibility clothing.',
    mandatoryControls: [
      'GFCI protection or Assured Equipment Grounding Conductor Program on all 120V cord-and-plug tools.',
      'Protective helmets where overhead falling/flying object or electrical shock hazards exist.',
      'High-visibility warning garments for all workers exposed to public or construction traffic.',
    ],
    criticalThresholds: '100% GFCI on 120V 15A/20A circuits · Class 2/3 high-vis near traffic/plant',
  },
  {
    code: 'ANSI/ASSP Z359 Fall Protection Code',
    authority: 'ANSI / ISEA / ASSP',
    title: 'Personal Fall Arrest Systems & Rescue',
    scope: 'Harnesses, energy-absorbing lanyards, SRLs, connectors, and anchorages.',
    mandatoryControls: [
      'Full-body harnesses (no body belts for fall arrest) with 3,600 lbf gate-strength snaphooks.',
      'Calculate Total Fall Distance (lanyard length + deceleration distance + harness stretch + safety factor) before tie-off.',
      'Pre-planned prompt rescue to prevent suspension trauma.',
    ],
    criticalThresholds: '3,600 lbf snaphook gate · Max 6 ft free fall (or 12 ft with class 2/heavy lanyard)',
  },
  {
    code: 'ANSI/ISEA Z89.1, Z87.1 & 107',
    authority: 'ANSI / ISEA / ASSP',
    title: 'Head, Eye & High-Visibility PPE Standards',
    scope: 'Hard hats, safety helmets, impact eyewear, and high-visibility vests/jackets.',
    mandatoryControls: [
      'Type I (top impact) or Type II (top + lateral impact) hard hats; inspect shells and suspension monthly.',
      'Z87+ marked safety glasses or face shields for grinding, chipping, rebar cutting, and overhead work.',
      'ANSI/ISEA 107 Type R/P Class 2 or Class 3 retroreflective vests where vehicles or cranes operate.',
    ],
    criticalThresholds: 'Replace helmets after any impact · Z87+ required for high-velocity debris',
  },
  {
    code: 'ANSI/SAIA A92.22 & A92.24',
    authority: 'ANSI / ISEA / ASSP',
    title: 'Mobile Elevating Work Platforms (Scissor & Boom Lifts)',
    scope: 'Safe operation, training, and fall protection on MEWPs.',
    mandatoryControls: [
      'Documented operator training, pre-start inspection, and site risk assessment.',
      'Full-body harness attached to manufacturer-approved anchor inside all boom lifts (Group B MEWPs).',
      'Keep platform guardrails closed and feet firmly on deck floor—never stand on mid-rails or planks.',
    ],
    criticalThresholds: '100% harness tie-off in boom lifts · Max wind speed typically 28 mph (12.5 m/s)',
  },
  {
    code: 'NFPA 70E & NFPA 51B',
    authority: 'NFPA / ISO',
    title: 'Electrical Arc Flash & Hot Work Fire Prevention',
    scope: 'Live electrical panel work, welding, cutting, and grinding near combustibles.',
    mandatoryControls: [
      'De-energize and verify absence of voltage; arc-rated PPE required inside arc flash boundary.',
      'Hot Work Permit, 35-ft combustible clearance or welding blankets, and charged ABC fire extinguisher.',
      'Dedicated Fire Watch during hot work and for at least 30–60 minutes after completion.',
    ],
    criticalThresholds: '35 ft hot-work clearance · 30–60 min post-work fire watch',
  },
  {
    code: 'ISO 45001:2018',
    authority: 'NFPA / ISO',
    title: 'Occupational Health & Safety Management Systems (Both Sectors)',
    scope:
      'Umbrella OHS management framework for both construction sites and healthcare facilities: legal/permit registers, risk assessments, worker participation, and immediate stop-work escalation.',
    mandatoryControls: [
      'Identify applicable local laws, permits, and authority reporting deadlines, and record required standard/code editions.',
      'Apply Hierarchy of Controls strictly: Elimination -> Substitution -> Engineering -> Administrative -> PPE.',
      'Keep records of risk assessments, training, inspections, incidents, and corrective actions tracked to verified closure.',
    ],
    criticalThresholds: 'Immediate danger -> Stop Work, secure area, verify controls before resuming',
  },
  {
    code: 'ILO Code of Practice (2022) & ILO C167',
    authority: 'ILO / CDM / WHO / IAEA',
    title: 'ILO Safety & Health in Construction',
    scope:
      'Practical international guidance (2022 Code of Practice) alongside ILO Convention C167 (legal effect depends on national ratification) used with local construction law.',
    mandatoryControls: [
      'Review task risk assessments, safe work methods, worker induction, and contractor responsibilities before work starts.',
      'Verify scaffold inspections, guardrails, secured floor openings, fall-arrest anchors, and rescue arrangements.',
      'Separate pedestrian routes from vehicles/mobile plant, locate buried utilities, and control silica dust, noise, and heat at source.',
    ],
    criticalThresholds: 'Eliminate/control silica, noise & heat at source before relying on PPE',
  },
  {
    code: 'CDM 2015 (Great Britain)',
    authority: 'ILO / CDM / WHO / IAEA',
    title: 'Construction (Design and Management) Regulations 2015',
    scope:
      'Great Britain statutory duties coordinating client, principal designer, and principal contractor safety planning across project lifecycle.',
    mandatoryControls: [
      'Maintain Construction Phase Plan, pre-construction hazard information, and verified contractor competence.',
      'Plan structural sequence, temporary works, and buried-service isolation before demolition or excavation begins.',
      'Record statutory inspections, welfare provisions, and handover Health & Safety File.',
    ],
    criticalThresholds: 'Pre-work Construction Phase Plan & temporary works sign-off required',
  },
  {
    code: 'NFPA 101 & NFPA 99',
    authority: 'NFPA / ISO',
    title: 'Healthcare Fire, Life Safety & Medical Gas Facilities Code',
    scope:
      'Hospitals, clinics, and diagnostic centres: clear escape routes, fire doors, alarms, patient evacuation drills, medical gas systems, and emergency power.',
    mandatoryControls: [
      'Verify applicable code editions, unobstructed escape routes, compliant fire doors, alarms, and firefighting systems.',
      'Conduct clinical evacuation drills covering ICU, neonatal, and patients requiring assistance or life support.',
      'Check medical gas alarms, cylinder securing, emergency power testing, and pre-approved shutdown procedures with clinical teams.',
    ],
    criticalThresholds: 'Zero blocked hospital exits/corridors · Pre-coordinated medical gas & power shutdowns',
  },
  {
    code: 'WHO Standard Precautions & WHO–ILO Guide',
    authority: 'ILO / CDM / WHO / IAEA',
    title: 'Healthcare Infection Prevention & Health Worker Safety',
    scope:
      'Hospital, clinic, and diagnostic worker safety: infection prevention, sharps/needlestick response, ergonomics, chemicals, slips, and workplace violence.',
    mandatoryControls: [
      'Verify hand hygiene stations, task-specific PPE, safe sharps disposal, and isolation/cleaning protocols with infection control.',
      'Ensure staff know how to report a needlestick or blood/fluid splash immediately for prompt clinical assessment.',
      'Assess patient handling, hazardous chemicals, wet-floor slips, and violence controls; verify clear hazard reporting.',
    ],
    criticalThresholds: 'Immediate post-exposure assessment pathway for every needlestick or splash',
  },
  {
    code: 'WHO Healthcare Waste Guidance',
    authority: 'ILO / CDM / WHO / IAEA',
    title: 'Safe Management of Wastes from Health-Care Activities',
    scope:
      'Point-of-generation waste segregation, puncture-resistant sharps containment, secure storage, and compliant handover/disposal.',
    mandatoryControls: [
      'Segregate infectious, pathological, sharps, pharmaceutical, and general waste right at the point of generation.',
      'Use rigid, puncture-resistant containers for sharps and follow local statutory waste categories, labels, and colour codes.',
      'Maintain locked interim storage, transfer manifests, and handover exclusively to authorized treatment facilities.',
    ],
    criticalThresholds: '100% point-of-generation segregation · Never recap or overfill sharps boxes',
  },
  {
    code: 'IAEA GSR Part 3 & SSG-46',
    authority: 'ILO / CDM / WHO / IAEA',
    title: 'International Medical Radiation Protection & Safety',
    scope:
      'Diagnostic X-ray, CT, fluoroscopy, nuclear medicine, and radiotherapy facilities protecting staff, patients, and public.',
    mandatoryControls: [
      'Coordinate with designated radiation safety personnel to verify valid regulatory authorization/consent.',
      'Verify structural shielding integrity, interlocks, controlled-area access limits, and visible radiation warning signs.',
      'Enforce personnel dose monitoring (TLD/OSL badges) and ALARA exposure controls.',
    ],
    criticalThresholds: 'Valid regulatory consent, controlled access & active staff dosimetry mandatory',
  },
];

export const WORKPLACE_HAZARD_CATEGORIES: WorkplaceHazardCategory[] = [
  {
    id: 'heights-falls',
    name: 'Working at Heights & Fall Hazards (OSHA Focus Four)',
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
    name: 'Struck-By & Falling Object Hazards (OSHA Focus Four)',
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
      'Mandate ANSI Class 2/3 high-visibility vests and spotter protocols',
    ],
  },
  {
    id: 'impalement-caught',
    name: 'Impalement & Caught-In / Between (OSHA Focus Four)',
    description:
      'Exposed reinforcing steel, trench walls, rotating equipment, and formwork pinch points.',
    commonSiteExamples: [
      'Uncapped vertical rebar dowels adjacent to walkways or ladders',
      'Unshored trenches deeper than 5 ft with spoil piles at the rim',
      'Unprotected pinch points during crane rigging and precast placement',
    ],
    primaryControls: [
      'Install steel-reinforced impalement caps or timber troughs on all rebar',
      'Deploy trench boxes/sloping per soil classification before entry',
      'Use tag lines and keep hands clear of pinch zones during rigging',
    ],
  },
  {
    id: 'electrical-energy',
    name: 'Electrical & Hazardous Energy (OSHA Focus Four)',
    description:
      'Temporary site wiring, wet-area power tools, underground utilities, and overhead lines.',
    commonSiteExamples: [
      'Damaged extension cords running through standing water or rebar mats',
      'Missing GFCI protection on portable grinders and vibrators',
      'Lack of Lockout/Tagout (LOTO) during panel maintenance',
    ],
    primaryControls: [
      'Enforce elevated cord routing and daily GFCI testing logs',
      'Verify utility locates (811 / permit-to-dig) before mechanical excavation',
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
      'Heat exhaustion on unshaded elevated decks during peak solar hours',
    ],
    primaryControls: [
      'Use wet-cut saws and N95/P100 respiratory protection per silica plan',
      'Provide hydration stations, shade breaks, and mechanical hoists',
      'Enforce hearing protection in > 85 dBA grinding/chipping zones',
    ],
  },
  {
    id: 'housekeeping-fire',
    name: 'Housekeeping, Slips/Trips & Fire Prevention',
    description:
      'Cluttered walkways, protruding nails, unguarded hot work sparks, and blocked exits.',
    commonSiteExamples: [
      'Scrap lumber with exposed nails and loose rebar ties on access paths',
      'Welding or grinding near cardboard/fuel cans without fire extinguisher',
      'Obstructed stairwells or missing emergency exit signage',
    ],
    primaryControls: [
      'Keep walkways clear of debris, cords, and materials; bend/pull protruding nails',
      'Maintain charged ABC extinguishers within 25 ft of hot work',
      'Designate material laydown zones separate from pedestrian paths',
    ],
  },
  {
    id: 'healthcare-clinical',
    name: 'Healthcare Facilities: Oxygen, Infection, Waste & Radiation',
    description:
      'Hospital, clinic, and diagnostic hazards covering medical oxygen, fire evacuation, biomedical waste, sharps exposure, and ionizing radiation.',
    commonSiteExamples: [
      'Unsecured medical oxygen cylinders or ignition sources near gas manifolds',
      'Obstructed hospital corridors/exits or unsegregated biomedical sharps waste',
      'Missing radiation warning signs, dosimetry tracking, or needlestick reporting workflow',
    ],
    primaryControls: [
      'Chain/secure cylinders away from heat; keep ICU/neonatal evacuation routes clear',
      'Enforce Yellow/Red/White/Blue biomedical waste segregation at point of generation',
      'Verify AERB/IAEA consent, shielding, staff dose badges, and immediate exposure care',
    ],
  },
  {
    id: 'hospital-construction-dual',
    name: 'Operating Hospital Construction (Dual-Control Hazards)',
    description:
      'Active construction, renovation, or MEP works inside an operating hospital requiring simultaneous construction and clinical life-safety controls.',
    commonSiteExamples: [
      'Concrete drilling or demolition dust migrating into patient or sterile clinical zones',
      'Unannounced shutdown of fire alarms, backup power, or medical gas lines',
      'Construction materials blocking ambulance bays, corridors, or emergency exits',
    ],
    primaryControls: [
      'Erect sealed dust barriers and HEPA negative-pressure ventilation agreed with infection control',
      'Obtain pre-work sign-off from hospital engineering & clinical teams before any utility/fire/gas cutover',
      'Maintain unobstructed patient transport and fire vehicle access at all times',
    ],
  },
];

export const TAMIL_NADU_STATUTORY_BRIEF = {
  asOfDate: 'As of 27 November 2026 · Tamil Nadu, India',
  coreEngineerDuty:
    'A safety engineer’s main job is to verify that hazards are controlled before work starts, inspect those controls during work, and track corrective actions to closure. If you find an immediate danger, pause the work, secure the area, escalate through the site or hospital emergency procedure, and verify controls before work resumes.',
  constructionLegalFramework: [
    'OSHWC Code, 2020 (in force 21 November 2025): Section 22 requires the employer to appoint safety officers for building or other construction work employing 250 or more workers.',
    'Jurisdiction Check (Tamil Nadu): Confirm whether the Centre or State is the appropriate government. Central Rules, 2026 apply where the Centre is the appropriate government.',
    'State-Jurisdiction Projects: Confirm applicable requirements with the Tamil Nadu Directorate of Industrial Safety and Health (DISH). Note that Tamil Nadu’s published 2022 rules are a draft, and earlier rules (including Tamil Nadu Building & Construction Workers Rules) continue under the Code’s savings provision where consistent with the Code.',
  ],
  healthcareLegalFramework: [
    'Facility Approvals: Verify registration under the Tamil Nadu Clinical Establishments (Regulation) Act & Rules, mandatory building fire approvals, and Tamil Nadu Pollution Control Board (TNPCB) biomedical waste authorization.',
    'Radiation Consent: Facilities with regulated X-ray/CT/radiation equipment or activities must hold current Atomic Energy Regulatory Board (AERB) consent.',
    'Inspection & Training Standards: Use the Ministry of Health & Family Welfare (MoHFW) 2026 Fire and Life Safety Guidelines and National Centre for Disease Control (NCDC) Infection Prevention Guidelines.',
  ],
  hospitalDualControlRule:
    'When construction takes place inside an operating hospital, apply BOTH construction and healthcare controls. Coordinate dust barriers and ventilation precautions with infection control, keep patient and emergency routes clear, and agree on any fire-system, power, or medical-gas interruption with hospital engineering and clinical teams before work begins.',
};

export const TAMIL_NADU_DUTIES: EngineerDutyItem[] = [
  {
    id: 'tn-const-before',
    sector: 'Construction',
    framework: 'Tamil Nadu, India',
    workArea: 'Before work starts',
    whatToVerify:
      'Review the risk assessment and work method. Confirm contractors completed induction, workers understand the task in a language they can follow, and permits are issued for high-risk work covered by the site permit system.',
    reference: 'OSHWC Code 2020 §22 · Central Rules 2026 / TN DISH',
  },
  {
    id: 'tn-const-height',
    sector: 'Construction',
    framework: 'Tamil Nadu, India',
    workArea: 'Work at height',
    whatToVerify:
      'Check scaffold inspections, safe access, guardrails, toe boards, and secured floor-opening covers. Where personal fall protection is needed, verify suitable anchor points and a rescue plan before work begins.',
    reference: 'Central Rules 2026 / TN BOCW Rules · EM 385-1-1 §21–22',
  },
  {
    id: 'tn-const-excavation',
    sector: 'Construction',
    framework: 'Tamil Nadu, India',
    workArea: 'Excavation and demolition',
    whatToVerify:
      'Locate underground services, barricade the area, and verify safe access and collapse protection. Recheck excavations after rain or ground changes. Confirm the approved demolition sequence before work begins.',
    reference: 'Central Rules 2026 / TN DISH · EM 385-1-1 §25',
  },
  {
    id: 'tn-const-cranes',
    sector: 'Construction',
    framework: 'Tamil Nadu, India',
    workArea: 'Cranes and lifting',
    whatToVerify:
      'Verify equipment inspection records, operator and rigger competence, and the lifting plan for the task. Keep people outside the lifting zone and clear of suspended loads.',
    reference: 'OSHWC Code / Central Rules 2026 · EM 385-1-1 §16',
  },
  {
    id: 'tn-const-electrical',
    sector: 'Construction',
    framework: 'Tamil Nadu, India',
    workArea: 'Electrical, hot work & confined spaces',
    whatToVerify:
      'Check temporary power protection, earthing, and isolation before maintenance. For hot work, verify fire precautions and a fire watch where required. For confined spaces, verify entry permit, atmospheric testing, attendant, and rescue arrangements.',
    reference: 'Central Rules 2026 / TN DISH · NFPA 70E / 51B',
  },
  {
    id: 'tn-const-welfare',
    sector: 'Construction',
    framework: 'Tamil Nadu, India',
    workArea: 'Worker health & welfare',
    whatToVerify:
      'Control dust, noise, and heat exposure. Check task-specific PPE, safe drinking water, toilets, first aid, and clear emergency access.',
    reference: 'OSHWC Code 2020 · TN Building & Construction Workers Rules',
  },
  {
    id: 'tn-const-incidents',
    sector: 'Construction',
    framework: 'Tamil Nadu, India',
    workArea: 'Incidents & records',
    whatToVerify:
      'Record inspections, permits, training, and corrective actions. Investigate incidents and near misses, and help the employer notify the authority of reportable events within applicable deadlines.',
    reference: 'OSHWC Code 2020 · TN DISH / Central Rules 2026',
  },
  {
    id: 'tn-hosp-fire',
    sector: 'Healthcare',
    framework: 'Tamil Nadu, India',
    workArea: 'Fire safety & evacuation',
    whatToVerify:
      'Keep exits, corridors, and fire vehicle access clear. Check fire doors, alarms, emergency lighting, and firefighting systems. Run drills with clinical teams covering ICU, neonatal, and patients needing assistance or life support.',
    reference: 'MoHFW 2026 Fire & Life Safety Guidelines · TN Fire Approvals',
  },
  {
    id: 'tn-hosp-oxygen',
    sector: 'Healthcare',
    framework: 'Tamil Nadu, India',
    workArea: 'Medical oxygen & critical utilities',
    whatToVerify:
      'Check cylinder storage and securing, ignition control, and maintenance of medical gas systems. Coordinate any shutdown affecting patient care with clinical and engineering teams. Verify backup power and maintenance records for critical areas.',
    reference: 'MoHFW 2026 Guidelines · TN Clinical Establishments Rules',
  },
  {
    id: 'tn-hosp-infection',
    sector: 'Healthcare',
    framework: 'Tamil Nadu, India',
    workArea: 'Infection prevention & staff exposure',
    whatToVerify:
      'Work with the infection control team to check hand hygiene, PPE, isolation precautions, and cleaning. Verify staff know how to report a needlestick or splash and get prompt assessment through the facility exposure procedure.',
    reference: 'NCDC Infection Prevention Guidelines · MoHFW',
  },
  {
    id: 'tn-hosp-bmw',
    sector: 'Healthcare',
    framework: 'Tamil Nadu, India',
    workArea: 'Biomedical waste',
    whatToVerify:
      'Check segregation at point of generation (Yellow, Red, White translucent, Blue). Verify secure storage, manifests/records, and handover to the authorized treatment facility.',
    reference: 'TNPCB Authorization · CPCB Biomedical Waste Rules',
  },
  {
    id: 'tn-hosp-radiation',
    sector: 'Healthcare',
    framework: 'Tamil Nadu, India',
    workArea: 'Radiation safety',
    whatToVerify:
      'Where applicable, verify AERB consent is current and coordinate with designated radiation safety personnel on shielding, warning signs, access controls, and staff dose monitoring.',
    reference: 'AERB Consent & Radiation Protection Rules',
  },
];

export const BIOMEDICAL_WASTE_RULES: BiomedicalWasteColourRule[] = [
  {
    colour: 'Yellow',
    wasteType: 'Anatomical & Soiled Waste',
    containerSpec: 'Yellow non-chlorinated plastic bags or containers for human/animal anatomical waste, soiled dressings, cotton swabs, and discarded medicines.',
    accentDotClass: 'bg-amber-400',
  },
  {
    colour: 'Red',
    wasteType: 'Contaminated Recyclable Plastics',
    containerSpec: 'Red non-chlorinated plastic bags or containers for tubing, IV sets, catheters, syringes without needles, and contaminated gloves.',
    accentDotClass: 'bg-red-500',
  },
  {
    colour: 'White (Translucent)',
    wasteType: 'Waste Sharps Including Metals',
    containerSpec: 'Puncture-proof, leak-proof, tamper-proof white translucent containers for needles, scalpels, blades, and syringes with fixed needles.',
    accentDotClass: 'bg-slate-200 border border-slate-400',
  },
  {
    colour: 'Blue',
    wasteType: 'Glassware & Metallic Implants',
    containerSpec: 'Puncture-proof blue-marked cardboard boxes or containers for broken/uncontaminated medicine vials, ampoules, and metallic body implants.',
    accentDotClass: 'bg-blue-600',
  },
];

export const INTERNATIONAL_SECTOR_DUTIES: EngineerDutyItem[] = [
  {
    id: 'intl-const-before',
    sector: 'Construction',
    framework: 'International',
    workArea: 'Before work starts',
    whatToVerify:
      'Review task risk assessment and safe work method. Confirm worker induction, contractor responsibilities, competence, and required permits.',
    reference: 'ILO Code of Practice (2022) · ISO 45001:2018 · CDM 2015',
  },
  {
    id: 'intl-const-height',
    sector: 'Construction',
    framework: 'International',
    workArea: 'Work at height',
    whatToVerify:
      'Check scaffold inspection records, safe access, guardrails, and secured floor openings. Verify suitable anchor points and rescue arrangements where personal fall arrest is needed.',
    reference: 'ILO Construction Code (2022) · OSHA 1926 Subpart M/L',
  },
  {
    id: 'intl-const-lifting',
    sector: 'Construction',
    framework: 'International',
    workArea: 'Lifting & mobile equipment',
    whatToVerify:
      'Check crane and lifting gear inspections, operator and rigger competence, and lift plans. Keep workers clear of suspended loads and physically separate pedestrian routes from vehicles.',
    reference: 'ILO Construction Code (2022) · OSHA 1926 Subpart CC',
  },
  {
    id: 'intl-const-excavation',
    sector: 'Construction',
    framework: 'International',
    workArea: 'Excavation & demolition',
    whatToVerify:
      'Verify buried utility locations, collapse protection, barricades, and safe access. Check demolition sequence and temporary supports before work starts.',
    reference: 'ILO Construction Code (2022) · CDM 2015 · OSHA Subpart P',
  },
  {
    id: 'intl-const-electrical',
    sector: 'Construction',
    framework: 'International',
    workArea: 'Electrical, hot work & confined spaces',
    whatToVerify:
      'Verify electrical isolation and protection. Check ignition controls and fire watch. For confined spaces, confirm atmospheric testing, attendant, and rescue plan before entry.',
    reference: 'ILO Construction Code (2022) · NFPA 70E / 51B',
  },
  {
    id: 'intl-const-health',
    sector: 'Construction',
    framework: 'International',
    workArea: 'Occupational health',
    whatToVerify:
      'Control silica dust, noise, heat, and chemical exposures. Prioritize eliminating the hazard or controlling it at source before relying on PPE.',
    reference: 'ISO 45001:2018 Hierarchy · ILO 2022 · OSHA §1926.1153',
  },
  {
    id: 'intl-hosp-infection',
    sector: 'Healthcare',
    framework: 'International',
    workArea: 'Infection prevention & staff exposure',
    whatToVerify:
      'Check hand hygiene, task-specific PPE, sharps disposal, and prompt post-exposure assessment procedures after a needlestick or splash with the infection prevention team.',
    reference: 'WHO Standard Precautions · WHO–ILO Health Worker Guide',
  },
  {
    id: 'intl-hosp-fire',
    sector: 'Healthcare',
    framework: 'International',
    workArea: 'Fire & patient evacuation',
    whatToVerify:
      'Verify applicable NFPA editions, clear escape routes, fire doors, alarms, and evacuation drills covering patients needing assistance or life support.',
    reference: 'NFPA 101 (Life Safety Code) · NFPA 99',
  },
  {
    id: 'intl-hosp-gases',
    sector: 'Healthcare',
    framework: 'International',
    workArea: 'Medical gases & critical utilities',
    whatToVerify:
      'Check medical gas alarms, cylinder storage, emergency power testing, and pre-coordinated shutdown procedures with clinical and facilities teams.',
    reference: 'NFPA 99 (Health Care Facilities Code)',
  },
  {
    id: 'intl-hosp-waste',
    sector: 'Healthcare',
    framework: 'International',
    workArea: 'Healthcare waste',
    whatToVerify:
      'Verify segregation at generation point, puncture-resistant sharps containers, safe storage, and compliant disposal aligned with local colour codes and labels.',
    reference: 'WHO Healthcare Waste Guidance',
  },
  {
    id: 'intl-hosp-radiation',
    sector: 'Healthcare',
    framework: 'International',
    workArea: 'Radiation safety',
    whatToVerify:
      'Coordinate with designated radiation safety personnel to verify local authorization, shielding, controlled access, warning signs, and staff dose monitoring.',
    reference: 'IAEA GSR Part 3 & SSG-46',
  },
  {
    id: 'intl-hosp-other',
    sector: 'Healthcare',
    framework: 'International',
    workArea: 'Other health worker hazards',
    whatToVerify:
      'Assess manual patient handling, hazardous chemicals, wet-floor slips, and workplace violence. Verify staff know how to report hazards and get help.',
    reference: 'WHO–ILO Health Worker Safety Guidance · ISO 45001:2018',
  },
];

export const SCENARIO_PRESETS: ScenarioPreset[] = [
  {
    id: 'rebar-scaffold-no-harness',
    title: 'Elevated Rebar Tying Without Fall Arrest',
    siteZone: 'Tower B · Core Column 4 (+12.5m)',
    category: 'Fall Protection & Scaffolding',
    description:
      'Three ironworkers are tying vertical column rebar from a 3-tier tubular welded frame scaffold at 12.5m elevation. Two workers on upper planks wear high-visibility vests, while one worker on the lower tier wears a blue coverall and hard hat without a high-visibility vest or full-body harness. Several vertical rebar dowels protrude uncapped above the upper deck, and scaffold access openings lack self-closing swing gates.',
  },
  {
    id: 'tn-oshwc-excavation-site',
    title: 'Tamil Nadu Building Site — Deep Cut & Rain Aftermath',
    siteZone: 'Chennai Metro Corridor · Basement Pit B2',
    category: 'TN DISH / OSHWC Code 2020',
    description:
      'State-jurisdiction commercial building project employing 320 workers in Tamil Nadu without an appointed Safety Officer on site. After heavy overnight monsoon rain, workers entered a 3.2m deep foundation trench without collapse shoring or pre-entry re-inspection, and contractors started hot-work welding without a permit or Tamil/local-language safety induction.',
  },
  {
    id: 'hospital-dual-control-renovation',
    title: 'Operating Hospital Wing — Renovation & Oxygen Corridor',
    siteZone: 'Government Medical Wing · 2nd Floor Adjacent to ICU',
    category: 'Healthcare & Dual-Control Construction',
    description:
      'Contractors are cutting masonry partitions inside an operating hospital corridor adjacent to the neonatal and ICU ward without dust barriers or negative-air HEPA controls. Scaffolding and concrete bags partially block the fire exit stairwell, unsecured medical oxygen cylinders sit near hot-work grinding, and soiled dressings are mixed into regular trash instead of yellow biomedical waste bags.',
  },
  {
    id: 'trench-excavation-utility',
    title: 'Deep Utility Trench Near Active Excavator',
    siteZone: 'North Storm Drain · Station 14+20',
    category: 'Excavation & Trenching',
    description:
      'Two pipefitters are grading bedding stone inside a 7.5 ft deep vertical-walled trench in Type B sandy clay without a trench shield or shoring. Excavated spoil soil is piled 12 inches from the trench rim while a 20-ton excavator idles 4 ft away. The only access ladder is 38 ft down the trench, and standing groundwater is visible at the trench floor.',
  },
  {
    id: 'crane-rigging-electrical',
    title: 'Mobile Crane Pick Adjacent to Overhead Lines',
    siteZone: 'Loading Bay 2 · East Perimeter',
    category: 'Cranes, Rigging & Electrical',
    description:
      'A 60-ton mobile crane is lifting bundled steel decking within 8 ft of energized 13.8 kV overhead distribution lines. A signal person is guiding the load using hand signals without a high-visibility vest, and two laborers walked underneath the suspended bundle to retrieve extension cords lying across a wet puddle without GFCI protection.',
  },
  {
    id: 'concrete-silica-confined',
    title: 'Dry Concrete Grinding in Basement Pump Vault',
    siteZone: 'Sub-Level 2 · Lift Station Vault',
    category: 'Silica, PPE & Confined Space',
    description:
      'A worker entered a 14 ft deep concrete pump vault via a fixed ladder without atmospheric gas monitoring, confined space entry permit, or attendant at the top opening. Inside, the worker is dry-grinding concrete joints with an angle grinder without vacuum dust shrouds, respiratory protection, or hearing protection, using an extension cord with taped insulation repairs.',
  },
];

