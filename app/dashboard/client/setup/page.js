import { requireUser } from '@/lib/session.js';
import { db } from '@/lib/db.js';
import { parseImages } from '@/lib/uploads.js';
import ClientProfileForm from '@/components/forms/ClientProfileForm.js';

export const metadata = { title: 'Employer profile' };

export default async function ClientSetupPage() {
  const session = await requireUser(['JOB_PROVIDER']);
  const profile = await db.clientProfile.findUnique({ where: { userId: session.user.id } });
  const initial = profile ? {
    fullName: profile.fullName, cnicNumber: profile.cnicNumber, phoneNumber: profile.phoneNumber,
    paymentType: profile.paymentType, accountNumber: profile.accountNumber,
    province: profile.province, district: profile.district, tehsil: profile.tehsil,
    isVerified: profile.isVerified, rejectionReason: profile.rejectionReason,
    hasImages: Boolean(parseImages(profile.cnicImages)),
  } : null;
  return <ClientProfileForm initial={initial} />;
}
