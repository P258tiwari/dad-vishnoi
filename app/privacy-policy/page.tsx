import type { Metadata } from "next";
import { LegalLayout } from "@/components/LegalLayout";
import { siteConfig } from "@/lib/site";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "How Dentist At Door handles enquiry information.",
  alternates: { canonical: "/privacy-policy" },
};

export default function PrivacyPolicyPage() {
  const { name, email } = siteConfig.grievanceOfficer;
  return (
    <LegalLayout eyebrow="Your information" title="Privacy Policy" intro="A short explanation of how we handle information submitted through Dentist At Door.">
      <h2>Information we collect</h2>
      <p>We collect the details you submit: your name, phone and WhatsApp numbers, visit address, city, state, pincode and dental concern. If you use “Current location” or choose an address from the search results, we also collect the location coordinates. We save a Google Maps link with every enquiry. If you choose to add them, we also collect voice recordings, transcripts, AI-generated summaries and reference images, PDFs or videos. We may also receive basic browser, device, page and security information.</p>

      <h2>How we use it</h2>
      <p>We use your information to receive your enquiry, clarify an optional voice explanation in English and Hindi, confirm service availability, contact you, coordinate your video consultation or an in-person visit in Kanpur, recommend next steps, prevent misuse and maintain necessary service records. AI summaries help organise what you said; they do not provide a diagnosis.</p>

      <h2>Who receives it</h2>
      <p><strong>Your enquiry may be shared between Doctors At Door and Vishnoi Dental Hospital only as needed to coordinate the requested dental service.</strong> Our hosting, Notion, Google Maps, OpenStreetMap, OpenAI and analytics providers may process information for us. Google processes an address search or coordinates when you use address assistance. If Google reverse geocoding is unavailable, OpenStreetMap may process the coordinates from an explicit current-location request to return the address.</p>

      <h2>How we use OpenAI</h2>
      <p>We use OpenAI, an outside company, to turn your voice note into text and to make a short summary in Hindi and English. We do this only if you tick the OpenAI consent box. You can type your concern and send your enquiry without AI. If you agree, we send OpenAI:</p>
      <ul className="list-disc">
        <li>your voice note and its text</li>
        <li>any dental concern you type</li>
      </ul>
      <p>We do not send OpenAI the name, phone number or address you enter in the form. Please do not say these in your voice note or type them in your dental concern.</p>
      <p>OpenAI may keep some text for up to 30 days for safety checks, or longer if the law requires it or to prevent harm. By default, OpenAI does not use this data to train its models. The summary is made by AI and may contain mistakes. It is not a diagnosis.</p>

      <h2>How we use Notion</h2>
      <p>We use Notion, an outside company, to store and manage your enquiry. We store in Notion:</p>
      <ul className="list-disc">
        <li>your name, phone number and WhatsApp number</li>
        <li>your address and map location, including location coordinates if you used “Current location” or address search</li>
        <li>your dental concern and the text of your voice note</li>
        <li>the AI summaries in Hindi and English, if you used AI</li>
        <li>your voice note and any photos, PDFs or videos you add</li>
        <li>your consent and the date and time of your enquiry</li>
        <li>the web address of the page you sent it from, which may include advert tracking codes</li>
        <li>a reference number and the status of your enquiry</li>
      </ul>
      <p>Our authorised staff use this information to handle your enquiry and contact you.</p>

      <h2>Data outside India</h2>
      <p>OpenAI and Notion may process your data outside India.</p>

      <h2>Calls, WhatsApp and analytics</h2>
      <p>Cloudflare Turnstile checks browser and network signals to help prevent automated enquiries. A short-lived security cookie remembers a successful check. The security check does not send your dental concern, recordings or contact form contents to Cloudflare.</p>
      <p>By submitting the form with consent, you agree that Doctors At Door and/or Vishnoi Dental Hospital may call or message you about your enquiry. Optional analytics scripts load only when configured and may use cookies or similar technologies. They receive events such as opening the summary or sending an enquiry, and the pincode if a location you choose is outside India. We do not send them your name, phone number, dental concern or files.</p>

      <h2>Retention and security</h2>
      <p>We retain information only as long as reasonably needed for coordination, operational records, security and applicable legal requirements. We use access controls and server-side processing, but no online system can guarantee absolute security.</p>

      <h2>Your choices</h2>
      <p>You can ask to see, correct or delete your data, or withdraw your consent. To do this, email our Grievance Officer at <strong>{email}</strong>. A parent or guardian must submit enquiries for children.</p>

      <h2>Grievance Officer</h2>
      <p>Name: <strong>{name}</strong><br />Email: <a className="font-bold text-aqua-dark underline underline-offset-2" href={`mailto:${email}`}>{email}</a></p>
      <p>We reply to complaints within one month.</p>

      <h2>Contact and updates</h2>
      <p>For privacy requests, email <strong>{email}</strong> with the subject “Dentist At Door Privacy Request”. We may update this policy when the service, technology or legal requirements change.</p>
    </LegalLayout>
  );
}
