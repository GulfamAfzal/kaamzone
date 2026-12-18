import { requireUser } from '@/lib/session.js';
import { db } from '@/lib/db.js';
import { parseImages } from '@/lib/uploads.js';
import WorkerProfileForm from '@/components/forms/WorkerProfileForm.js';

export const metadata = { title: 'Worker profile' };

// MF-06: the form opens with the saved profile, so editing one field is easy.
export default async function WorkerProfilePage() {
  const session = await requireUser(['WORKER']);
  const profile = await db.workerProfile.findUnique({ where: { userId: session.user.id } });
  const initial = profile ? {
    fullName: profile.fullName, phoneNumber: profile.phoneNumber, cnicNumber: profile.cnicNumber,
    province: profile.province, district: profile.district, tehsil: profile.tehsil,
    skills: Array.isArray(profile.skills) ? profile.skills : [],
    paymentType: profile.paymentType, accountNumber: profile.accountNumber, bio: profile.bio || '',
    isVerified: profile.isVerified, rejectionReason: profile.rejectionReason,
    hasImages: Boolean(parseImages(profile.cnicImages)),
  } : null;
  return <WorkerProfileForm initial={initial} />;
}
