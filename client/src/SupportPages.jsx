import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowRight, ChevronDown, Mail } from 'lucide-react';
import { getContactMessages, sendContactMessage } from './services/platform.js';
import CompanyDetails, { SUPPORT_EMAIL } from './CompanyDetails.jsx';
import './supportPages.css';

function SupportPage({ title, description, children }) {
  return <main className="app-shell support-page">
    <div className="page-title"><h1>{title}</h1>{description && <p>{description}</p>}</div>
    {children}
  </main>;
}

const faq = [
  ['How do I start playing?', 'Sign in and have at least 10 Points in your Point Box. You can browse all six games and read their guides before signing in.'],
  ['Where are the game controls?', 'Open a game and select How to play. The guide describes the objective and the available keyboard and touch controls.', 'game-controls-faq'],
  ['How do I start the next level?', 'Complete the current objective, then choose Play next level on the completion screen.'],
  ['How do Arcade Points work?', 'Sign in to receive 40 free starter Points once. All six games share your balance. Each level cleared, including each Kingdom Builder contract, costs 10 Points.'],
  ['How do I report a bug?', 'Use the contact form. Include the game name, the device or browser you used, and what happened.'],
];

export function FaqList({ linked = false }) {
  return <div className="support-faq">
    {faq.map(([question, answer, id]) => <details key={question} id={linked ? id : undefined}><summary>{question}<ChevronDown size={18} aria-hidden="true" /></summary><p>{answer}</p></details>)}
  </div>;
}

export function FaqPage() {
  return <SupportPage title="Frequently asked questions">
    <FaqList linked />
    <Link className="button button-quiet" to="/contact">Contact Pixelsnove <ArrowRight size={16} /></Link>
  </SupportPage>;
}

export function AboutPage() {
  return <SupportPage title="About Pixelsnove" description="An independent browser arcade with six games to explore.">
    <div className="support-about panel">
      <img src="/game-art/pixelsnove-twilight-gateway.webp" alt="" />
      <div><h2>Pick a world and play</h2><p>Build a village, race rival drivers, survive waves of zombies, make jewel matches, explore temples, or defend a mountain pass. Each game has an in-game guide and its own progression.</p><Link className="button button-primary" to="/games">Browse the arcade <ArrowRight size={16} /></Link></div>
    </div>
  </SupportPage>;
}

const contactTopics = new Map([
  ['checkout', 'Payments and billing support'],
  ['gameplay', 'Gameplay support'],
  ['bug', 'Report a problem'],
  ['account-deletion', 'Account deletion request'],
]);

export function ContactPage({ user }) {
  const [params] = useSearchParams();
  const subject = contactTopics.get(params.get('topic')) ?? '';
  const [busy, setBusy] = useState(false);
  const [receipt, setReceipt] = useState('');
  const [error, setError] = useState('');
  async function submit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    setBusy(true);
    setError('');
    setReceipt('');
    try {
      const result = await sendContactMessage(Object.fromEntries(new FormData(form)));
      form.reset();
      setReceipt(result.reference);
    } catch (failure) {
      setError(failure.offline ? 'The contact service is unavailable. Your message is still in the form.' : failure.message);
    } finally {
      setBusy(false);
    }
  }

  return <SupportPage title="Contact" description="Send a bug report, a question, or feedback to the Pixelsnove team.">
    <div className="support-contact-layout">
      <section className="panel support-company" aria-labelledby="contact-company">
        <h2 id="contact-company">Company and support</h2>
        <CompanyDetails />
        <p>For a billing issue, include the date, amount, currency and any reference you have. Keep card details, security codes and passwords out of your message.</p>
      </section>
      <form className="panel support-contact" onSubmit={submit}>
        <label>Name<input name="name" autoComplete="name" defaultValue={user?.username} minLength={2} maxLength={80} required /></label>
        <label>Email for replies<input name="email" type="email" autoComplete="email" defaultValue={user?.email} maxLength={254} required /></label>
        <label>Subject<input key={subject} name="subject" defaultValue={subject} minLength={3} maxLength={120} required /></label>
        <label>Message<textarea name="message" rows={6} minLength={10} maxLength={3000} required /></label>
        <p className="contact-privacy">We use your details to respond to your request. <Link to="/privacy">Privacy policy</Link></p>
        <button className="button button-primary" type="submit" disabled={busy}><Mail size={17} />{busy ? 'Sending…' : 'Send message'}</button>
        {error && <p className="error-msg" role="alert">{error}</p>}
        {receipt && <p className="notice" role="status">Message received. Your reference is {receipt}.</p>}
      </form>
    </div>
  </SupportPage>;
}

const policyText = {
  privacy: ['Privacy policy', [
    ['Account and gameplay', 'We use your username, email address, profile details and sign-in information to provide and administer your Pixelsnove account. We record game results and Arcade Points activity to maintain your progress and balance. Leaderboards show player usernames and scores.'],
    ['Support messages', 'When you contact us, we use your name, reply email, subject and message to investigate and respond. Authorized support administrators can review submissions.'],
    ['Browser storage and external fonts', 'The site uses your browser’s local storage to keep sign-in state and local account data. Your browser may also contact Google Fonts to load site fonts.', 'browser-data', ['/browser-storage', 'Read the browser storage policy']],
    ['Payments and card details', 'Live card payments are unavailable. The site does not request card numbers, card expiry dates or security codes. Pricing previews are examples and do not initiate a transaction.'],
    ['Your information and requests', 'Contact us to request access to or correction of your information, ask about its retention, or exercise any applicable privacy rights. You may also raise a concern with the UK Information Commissioner’s Office.', 'privacy-requests', ['/contact', 'Contact us about your information']],
    ['Account deletion requests', 'Contact support to request deletion of your account and related player data. Use the email address associated with your account.', 'account-deletion', ['/contact?topic=account-deletion', 'Request account deletion']],
  ]],
  terms: ['Terms of use', [
    ['Using Pixelsnove', 'Pixelsnove provides six browser games. You need an account and at least 10 Points to start or continue a game. Each completed level or Kingdom Builder contract uses 10 Points. Your one-time grant of 40 starter Points is shared across all six games.'],
    ['Account and acceptable use', 'Use an account you control, keep your sign-in details private, and treat other players respectfully. Do not misuse the service, interfere with other players, or manipulate Points or scores.', 'fair-use'],
    ['Points, prices and delivery', 'Arcade Points are digital and can only be used within Pixelsnove. Pricing currently offers package previews in USD and EUR. No purchase can be completed from a preview.', 'payment-terms', ['/demo-checkout-policy#payments', 'Read the payment and delivery policy']],
    ['Refunds, cancellations and consumer rights', 'Contact support about an incorrect balance, access issue or unexpected charge. These terms do not limit any consumer rights that apply by law.', 'consumer-rights', ['/demo-checkout-policy#refunds', 'Read the refund and cancellation policy']],
  ]],
  storage: ['Browser storage policy', [
    ['Cookie preferences', 'Pixelsnove stores your cookie choice for 180 days. Use Cookie preferences in the footer to change it at any time.', 'cookie-preferences'],
    ['Sign-in storage', 'Pixelsnove uses browser local storage to remember your sign-in, including the session credential and a copy of your player account details. Sign out to remove the saved sign-in from that browser.'],
    ['Local account data', 'If the arcade uses its local account mode, the browser stores account details, game records, Points activity and simulated transaction records on that device. Those local records may remain after sign-out.'],
    ['Managing browser data', 'Use your browser settings to remove Pixelsnove’s site data. This can sign you out and remove records that exist only on that browser. Clearing the browser does not delete records associated with an online account.', 'storage-controls', ['/privacy#account-deletion', 'Request deletion of online account data']],
  ]],
  demo: ['Payments, delivery and Arcade Points', [
    ['Payment availability and currency', 'Card payments and Point purchases are currently unavailable. The USD and EUR amounts on Pricing are examples. Changing the currency or amount does not place an order, bill a card or start a subscription. Any demo activity shown in account history is simulated.', 'payments', ['/pricing', 'View package previews']],
    ['Digital delivery', 'Arcade Points exist in your Point Box. Your starter Points are credited once when you sign in to your account. There are no physical products, shipping fees or partial shipments. Package previews do not issue Points or create an order.', 'delivery', ['/points', 'Open your Point Box']],
    ['Point balance', 'Signed-in players receive 40 starter Points once. Each completed level or Kingdom Builder contract uses 10 Points. Points can also be used for in-arcade cosmetics and have no cash value.', 'credits'],
    ['Refunds and cancellations', 'There is no paid order to cancel or refund when you use the package preview. You can leave it at any time. For missing Points, an incorrect deduction or an unexpected charge, contact support with the date, amount, currency and any reference you have. Do not send full card details or security codes. Your statutory rights apply.', 'refunds', ['/contact?topic=checkout', 'Contact billing support']],
    ['Responsible purchase', 'Use the preview to compare the currency, amount, Points and number of level clears. The preview never requests payment details. Use the Point Box to check your actual balance and activity.', 'responsible-purchase'],
  ]],
};

export function PolicyPage({ policy }) {
  const [title] = policyText[policy];
  return <SupportPage title={title}><PolicyDocument policy={policy} /></SupportPage>;
}

export function PolicyDocument({ policy, section, inReader = false, onNavigate }) {
  const [, sections] = policyText[policy];
  const visibleSections = section ? sections.filter(entry => entry[2] === section) : sections;
  return <>
    {!section && <section className="panel support-company policy-company">
      <h2>Company and correspondence</h2>
      <CompanyDetails />
    </section>}
    <div className="panel support-policy">
      {visibleSections.map(([heading, paragraph, id, action]) => <section key={heading} id={id && (inReader ? `legal-${id}` : id)}>
        <h2>{heading}</h2><p>{paragraph}</p>
        {id === 'cookie-preferences' && <p>Opening live chat connects to Tawk.to, which uses its own browser storage to provide the chat. <a href="https://help.tawk.to/article/what-are-tawkto-cookies-and-what-do-they-do">Read about Tawk.to storage</a>.</p>}
        {action && <Link to={action[0]} onClick={onNavigate}>{action[1]} <ArrowRight size={16} aria-hidden="true" /></Link>}
      </section>)}
      <p>Questions about this policy? Email <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>.</p>
    </div>
  </>;
}

export function ContactInbox() {
  const [messages, setMessages] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => {
    let active = true;
    getContactMessages().then(result => { if (active) setMessages(result.messages); })
      .catch(failure => { if (active) setError(failure.message); });
    return () => { active = false; };
  }, []);
  return <section className="support-inbox" aria-labelledby="contact-inbox">
    <h2 className="subhead" id="contact-inbox">Contact inbox</h2>
    {error ? <p role="alert">{error}</p> : !messages ? <p>Loading messages…</p> : messages.length === 0 ? <p>No contact messages yet.</p>
      : messages.map(entry => <details key={entry.id} className="panel">
        <summary>{entry.subject} · {entry.name}</summary>
        <p>{entry.email} · {new Date(entry.createdAt).toLocaleString()}</p>
        <p className="support-message">{entry.message}</p>
      </details>)}
  </section>;
}
