// src/app/terms/page.tsx

import React from 'react';
import { Metadata } from 'next';
import Link from 'next/link';
import PaymentMethodLogos from '@/components/donations/payment-method-logos';
import { SELLER } from '@/lib/legal/seller';

export const metadata: Metadata = {
  title: 'Terms of Service | Koblich Chronicles',
  description: 'Terms and conditions for using Koblich Chronicles, including the paid membership',
};

/**
 * Version of these terms = the "Last Updated" date below. The checkout records which
 * version a member accepted, so when the text changes in substance, change the date
 * here AND `CURRENT_TERMS_VERSION` in the backend (src/membership/legal.ts).
 */
const LAST_UPDATED = 'December 1, 2026';

export default function TermsPage() {
  return (
    <div className="py-10 md:py-16">
      <div className="legal-doc animate-fade-in">
        <h1>Terms of Service</h1>

        <div className="bg-muted p-4 rounded-lg mb-6">
          <p className="font-medium">Last Updated: {LAST_UPDATED}</p>
          <p>
            These terms apply to everyone who uses Koblich Chronicles, and they are the contract between us if you
            buy the membership or a 1-on-1 session. A short summary in Czech is at the{' '}
            <a href="#cesky">end of this page</a>.
          </p>
        </div>

        <h2>1. Who we are</h2>
        <p>
          Koblich Chronicles is run and sold by:<br />
          <strong>{SELLER.name}</strong>, self-employed (fyzická osoba podnikající), entered in the Trade Register
          of the Czech Republic<br />
          <strong>Business ID (IČO):</strong> {SELLER.ico}<br />
          <strong>Registered address:</strong> {SELLER.address}<br />
          <strong>Email:</strong> <a href={`mailto:${SELLER.email}`}>{SELLER.email}</a>
          {SELLER.phone && (
            <>
              <br />
              <strong>Phone:</strong> {SELLER.phone}
            </>
          )}
        </p>
        <p>
          &ldquo;I&rdquo;, &ldquo;we&rdquo; and &ldquo;us&rdquo; in these terms mean {SELLER.name}. The fastest way
          to reach us about anything, including complaints, is the email address above.
        </p>

        <h2>2. What Koblich Chronicles is &mdash; and what it is not</h2>
        <p>
          Koblich Chronicles is an interactive model book: a record of stock trades with charts, statistics and
          commentary, plus the Trading Gym for practice. Those parts are free. An optional paid membership adds a
          weekly market note and a written Q&amp;A. Paid 1-on-1 sessions are a separate service that may be
          offered to members from time to time.
        </p>
        <p>
          <strong>
            Everything on this site and in the membership is general education and the author&apos;s personal
            opinion. None of it is investment advice.
          </strong>{' '}
          In particular:
        </p>
        <ul>
          <li>
            Nothing here is a recommendation to buy, sell or hold any security or other financial instrument, and
            nothing takes your personal circumstances, goals or finances into account.
          </li>
          <li>
            The trades shown are a model book for study. They are not a model portfolio to copy, are added after
            the fact, and may differ in timing and size from the author&apos;s real account.
          </li>
          <li>
            The weekly note is a general view of the market and of groups of stocks. It is not about individual
            securities and does not tell you what to do.
          </li>
          <li>
            In the Q&amp;A and in 1-on-1 sessions the author talks about method, process, risk management,
            psychology and how he reads the market. He does not tell you what to buy, sell or hold and does not
            assess your positions or portfolio; questions asking for that are declined.
          </li>
          <li>
            The author is not a licensed investment adviser, broker or asset manager and does not provide any
            regulated investment service through this site.
          </li>
          <li>
            The author trades his own account and may hold, buy or sell positions in the markets, groups and
            securities mentioned on the site. He also has a paid partnership with Investor&apos;s Business Daily
            (MarketSurge), whose charts appear on the site.
          </li>
        </ul>
        <p>
          Trading stocks carries a real risk of losing money, including all the money you put in. Past results,
          including the statistics shown on this site, do not guarantee future results. You alone decide what to do
          with your money and you alone are responsible for those decisions. If you need advice for your own
          situation, ask a licensed adviser.
        </p>

        <h2>3. Your account</h2>
        <p>
          Some features need a free account. Give accurate details, keep your password to yourself, and tell us if
          you think someone else has used your account. An account is for one person. You can delete your account
          at any time from the menu under your name; that removes your data as described in the{' '}
          <Link href="/privacy">Privacy Policy</Link> and cancels a running subscription.
        </p>
        <p>The membership and 1-on-1 sessions may be bought only by adults (18 or over).</p>

        <h2>4. The membership</h2>
        <h3>4.1 What you get</h3>
        <ul>
          <li>
            <strong>Weekly note:</strong> the author&apos;s written view of the markets, published in the members
            area and sent by email. It normally appears once a week; a week may occasionally be skipped (holidays,
            illness) and is then not made up.
          </li>
          <li>
            <strong>Written Q&amp;A:</strong> you can send questions (a limited number open at one time) and read
            the answers given to other members. Questions are normally answered within a week, sometimes later,
            depending on how many come in; the time currently aimed for is shown on the Q&amp;A page. An answer
            may occasionally take longer still (holidays, illness), there is no guaranteed response time for an
            individual question, and a question may be declined. Answers are given in writing only; the author may add screenshots or other images to an answer where he chooses to, and there is no
            right to them.
          </li>
          <li>
            <strong>1-on-1 sessions are not part of the membership.</strong> The author may open requests for
            paid 1-on-1 sessions to members; whether and when he does is up to him, and the membership gives no
            right to a session. While requests are closed, the 1-on-1 page may ask about your interest in such
            sessions; answering is voluntary and commits neither side to anything. See section 9.
          </li>
        </ul>
        <p>
          The free parts of the site are not part of the membership, and how many trades or charts are added to
          them is not something the membership promises.
        </p>

        <h3>4.2 Your questions</h3>
        <p>
          An answered question is shown with its answer to other members without your name, unless you tick
          &ldquo;Keep this between us&rdquo; when asking. By sending a question without that tick you allow us to
          show it that way for as long as the Q&amp;A exists. Do not include personal details you would not want
          other members to read.
        </p>

        <h3>4.3 Personal use</h3>
        <p>
          Member content is for your own use. Do not share your login, and do not copy, forward, publish or resell
          the weekly note or the answers, including any images in them.
        </p>

        <h3>4.4 What you need</h3>
        <p>
          A current web browser, an internet connection and a working email address. There is no copy protection
          and nothing to install. Payment needs a PayPal account or a payment card accepted by PayPal.
        </p>

        <h2>5. How you order</h2>
        <ol>
          <li>Sign in and open the <Link href="/membership">Membership page</Link>.</li>
          <li>Choose the monthly or the yearly plan. The page shows the price and how often it is charged.</li>
          <li>
            Tick the box confirming that you accept these terms and ask for the membership to start straight away.
            Until then you can change the plan or leave without ordering.
          </li>
          <li>
            Press <strong>&ldquo;Order and pay&rdquo;</strong>. This is your binding order with an obligation to
            pay. You then complete the payment in the PayPal window; you can still back out by closing it.
          </li>
          <li>
            The contract is concluded when PayPal confirms the subscription. Access starts at once, and we email
            you a confirmation with the details of your order and these terms.
          </li>
        </ol>
        <p>
          The contract is concluded in English. We keep a record of your order (plan, date, the version of the
          terms you accepted); it is not publicly accessible, and the confirmation email is your copy. We follow no
          special code of conduct.
        </p>

        <h2>6. Price, payment and renewal</h2>
        <ul>
          <li>
            The price is the one shown on the Membership page when you order. It is the total price; we add no
            taxes or fees on top. PayPal or your bank may charge you for currency conversion if your money is in
            another currency; that is outside our control.
          </li>
          <li>
            The membership is paid in advance through PayPal: every month on the monthly plan, every year on the
            yearly plan. The first payment is taken when you order.
          </li>
          <li>
            <strong>
              The membership renews automatically at the end of each paid period, for the same period and at the
              same price, until you cancel.
            </strong>{' '}
            There is no minimum term beyond the period you have paid for.
          </li>
          <li>
            Members on the yearly plan are reminded by email about a month before each renewal.
          </li>
          <li>
            <strong>Founding-member price.</strong> For a limited time, new members can subscribe at a lower
            founding-member price, shown on the Membership page while it is offered. If you subscribe at it, it
            stays the same for as long as that subscription runs; we do not raise it under section 10. If you
            cancel and subscribe again later, the price shown at that time applies.
          </li>
          <li>
            If a renewal payment fails, PayPal retries it. If it still fails, access is paused until payment
            succeeds or you start a new subscription.
          </li>
        </ul>

        <h2>7. Cancelling</h2>
        <p>
          You can cancel at any time, without giving a reason and without notice: on the{' '}
          <Link href="/membership">Membership page</Link> with &ldquo;Cancel subscription&rdquo;, or, if you paid
          with a PayPal account, in that account under automatic payments. Cancelling stops all future charges. You keep access until the end of
          the period you have already paid for; that period is not refunded, except as set out in sections 8 and
          11. Deleting your account also cancels the subscription.
        </p>
        <p>
          We may end your membership with effect from the end of the paid period by telling you by email at least
          30 days ahead, or immediately if you seriously breach these terms (for example by redistributing member
          content or abusing the Q&amp;A). If we stop offering the membership altogether, you are refunded the
          unused part of what you paid.
        </p>

        <h2 id="withdrawal">8. Your right to withdraw within 14 days</h2>
        <p>
          If you are a consumer, you have the right to withdraw from the contract for a new membership within 14
          days without giving any reason. The period ends 14 days after the day the contract was concluded.
        </p>
        <p>
          To use the right, tell us before the period ends by any unambiguous statement. You can:
        </p>
        <ul>
          <li>
            use the <strong>&ldquo;Withdraw from contract here&rdquo;</strong> button on the{' '}
            <Link href="/membership">Membership page</Link> (shown to you, while signed in, for the whole 14 days).
            We confirm receipt by email straight away, including the content of your statement and the date and
            time it was sent; or
          </li>
          <li>
            write to <a href={`mailto:${SELLER.email}`}>{SELLER.email}</a> or to the postal address in section 1.
            You may use the form below, but you do not have to.
          </li>
        </ul>
        <p>
          <strong>What happens then.</strong> You asked for the membership to start immediately, and the law would
          let us keep a share of the price for the days you used. We do not: if you withdraw in time, we refund{' '}
          <strong>everything</strong> you paid for that subscription, without undue delay and at the latest 14 days
          after we receive your withdrawal, by the same means you paid with (PayPal), at no cost to you. The
          subscription is cancelled and your access ends when you withdraw.
        </p>
        <p>
          The right to withdraw belongs to a newly concluded subscription. An automatic renewal does not start a
          new withdrawal period; to avoid a renewal, cancel before it.
        </p>

        <div id="withdrawal-form" className="my-6 rounded-lg border p-5 text-sm leading-relaxed">
          <div className="font-semibold">Model withdrawal form</div>
          <div className="italic text-muted-foreground">
            (complete and return this form only if you wish to withdraw from the contract)
          </div>
          <div className="mt-3 space-y-2">
            <div>
              To: {SELLER.name}, {SELLER.address}, {SELLER.email}
            </div>
            <div>
              I hereby give notice that I withdraw from my contract for the provision of the following service:
              ………………………………
            </div>
            <div>Ordered on: ………………………………</div>
            <div>Name of consumer: ………………………………</div>
            <div>Address of consumer: ………………………………</div>
            <div>Signature of consumer (only if this form is sent on paper): ………………………………</div>
            <div>Date: ………………………………</div>
          </div>
        </div>

        <h2>9. 1-on-1 sessions</h2>
        <p>This section applies while requests for 1-on-1 sessions are open.</p>
        <ul>
          <li>
            A session is requested by a member and takes place only if the author approves the request. Approval
            is at his sole discretion and may be refused without reasons.
          </li>
          <li>
            The price and length of a session are announced on the{' '}
            <Link href="/membership/one-on-one">1-on-1 page</Link> before you send a request, and are shown again
            on the approved request. You order by ticking the consent box and
            pressing &ldquo;Order and pay&rdquo;; payment is made through PayPal and is a one-off, not a
            subscription. The date is then agreed by email. Sessions are held online, in English or Czech.
          </li>
          <li>
            <strong>Calling it off.</strong> Until the session has taken place you can withdraw from this contract
            and get a full refund &mdash; with the &ldquo;Withdraw from contract here&rdquo; button on the{' '}
            <Link href="/membership/one-on-one">1-on-1 page</Link>, or by email. This covers, and goes beyond, the
            statutory 14-day right to withdraw. If you need another time, please say so at least 24 hours ahead.
          </li>
          <li>
            When ordering you ask for the session to be held on the agreed date even if that is within 14 days of
            payment. Once the session has taken place in full, the right to withdraw ends and the session is not
            refunded.
          </li>
          <li>If the session cannot take place for reasons on our side, you are refunded in full.</li>
          <li>
            A session is education and coaching about how to trade. It is not investment advice (section 2). Do
            not record it without agreement.
          </li>
        </ul>

        <h2>10. Changes to the price or to the service</h2>
        <p>
          <strong>Price.</strong> The price of a running subscription (other than a founding-member price, see
          section 6) can change only from a future renewal. We
          tell you by email at least 14 and at most 30 days before the first payment at the new price, together
          with how to cancel. If you do not want the new price, cancel before that payment; you keep access to the
          end of the period you paid for and owe nothing more.
        </p>
        <p>
          <strong>Service.</strong> We may adjust how the membership works (for example the layout of the members
          area, the day the note is published, or the number of open questions) to improve it, for technical or
          security reasons, or to comply with the law, at no extra cost to you and with clear notice. If a change
          would make the membership noticeably worse for you, we tell you by email in advance, and you may end the
          contract free of charge within 30 days and are refunded the unused part of what you paid.
        </p>

        <h2>11. If something is wrong (complaints)</h2>
        <p>
          We are responsible for the membership being provided as described in these terms for as long as your
          subscription runs. If it is not &mdash; for example you cannot get into the members area although your
          subscription is active &mdash; write to <a href={`mailto:${SELLER.email}`}>{SELLER.email}</a> and describe
          the problem. We confirm that we received your complaint and deal with it within a reasonable time. You are
          entitled to have the defect put right; if that is not possible or does not happen in reasonable time, to a
          fair reduction of the price or, unless the defect is trivial, to end the contract and be refunded. Refunds
          are paid within 14 days by the means you paid with.
        </p>
        <p>
          Disagreeing with an opinion in the weekly note, or the markets turning out differently from the view
          expressed in it, is not a defect.
        </p>

        <h2>12. Disputes and supervision</h2>
        <p>
          If we cannot resolve a dispute between us and you are a consumer, you can use out-of-court dispute
          resolution, which is free of charge. The body responsible is the Czech Trade Inspection Authority (Česká
          obchodní inspekce, Gorazdova 1969/24, 120 00 Praha 2):{' '}
          <a href="https://coi.gov.cz/informace-o-adr/" target="_blank" rel="noopener noreferrer">
            coi.gov.cz/informace-o-adr
          </a>
          . You can also complain to the Czech Trade Inspection Authority as the supervisory authority for consumer
          protection, to the trade licensing office about trading in general, and to the Office for Personal Data
          Protection (<a href="https://uoou.gov.cz" target="_blank" rel="noopener noreferrer">uoou.gov.cz</a>)
          about personal data. You always keep the right to go to court.
        </p>

        <h2>13. Donations</h2>
        <p>
          You can support the site with a voluntary donation through PayPal, in USD, EUR or CZK. A donation is a
          gift: it buys no product, service or membership. PayPal may apply its own currency-conversion fees.
          Donations are processed immediately and PayPal sends you a receipt.
        </p>
        <div className="my-6">
          <PaymentMethodLogos size="medium" />
        </div>
        <p>
          Donations are generally not refundable. If you donated by mistake or twice, write to us within 7 days and
          we will sort it out.
        </p>

        <h2>14. Acceptable use</h2>
        <p>You agree not to:</p>
        <ul>
          <li>copy, republish or resell any part of the service without permission;</li>
          <li>use the service for anything unlawful;</li>
          <li>try to get into parts of the service or data that are not meant for you, or disrupt the service;</li>
          <li>harass or abuse anyone through the service, including in questions and sessions.</li>
        </ul>

        <h2>15. Intellectual property</h2>
        <p>
          The content of Koblich Chronicles &mdash; texts, annotations, statistics, design and software &mdash;
          belongs to {SELLER.name} or is used with permission (MarketSurge charts are used with the permission of
          Investor&apos;s Business Daily) and is protected by copyright. You may use it for your own study; any
          other use needs written permission.
        </p>

        <h2>16. Our responsibility</h2>
        <p>
          The free parts of the site are provided as they are; we do not promise they will always be available or
          free of errors. Because nothing here is investment advice (section 2), decisions you take in the markets
          are your own, and we do not answer for trading losses.
        </p>
        <p>
          <strong>
            Nothing in these terms excludes or limits rights that the law gives you as a consumer
          </strong>{' '}
          &mdash; including your rights from defective performance and your right to compensation for damage we
          cause by breaching our duties. If you use the site in the course of a business, our liability towards you
          is limited to the amount you paid us in the 12 months before the damage arose, except for damage caused
          intentionally or by gross negligence.
        </p>

        <h2>17. Personal data</h2>
        <p>
          How we handle your personal data, including payment data handled by PayPal, is described in the{' '}
          <Link href="/privacy">Privacy Policy</Link>.
        </p>

        <h2>18. Governing law</h2>
        <p>
          These terms and any contract under them are governed by the law of the Czech Republic. If you are a
          consumer, this choice does not deprive you of the protection given to you by the mandatory provisions of
          the law of the country where you habitually live, and you may bring proceedings before the courts of that
          country.
        </p>

        <h2>19. Changes to these terms</h2>
        <p>
          We may update these terms; the current version is always on this page with its date. For visitors and
          free accounts the new version applies from publication. If you have a running subscription, we tell you
          about changes that affect it by email at least 30 days before they apply. If you do not agree, you can
          cancel before then; continuing your subscription after that date means you accept the new terms.
        </p>

        <h2>20. Contact</h2>
        <p>
          {SELLER.name}, {SELLER.address}
          <br />
          Email: <a href={`mailto:${SELLER.email}`}>{SELLER.email}</a>
          {SELLER.phone && (
            <>
              <br />
              Phone: {SELLER.phone}
            </>
          )}
        </p>

        <h2 id="cesky" lang="cs">
          Shrnutí pro spotřebitele z České republiky
        </h2>
        <div lang="cs">
          <p>
            Smlouva se uzavírá v angličtině; rozhodující je anglické znění výše. Toto shrnutí uvádí hlavní údaje
            česky.
          </p>
          <ul>
            <li>
              <strong>Prodávající:</strong> {SELLER.name}, fyzická osoba podnikající zapsaná v živnostenském
              rejstříku, IČO {SELLER.ico}, sídlo Krajinova 1006/88, 674 01 Třebíč, e-mail {SELLER.email}
              {SELLER.phone ? `, tel. ${SELLER.phone}` : ''}.
            </li>
            <li>
              <strong>Co kupujete:</strong> členství na webu Koblich Chronicles &ndash; týdenní písemný komentář
              k trhům (na webu a e-mailem) a písemné otázky a odpovědi. Individuální konzultace (1-on-1) nejsou
              součástí členství: pokud jsou členům nabízeny, není na ně právní nárok a platí se zvlášť. Jde o
              digitální službu v anglickém jazyce.
            </li>
            <li>
              <strong>Není to investiční poradenství:</strong> veškerý obsah je obecné vzdělávání a osobní názor
              autora. Nejde o investiční doporučení ani o poradenství ohledně konkrétních investičních nástrojů a
              nezohledňuje vaši osobní situaci. Autor obchoduje na vlastní účet a může držet pozice na trzích, o
              kterých píše. Obchodování je spojeno s rizikem ztráty.
            </li>
            <li>
              <strong>Cena:</strong> cena uvedená na stránce Membership při objednávce je konečná. Platí se předem
              přes PayPal, měsíčně nebo ročně podle zvoleného tarifu.
            </li>
            <li>
              <strong>Automatické prodlužování:</strong> členství se po každém zaplaceném období automaticky
              prodlužuje o stejné období za stejnou cenu, dokud je nezrušíte. Zrušit je můžete kdykoli a bez udání
              důvodu na stránce Membership nebo ve svém účtu PayPal; přístup vám zůstane do konce zaplaceného
              období.
            </li>
            <li>
              <strong>Odstoupení od smlouvy:</strong> jako spotřebitel můžete od smlouvy o novém členství odstoupit
              do 14 dnů ode dne následujícího po dni jejího uzavření, bez udání důvodu &ndash; tlačítkem
              &bdquo;Withdraw from contract here&ldquo; (Odstoupit od smlouvy) na stránce Membership, e-mailem nebo
              dopisem; můžete použít vzorový formulář výše. Přijetí odstoupení vám bez zbytečného odkladu potvrdíme
              e-mailem. Vrátíme vám celou zaplacenou částku do 14 dnů, stejným způsobem, jakým jste platili.
            </li>
            <li>
              <strong>Konzultace 1-on-1:</strong> od zaplacené konzultace můžete odstoupit a dostat zpět celou
              cenu kdykoli do jejího uskutečnění. Po úplném poskytnutí konzultace, o jejíž konání ve lhůtě pro
              odstoupení jste výslovně požádali, právo odstoupit zaniká.
            </li>
            <li>
              <strong>Reklamace:</strong> práva z vadného plnění uplatníte e-mailem na adrese {SELLER.email}.
              Přijetí reklamace potvrdíme a vyřídíme ji v přiměřené době. Máte právo na odstranění vady, případně
              na přiměřenou slevu nebo odstoupení od smlouvy.
            </li>
            <li>
              <strong>Mimosoudní řešení sporů:</strong> spotřebitel se může obrátit na Českou obchodní inspekci,
              Gorazdova 1969/24, 120 00 Praha 2,{' '}
              <a href="https://coi.gov.cz/informace-o-adr/" target="_blank" rel="noopener noreferrer">
                coi.gov.cz/informace-o-adr
              </a>
              , která je zároveň orgánem dozoru nad ochranou spotřebitele.
            </li>
            <li>
              <strong>Doklad:</strong> potvrzení objednávky zasíláme e-mailem; doklad o zaplacení v češtině
              vystavíme na požádání.
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
}
