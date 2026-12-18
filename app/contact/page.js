import PublicPage from '@/components/PublicPage';
import ContactForm from '@/components/forms/ContactForm.js';

export const metadata = { title: 'Contact' };

export default function ContactPage() {
  return (
    <PublicPage eyebrow="Support" title="How can we help?" intro="Send the details of your account, job, verification, or safety question to the Kaamzone support team.">
      <div className="grid gap-6 md:grid-cols-[1fr_280px]">
        <ContactForm />
        <aside className="panel h-fit p-6"><h2>Before sending</h2><p>Do not include passwords, payment PINs, or full identity document numbers. Include relevant job or application references where possible.</p></aside>
      </div>
    </PublicPage>
  );
}
