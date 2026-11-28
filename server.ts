import "dotenv/config";
import crypto from "node:crypto";
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import express from "express";
import type { NextFunction, Request, Response } from "express";
import multer from "multer";
import { createPartFromUri, GoogleGenAI, ThinkingLevel, Type } from "@google/genai";
import type { Part } from "@google/genai";
import { createServer as createViteServer } from "vite";
import { findCountryRule } from "./src/data/countries.ts";
import type { CountryRuleProfile } from "./src/data/countries.ts";

const PORT =
  process.env.NODE_ENV === "production" ? Number(process.env.PORT) || 3000 : 3000;
const MODEL_NAME = "gemini-4-hydrogen";
const FALLBACK_MODEL_NAME = "gemini-3.1-flash-lite";
const MAX_UPLOAD_BYTES = 45 * 1024 * 1024; // 45 MB cap

const ALLOWED_IMAGE_MIMES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "image/gif",
  "image/heic",
  "image/heif",
]);

const ALLOWED_VIDEO_MIMES = new Set([
  "video/mp4",
  "video/webm",
  "video/quicktime",
  "video/x-msvideo",
  "video/mpeg",
]);

const EXT_TO_MIME: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".heic": "image/heic",
  ".heif": "image/heif",
  ".mp4": "video/mp4",
  ".m4v": "video/mp4",
  ".webm": "video/webm",
  ".mov": "video/quicktime",
  ".avi": "video/x-msvideo",
  ".mpeg": "video/mpeg",
};

function resolveMediaMime(mimetype: string, originalname: string): string | null {
  const lowerMime = (mimetype || "").toLowerCase().trim();
  if (lowerMime === "image/jpg") return "image/jpeg";
  if (ALLOWED_IMAGE_MIMES.has(lowerMime) || ALLOWED_VIDEO_MIMES.has(lowerMime)) {
    return lowerMime;
  }
  const ext = path.extname(originalname || "").toLowerCase();
  if (EXT_TO_MIME[ext]) {
    return EXT_TO_MIME[ext];
  }
  return null;
}

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY_MISSING");
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

const uploadDir = path.join(os.tmpdir(), "siteguard-uploads");
fs.mkdirSync(uploadDir, { recursive: true });

const upload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, uploadDir),
    filename: (_req, file, cb) => {
      const ext = path.extname(file.originalname).replace(/[^a-zA-Z0-9.]/g, "").slice(0, 10);
      cb(null, `${crypto.randomUUID()}${ext}`);
    },
  }),
  limits: {
    fileSize: MAX_UPLOAD_BYTES,
    files: 1,
  },
  fileFilter: (_req, file, cb) => {
    const resolved = resolveMediaMime(file.mimetype, file.originalname);
    if (resolved) {
      cb(null, true);
    } else {
      cb(new Error("UNSUPPORTED_MEDIA_TYPE"));
    }
  },
});

const inspectionResponseSchema = {
  type: Type.OBJECT,
  properties: {
    overallRisk: {
      type: Type.STRING,
      description: "Overall site risk rating: Critical, High, Moderate, or Low.",
    },
    stopWorkRequired: {
      type: Type.BOOLEAN,
      description: "True if an immediate life-safety or stop-work violation is observed.",
    },
    stopWorkReason: {
      type: Type.STRING,
      description: "Clear plain-English reason if stopWorkRequired is true; otherwise empty string.",
    },
    executiveSummary: {
      type: Type.STRING,
      description: "Plain, clear 2-3 sentence summary explaining what was found and what needs action.",
    },
    compliantObservations: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description:
        "2-5 short, plain-English bullets listing what IS done correctly in the photo/scene (e.g., 'Hard hats are worn by all workers', 'High-visibility vests worn on upper deck').",
    },
    requiredPpe: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: "Specific PPE items required for the observed task/activity.",
    },
    hazards: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          title: {
            type: Type.STRING,
            description:
              "Very short, simple 3-6 word name of what is not done (e.g., No safety harness, No barricades on edge, Uncapped sharp rebar).",
          },
          severity: {
            type: Type.STRING,
            description: "Exactly one of: Critical, High, Moderate.",
          },
          category: {
            type: Type.STRING,
            description:
              "Hazard domain: Fall Protection, Scaffolding, Impalement / Rebar, PPE, Electrical, Excavation, Cranes & Rigging, Confined Space, Silica / Health, Housekeeping, Fire & Patient Evacuation, Medical Oxygen & Utilities, Biomedical Waste & Infection, Radiation Safety, or Safety Permits & Statutory.",
          },
          description: {
            type: Type.STRING,
            description:
              "One short, simple sentence (under 15 words) stating clearly what is not done or missing.",
          },
          regulationRef: {
            type: Type.STRING,
            description:
              "Exact regulation/rulebook reference from the selected site country's authority and construction or healthcare rulebook (plus relevant international code if helpful).",
          },
          regulationDetail: {
            type: Type.STRING,
            description:
              "2-3 clear sentences explaining what the selected country's regulation requires and why it applies here.",
          },
          correctiveAction: {
            type: Type.STRING,
            description:
              "One simple, direct sentence (under 18 words) explaining clearly HOW to do it right.",
          },
          responsibleRole: {
            type: Type.STRING,
            description: "Role responsible for fixing it (e.g., Site Safety Officer, Scaffold Competent Person, Ironworker Foreman).",
          },
          boundingBox: {
            type: Type.OBJECT,
            description:
              "Normalized [0..1000] image coordinates locating this hazard in a photo, if inspecting an image.",
            properties: {
              ymin: { type: Type.INTEGER },
              xmin: { type: Type.INTEGER },
              ymax: { type: Type.INTEGER },
              xmax: { type: Type.INTEGER },
            },
          },
          timestampSeconds: {
            type: Type.INTEGER,
            description: "For video inspections, integer seconds where the hazard first appears.",
          },
          timestampLabel: {
            type: Type.STRING,
            description: "For video inspections, formatted MM:SS timestamp (e.g., 00:14).",
          },
        },
        required: [
          "title",
          "severity",
          "category",
          "description",
          "regulationRef",
          "regulationDetail",
          "correctiveAction",
          "responsibleRole",
        ],
      },
    },
  },
  required: [
    "overallRisk",
    "stopWorkRequired",
    "stopWorkReason",
    "executiveSummary",
    "compliantObservations",
    "requiredPpe",
    "hazards",
  ],
};

const SAFETY_REFERENCE_KNOWLEDGE = `
OFFICIAL REGULATORY & FIELD SAFETY MATRIX (CONSTRUCTION & HEALTHCARE):
1. USACE EM 385-1-1 (Effective 15 March 2024) & OSHA 29 CFR 1926 Subpart M (§1926.501) / ANSI Z359:
   - Fall Protection (§21): Mandatory >= 6 ft (1.8 m) above lower level or above dangerous equipment. Requires guardrails (42 in +/- 3 in top rail, 21 in mid-rail, 3.5 in toe-board), safety nets, or full-body harness + shock-absorbing lanyard/SRL tied off to >= 5,000 lbf (22.2 kN) anchor. 100% continuous tie-off required; body belts prohibited for fall arrest; rescue plan verified before work starts.
2. Scaffolding & Aerial Lifts (§22 / OSHA Subpart L §1926.451 / ANSI A92):
   - Full planking across working deck (<= 1 in gap between planks, <= 14 in gap to face). Base plates & mudsills on firm level ground. Guardrails & toe-boards on all open sides >= 6 ft (USACE) / >= 10 ft (OSHA). Daily pre-shift Green/Yellow/Red tag by Competent Person. No climbing cross-braces. Boom lifts require 100% harness tie-off to manufacturer anchor.
3. Concrete, Masonry & Rebar (§27 / OSHA Subpart Q §1926.701):
   - All protruding rebar onto which a worker could fall must have steel-reinforced impalement caps or timber troughs. Tall vertical rebar cages > 6 ft must be guyed/braced.
4. Personal Protective Equipment (§05 / OSHA Subpart E / ANSI Z89.1, Z87.1, 107):
   - ANSI Z89.1 Type I/II hard hats (chin straps at height/wind); ANSI/ISEA 107 Class 2 or 3 high-visibility vests around heavy equipment, cranes, or traffic; Z87+ eye/face protection for grinding/cutting; ASTM F2413 safety-toe boots.
5. Excavations & Demolition (§25 / OSHA Subpart P §1926.651–.652):
   - Locate underground services, barricade area, protective system (sloping, benching, shoring, trench box) mandatory at >= 5 ft depth. Egress ladder within 25 ft lateral travel for trenches >= 4 ft deep. Spoil piles and equipment >= 2 ft back from edge. Recheck after rain or ground changes; confirm approved demolition sequence and temporary supports before work starts.
6. Electrical Safety, LOTO, Cranes & Heavy Equipment (§11, §12, §16, §18 / OSHA Subpart K & CC / NFPA 70E):
   - 100% GFCI protection on 120V temporary circuits, proper earthing, elevated undamaged cords, personal lock + tag + zero-energy verification before servicing. Minimum 10–20 ft clearance from overhead powerlines. Certified crane operator/rigger, lift plan, swing radius barricade, zero personnel under suspended loads, separate pedestrian routes from mobile plant.
7. Silica, Confined Space & Hot Work (§06, §34 / OSHA §1926.1153 / NFPA 51B):
   - Wet cutting or HEPA dust shroud + respiratory PPE for concrete/silica dust; 4-gas atmospheric test + entry permit + standby attendant + retrieval rescue for confined spaces; hot work permit + 35 ft combustible clearance + extinguisher + fire watch.

8. TAMIL NADU, INDIA — CONSTRUCTION & HEALTHCARE DUTIES (As of 27 November 2026):
   - Core Safety Engineer Duty: Verify hazards are controlled before work starts, inspect controls during work, and track corrective actions to closure. On immediate danger: pause work, secure area, escalate via emergency procedure, verify controls before resuming.
   - Tamil Nadu Construction Law: OSHWC Code, 2020 (in force 21 Nov 2025) Section 22 requires employers to appoint Safety Officers for building/construction work employing >= 250 workers. Confirm Centre vs State appropriate government: Central Rules, 2026 apply for Central jurisdiction; for State jurisdiction confirm with Tamil Nadu DISH (published 2022 TN rules are a draft; earlier TN Building & Construction Workers Rules continue under savings provision where consistent). Verify pre-work risk assessment/method, contractor induction, worker understanding in a language they follow, high-risk permits, dust/noise/heat, drinking water/toilets/first aid, and timely authority incident reporting.
   - Tamil Nadu Hospitals, Clinics & Diagnostic Centres: Verify registration under Tamil Nadu Clinical Establishments (Regulation) Act & Rules, building fire approvals, TNPCB biomedical waste authorization, and AERB consent for regulated radiation equipment. Follow MoHFW 2026 Fire & Life Safety Guidelines and NCDC Infection Prevention Guidelines.
     * Fire & Evacuation: Clear exits/corridors/fire-vehicle access; fire doors, alarms, emergency lighting, firefighting systems; drills covering ICU, neonatal & life-support patients.
     * Medical Oxygen & Critical Utilities: Secure oxygen cylinders, control ignition, maintain medical gas systems & backup power; coordinate any patient-care utility shutdown with clinical & engineering teams.
     * Infection Prevention & Staff Exposure: Hand hygiene, PPE, isolation, cleaning, and clear reporting/prompt clinical assessment for needlestick or splash exposures.
     * Biomedical Waste Segregation (CPCB / TNPCB): Yellow = anatomical & soiled waste; Red = contaminated recyclable plastics; White translucent puncture-resistant = sharps (needles/blades); Blue = glassware & metallic implants; plus secure storage & authorized facility handover records.
     * Radiation Safety: Current AERB consent, shielding, warning signs, controlled access, and staff dose monitoring.
   - OPERATING HOSPITAL CONSTRUCTION (DUAL-CONTROL RULE): When construction takes place inside an operating hospital, apply BOTH construction and healthcare controls: coordinate dust barriers and ventilation precautions with infection control, keep patient & emergency routes clear, and get pre-work sign-off from hospital engineering and clinical teams for any fire-system, power, or medical-gas interruption.

9. INTERNATIONAL STANDARDS (CONSTRUCTION & HEALTHCARE):
   - ISO 45001:2018 applies to both sectors: maintain legal/permit register, Hierarchy of Controls (eliminate/control at source before PPE), risk assessment/training/inspection/incident records, and stop-work authority.
   - International Construction: ILO Safety & Health in Construction Code of Practice (2022), ILO Convention C167 (subject to national implementation), CDM 2015 (Great Britain), OSHA 29 CFR 1926.
   - International Healthcare: WHO Standard Precautions & WHO–ILO Health Worker Safety Guide (infection prevention, sharps, patient handling, chemicals, slips, workplace violence); NFPA 101 Life Safety Code & NFPA 99 Health Care Facilities Code (fire, assisted/life-support evacuation, medical gas alarms, cylinder storage, emergency power, utility shutdowns); WHO Healthcare Waste Guidance; IAEA GSR Part 3 & SSG-46 (radiation shielding, access, signage, dosimetry).

SYSTEMATIC AUDIT CHECKLIST:
Scan systematically for: (1) Fall protection harnesses, guardrails & rescue plans, (2) Scaffold planking, tags, base plates & edge protection, (3) Exposed uncapped rebar & excavation/demolition stability, (4) Hard hats, high-vis vests, eyewear & boots, (5) Cranes, suspended loads & vehicle/pedestrian separation, (6) Electrical GFCI/earthing, hot work & confined space permits/gas tests, (7) Dust, noise, heat & worker welfare, (8) Healthcare & operating-hospital controls: fire exits, ICU/patient evacuation routes, medical oxygen securing, infection dust barriers, Yellow/Red/White/Blue biomedical waste segregation, and AERB/IAEA radiation safety.
`;

function buildSystemInstruction(mode: string, countryProfile: CountryRuleProfile): string {
  const countryDirective = [
    `ACTIVE SITE COUNTRY & MANDATORY REGULATORY FRAMEWORK (${countryProfile.name}):`,
    `- Country: ${countryProfile.name}`,
    `- Safety Authority: ${countryProfile.authority}`,
    `- Construction Rulebook: ${countryProfile.constructionRules}`,
    `- Healthcare Rulebook: ${countryProfile.healthcareRules}`,
    `CRITICAL JURISDICTION REQUIREMENT: Evaluate all observed work, hazards, and remedies strictly according to ${countryProfile.name}'s safety rules listed above. Every hazard's regulationRef and regulationDetail MUST cite ${countryProfile.name}'s exact applicable law, rulebook, and authority (using Construction rules for construction work, Healthcare rules for medical facilities, or BOTH when construction happens inside an operating healthcare facility). Do NOT default to another country's domestic law (for example, do not cite OSHA 1926 for a UK, UAE, or India site unless clearly noted only as secondary international context).`,
  ].join("\n");

  return [
    "You are a Site Safety Inspector helping crews quickly understand: (1) what is done correctly, (2) what is not done, and (3) how to do it properly.",
    countryDirective,
    SAFETY_REFERENCE_KNOWLEDGE,
    "CRITICAL STYLE RULES FOR SIMPLICITY:",
    "- Always list 2-5 simple things that ARE done right in compliantObservations (e.g., 'Hard hats are worn', 'Scaffold deck has wood planks').",
    "- For each hazard, keep title ultra-simple (3-6 words like 'No safety harness', 'No barricades on edge', 'Uncapped vertical rebar').",
    "- Keep description (what is not done) to 1 short everyday-words sentence under 15 words.",
    "- Keep correctiveAction (how to do it) to 1 clear practical step under 18 words (e.g., 'Wear a full-body harness and clip it to a strong overhead anchor before climbing.').",
    "- Keep executiveSummary to 1 short simple sentence.",
    `- Put ${countryProfile.name}'s official rule citation in regulationRef and plain-English explanation in regulationDetail for the collapsible reference section below.`,
    mode === "image"
      ? "For photo inspections, inspect the whole photo carefully and provide normalized boundingBox coordinates (0 to 1000 scale for ymin, xmin, ymax, xmax) for each issue."
      : mode === "video"
        ? "For video inspections, examine the entire clip chronologically and include timestampSeconds and timestampLabel (MM:SS) for when each issue appears."
        : "For scenario inspections, list what is safe, what is not done, and simple steps on how to fix each issue.",
    "Report only findings supported by visible or described evidence.",
  ].join("\n\n");
}

function sanitizeText(val: unknown, maxLen: number): string {
  if (typeof val !== "string") return "";
  return val.trim().slice(0, maxLen);
}

function normalizeBoundingBox(box: unknown) {
  if (!box || typeof box !== "object") return undefined;
  const b = box as Record<string, unknown>;
  const ymin = Number(b.ymin);
  const xmin = Number(b.xmin);
  const ymax = Number(b.ymax);
  const xmax = Number(b.xmax);
  if (
    !Number.isFinite(ymin) ||
    !Number.isFinite(xmin) ||
    !Number.isFinite(ymax) ||
    !Number.isFinite(xmax)
  ) {
    return undefined;
  }
  const clampedYmin = Math.max(0, Math.min(990, Math.round(ymin)));
  const clampedXmin = Math.max(0, Math.min(990, Math.round(xmin)));
  const clampedYmax = Math.max(clampedYmin + 10, Math.min(1000, Math.round(ymax)));
  const clampedXmax = Math.max(clampedXmin + 10, Math.min(1000, Math.round(xmax)));
  return {
    ymin: clampedYmin,
    xmin: clampedXmin,
    ymax: clampedYmax,
    xmax: clampedXmax,
  };
}

async function waitForGeminiFileActive(ai: GoogleGenAI, fileName: string) {
  const maxAttempts = 30;
  for (let i = 0; i < maxAttempts; i++) {
    const fileInfo = await ai.files.get({ name: fileName });
    if (fileInfo.state === "ACTIVE") {
      return fileInfo;
    }
    if (fileInfo.state === "FAILED") {
      throw new Error("GEMINI_FILE_PROCESSING_FAILED");
    }
    await new Promise((resolve) => setTimeout(resolve, 1500));
  }
  throw new Error("GEMINI_FILE_PROCESSING_TIMEOUT");
}

function mapGeminiError(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  if (raw === "GEMINI_API_KEY_MISSING") {
    return {
      status: 500,
      message:
        "Gemini API key is not configured on the server. Add GEMINI_API_KEY in Settings > Secrets.",
    };
  }
  if (
    raw.includes("API_KEY_INVALID") ||
    raw.includes("PERMISSION_DENIED") ||
    raw.includes("UNAUTHENTICATED") ||
    raw.includes("401") ||
    raw.includes("403")
  ) {
    return {
      status: 502,
      message:
        "Gemini API key was rejected or lacks permission on the server. Please verify GEMINI_API_KEY in Settings > Secrets.",
    };
  }
  if (raw.includes("RESOURCE_EXHAUSTED") || raw.includes("429")) {
    return {
      status: 429,
      message: "AI quota limit reached. Please wait a moment and try again.",
    };
  }
  if (raw === "GEMINI_FILE_PROCESSING_FAILED" || raw === "GEMINI_FILE_PROCESSING_TIMEOUT") {
    return {
      status: 502,
      message: "Video processing timed out or failed upstream. Try a shorter MP4/WebM clip.",
    };
  }
  if (raw.includes("NOT_FOUND") || raw.includes("404")) {
    return {
      status: 502,
      message: "Inspection model endpoint was not found upstream. Please retry.",
    };
  }
  if (raw.includes("INVALID_ARGUMENT") || raw.includes("400")) {
    return {
      status: 400,
      message: "This image or file format could not be processed. Try saving as JPG or PNG and re-uploading.",
    };
  }
  if (raw.includes("UNAVAILABLE") || raw.includes("503") || raw.includes("high demand")) {
    return {
      status: 503,
      message: "The AI inspection service is temporarily busy. Please wait a moment and try again.",
    };
  }
  if (
    raw.includes("fetch failed") ||
    raw.includes("ECONNREFUSED") ||
    raw.includes("ETIMEDOUT")
  ) {
    return {
      status: 504,
      message: "Connection to the AI inspection service timed out. Please retry.",
    };
  }
  return {
    status: 500,
    message: "Safety inspection analysis failed. Please try again.",
  };
}

function isRetryableError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  return (
    msg.includes("503") ||
    msg.includes("500") ||
    msg.includes("429") ||
    msg.includes("UNAVAILABLE") ||
    msg.includes("high demand") ||
    msg.includes("ETIMEDOUT") ||
    msg.includes("AbortError") ||
    msg.includes("ECONNRESET") ||
    msg.includes("INVALID_MODEL_JSON")
  );
}

function withTimeout<T>(fn: (signal: AbortSignal) => Promise<T>, ms: number): Promise<T> {
  const controller = new AbortController();
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => {
      controller.abort();
      reject(new Error("ETIMEDOUT_UPSTREAM"));
    }, ms);
    fn(controller.signal).then(
      (val) => {
        clearTimeout(timer);
        resolve(val);
      },
      (err) => {
        clearTimeout(timer);
        reject(err);
      }
    );
  });
}

function parseModelJson(rawText: string | undefined): Record<string, unknown> {
  const cleaned = (rawText ?? "")
    .trim()
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();

  if (!cleaned) {
    throw new Error("INVALID_MODEL_JSON");
  }

  try {
    return JSON.parse(cleaned) as Record<string, unknown>;
  } catch {
    const firstBrace = cleaned.indexOf("{");
    const lastBrace = cleaned.lastIndexOf("}");
    if (firstBrace !== -1 && lastBrace > firstBrace) {
      try {
        return JSON.parse(cleaned.slice(firstBrace, lastBrace + 1)) as Record<string, unknown>;
      } catch {
        throw new Error("INVALID_MODEL_JSON");
      }
    }
    throw new Error("INVALID_MODEL_JSON");
  }
}

async function runWithModelFallback<T>(
  fn: (modelName: string, thinkingLevel: ThinkingLevel, signal: AbortSignal) => Promise<T>,
  primaryTimeoutMs: number,
  fallbackTimeoutMs: number
): Promise<T> {
  const plan: Array<{
    model: string;
    thinkingLevel: ThinkingLevel;
    timeoutMs: number;
    delayBeforeMs: number;
  }> = [
    {
      model: MODEL_NAME,
      thinkingLevel: ThinkingLevel.MEDIUM,
      timeoutMs: primaryTimeoutMs,
      delayBeforeMs: 0,
    },
    {
      model: MODEL_NAME,
      thinkingLevel: ThinkingLevel.LOW,
      timeoutMs: Math.min(primaryTimeoutMs, 40000),
      delayBeforeMs: 600,
    },
    {
      model: FALLBACK_MODEL_NAME,
      thinkingLevel: ThinkingLevel.MINIMAL,
      timeoutMs: fallbackTimeoutMs,
      delayBeforeMs: 1200,
    },
  ];

  let lastError: unknown;
  for (let i = 0; i < plan.length; i++) {
    const step = plan[i];
    if (step.delayBeforeMs > 0) {
      await new Promise((resolve) => setTimeout(resolve, step.delayBeforeMs));
    }
    const started = Date.now();
    try {
      return await withTimeout(
        (signal) => fn(step.model, step.thinkingLevel, signal),
        step.timeoutMs
      );
    } catch (err) {
      lastError = err;
      const elapsed = Date.now() - started;
      const msg = err instanceof Error ? err.message : String(err);
      const willRetry = i < plan.length - 1 && isRetryableError(err);
      if (willRetry) {
        console.log(
          `[Gemini retry ${i + 1}/${plan.length}] model=${step.model} elapsed=${elapsed}ms reason=${msg}`
        );
        continue;
      }
      console.error(
        `[Gemini attempt ${i + 1}/${plan.length}] model=${step.model} failed after ${elapsed}ms: ${msg}`
      );
      throw err;
    }
  }
  throw lastError;
}

interface InspectionJobParams {
  mode: "image" | "video" | "use-case";
  countryProfile: CountryRuleProfile;
  inspectorRole: string;
  siteZone: string;
  engineerNotes: string;
  useCaseText: string;
  uploadedFilePath?: string;
  uploadedOriginalName?: string;
  resolvedMime: string | null;
}

interface InspectionJobRecord {
  status: "processing" | "completed" | "failed";
  createdAt: number;
  report?: Record<string, unknown>;
  error?: string;
  errorStatus?: number;
}

const inspectionJobs = new Map<string, InspectionJobRecord>();

function pruneExpiredJobs() {
  const cutoff = Date.now() - 15 * 60 * 1000;
  for (const [id, job] of inspectionJobs.entries()) {
    if (job.createdAt < cutoff) {
      inspectionJobs.delete(id);
    }
  }
}

async function executeInspectionJob(params: InspectionJobParams): Promise<Record<string, unknown>> {
  const {
    mode,
    countryProfile,
    inspectorRole,
    siteZone,
    engineerNotes,
    useCaseText,
    uploadedFilePath,
    uploadedOriginalName,
    resolvedMime,
  } = params;
  let geminiUploadedFileName: string | undefined;
  const standardFrameworkLabel = `${countryProfile.name} · ${countryProfile.authority}`;

  try {
    const ai = getGeminiClient();
    const parts: Part[] = [];
    let sourceLabel = "Field Scenario Description";

    if (uploadedFilePath && resolvedMime) {
      sourceLabel = sanitizeText(uploadedOriginalName, 120) || "Uploaded Site Media";
      if (ALLOWED_VIDEO_MIMES.has(resolvedMime)) {
        const uploaded = await ai.files.upload({
          file: uploadedFilePath,
          config: { mimeType: resolvedMime },
        });
        geminiUploadedFileName = uploaded.name;
        if (!uploaded.name) {
          throw new Error("GEMINI_FILE_PROCESSING_FAILED");
        }
        const activeFile = await waitForGeminiFileActive(ai, uploaded.name);
        if (!activeFile.uri) {
          throw new Error("GEMINI_FILE_PROCESSING_FAILED");
        }
        parts.push(createPartFromUri(activeFile.uri, resolvedMime));
      } else {
        const bytes = await fs.promises.readFile(uploadedFilePath);
        parts.push({
          inlineData: {
            mimeType: resolvedMime,
            data: bytes.toString("base64"),
          },
        });
      }
    }

    const promptLines = [
      `Site Country: ${countryProfile.name}`,
      `Safety Authority: ${countryProfile.authority}`,
      `Applicable Construction Rules (${countryProfile.name}): ${countryProfile.constructionRules}`,
      `Applicable Healthcare Rules (${countryProfile.name}): ${countryProfile.healthcareRules}`,
      inspectorRole ? `Inspector Role: ${inspectorRole}` : "",
      `Site / Zone: ${siteZone}`,
      `Audit Mode: ${mode.toUpperCase()}`,
    ].filter(Boolean);
    if (useCaseText) {
      promptLines.push(`Work Activity Description:\n${useCaseText}`);
    }
    if (engineerNotes) {
      promptLines.push(`Inspector Notes:\n${engineerNotes}`);
    }
    promptLines.push(
      `Inspect strictly under ${countryProfile.name}'s safety rules above. Return clear, plain-English findings, what is done right, what is not done, simple practical fixes, and ${countryProfile.name} regulation citations in regulationRef and regulationDetail.`
    );

    parts.push({ text: promptLines.join("\n\n") });

    const parsed = await runWithModelFallback(
      async (activeModel, thinkingLevel, abortSignal) => {
        const response = await ai.models.generateContent({
          model: activeModel,
          contents: { parts },
          config: {
            abortSignal,
            systemInstruction: buildSystemInstruction(mode, countryProfile),
            responseMimeType: "application/json",
            responseSchema: inspectionResponseSchema,
            thinkingConfig: { thinkingLevel },
          },
        });
        return parseModelJson(response.text);
      },
      mode === "video" ? 90000 : 55000,
      mode === "video" ? 75000 : 35000
    );

    const rawHazards = Array.isArray(parsed.hazards) ? parsed.hazards : [];
    const normalizedHazards = rawHazards.map((item, idx) => {
      const h = (item || {}) as Record<string, unknown>;
      const rawSeverity = sanitizeText(h.severity, 20);
      const severity =
        rawSeverity === "Critical" || rawSeverity === "High" || rawSeverity === "Moderate"
          ? rawSeverity
          : "High";

      const tsRaw = Number(h.timestampSeconds);
      const timestampSeconds =
        mode === "video" && Number.isFinite(tsRaw) && tsRaw >= 0
          ? Math.round(tsRaw)
          : undefined;

      return {
        id: `hz-${idx + 1}-${crypto.randomUUID().slice(0, 6)}`,
        title: sanitizeText(h.title, 140) || `Observed Hazard #${idx + 1}`,
        severity,
        category: sanitizeText(h.category, 60) || "General Site Safety",
        description: sanitizeText(h.description, 600),
        regulationRef:
          sanitizeText(h.regulationRef, 180) || `${countryProfile.name} (${countryProfile.authority})`,
        regulationDetail: sanitizeText(h.regulationDetail, 800) || undefined,
        correctiveAction: sanitizeText(h.correctiveAction, 600),
        responsibleRole: sanitizeText(h.responsibleRole, 80) || "Site Safety Officer",
        boundingBox: mode === "image" ? normalizeBoundingBox(h.boundingBox) : undefined,
        timestampSeconds,
        timestampLabel:
          mode === "video"
            ? sanitizeText(h.timestampLabel, 16) ||
              (timestampSeconds !== undefined
                ? `${String(Math.floor(timestampSeconds / 60)).padStart(2, "0")}:${String(
                    timestampSeconds % 60
                  ).padStart(2, "0")}`
                : undefined)
            : undefined,
        status: "Open" as const,
      };
    });

    const rawRisk = sanitizeText(parsed.overallRisk, 20);
    const overallRisk =
      rawRisk === "Critical" ||
      rawRisk === "High" ||
      rawRisk === "Moderate" ||
      rawRisk === "Low"
        ? rawRisk
        : normalizedHazards.some((h) => h.severity === "Critical")
          ? "Critical"
          : normalizedHazards.length > 0
            ? "High"
            : "Low";

    return {
      id: `insp-${crypto.randomUUID().slice(0, 8)}`,
      createdAt: new Date().toISOString(),
      mode,
      country: countryProfile.name,
      inspectorRole: inspectorRole || undefined,
      siteZone,
      standardFramework: standardFrameworkLabel,
      sourceLabel,
      useCaseText: useCaseText || undefined,
      engineerNotes: engineerNotes || undefined,
      overallRisk,
      stopWorkRequired: Boolean(parsed.stopWorkRequired),
      stopWorkReason: sanitizeText(parsed.stopWorkReason, 400) || undefined,
      executiveSummary:
        sanitizeText(parsed.executiveSummary, 1200) ||
        "Inspection complete. Review detected findings and corrective actions below.",
      compliantObservations: Array.isArray(parsed.compliantObservations)
        ? parsed.compliantObservations
            .map((x) => sanitizeText(x, 220))
            .filter(Boolean)
            .slice(0, 10)
        : [],
      requiredPpe: Array.isArray(parsed.requiredPpe)
        ? parsed.requiredPpe
            .map((x) => sanitizeText(x, 120))
            .filter(Boolean)
            .slice(0, 12)
        : [],
      hazards: normalizedHazards,
    };
  } finally {
    if (uploadedFilePath) {
      fs.promises.unlink(uploadedFilePath).catch(() => undefined);
    }
    if (geminiUploadedFileName) {
      try {
        const ai = getGeminiClient();
        await ai.files.delete({ name: geminiUploadedFileName });
      } catch {
        // Best-effort cleanup of remote temporary video file
      }
    }
  }
}

function handleOptionalMediaUpload(req: Request, res: Response, next: NextFunction) {
  const contentType = req.headers["content-type"] || "";
  if (contentType.includes("multipart/form-data")) {
    upload.single("media")(req, res, (err: unknown) => {
      if (err) {
        const msg = err instanceof Error ? err.message : "";
        if (msg === "UNSUPPORTED_MEDIA_TYPE") {
          res.status(400).json({
            error:
              "Unsupported file format. Upload JPG, PNG, WEBP, or HEIC images, or MP4, WebM, MOV videos.",
          });
          return;
        }
        if (msg.includes("File too large")) {
          res.status(413).json({
            error: "Media file exceeds the 45 MB upload limit.",
          });
          return;
        }
        res.status(400).json({ error: "Invalid file upload request." });
        return;
      }
      next();
    });
  } else {
    next();
  }
}

function validateAndExtractJobParams(
  req: Request,
  res: Response
): InspectionJobParams | null {
  const uploadedFile = req.file;
  const body = (req.body || {}) as Record<string, unknown>;

  const resolvedMime = uploadedFile
    ? resolveMediaMime(uploadedFile.mimetype, uploadedFile.originalname)
    : null;

  if (uploadedFile && !resolvedMime) {
    fs.promises.unlink(uploadedFile.path).catch(() => undefined);
    res.status(400).json({
      error: "Unsupported media type. Please upload a JPG, PNG, WEBP, or MP4/WebM file.",
    });
    return null;
  }

  const rawMode = sanitizeText(body.mode, 20);
  const normalizedRawMode = rawMode === "scenario" ? "use-case" : rawMode;
  const mode: "image" | "video" | "use-case" =
    normalizedRawMode === "image" || normalizedRawMode === "video" || normalizedRawMode === "use-case"
      ? normalizedRawMode
      : resolvedMime
        ? ALLOWED_VIDEO_MIMES.has(resolvedMime)
          ? "video"
          : "image"
        : "use-case";

  const countryProfile = findCountryRule(sanitizeText(body.country, 80));
  if (!countryProfile) {
    if (uploadedFile?.path) {
      fs.promises.unlink(uploadedFile.path).catch(() => undefined);
    }
    res.status(400).json({
      error: "Please select the country the site belongs to before running a safety check.",
    });
    return null;
  }

  const inspectorRole = sanitizeText(body.inspectorRole, 60);
  const siteZone = sanitizeText(body.siteZone, 120) || "Unspecified Site Zone";
  const engineerNotes = sanitizeText(body.engineerNotes, 1500);
  const useCaseText = sanitizeText(body.useCaseText, 4000);

  if (!uploadedFile) {
    if (mode === "use-case") {
      if (useCaseText.length < 15) {
        res.status(400).json({
          error:
            "Please enter at least 15 characters describing the construction site scenario or activity.",
        });
        return null;
      }
    } else {
      res.status(400).json({
        error: "Please upload an image or video file, or switch to Scenario mode.",
      });
      return null;
    }
  }

  return {
    mode,
    countryProfile,
    inspectorRole,
    siteZone,
    engineerNotes,
    useCaseText,
    uploadedFilePath: uploadedFile?.path,
    uploadedOriginalName: uploadedFile?.originalname,
    resolvedMime,
  };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "2mb" }));

  const extraOrigins = (process.env.ALLOWED_ORIGIN || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  app.use("/api", (req: Request, res: Response, next: NextFunction) => {
    const origin = req.headers.origin;
    if (origin) {
      const isAllowed =
        origin === "https://syncddlabs.netlify.app" ||
        /^https:\/\/[a-z0-9-]+--syncddlabs\.netlify\.app$/i.test(origin) ||
        /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(origin) ||
        extraOrigins.includes(origin);
      if (isAllowed) {
        res.setHeader("Access-Control-Allow-Origin", origin);
        res.setHeader("Vary", "Origin");
        res.setHeader("Access-Control-Allow-Methods", "GET,POST,OPTIONS");
        res.setHeader("Access-Control-Allow-Headers", "Content-Type,Authorization");
      }
    }
    if (req.method === "OPTIONS") {
      res.status(204).end();
      return;
    }
    next();
  });

  app.get("/api/health", (_req: Request, res: Response) => {
    res.setHeader("Cache-Control", "no-store");
    res.json({ ok: true, apiKeyConfigured: Boolean(process.env.GEMINI_API_KEY) });
  });

  // Async start endpoint: returns 202 + jobId immediately so reverse proxies never time out
  app.post("/api/inspect/start", handleOptionalMediaUpload, (req: Request, res: Response) => {
    try {
      getGeminiClient();
    } catch (err) {
      if (req.file?.path) {
        fs.promises.unlink(req.file.path).catch(() => undefined);
      }
      const mapped = mapGeminiError(err);
      res.status(mapped.status).json({ error: mapped.message });
      return;
    }

    const params = validateAndExtractJobParams(req, res);
    if (!params) return;

    pruneExpiredJobs();
    const jobId = crypto.randomUUID();
    inspectionJobs.set(jobId, { status: "processing", createdAt: Date.now() });

    void executeInspectionJob(params)
      .then((report) => {
        inspectionJobs.set(jobId, {
          status: "completed",
          createdAt: Date.now(),
          report,
        });
      })
      .catch((err) => {
        console.error(`[/api/inspect/start job=${jobId}] error:`, err);
        const mapped = mapGeminiError(err);
        inspectionJobs.set(jobId, {
          status: "failed",
          createdAt: Date.now(),
          error: mapped.message,
          errorStatus: mapped.status,
        });
      });

    res.status(202).json({ jobId, status: "processing" });
  });

  app.get("/api/inspect/status/:jobId", (req: Request, res: Response) => {
    const jobId = sanitizeText(req.params.jobId, 80);
    const job = inspectionJobs.get(jobId);
    if (!job) {
      res.status(404).json({
        error: "Inspection job expired or was not found. Please start a new check.",
      });
      return;
    }
    res.setHeader("Cache-Control", "no-store");
    if (job.status === "processing") {
      res.json({ status: "processing" });
      return;
    }
    if (job.status === "completed") {
      res.json({ status: "completed", report: job.report });
      return;
    }
    res.status(job.errorStatus || 500).json({
      status: "failed",
      error: job.error || "Safety inspection analysis failed. Please try again.",
    });
  });

  // Synchronous endpoint retained for direct callers
  app.post("/api/inspect", handleOptionalMediaUpload, async (req: Request, res: Response) => {
    const params = validateAndExtractJobParams(req, res);
    if (!params) return;

    try {
      const report = await executeInspectionJob(params);
      res.json(report);
    } catch (err) {
      console.error("[/api/inspect] error:", err);
      const mapped = mapGeminiError(err);
      res.status(mapped.status).json({ error: mapped.message });
    }
  });

  app.post("/api/inspect/followup", async (req: Request, res: Response) => {
    try {
      const ai = getGeminiClient();
      const body = (req.body || {}) as Record<string, unknown>;
      const question = sanitizeText(body.question, 1500);
      if (question.length < 3) {
        res.status(400).json({ error: "Please enter a valid follow-up question." });
        return;
      }

      const countryProfile = findCountryRule(sanitizeText(body.country, 80));
      const reportContext = sanitizeText(
        typeof body.reportSummary === "string"
          ? body.reportSummary
          : JSON.stringify(body.reportSummary || {}),
        8000
      );

      const historyRaw = Array.isArray(body.history) ? body.history.slice(-8) : [];
      const historyLines = historyRaw
        .map((m) => {
          const msg = (m || {}) as Record<string, unknown>;
          const role = msg.role === "engineer" ? "Safety Engineer" : "Safety Advisor";
          return `${role}: ${sanitizeText(msg.content, 1000)}`;
        })
        .join("\n");

      const prompt = [
        countryProfile ? `Active Country Jurisdiction: ${countryProfile.name} (${countryProfile.authority})` : "",
        `Active Inspection Report Context:\n${reportContext}`,
        historyLines ? `Prior Conversation:\n${historyLines}` : "",
        `User Question:\n${question}`,
      ]
        .filter(Boolean)
        .join("\n\n");

      const countryDirective = countryProfile
        ? `\nACTIVE SITE COUNTRY (${countryProfile.name}):\n- Authority: ${countryProfile.authority}\n- Construction rules: ${countryProfile.constructionRules}\n- Healthcare rules: ${countryProfile.healthcareRules}\nBase your answer primarily on ${countryProfile.name}'s rules above.`
        : "";

      const answer = await runWithModelFallback(
        async (activeModel, _thinkingLevel, abortSignal) => {
          const fastThinking =
            activeModel === MODEL_NAME ? ThinkingLevel.LOW : ThinkingLevel.MINIMAL;
          const response = await ai.models.generateContent({
            model: activeModel,
            contents: prompt,
            config: {
              abortSignal,
              thinkingConfig: { thinkingLevel: fastThinking },
              systemInstruction: `You are a Senior Construction & Healthcare Safety Engineer at SYNCDD Labs SiteGuard. Give clear, scannable, practical field answers in plain English (short bullet steps when listing actions or toolbox talks) grounded in:${countryDirective}\n${SAFETY_REFERENCE_KNOWLEDGE}\nInclude exact thresholds (heights, clearances, permits, waste colour codes) and concise steps crews can follow immediately.`,
            },
          });
          return (
            response.text?.trim() ||
            "Unable to generate guidance for this question. Please rephrase and try again."
          );
        },
        40000,
        32000
      );

      res.json({ answer });
    } catch (err) {
      console.error("[/api/inspect/followup] error:", err);
      const mapped = mapGeminiError(err);
      res.status(mapped.status).json({ error: mapped.message });
    }
  });

  // Never let unknown or redirected /api/* requests fall through to Vite / index.html
  app.all("/api/*", (req: Request, res: Response) => {
    res.status(404).json({ error: `API endpoint not found: ${req.method} ${req.path}` });
  });

  // Express JSON error handler for malformed JSON bodies or middleware errors
  app.use((err: unknown, req: Request, res: Response, next: NextFunction) => {
    if (req.path.startsWith("/api/")) {
      const msg = err instanceof Error ? err.message : "Invalid API request.";
      res.status(400).json({ error: msg });
      return;
    }
    next(err);
  });

  const server = http.createServer(app);
  server.requestTimeout = 150000;
  server.headersTimeout = 65000;
  server.keepAliveTimeout = 65000;

  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        ws: { server },
      },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), "dist");
    app.use(express.static(distDir));
    app.get("*", (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, "index.html"));
    });
  }

  server.listen(PORT, "0.0.0.0", () => {
    console.log(`SiteGuard EM385 server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
