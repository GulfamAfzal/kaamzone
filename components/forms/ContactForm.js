'use client';
import { useState } from 'react';

const SUPPORT_EMAIL = 'support@kaamzone.pk';

// FE-19: a browser cannot send a form by "mailto" POST. We build an e-mail
// in the user's own mail app instead, with the subject and message filled in.
export default function ContactForm() {
  const [opened, setOpened] = useState(false);
  function onSubmit(event) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const subject = `[Kaamzone] ${data.get('subject')}`;
    const body = `Name: ${data.get('name')}\nReply to: ${data.get('email')}\n\n${data.get('message')}`;
    window.location.href = `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    setOpened(true);
  }
  return (
    <form className="panel space-y-5 p-7" onSubmit={onSubmit}>
      <div><label className="field-label" htmlFor="name">Name</label><input className="field" id="name" maxLength={80} name="name" required /></div>
      <div><label className="field-label" htmlFor="email">Email</label><input className="field" id="email" maxLength={254} name="email" required type="email" /></div>
      <div><label className="field-label" htmlFor="subject">Subject</label><select className="field" id="subject" name="subject"><option>Account support</option><option>Verification</option><option>Job or application</option><option>Safety report</option><option>Other</option></select></div>
      <div><label className="field-label" htmlFor="message">Message</label><textarea className="field min-h-36" id="message" maxLength={2000} minLength={10} name="message" required /></div>
      <button className="btn-primary" type="submit">Write e-mail</button>
      {opened ? <p className="form-success" role="status">Your e-mail app should now open with the message. Press send there. If nothing opened, write to {SUPPORT_EMAIL}.</p> : <p className="field-hint">This opens your own e-mail app. You can also write to {SUPPORT_EMAIL} directly.</p>}
    </form>
  );
}
