import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { deleteUser, reauthenticateWithPopup, type User } from 'firebase/auth';
import { db, googleProvider, handleFirestoreError, OperationType } from '../firebase';
import type {
  HazardItem,
  InspectionReport,
  InspectorRole,
  UserProfile,
} from '../types/safety';

export const USER_ROLE_OPTIONS: Array<{
  value: InspectorRole;
  label: string;
  description: string;
}> = [
  {
    value: 'Safety Engineer',
    label: 'Safety Engineer',
    description: 'Pre-work checks, hazard inspections, and corrective closure.',
  },
  {
    value: 'HSE Manager',
    label: 'HSE Manager',
    description: 'Site-wide compliance oversight, permits, and statutory reporting.',
  },
  {
    value: 'Site Supervisor',
    label: 'Site Supervisor',
    description: 'Crew coordination, toolbox talks, and daily deck/trench checks.',
  },
  {
    value: 'Project Engineer',
    label: 'Project Engineer',
    description: 'Engineering controls, temporary works, and method reviews.',
  },
  {
    value: 'Healthcare Safety Officer',
    label: 'Healthcare Safety Officer',
    description: 'Hospital fire, medical gas, infection, waste, and radiation safety.',
  },
  {
    value: 'Auditor / Inspector',
    label: 'Auditor / Inspector',
    description: 'Independent site compliance audits and regulatory verification.',
  },
  {
    value: 'Others',
    label: 'Others',
    description: 'Specify another site, clinical, or management role.',
  },
];

const VALID_ROLE_SET = new Set<string>(USER_ROLE_OPTIONS.map((r) => r.value));

export function normalizeRole(input: string | undefined | null): InspectorRole {
  if (input && VALID_ROLE_SET.has(input)) {
    return input as InspectorRole;
  }
  return 'Safety Engineer';
}

function clampStr(val: string | undefined | null, maxLen: number): string {
  return (val || '').trim().slice(0, maxLen);
}

function sanitizeId(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 128);
  return cleaned || `id-${Date.now()}`;
}

export function subscribeToUserProfile(
  uid: string,
  onData: (profile: UserProfile | null) => void,
  onError?: (err: unknown) => void
): () => void {
  const path = `users/${uid}`;
  const ref = doc(db, 'users', uid);

  return onSnapshot(
    ref,
    (snap) => {
      if (!snap.exists()) {
        onData(null);
        return;
      }
      const d = snap.data();
      onData({
        uid: typeof d.uid === 'string' ? d.uid : uid,
        displayName: typeof d.displayName === 'string' ? d.displayName : '',
        email: typeof d.email === 'string' ? d.email : '',
        photoURL: typeof d.photoURL === 'string' ? d.photoURL : '',
        role: normalizeRole(typeof d.role === 'string' ? d.role : undefined),
        customRole: typeof d.customRole === 'string' ? d.customRole : '',
        country: typeof d.country === 'string' ? d.country : '',
        organization: typeof d.organization === 'string' ? d.organization : '',
      });
    },
    (error) => {
      if (onError) {
        onError(error);
        return;
      }
      handleFirestoreError(error, OperationType.GET, path);
    }
  );
}

export async function saveUserProfile(
  user: User,
  input: {
    role: InspectorRole;
    customRole?: string;
    country: string;
    organization?: string;
    displayName?: string;
  }
): Promise<UserProfile> {
  const uid = sanitizeId(user.uid);
  const path = `users/${uid}`;
  const ref = doc(db, 'users', uid);

  const safeRole = normalizeRole(input.role);
  const safeCustomRole = safeRole === 'Others' ? clampStr(input.customRole, 60) : '';
  const safeCountry = clampStr(input.country, 60);
  const safeEmail = clampStr(user.email, 180) || 'user@example.com';
  const safeDisplayName = clampStr(input.displayName ?? user.displayName, 120);
  const safePhotoUrl = clampStr(user.photoURL, 500);
  const safeOrg = clampStr(input.organization, 120);

  if (safeCountry.length < 2) {
    throw new Error('Please select your site country.');
  }

  try {
    const snap = await getDoc(ref);
    const payload: Record<string, unknown> = {
      displayName: safeDisplayName,
      email: safeEmail,
      photoURL: safePhotoUrl,
      role: safeRole,
      customRole: safeCustomRole,
      country: safeCountry,
      organization: safeOrg,
      updatedAt: serverTimestamp(),
    };

    if (!snap.exists()) {
      await setDoc(ref, {
        uid,
        ...payload,
        createdAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, payload);
    }

    return {
      uid,
      displayName: safeDisplayName,
      email: safeEmail,
      photoURL: safePhotoUrl,
      role: safeRole,
      customRole: safeCustomRole,
      country: safeCountry,
      organization: safeOrg,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export function subscribeToUserInspections(
  uid: string,
  onData: (reports: InspectionReport[]) => void,
  onError?: (err: unknown) => void
): () => void {
  const path = `users/${uid}/inspections`;
  const q = query(
    collection(db, 'users', uid, 'inspections'),
    where('uid', '==', uid),
    limit(50)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const list: InspectionReport[] = snapshot.docs
        .map((docSnap) => {
          const d = docSnap.data();
          return {
            id: typeof d.id === 'string' ? d.id : docSnap.id,
            createdAt:
              typeof d.reportCreatedAt === 'string'
                ? d.reportCreatedAt
                : new Date().toISOString(),
            mode:
              d.mode === 'image' || d.mode === 'video' || d.mode === 'use-case'
                ? d.mode
                : 'use-case',
            country: typeof d.country === 'string' ? d.country : undefined,
            inspectorRole: typeof d.inspectorRole === 'string' ? d.inspectorRole : undefined,
            siteZone: typeof d.siteZone === 'string' ? d.siteZone : 'Site Zone',
            standardFramework: typeof d.standardFramework === 'string' ? d.standardFramework : '',
            sourceLabel: typeof d.sourceLabel === 'string' ? d.sourceLabel : 'Inspection',
            useCaseText: typeof d.useCaseText === 'string' ? d.useCaseText : undefined,
            engineerNotes: typeof d.engineerNotes === 'string' ? d.engineerNotes : undefined,
            overallRisk:
              d.overallRisk === 'Critical' ||
              d.overallRisk === 'High' ||
              d.overallRisk === 'Moderate' ||
              d.overallRisk === 'Low'
                ? d.overallRisk
                : 'Moderate',
            stopWorkRequired: Boolean(d.stopWorkRequired),
            stopWorkReason: typeof d.stopWorkReason === 'string' ? d.stopWorkReason : undefined,
            executiveSummary: typeof d.executiveSummary === 'string' ? d.executiveSummary : '',
            compliantObservations: Array.isArray(d.compliantObservations)
              ? d.compliantObservations.filter((x): x is string => typeof x === 'string')
              : [],
            requiredPpe: Array.isArray(d.requiredPpe)
              ? d.requiredPpe.filter((x): x is string => typeof x === 'string')
              : [],
            hazards: Array.isArray(d.hazards) ? (d.hazards as HazardItem[]) : [],
          };
        })
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      onData(list);
    },
    (error) => {
      if (onError) {
        onError(error);
        return;
      }
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

function sanitizeHazardForCloud(h: HazardItem): Record<string, unknown> {
  const out: Record<string, unknown> = {
    id: clampStr(h.id, 60) || 'hz',
    title: clampStr(h.title, 140),
    severity: h.severity,
    category: clampStr(h.category, 60),
    description: clampStr(h.description, 600),
    regulationRef: clampStr(h.regulationRef, 180),
    correctiveAction: clampStr(h.correctiveAction, 600),
    responsibleRole: clampStr(h.responsibleRole, 80),
    status: h.status,
  };
  if (h.regulationDetail) out.regulationDetail = clampStr(h.regulationDetail, 800);
  if (h.boundingBox) out.boundingBox = h.boundingBox;
  if (typeof h.timestampSeconds === 'number') out.timestampSeconds = h.timestampSeconds;
  if (h.timestampLabel) out.timestampLabel = clampStr(h.timestampLabel, 16);
  return out;
}

export async function saveInspectionToCloud(
  uid: string,
  report: InspectionReport
): Promise<void> {
  const safeUid = sanitizeId(uid);
  const safeId = sanitizeId(report.id);
  const path = `users/${safeUid}/inspections/${safeId}`;
  const ref = doc(db, 'users', safeUid, 'inspections', safeId);

  const compliantObs = report.compliantObservations
    .map((s) => clampStr(s, 220))
    .filter(Boolean)
    .slice(0, 12);
  const ppe = report.requiredPpe
    .map((s) => clampStr(s, 120))
    .filter(Boolean)
    .slice(0, 15);
  const hazards = report.hazards.slice(0, 30).map(sanitizeHazardForCloud);

  const docData: Record<string, unknown> = {
    id: safeId,
    uid: safeUid,
    mode: report.mode,
    country: clampStr(report.country, 60) || 'International',
    siteZone: clampStr(report.siteZone, 140) || 'Site Zone',
    standardFramework: clampStr(report.standardFramework, 260),
    sourceLabel: clampStr(report.sourceLabel, 160) || 'Site Media',
    overallRisk: report.overallRisk,
    stopWorkRequired: Boolean(report.stopWorkRequired),
    executiveSummary: clampStr(report.executiveSummary, 1500),
    compliantObservations: compliantObs,
    requiredPpe: ppe,
    hazards,
    reportCreatedAt: clampStr(report.createdAt, 64) || new Date().toISOString(),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  if (report.inspectorRole) {
    docData.inspectorRole = clampStr(report.inspectorRole, 60);
  }
  if (report.useCaseText) {
    docData.useCaseText = clampStr(report.useCaseText, 4000);
  }
  if (report.engineerNotes) {
    docData.engineerNotes = clampStr(report.engineerNotes, 1500);
  }
  if (report.stopWorkReason) {
    docData.stopWorkReason = clampStr(report.stopWorkReason, 500);
  }

  try {
    await setDoc(ref, docData);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateCloudInspectionHazards(
  uid: string,
  reportId: string,
  hazards: HazardItem[]
): Promise<void> {
  const safeUid = sanitizeId(uid);
  const safeId = sanitizeId(reportId);
  const path = `users/${safeUid}/inspections/${safeId}`;
  const ref = doc(db, 'users', safeUid, 'inspections', safeId);

  try {
    await updateDoc(ref, {
      hazards: hazards.slice(0, 30).map(sanitizeHazardForCloud),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteCloudInspection(uid: string, reportId: string): Promise<void> {
  const safeUid = sanitizeId(uid);
  const safeId = sanitizeId(reportId);
  const path = `users/${safeUid}/inspections/${safeId}`;
  const ref = doc(db, 'users', safeUid, 'inspections', safeId);

  try {
    await deleteDoc(ref);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function deleteUserAccountAndData(user: User): Promise<void> {
  const safeUid = sanitizeId(user.uid);
  const inspectionsPath = `users/${safeUid}/inspections`;

  try {
    const q = query(collection(db, 'users', safeUid, 'inspections'), where('uid', '==', safeUid));
    const snap = await getDocs(q);
    await Promise.all(snap.docs.map((d) => deleteDoc(d.ref)));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, inspectionsPath);
  }

  const profilePath = `users/${safeUid}`;
  try {
    await deleteDoc(doc(db, 'users', safeUid));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, profilePath);
  }

  try {
    await deleteUser(user);
  } catch (error: unknown) {
    const code = (error as { code?: string })?.code;
    if (code === 'auth/requires-recent-login') {
      await reauthenticateWithPopup(user, googleProvider);
      await deleteUser(user);
      return;
    }
    throw error;
  }
}
