// src/app/privacy/page.tsx

import React from 'react';
import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Privacy Policy | Koblich Chronicles',
  description: 'Privacy policy for Koblich Chronicles - how we handle your data',
};

export default function PrivacyPolicyPage() {
  return (
    <div className="py-10 md:py-16">
        <div className="legal-doc animate-fade-in">

        <h1>Privacy Policy</h1>

        <div className="bg-muted p-4 rounded-lg mb-6">
          <p className="font-medium">Last Updated: November 30, 2026</p>
          <p>
            This policy explains what personal data Koblich Chronicles collects, why, who receives it, how long it
            is kept, and what rights you have. It follows the EU General Data Protection Regulation (GDPR).
          </p>
        </div>

        <h2>1. Who is responsible for your data</h2>
        <p>
          The data controller is:<br />
          <strong>Leoš Mikulka</strong>, self-employed, business ID (IČO) 23078928<br />
          Krajinova 1006/88, 674 01 Třebíč, Czech Republic<br />
          Email: <a href="mailto:mikulkal@atlas.cz">mikulkal@atlas.cz</a>
        </p>
        <p>
          Koblich Chronicles is run by one person. There is no data protection officer; write to the address above
          about anything in this policy.
        </p>

        <h2>2. What data we collect and why</h2>

        <h3>2.1 Visiting the site without an account</h3>
        <p>
          The trade log, statistics and charts can be read without an account. The servers that deliver the site
          process technical data for a short time (IP address, browser type, the page requested, time) so the site
          works and stays secure. Analytics are described in section 7.
        </p>

        <h3>2.2 Your account</h3>
        <p>When you create an account we store:</p>
        <ul>
          <li>your name, email address and the country you select;</li>
          <li>your password, in hashed form only (we cannot read it);</li>
          <li>your display preferences.</li>
        </ul>
        <p>
          <strong>Why:</strong> to give you access to the Trading Gym and, if you subscribe, the membership; to send
          you account emails (welcome, password reset). <strong>Legal basis:</strong> performance of a contract with
          you (GDPR Art. 6(1)(b)).
        </p>

        <h3>2.3 Trading Gym and Mental Edge</h3>
        <p>
          If you use these features we store what you enter: your trade replays and results, submitted trades,
          points and progress, mental check-ins, journal entries, discipline rules and logs, and the evaluations
          produced from them. This data is private to your account, apart from trade submissions you choose to
          share.
        </p>
        <p>
          When you request an AI evaluation or insight, the relevant check-ins and journal text are sent to our AI
          provider (Anthropic) to generate it. The text is sent without your name or email address. Please do not
          enter sensitive information about your health or other special categories of data.
        </p>
        <p>
          <strong>Legal basis:</strong> performance of a contract with you (GDPR Art. 6(1)(b)) &mdash; these features
          exist to process exactly this data, at your request.
        </p>

        <h3>2.4 Paid membership</h3>
        <p>If you subscribe to the membership we additionally store:</p>
        <ul>
          <li>your membership status, plan, start date and paid-through date;</li>
          <li>the PayPal subscription ID that links your account to your PayPal subscription;</li>
          <li>
            the record of your order: when you accepted the Terms of Service and which version, and, if you use
            them, your cancellation or withdrawal and the refund;
          </li>
          <li>the questions you ask in the Q&amp;A, and the answers;</li>
          <li>your 1-on-1 requests: topic, availability, price, payment reference, agreed date;</li>
          <li>
            your answer to the 1-on-1 survey, if you give one (anyone can, with or without an account): whether
            you would use a session, the price range you picked, where on the site you answered, and whether you
            were a member at that moment. Without an account the answer is linked only to a random ID kept in
            your browser, so you answer once and can change it.
          </li>
        </ul>
        <p>
          We do <strong>not</strong> receive or store your card number, bank details or PayPal password. Payment is
          made at PayPal, which tells us only whether the subscription or payment is active.
        </p>
        <p>
          <strong>Questions in the Q&amp;A:</strong> an answered question is shown, together with the answer, to other
          members <em>without your name</em>, unless you tick &ldquo;Keep this between us&rdquo;. Do not put
          personal details into a question you are happy to share.
        </p>
        <p>
          <strong>Emails:</strong> as part of the membership we email you the weekly note (you can switch this off on
          the Membership page at any time) and service messages you cannot switch off because they concern your
          contract: the order confirmation, a reply to your question or request, a withdrawal acknowledgment, and a
          reminder before a yearly plan renews.
        </p>
        <p>
          <strong>Legal basis:</strong> performance of the membership contract (GDPR Art. 6(1)(b)); for the records
          of orders, payments and refunds also compliance with tax and consumer-protection law (Art. 6(1)(c)); and
          our legitimate interest in being able to prove what was agreed and to defend legal claims (Art. 6(1)(f)).
        </p>

        <h3>2.5 Donations</h3>
        <p>
          If you donate, we store the amount, currency, the PayPal order reference, and the name, email address and
          message you choose to enter (all optional). <strong>Legal basis:</strong> performance of a contract
          (accepting your donation) and compliance with tax law.
        </p>

        <h3>2.6 When you write to us</h3>
        <p>
          If you email us, we keep the correspondence for as long as it takes to deal with your request and for a
          reasonable time afterwards. <strong>Legal basis:</strong> our legitimate interest in answering you
          (GDPR Art. 6(1)(f)), or steps taken at your request before a contract.
        </p>

        <h2>3. Who receives your data</h2>
        <p>We never sell personal data. It is shared only with the providers needed to run the site:</p>
        <ul>
          <li>
            <strong>PayPal</strong> (PayPal (Europe) S.à r.l. et Cie, S.C.A., Luxembourg) &mdash; processes all
            payments. PayPal is an independent controller of the data you give it; see{' '}
            <a href="https://www.paypal.com/webapps/mpp/ua/privacy-full" target="_blank" rel="noopener noreferrer">
              PayPal&apos;s Privacy Statement
            </a>
            .
          </li>
          <li>
            <strong>Hosting</strong> &mdash; Railway (application and database) and Vercel (website), both
            US-based companies.
          </li>
          <li>
            <strong>Email delivery</strong> &mdash; our email provider, which transmits the emails we send you.
          </li>
          <li>
            <strong>Anthropic</strong> (USA) &mdash; generates the AI evaluations in Mental Edge from the text you
            submit for evaluation.
          </li>
          <li>
            <strong>Google Analytics</strong> (Google Ireland Limited) &mdash; usage statistics, only as described
            in section 7.
          </li>
          <li>
            <strong>Video-call service</strong> &mdash; for a 1-on-1 session, the service we agree on with you
            (for example Google Meet or Zoom).
          </li>
          <li>
            <strong>Authorities</strong> &mdash; where the law requires it (for example the tax office), or to
            establish or defend legal claims.
          </li>
        </ul>

        <h2>4. Transfers outside the European Economic Area</h2>
        <p>
          Some of the providers above are based in the United States. Where your data is transferred there, it is
          covered either by the provider&apos;s certification under the EU&ndash;U.S. Data Privacy Framework or by
          the European Commission&apos;s standard contractual clauses. You can ask us for details of the safeguard
          that applies to a particular provider.
        </p>

        <h2>5. How long we keep your data</h2>
        <ul>
          <li>
            <strong>Account, Trading Gym and Mental Edge data, questions, 1-on-1 requests and survey answers:</strong> until you
            delete your account. Survey answers given without an account are kept until we close the survey. Deleting your account (your name in the top bar &rarr; Delete account) removes all of it
            immediately and cancels any running subscription.
          </li>
          <li>
            <strong>Records of orders, payments, refunds and donations:</strong> for as long as tax and accounting
            law requires, up to 10 years after the end of the year they relate to. These records are held mainly
            in our PayPal account and in the emails confirming your order.
          </li>
          <li>
            <strong>Correspondence:</strong> up to 3 years after your request was closed, the general limitation
            period for legal claims.
          </li>
          <li>
            <strong>Technical server logs:</strong> kept by our hosting providers for a limited period and then
            deleted automatically.
          </li>
        </ul>

        <h2>6. Your rights</h2>
        <p>Under the GDPR you have the right to:</p>
        <ul>
          <li>access your personal data and receive a copy of it;</li>
          <li>have inaccurate data corrected;</li>
          <li>have your data erased (&ldquo;right to be forgotten&rdquo;);</li>
          <li>have processing restricted;</li>
          <li>receive the data you gave us in a portable format;</li>
          <li>object to processing that is based on our legitimate interests;</li>
          <li>withdraw a consent you gave (for analytics cookies: the Cookie settings link in the footer).</li>
        </ul>
        <p>
          To use any of these rights, write to <a href="mailto:mikulkal@atlas.cz">mikulkal@atlas.cz</a>. We answer
          within one month. We do not make decisions about you by automated means, and we do no profiling.
        </p>
        <p>
          You also have the right to complain to a supervisory authority &mdash; in the Czech Republic the Office
          for Personal Data Protection (Úřad pro ochranu osobních údajů, Pplk. Sochora 27, 170 00 Praha 7,{' '}
          <a href="https://uoou.gov.cz" target="_blank" rel="noopener noreferrer">uoou.gov.cz</a>), or the authority
          of the EU country where you live.
        </p>

        <h2>7. Cookies and analytics</h2>
        <p>
          The site stores a small amount of data in your browser that it needs to work: your sign-in session, your
          theme and display choices, your cookie choice, and the random ID and answered/closed state of the 1-on-1
          survey. These are necessary and need no consent. PayPal sets
          its own cookies when its payment button is shown, to process the payment and prevent fraud.
        </p>

        <h3>Analytics before you choose</h3>
        <p>
          We use Google Analytics 4 with Google Consent Mode. Until you accept analytics cookies,
          no analytics cookies are placed on your device and no identifiers about you are stored.
          During that time we still receive anonymous, cookieless signals — such as the page
          address, page title, referring site and approximate region — which Google uses only to
          produce aggregate statistics. These signals cannot be linked back to you or to a
          previous visit.
        </p>
        <p>
          If you accept analytics cookies, Google Analytics stores a pseudonymous identifier so we
          can measure repeat visits and how features are used. If you are signed in, we also send
          your internal account identifier so activity can be linked across your own devices. We
          never send your name, email address or any other directly identifying information to
          Google Analytics.
        </p>
        <p>
          You can change or withdraw your choice at any time using the{' '}
          <strong>Cookie settings</strong> link in the site footer. Withdrawing consent stops
          analytics cookies immediately.
        </p>

        <h2>8. Security</h2>
        <p>
          Connections to the site are encrypted, passwords are stored only as hashes, members-only content and
          your private data are served only to your signed-in account, and access to the administration is limited
          to the operator. No system is perfectly secure; if a breach affecting your data ever occurs, we will
          inform you and the supervisory authority as the law requires.
        </p>

        <h2>9. Children</h2>
        <p>
          The site is not directed at children. Accounts are for people aged 16 or over, and the paid membership
          only for adults (18 or over). If you believe a child has given us personal data, please let us know and
          we will delete it.
        </p>

        <h2>10. Changes to this policy</h2>
        <p>
          When this policy changes, the new version is published on this page with a new &ldquo;Last
          Updated&rdquo; date. If a change materially affects how member data is used, members are also told by
          email.
        </p>
      </div>
    </div>
  );
}