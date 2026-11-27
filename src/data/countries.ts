export interface CountryRuleProfile {
  name: string;
  region: 'Asia-Pacific & Americas' | 'Europe & UK' | 'Middle East';
  authority: string;
  constructionRules: string;
  healthcareRules: string;
}

export const COUNTRY_SAFETY_RULES: CountryRuleProfile[] = [
  {
    name: 'India',
    region: 'Asia-Pacific & Americas',
    authority: 'Ministry of Labour and Employment or the applicable state labour authority (e.g., TN DISH)',
    constructionRules:
      'Occupational Safety, Health and Working Conditions (OSHWC) Code, 2020 (including Section 22 safety officer requirement for 250+ workers) and applicable rules. Use the Central Rules, 2026 for central jurisdiction and check state rules (and savings provisions where applicable) for state-jurisdiction projects.',
    healthcareRules:
      'Applicable Clinical Establishments (Regulation) Act and rules, Bio-Medical Waste Management Rules, 2016 (Yellow, Red, White translucent, Blue segregation), AERB consent for radiation equipment, MoHFW/NCDC fire & infection guidance, and state or local fire approvals.',
  },
  {
    name: 'USA',
    region: 'Asia-Pacific & Americas',
    authority: 'OSHA or the applicable OSHA-approved State Plan agency',
    constructionRules:
      '29 CFR Part 1926 (including Subparts M Fall Protection, L Scaffolds, P Excavations, Q Concrete/Rebar, K Electrical, CC Cranes) or the applicable OSHA-approved State Plan standards.',
    healthcareRules:
      '29 CFR Part 1910, including 1910.1030 for bloodborne pathogens, plus adopted editions of NFPA 101 (Life Safety Code) and NFPA 99 (Health Care Facilities Code) for facility fire, medical gases, and life safety.',
  },
  {
    name: 'UK',
    region: 'Europe & UK',
    authority: 'HSE in Great Britain and HSENI in Northern Ireland',
    constructionRules:
      'Construction (Design and Management) (CDM) Regulations 2015 in Great Britain and CDM Regulations (Northern Ireland) 2016 in Northern Ireland, alongside Work at Height Regulations 2005.',
    healthcareRules:
      'In Great Britain: Health and Safety at Work etc. Act 1974, COSHH Regulations 2002, and Health and Safety (Sharp Instruments in Healthcare) Regulations 2013. Northern Ireland applies its equivalent separate legislation.',
  },
  {
    name: 'Canada',
    region: 'Asia-Pacific & Americas',
    authority: 'Provincial or territorial OHS regulator (e.g., Ontario Ministry of Labour / provincial WCB)',
    constructionRules:
      'Apply the local provincial or territorial OHS Act and construction regulations (for example, Ontario O. Reg. 213/91, Construction Projects).',
    healthcareRules:
      'Apply the local provincial or territorial OHS legislation for healthcare workplaces (for example, Ontario O. Reg. 67/93, Health Care and Residential Facilities).',
  },
  {
    name: 'Australia',
    region: 'Asia-Pacific & Americas',
    authority: 'State, territory, or Commonwealth WHS regulator (Victoria: WorkSafe Victoria)',
    constructionRules:
      'Applicable Work Health and Safety (WHS) Act and Regulations and local construction code of practice. In Victoria, apply the Occupational Health and Safety Act 2004 and related OHS Regulations.',
    healthcareRules:
      'Local WHS or OHS laws cover worker safety. Apply the National Safety and Quality Health Service (NSQHS) Standards where applicable for healthcare facility accreditation and infection/clinical safety.',
  },
  {
    name: 'China',
    region: 'Asia-Pacific & Americas',
    authority: 'Emergency management & construction authorities (workplace/project safety) and health authorities (facilities)',
    constructionRules:
      'Work Safety Law of the PRC and Regulations on Work Safety Management of Construction Projects (State Council Order No. 393).',
    healthcareRules:
      'Basic Medical and Health Care and Health Promotion Law and Regulations on the Administration of Medical Institutions.',
  },
  {
    name: 'Japan',
    region: 'Asia-Pacific & Americas',
    authority: 'Ministry of Health, Labour and Welfare (MHLW) and Labour Standards Inspection Offices',
    constructionRules:
      'Industrial Safety and Health Act and Ordinance on Industrial Safety and Health.',
    healthcareRules:
      'Industrial Safety and Health Act for occupational worker safety, and the Medical Care Act for healthcare facility governance and safety.',
  },
  {
    name: 'Malaysia',
    region: 'Asia-Pacific & Americas',
    authority: 'Department of Occupational Safety and Health (DOSH) and Ministry of Health (MOH)',
    constructionRules:
      'Occupational Safety and Health Act 1994 (Act 514, as amended) and Occupational Safety and Health (Construction Work) (Design and Management) Regulations 2024.',
    healthcareRules:
      'Occupational Safety and Health Act 1994 (Act 514) for worker safety and the Private Healthcare Facilities and Services Act 1998 (Act 586) for private healthcare facilities.',
  },
  {
    name: 'Singapore',
    region: 'Asia-Pacific & Americas',
    authority: 'Ministry of Manpower (MOM) and Ministry of Health (MOH)',
    constructionRules:
      'Workplace Safety and Health (WSH) Act and WSH (Construction) Regulations 2007.',
    healthcareRules:
      'Workplace Safety and Health (WSH) Act and applicable regulations for worker safety, plus the Healthcare Services Act 2020 for facility licensing and clinical safety.',
  },
  {
    name: 'Bahrain',
    region: 'Middle East',
    authority: 'Ministry of Labour and National Health Regulatory Authority (NHRA)',
    constructionRules:
      'Ministerial Order No. 8 of 2013 on occupational safety and Ministerial Order No. 4 of 2014 for building, construction, and civil engineering.',
    healthcareRules:
      'National Health Regulatory Authority (NHRA) Decision No. 2 of 2019 on technical and engineering requirements for healthcare facilities.',
  },
  {
    name: 'Cyprus',
    region: 'Europe & UK',
    authority: 'Department of Labour Inspection and Ministry of Health',
    constructionRules:
      'Department of Labour Inspection Safety and Health at Work legislation and regulations for temporary or mobile construction sites.',
    healthcareRules:
      'Private Hospitals (Control of Establishment and Operation) Law 90(I)/2001 for private hospitals, alongside Safety and Health at Work legislation.',
  },
  {
    name: 'Egypt',
    region: 'Middle East',
    authority: 'Ministry of Labour and Ministry of Health',
    constructionRules:
      'Labour Law No. 14 of 2025 and applicable implementing decisions published by the Ministry of Labour.',
    healthcareRules:
      'Medical Establishments Law No. 51 of 1981 (as amended) for facility licensing and Law No. 13 of 2025 for medical liability and patient safety.',
  },
  {
    name: 'Iran',
    region: 'Middle East',
    authority: 'Ministry of Cooperatives, Labour and Social Welfare & Ministry of Health',
    constructionRules:
      'Labour Code occupational protection provisions and Safety Regulations for Construction Workplaces.',
    healthcareRules:
      'Law on Regulations Concerning Medical, Pharmaceutical, Food and Beverage Affairs (as amended) and Ministry of Health licensing requirements for the facility type.',
  },
  {
    name: 'Iraq',
    region: 'Middle East',
    authority: 'Ministry of Labour and Social Affairs & Ministry of Health',
    constructionRules:
      'Labour Law No. 37 of 2015, Chapter XIII on occupational safety, health, and labour inspection.',
    healthcareRules:
      'Private Health Institutions Law No. 25 of 2015 for private facilities alongside Chapter XIII occupational safety provisions.',
  },
  {
    name: 'Israel',
    region: 'Middle East',
    authority: 'Ministry of Labor (OSH Administration) and Ministry of Health',
    constructionRules:
      'Safety at Work Ordinance and Safety at Work (Construction Work) Regulations, including current Ministry of Labor construction safety updates and effective dates.',
    healthcareRules:
      'Ministry of Health Medical Facilities Licensing requirements for the facility type alongside the Safety at Work Ordinance.',
  },
  {
    name: 'Jordan',
    region: 'Middle East',
    authority: 'Ministry of Labour and Ministry of Health',
    constructionRules:
      'Labour Law No. 8 of 1996 and Regulation No. 31 of 2023 on occupational safety, health, and prevention of occupational hazards.',
    healthcareRules:
      'Ministry of Health health institution licensing requirements, including the private hospital licensing process, plus Regulation No. 31 of 2023 for worker safety.',
  },
  {
    name: 'Kuwait',
    region: 'Middle East',
    authority: 'Public Authority for Manpower, Ministry of Health, and Municipal Authorities',
    constructionRules:
      'Private Sector Labour Law No. 6 of 2010 and applicable occupational safety decisions from the Public Authority for Manpower.',
    healthcareRules:
      'Ministry of Health private hospital licensing requirements and applicable municipal fire and building approvals.',
  },
  {
    name: 'Lebanon',
    region: 'Middle East',
    authority: 'Ministry of Labour and Ministry of Public Health',
    constructionRules:
      'Lebanese Labour Code and Decree No. 11802 of 2004 on occupational prevention, safety, and health.',
    healthcareRules:
      'Ministry of Public Health hospital establishment and operating licences alongside Decree No. 11802 of 2004.',
  },
  {
    name: 'Oman',
    region: 'Middle East',
    authority: 'Ministry of Labour and Ministry of Health',
    constructionRules:
      'Labour Law (Royal Decree No. 53 of 2023) and applicable occupational safety rules (confirm how Ministerial Decision No. 286/2008 applies alongside current implementing rules).',
    healthcareRules:
      'Ministry of Health Licensing Regulations for Private Health Establishments alongside Labour Law OSH rules.',
  },
  {
    name: 'State of Palestine',
    region: 'Middle East',
    authority: 'Ministry of Labour and Ministry of Health',
    constructionRules:
      'Labour Law No. 7 of 2000, including occupational safety and health provisions; confirm which local rules and authorities apply to the project location.',
    healthcareRules:
      'Public Health Law No. 20 of 2004 and applicable Ministry of Health facility requirements.',
  },
  {
    name: 'Qatar',
    region: 'Middle East',
    authority: 'Ministry of Labour and Ministry of Public Health',
    constructionRules:
      'Labour Law No. 14 of 2004 and Ministerial Decision No. 20 of 2005 on workplace hazard precautions.',
    healthcareRules:
      'Law No. 11 of 1982 regulating medical treatment institutions and current Ministry of Public Health licensing requirements.',
  },
  {
    name: 'Saudi Arabia',
    region: 'Middle East',
    authority: 'Ministry of Human Resources and Social Development (HRSD) and Ministry of Health / Civil Defense',
    constructionRules:
      'Saudi Labor Law occupational hazard provisions, applicable occupational safety regulations, and the HRSD construction-site preventive measures manual.',
    healthcareRules:
      'Law of Private Health Institutions for private facilities and Saudi Fire Protection Code (SBC 801) for applicable fire and life safety requirements.',
  },
  {
    name: 'Syria',
    region: 'Middle East',
    authority: 'Competent Labour Authority and Ministry of Health',
    constructionRules:
      'Legislative Decree No. 28 of 2010 on occupational safety and health (confirm current implementing rules with the competent authority).',
    healthcareRules:
      'Legislative Decree No. 42 of 2012 for medical laboratories alongside current hospital licensing instruments and Decree No. 28 of 2010.',
  },
  {
    name: 'Türkiye',
    region: 'Middle East',
    authority: 'Ministry of Labour and Social Security and Ministry of Health',
    constructionRules:
      'Occupational Health and Safety Law No. 6331 and the Regulation on Occupational Health and Safety in Construction Works.',
    healthcareRules:
      'Private Hospitals Regulation (published 30 January 2025) for private facilities, with Law No. 6331 governing occupational safety within its scope.',
  },
  {
    name: 'UAE',
    region: 'Middle East',
    authority: 'MOHRE, Emirate OSH/Health Authorities (Dubai DHA/Municipality, Abu Dhabi ADPHC/DOH), and Civil Defense',
    constructionRules:
      'MOHRE Ministerial Resolution No. 44 of 2022 (as amended), plus applicable emirate or free-zone rules such as Dubai Code of Construction Safety Practice and Abu Dhabi ADOSH-SF.',
    healthcareRules:
      'Applicable emirate health authority standards (such as DHA standards in Dubai or DOH in Abu Dhabi) and the UAE Fire and Life Safety Code of Practice.',
  },
  {
    name: 'Yemen',
    region: 'Middle East',
    authority: 'Ministry of Social Affairs and Labour and Ministry of Public Health and Population',
    constructionRules:
      'Labour Code, Act No. 5 of 1995, including workplace safety provisions (confirm current local implementation and enforcement).',
    healthcareRules:
      'Law No. 60 of 1999 on private medical and health facilities and applicable local licensing requirements.',
  },
];

export function findCountryRule(input: string | undefined | null): CountryRuleProfile | null {
  const cleaned = (input || '').trim().toLowerCase();
  if (!cleaned) return null;
  return (
    COUNTRY_SAFETY_RULES.find(
      (c) =>
        c.name.toLowerCase() === cleaned ||
        (cleaned === 'turkey' && c.name === 'Türkiye') ||
        (cleaned === 'turkiye' && c.name === 'Türkiye') ||
        (cleaned === 'united states' && c.name === 'USA') ||
        (cleaned === 'united kingdom' && c.name === 'UK') ||
        (cleaned === 'palestine' && c.name === 'State of Palestine') ||
        (cleaned === 'united arab emirates' && c.name === 'UAE')
    ) || null
  );
}
