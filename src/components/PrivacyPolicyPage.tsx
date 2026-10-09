import React from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { BUSINESS_INFO } from '../data/instrumentsData';

// Privacy policy page (popularpaints.com/privacy-policy layout): dark smoky hero with breadcrumb,
// then a light grey panel of numbered sections split by thin rules. Every line rises out of a
// mask as it scrolls into view, and the rules draw in from the left.

const EASE = [0.2, 0.8, 0.25, 1] as const;
const EFFECTIVE_DATE = '10/10/2026';

type Block =
  | { type: 'p'; text: string }
  | { type: 'sub'; text: string }
  | { type: 'item'; label?: string; text: string };

interface PolicySection {
  title: string;
  blocks: Block[];
}

const p = (text: string): Block => ({ type: 'p', text });
const sub = (text: string): Block => ({ type: 'sub', text });
const item = (text: string, label?: string): Block => ({ type: 'item', text, label });

const SECTIONS: PolicySection[] = [
  {
    title: 'Effective Date & Updates',
    blocks: [
      item(`Effective: ${EFFECTIVE_DATE} | Last Updated: ${EFFECTIVE_DATE}.`),
      p(
        'Criti Care Medical Equipments ("Criti Care", "we", "our" or "us") respects your privacy and is committed to protecting your personal data. This Privacy Policy explains what information we collect, how we use and share it, and the choices you have when you use our website ("Website") or contact us about our medical equipment and services.'
      ),
      p(
        'By using our Website, you agree to the practices described in this Policy. If you do not agree, please do not use the Website or submit your details.'
      ),
    ],
  },
  {
    title: '1. Information We Collect',
    blocks: [
      sub('1.1 Information You Provide Directly'),
      item('name, hospital or organisation, phone number, email address, product of interest, quantity and your message.', 'Enquiry & Quotation Details:'),
      item('name, phone number, hospital name, email address, city and designation.', 'Brochure Downloads:'),
      item('the products and quantities you add while preparing an institutional quotation.', 'Quote Tray:'),
      item('anything you choose to share with us by phone, email or WhatsApp.', 'Calls & Messages:'),
      sub('1.2 Information Collected Automatically'),
      item('IP address, browser type, device type and pages visited, recorded in standard server logs by our hosting provider.', 'Technical Data:'),
      item('your cookie choice and any form details you save, stored in your own browser (see Section 8).', 'Preferences:'),
      sub('1.3 Information From Third Parties'),
      item(
        'We do not buy personal data or receive it from data brokers. If you contact us on WhatsApp, we receive the name and number linked to your WhatsApp account.'
      ),
    ],
  },
  {
    title: '2. How We Use Your Information',
    blocks: [
      item('Respond to enquiries and prepare quotations, demonstrations and installation proposals'),
      item('Provide after-sales service, AMC / CMC support and calibration visits'),
      item('Generate the product brochures you request'),
      item('Remember your preferences on this device'),
      item('Keep the Website secure and working properly'),
      item('Meet our legal, tax and regulatory obligations'),
    ],
  },
  {
    title: '3. Data Sharing',
    blocks: [
      p('We do not sell or rent your personal data. We share it only when needed with:'),
      item('equipment manufacturers and authorised service partners, to fulfil your order, warranty or service request.', 'Manufacturers & Service Partners:'),
      item('the companies that run our Website and communications, such as our hosting provider, WhatsApp and Google (see Section 8).', 'Service Providers:'),
      item('government authorities or courts, when required by law.', 'Legal Requirements:'),
    ],
  },
  {
    title: '4. Your Rights & Choices',
    blocks: [
      p('Under the Digital Personal Data Protection Act, 2023, you can:'),
      item('ask for a summary of the personal data we hold about you.', 'Access:'),
      item('ask us to correct, complete, update or delete your data.', 'Correction & Erasure:'),
      item('withdraw your consent at any time, for processing based on consent.', 'Withdraw Consent:'),
      item('raise a complaint with us and, if it is not resolved, with the Data Protection Board of India.', 'Grievance Redressal:'),
      item('name another person to exercise these rights on your behalf if you are unable to.', 'Nominate:'),
      p(
        'To use these rights, contact us using the details in Section 11. You can also remove details saved on your device at any time by clearing this Website’s data in your browser.'
      ),
    ],
  },
  {
    title: '5. Security',
    blocks: [
      p(
        'We use HTTPS encryption across the Website and limit access to enquiry information to the staff who need it. However, no method of transmission over the internet or electronic storage is completely secure, so we cannot guarantee absolute security.'
      ),
    ],
  },
  {
    title: '6. Data Retention',
    blocks: [
      p(
        'We keep enquiry and customer records for as long as needed to serve you and to meet our legal, tax and warranty obligations, after which they are deleted or anonymised. Details saved in your browser stay on your device until you clear them.'
      ),
    ],
  },
  {
    title: '7. Children’s Privacy',
    blocks: [
      p(
        'Our Website and services are meant for hospitals, healthcare professionals and businesses. They are not intended for anyone under 18, and we do not knowingly collect personal data from children.'
      ),
    ],
  },
  {
    title: '8. Cookies & Third-Party Services',
    blocks: [
      item(
        'we do not use advertising or analytics tracking cookies. The Website uses your browser’s local storage to remember your cookie choice and, if you download a brochure, the details you entered so you don’t have to type them again.',
        'Cookies & Local Storage:'
      ),
      item('when you choose to send an enquiry on WhatsApp, your message is handled under WhatsApp’s own privacy policy.', 'WhatsApp (Meta):'),
      item('our contact map and fonts load from Google, which may receive your IP address and set its own cookies.', 'Google Maps & Google Fonts:'),
      item('our hosting provider processes technical request data to deliver the Website to you.', 'Hosting:'),
    ],
  },
  {
    title: '9. International Transfers',
    blocks: [
      p(
        'Some of our service providers, such as WhatsApp, Google and our hosting provider, may process data on servers outside India. We transfer data only as permitted under Indian law and work with providers that protect it in line with applicable law.'
      ),
    ],
  },
  {
    title: '10. Updates To This Policy',
    blocks: [
      p(
        'We may update this Privacy Policy from time to time. Changes will be posted on this page with a new "Last Updated" date, and significant changes will be highlighted on the Website.'
      ),
    ],
  },
  {
    title: '11. Contact Us For Any Query',
    blocks: [
      p('For privacy questions, requests or complaints, contact Criti Care Medical Equipments:'),
      item(BUSINESS_INFO.displayPhone, 'Phone:'),
      item(BUSINESS_INFO.email, 'Email:'),
      item(BUSINESS_INFO.headOffice, 'Address:'),
    ],
  },
];

/**
 * Content rises out of an overflow mask when it scrolls into view. The mask is what's observed:
 * the hidden inner line sits outside the clip, so watching it would never report "in view".
 */
const Reveal: React.FC<{ children: React.ReactNode; delay?: number; className?: string }> = ({
  children,
  delay = 0,
  className = '',
}) => {
  const still = useReducedMotion();
  return (
    <motion.span
      className={`block overflow-hidden ${className}`}
      initial={still ? false : 'hidden'}
      whileInView="show"
      viewport={{ once: true, margin: '0px 0px -6% 0px' }}
    >
      <motion.span
        className="block"
        variants={{
          hidden: { y: '105%' },
          show: { y: '0%', transition: { duration: 0.85, ease: EASE, delay } },
        }}
      >
        {children}
      </motion.span>
    </motion.span>
  );
};

/** Thin rule that draws in from the left */
const Rule: React.FC = () => {
  const still = useReducedMotion();
  return (
    <motion.div
      aria-hidden="true"
      className="h-px w-full origin-left bg-black/15"
      initial={still ? false : { scaleX: 0 }}
      whileInView={{ scaleX: 1 }}
      viewport={{ once: true, margin: '0px 0px -6% 0px' }}
      transition={{ duration: 1.1, ease: EASE }}
    />
  );
};

const renderBlock = (block: Block, i: number) => {
  const delay = 0.12 + i * 0.06;
  if (block.type === 'sub') {
    return (
      <Reveal key={i} delay={delay} className={i > 0 ? 'mt-6' : ''}>
        <span className="text-[15px] font-medium text-[#222] sm:text-[17px]">{block.text}</span>
      </Reveal>
    );
  }
  if (block.type === 'p') {
    return (
      <Reveal key={i} delay={delay} className={i > 0 ? 'mt-5' : ''}>
        <span className="text-[15px] leading-[1.7] text-[#555] sm:text-[17px]">{block.text}</span>
      </Reveal>
    );
  }
  return (
    <Reveal key={i} delay={delay} className="mt-1">
      <span className="text-[15px] leading-[1.7] text-[#555] sm:text-[17px]">
        {block.label && <span className="font-medium text-[#222]">{block.label} </span>}
        {block.text}
      </span>
    </Reveal>
  );
};

interface PrivacyPolicyPageProps {
  onBackToHome: () => void;
}

export const PrivacyPolicyPage: React.FC<PrivacyPolicyPageProps> = ({ onBackToHome }) => {
  const still = useReducedMotion();

  return (
    <div className="bg-white pb-4">
      {/* ── HERO: dark smoke, breadcrumb, giant title ── */}
      <section className="relative isolate flex min-h-[340px] items-end overflow-hidden rounded-b-[28px] bg-[#050b18] pb-12 pt-36 sm:min-h-[420px] sm:rounded-b-[40px] sm:pb-14">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
          <div className="privacy-smoke privacy-smoke-a" />
          <div className="privacy-smoke privacy-smoke-b" />
          <div className="privacy-smoke privacy-smoke-c" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#050b18] via-[#050b18]/30 to-transparent" />
          <div className="privacy-hero-grain absolute inset-0" />
        </div>

        <div className="mx-auto w-full max-w-[1520px] px-6 sm:px-10">
          <motion.nav
            aria-label="Breadcrumb"
            initial={still ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, ease: EASE, delay: 0.1 }}
            className="mb-3 flex items-center gap-2 text-[15px] sm:text-[17px]"
          >
            <a
              href="/"
              onClick={(e) => {
                e.preventDefault();
                onBackToHome();
              }}
              className="font-medium text-white transition-colors hover:text-cyan-300"
            >
              Home
            </a>
            <span className="text-white/60">/</span>
            <span aria-current="page" className="text-white/60">
              Privacy Policy
            </span>
          </motion.nav>

          <h1 className="overflow-hidden">
            <motion.span
              className="block text-[44px] font-extrabold uppercase leading-[1.05] tracking-tight text-white sm:text-[64px] lg:text-[76px]"
              style={{ fontFamily: 'Inter, sans-serif' }}
              initial={still ? false : { y: '105%' }}
              animate={{ y: '0%' }}
              transition={{ duration: 1, ease: EASE, delay: 0.2 }}
            >
              Privacy Policy
            </motion.span>
          </h1>
        </div>
      </section>

      {/* ── POLICY BODY: grey panel, numbered sections split by rules ── */}
      <main className="mx-3 mt-14 rounded-[20px] bg-[#EEEEEE] sm:mx-4 sm:mt-24 sm:rounded-[28px]">
        <div className="mx-auto max-w-[1520px] px-6 py-16 sm:px-10 sm:py-28">
          <div className="max-w-[840px]" style={{ fontFamily: 'Inter, sans-serif' }}>
            <Rule />
            {SECTIONS.map((section) => (
              <section key={section.title}>
                <div className="pb-14 pt-10 sm:pb-20 sm:pt-14">
                  <Reveal>
                    <h2 className="text-[22px] font-semibold tracking-tight text-[#111] sm:text-[28px]" style={{ fontFamily: 'Inter, sans-serif' }}>
                      {section.title}
                    </h2>
                  </Reveal>
                  <div className="mt-3">{section.blocks.map(renderBlock)}</div>
                </div>
                <Rule />
              </section>
            ))}
          </div>
        </div>
      </main>
    </div>
  );
};
