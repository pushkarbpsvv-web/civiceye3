import {
  collection,
  doc,
  getDoc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import { db } from './firebase';
import { OperationType, handleFirestoreError } from './firestoreErrors';
import { formatCoordinatesLabel, isValidLatitude, isValidLongitude } from './location';
import type { HazardReport, HazardStatus } from '../types/hazard';

/**
 * Ensures any uploaded data URL stays well under Firestore document and rules caps
 * (<= 300 KB) by drawing onto a smaller canvas when necessary.
 */
async function compactImageForFirestore(imageUrl: string): Promise<string> {
  if (!imageUrl || imageUrl.startsWith('/src/assets/images/')) {
    return imageUrl.slice(0, 350000);
  }
  if (imageUrl.length <= 280000) {
    return imageUrl;
  }

  return new Promise((resolve) => {
    const img = new Image();
    img.onerror = () => resolve('');
    img.onload = () => {
      const maxDim = 640;
      const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(img.width * scale));
      canvas.height = Math.max(1, Math.round(img.height * scale));
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve('');
        return;
      }
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      const compact = canvas.toDataURL('image/jpeg', 0.72);
      resolve(compact.length <= 340000 ? compact : '');
    };
    img.src = imageUrl;
  });
}

function clampString(value: unknown, maxLen: number, fallback = ''): string {
  if (typeof value !== 'string') return fallback;
  const trimmed = value.trim();
  return trimmed ? trimmed.slice(0, maxLen) : fallback;
}

export async function ensureUserProfile(user: User): Promise<void> {
  const path = `users/${user.uid}`;
  try {
    const userRef = doc(db, 'users', user.uid);
    const snap = await getDoc(userRef);
    const displayName = clampString(user.displayName, 100, 'Citizen Reporter');
    const email = clampString(user.email, 180, 'citizen@civiceye.local');

    if (!snap.exists()) {
      await setDoc(userRef, {
        uid: user.uid,
        displayName,
        email,
        role: 'citizen',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(userRef, {
        displayName,
        email,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export function subscribeToPublicHazards(
  onReports: (reports: HazardReport[]) => void,
  onError?: (err: Error) => void
): () => void {
  const path = 'hazards';
  const q = query(collection(db, 'hazards'), where('isPublic', '==', true));

  return onSnapshot(
    q,
    (snapshot) => {
      const items: HazardReport[] = [];
      snapshot.forEach((docSnap) => {
        const data = docSnap.data() as Record<string, unknown>;
        if (typeof data.id === 'string' && typeof data.title === 'string') {
          items.push({
            id: data.id,
            category: data.category as HazardReport['category'],
            title: data.title,
            severity: data.severity as HazardReport['severity'],
            status: data.status as HazardReport['status'],
            city: data.city as HazardReport['city'],
            ward: String(data.ward ?? ''),
            streetAddress: String(data.streetAddress ?? ''),
            coordinatesLabel: String(data.coordinatesLabel ?? ''),
            lat:
              typeof data.lat === 'number' && isValidLatitude(data.lat)
                ? data.lat
                : 12.9716,
            lng:
              typeof data.lng === 'number' && isValidLongitude(data.lng)
                ? data.lng
                : 77.5946,
            imageUrl: String(data.imageUrl ?? ''),
            reportedAt: String(data.reportedAt ?? ''),
            reporterName: String(data.reporterName ?? 'Citizen Reporter'),
            reporterUid: typeof data.reporterUid === 'string' ? data.reporterUid : undefined,
            isPublic: Boolean(data.isPublic),
            citizenNotes: String(data.citizenNotes ?? ''),
            analysis: data.analysis as HazardReport['analysis'],
          });
        }
      });
      onReports(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        if (onError && wrapped instanceof Error) {
          onError(wrapped);
        }
      }
    }
  );
}

export async function saveHazardToFirestore(
  report: HazardReport,
  user: User
): Promise<HazardReport> {
  const safeId = report.id.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64) || `CE-${Date.now()}`;
  const path = `hazards/${safeId}`;
  const compactImg = await compactImageForFirestore(report.imageUrl);

  const observations = (report.analysis.physicalObservations ?? [])
    .slice(0, 6)
    .map((item) => clampString(item, 240))
    .filter(Boolean);
  const risks = (report.analysis.publicSafetyRisks ?? [])
    .slice(0, 6)
    .map((item) => clampString(item, 240))
    .filter(Boolean);

  const payload = {
    id: safeId,
    isPublic: true,
    reporterUid: user.uid,
    reporterName: clampString(report.reporterName, 80, 'Concerned Citizen'),
    category: report.category,
    title: clampString(report.title, 160, 'Civic Hazard Report'),
    severity: report.severity,
    status: report.status,
    city: clampString(report.city, 100, 'Bengaluru').length >= 2
      ? clampString(report.city, 100, 'Bengaluru')
      : 'Bengaluru',
    ward: clampString(report.ward, 120, 'Municipal Ward'),
    streetAddress: clampString(report.streetAddress, 220, 'Urban Street'),
    coordinatesLabel: clampString(
      report.coordinatesLabel,
      80,
      formatCoordinatesLabel(Number(report.lat), Number(report.lng))
    ),
    lat: Number(report.lat),
    lng: Number(report.lng),
    imageUrl: compactImg,
    reportedAt: clampString(report.reportedAt, 60, 'Today'),
    citizenNotes: clampString(report.citizenNotes, 500, ''),
    analysis: {
      isHazardDetected: Boolean(report.analysis.isHazardDetected ?? true),
      detectedCategory: report.analysis.detectedCategory,
      hazardTitle: clampString(report.analysis.hazardTitle ?? report.title, 160, 'Civic Hazard'),
      severity: report.analysis.severity,
      confidencePercent: Math.max(0, Math.min(100, Math.round(report.analysis.confidencePercent))),
      summary: clampString(report.analysis.summary, 600, 'Visual inspection completed.'),
      physicalObservations:
        observations.length > 0 ? observations : ['Street hazard documented by citizen.'],
      publicSafetyRisks:
        risks.length > 0 ? risks : ['Verify commuter safety during ward inspection.'],
      recommendedDepartment: clampString(
        report.analysis.recommendedDepartment,
        200,
        'Municipal Engineering Wing'
      ),
      recommendedActionWindow: clampString(
        report.analysis.recommendedActionWindow,
        200,
        'Inspect within 24 hours'
      ),
    },
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'hazards', safeId), payload);
    return {
      ...report,
      id: safeId,
      imageUrl: compactImg || report.imageUrl,
      reporterUid: user.uid,
      isPublic: true,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateHazardStatusInFirestore(
  hazardId: string,
  status: HazardStatus
): Promise<void> {
  const path = `hazards/${hazardId}`;
  try {
    await updateDoc(doc(db, 'hazards', hazardId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}
