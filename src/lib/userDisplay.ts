import type { User } from 'firebase/auth';

function formatEmailLocalPart(email: string): string {
  const local = email.split('@')[0]?.trim() ?? '';
  if (!local) return '';
  const cleaned = local
    .replace(/[._-]+/g, ' ')
    .replace(/\d+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!cleaned) return local;
  return cleaned
    .split(' ')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

/**
 * Resolves the signed-in citizen's display name from Firebase Auth, provider profile,
 * optional Firestore user profile, or email address. Returns '' when signed out.
 */
export function resolveSignedInUserName(
  user: User | null,
  firestoreDisplayName?: string | null
): string {
  if (!user) return '';

  const authDisplayName = user.displayName?.trim();
  if (authDisplayName) return authDisplayName;

  const providerName = user.providerData
    ?.find((profile) => typeof profile?.displayName === 'string' && profile.displayName.trim())
    ?.displayName?.trim();
  if (providerName) return providerName;

  const profileName = firestoreDisplayName?.trim();
  if (profileName && profileName !== 'Citizen Reporter') {
    return profileName;
  }

  if (user.email?.trim()) {
    return formatEmailLocalPart(user.email.trim());
  }

  return 'Verified Citizen';
}

export function getNavbarFirstName(user: User | null): string {
  const resolved = resolveSignedInUserName(user);
  if (!resolved) return 'Account';
  return resolved.split(/\s+/)[0] || 'Account';
}
