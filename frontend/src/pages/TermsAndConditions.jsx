import { useEffect, useState } from 'react'
import { FiCalendar, FiFileText, FiMail } from 'react-icons/fi'

const formatCurrentDate = () =>
  new Date().toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  })

const TermsAndConditions = () => {
  const [lastUpdated, setLastUpdated] = useState(formatCurrentDate)

  useEffect(() => {
    const interval = setInterval(() => {
      setLastUpdated(formatCurrentDate())
    }, 60000)

    return () => clearInterval(interval)
  }, [])

  return (
    <div className="mx-auto max-w-4xl py-4">
      <div className="rounded-[2rem] border border-slate-200 bg-white p-8 shadow-soft sm:p-10">
        <div className="border-b border-slate-100 pb-6">
          <div className="inline-flex items-center gap-2 rounded-full bg-sky-50 px-3.5 py-1.5 text-xs font-semibold text-sky-700">
            <FiFileText /> Legal Agreement
          </div>
          <h1 className="mt-3 text-3xl font-black text-slate-900 sm:text-4xl">Terms and Conditions</h1>
          <p className="mt-2 flex items-center gap-2 text-sm font-semibold text-slate-500">
            <FiCalendar className="text-sky-600" /> Last Updated: {lastUpdated}
          </p>
        </div>

        <div className="mt-8 space-y-7 text-sm leading-relaxed text-slate-600">
          <p>
            Welcome to <strong className="text-slate-900">InvigiAI</strong>, an AI-powered examination monitoring system
            designed to support academic integrity through computer vision, human pose estimation, object detection, and
            behavioural anomaly analysis.
          </p>
          <p>
            By accessing or using InvigiAI, you agree to these Terms and Conditions. Please read them carefully before
            using the platform.
          </p>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-slate-900">1. Acceptance of Terms</h2>
            <p>
              By registering, logging in, or using InvigiAI, you acknowledge that you have read and agreed to these Terms
              and Conditions and our Privacy Policy.
            </p>
            <p>If you do not agree with these terms, please do not use the platform.</p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-slate-900">2. Purpose of the Platform</h2>
            <p>
              InvigiAI is designed to assist educational institutions and examination administrators in monitoring online
              examinations.
            </p>
            <p>The platform may use:</p>
            <ul className="list-disc space-y-1 pl-6">
              <li>Webcam-based monitoring.</li>
              <li>Human pose and movement analysis.</li>
              <li>Object detection for potentially relevant objects.</li>
              <li>Behavioural anomaly detection.</li>
              <li>Automated alerts and examination reports.</li>
            </ul>
            <p>InvigiAI is an assistance tool. Its alerts and predictions are not conclusive proof of academic misconduct.</p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-slate-900">3. User Responsibilities</h2>
            <p>Users agree to:</p>
            <ul className="list-disc space-y-1 pl-6">
              <li>Provide accurate registration and account information.</li>
              <li>Keep their login credentials confidential.</li>
              <li>Use the platform only for authorised examination activities.</li>
              <li>Grant webcam access when required for an examination.</li>
              <li>Avoid attempting to manipulate, disrupt, or bypass the monitoring system.</li>
              <li>Follow the examination rules established by their institution.</li>
            </ul>
            <p>
              Users must not use InvigiAI for unlawful surveillance, harassment, unauthorised recording, or any activity
              that violates another person&apos;s rights.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-slate-900">4. Webcam and Monitoring Permissions</h2>
            <p>InvigiAI may request webcam access during an examination session.</p>
            <p>
              The webcam feed may be analysed to identify movement patterns, object presence, multiple-person presence,
              and other behaviours relevant to examination monitoring.
            </p>
            <p>
              Users should ensure that they understand the monitoring arrangements established by their institution before
              beginning an examination.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-slate-900">5. AI-Generated Alerts and Decisions</h2>
            <p>InvigiAI uses AI and computer vision techniques to identify potentially suspicious behaviour.</p>
            <p>However:</p>
            <ul className="list-disc space-y-1 pl-6">
              <li>AI-generated alerts may contain false positives or false negatives.</li>
              <li>Normal movements or environmental conditions may trigger alerts.</li>
              <li>Some suspicious activities may not be detected.</li>
              <li>Automated results must not be treated as a final disciplinary decision.</li>
            </ul>
            <p>
              An authorised human examiner or administrator should review relevant alerts and evidence before taking action
              against a student.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-slate-900">6. Account Security</h2>
            <p>Users are responsible for maintaining the confidentiality of their account credentials.</p>
            <p>You must notify the platform administrator if you suspect unauthorised access to your account.</p>
            <p>
              InvigiAI reserves the right to restrict or suspend accounts involved in misuse, security violations, or
              unauthorised activities.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-slate-900">7. Data and Privacy</h2>
            <p>
              The collection, processing, storage, and use of personal information are explained in our Privacy Policy.
            </p>
            <p>
              By using InvigiAI, you acknowledge that certain information may be processed to provide examination
              monitoring and reporting functionality.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-slate-900">8. Intellectual Property</h2>
            <p>
              The InvigiAI name, interface, design, software, documentation, and associated materials are protected by
              applicable intellectual property laws, subject to the rights of their respective owners.
            </p>
            <p>
              Users may not copy, reproduce, distribute, modify, reverse-engineer, or commercially exploit any part of the
              platform without prior written permission, except where permitted by applicable law.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-slate-900">9. Availability and Technical Limitations</h2>
            <p>InvigiAI is provided subject to technical availability.</p>
            <p>
              The platform may experience interruptions due to maintenance, network problems, hardware limitations, software
              errors, or other technical issues.
            </p>
            <p>
              We do not guarantee uninterrupted operation, error-free monitoring, or the detection of every examination
              violation.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-slate-900">10. Limitation of Liability</h2>
            <p>To the extent permitted by applicable law, InvigiAI and its developers shall not be responsible for losses or consequences arising from:</p>
            <ul className="list-disc space-y-1 pl-6">
              <li>Incorrect or missed AI-generated alerts.</li>
              <li>Technical failures or connectivity interruptions.</li>
              <li>Unauthorised access resulting from compromised user credentials.</li>
              <li>Decisions made solely on the basis of automated monitoring results.</li>
              <li>Misuse of the platform by users or institutions.</li>
            </ul>
            <p>Nothing in these terms excludes liability where such exclusion is prohibited by law.</p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-slate-900">11. Suspension or Termination</h2>
            <p>
              Access to InvigiAI may be suspended or terminated if a user violates these Terms and Conditions, misuses the
              platform, or creates a security risk.
            </p>
            <p>Users may contact the platform administrator regarding account-related concerns.</p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-slate-900">12. Changes to These Terms</h2>
            <p>
              We may update these Terms and Conditions to reflect changes in platform functionality, security practices, or
              applicable requirements.
            </p>
            <p>Updated terms will be published on this page with a revised &ldquo;Last Updated&rdquo; date.</p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-slate-900">13. Governing Law</h2>
            <p>
              These Terms and Conditions shall be interpreted in accordance with the applicable laws of India, subject to
              the jurisdiction of the competent courts.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-slate-900">14. Contact Information</h2>
            <p>For questions, concerns, or requests related to these Terms and Conditions, contact:</p>
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 text-slate-700">
              <p>
                <strong className="text-slate-900">Platform:</strong> InvigiAI
              </p>
              <p className="mt-1 flex items-center gap-2">
                <FiMail className="text-sky-600" />
                <strong className="text-slate-900">Email:</strong> invigiai.support@gmail.com
              </p>
            </div>
          </section>

          <div className="border-t border-slate-100 pt-5 font-medium text-slate-700">
            By using InvigiAI, you acknowledge that you have read and understood these Terms and Conditions.
          </div>
        </div>
      </div>
    </div>
  )
}

export default TermsAndConditions
