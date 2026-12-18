import { useEffect, useState } from 'react'
import { FiCalendar, FiMail, FiShield } from 'react-icons/fi'

const formatCurrentDate = () =>
  new Date().toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  })

const PrivacyPolicy = () => {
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
            <FiShield /> Data &amp; Privacy
          </div>
          <h1 className="mt-3 text-3xl font-black text-slate-900 sm:text-4xl">Privacy Policy</h1>
          <p className="mt-2 flex items-center gap-2 text-sm font-semibold text-slate-500">
            <FiCalendar className="text-sky-600" /> Last Updated: {lastUpdated}
          </p>
        </div>

        <div className="mt-8 space-y-7 text-sm leading-relaxed text-slate-600">
          <p>
            At <strong className="text-slate-900">InvigiAI</strong>, we recognise the importance of protecting user privacy
            and personal information.
          </p>
          <p>
            This Privacy Policy explains how InvigiAI collects, processes, uses, stores, and protects information when
            users access the platform and participate in monitored examination sessions.
          </p>

          <section className="space-y-3">
            <h2 className="text-lg font-bold text-slate-900">1. Information We Collect</h2>
            <p>Depending on how the platform is configured and used, InvigiAI may collect the following categories of information:</p>

            <div className="space-y-1.5">
              <h3 className="font-semibold text-slate-800">A. Account Information</h3>
              <ul className="list-disc space-y-1 pl-6">
                <li>Name.</li>
                <li>Email address.</li>
                <li>Login credentials (stored in protected form).</li>
                <li>User account and identifier details.</li>
              </ul>
            </div>

            <div className="space-y-1.5">
              <h3 className="font-semibold text-slate-800">B. Examination Information</h3>
              <ul className="list-disc space-y-1 pl-6">
                <li>Examination session identifiers.</li>
                <li>Student or participant information associated with a session.</li>
                <li>Session start and end information.</li>
                <li>Monitoring status and examination-related records.</li>
              </ul>
            </div>

            <div className="space-y-1.5">
              <h3 className="font-semibold text-slate-800">C. Webcam and Visual Information</h3>
              <p>With the required webcam permission, InvigiAI processes visual information during examination sessions.</p>
              <p>This may include:</p>
              <ul className="list-disc space-y-1 pl-6">
                <li>Video frames used for monitoring.</li>
                <li>Human pose and body movement information.</li>
                <li>Head and hand movement patterns.</li>
                <li>Detected objects, such as mobile phones or books.</li>
                <li>Multiple-person detection information.</li>
              </ul>
            </div>

            <div className="space-y-1.5">
              <h3 className="font-semibold text-slate-800">D. AI Analysis and Alert Information</h3>
              <p>The platform may generate and process:</p>
              <ul className="list-disc space-y-1 pl-6">
                <li>Behavioural anomaly scores.</li>
                <li>Object detection results.</li>
                <li>Movement-related features.</li>
                <li>Automated monitoring alerts.</li>
                <li>Examination session summaries and reports.</li>
              </ul>
            </div>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-slate-900">2. How We Use Your Information</h2>
            <p>Information collected through InvigiAI may be used to:</p>
            <ul className="list-disc space-y-1 pl-6">
              <li>Authenticate users and manage accounts.</li>
              <li>Conduct authorised online examination monitoring.</li>
              <li>Analyse webcam frames using computer vision.</li>
              <li>Identify potentially unusual behaviour patterns.</li>
              <li>Generate examination alerts and monitoring reports.</li>
              <li>Help authorised administrators review examination sessions.</li>
              <li>Maintain platform security and troubleshoot technical issues.</li>
            </ul>
            <p>We do not intend to use automated alerts as the sole basis for determining whether a student has cheated.</p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-slate-900">3. Webcam Processing</h2>
            <p>Webcam access is required for the platform&apos;s live monitoring functionality.</p>
            <p>
              During an examination session, visual frames may be processed by the AI monitoring service to identify
              relevant movements, objects, and behavioural patterns.
            </p>
            <p>The processing of webcam information is limited to the configured examination-monitoring purpose.</p>
            <p>
              <strong className="text-slate-900">Important:</strong> Users should be informed about the monitoring
              arrangements before an examination begins. Webcam permission should be requested through the appropriate
              device and browser permission mechanisms.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-slate-900">4. Data Storage and Retention</h2>
            <p>InvigiAI uses a database to manage account information, examination sessions, alerts, and related records.</p>
            <p>The project architecture uses MongoDB for application data and session-related records.</p>
            <p>
              The exact retention period for examination records, alerts, and any captured visual evidence depends on the
              deployment configuration and the institution&apos;s retention requirements.
            </p>
            <p>
              Information should not be retained longer than necessary for the stated examination, security, or legal
              purposes.
            </p>
            <p>
              <strong className="text-slate-900">Before deployment:</strong> The institution or platform administrator
              should define and publish specific retention periods for each category of information, including any stored
              video or image evidence.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-slate-900">5. Data Sharing and Disclosure</h2>
            <p>InvigiAI does not intend to sell users&apos; personal information.</p>
            <p>Information may be accessible to:</p>
            <ul className="list-disc space-y-1 pl-6">
              <li>Authorised examination administrators.</li>
              <li>Designated institutional personnel.</li>
              <li>Technical administrators responsible for maintaining the platform.</li>
              <li>Service providers involved in operating the platform, where applicable.</li>
            </ul>
            <p>Information may also be disclosed when required by applicable law or a valid legal request.</p>
            <p>Access should be restricted to authorised individuals who need the information for legitimate purposes.</p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-slate-900">6. Data Security</h2>
            <p>
              InvigiAI uses security measures intended to protect information against unauthorised access, alteration,
              disclosure, or destruction.
            </p>
            <p>These measures may include:</p>
            <ul className="list-disc space-y-1 pl-6">
              <li>Password hashing.</li>
              <li>Authentication and access controls.</li>
              <li>Secure API communication.</li>
              <li>Restricted access to examination records.</li>
              <li>Appropriate database security practices.</li>
            </ul>
            <p>
              No digital platform can guarantee absolute security. Users should also protect their login credentials and
              avoid sharing account access.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-slate-900">7. User Rights and Requests</h2>
            <p>
              Subject to applicable law and institutional policies, users may request information about their personal
              data, seek correction of inaccurate information, or raise concerns about its processing.
            </p>
            <p>
              Users may also contact the relevant institution or platform administrator regarding access, deletion, or
              retention of examination-related information.
            </p>
            <p>Some examination records may need to be retained for legitimate academic, security, or legal purposes.</p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-slate-900">8. Children&apos;s Privacy</h2>
            <p>InvigiAI is intended for authorised educational examination environments.</p>
            <p>
              Where users are minors, the educational institution or responsible organisation must ensure that appropriate
              notices, permissions, and safeguards are in place before using webcam monitoring.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-slate-900">9. Third-Party Services</h2>
            <p>
              InvigiAI may rely on third-party software libraries, frameworks, or infrastructure services to provide its
              functionality.
            </p>
            <p>
              Such services may have their own privacy and security practices. Users and institutions should review the
              applicable terms and policies of any third-party services used in a deployment.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-slate-900">10. Changes to This Privacy Policy</h2>
            <p>
              We may update this Privacy Policy when platform functionality, data practices, or applicable legal
              requirements change.
            </p>
            <p>Any revised version will be published on this page with an updated &ldquo;Last Updated&rdquo; date.</p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-slate-900">11. Contact Us</h2>
            <p>For questions, privacy concerns, or requests relating to personal information, contact:</p>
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
            Your privacy matters. InvigiAI aims to use examination-related information responsibly and only for its
            intended monitoring and academic-integrity purposes.
          </div>
        </div>
      </div>
    </div>
  )
}

export default PrivacyPolicy
