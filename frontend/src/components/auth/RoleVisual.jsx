import React from 'react';
import { ROLES } from '../../services/authService';
import { useLanguage } from '../../context/LanguageContext';

const RoleVisual = ({ selectedRole, isSignup = false }) => {
  const { t } = useLanguage();

  const getRoleContent = () => {
    switch (selectedRole) {
      case ROLES.FARMER:
        return {
          themeClass: 'theme-farmer',
          badge: `🐄 ${t('roles.farmerTitle', 'FARMER WORKSPACE').toUpperCase()}`,
          headline: t('auth.farmerShowcaseTitle', 'Protect your herd. Protect your livelihood.'),
          supportText: t('auth.farmerShowcaseSub', 'Report symptoms early, track vaccinations, and monitor livestock health across your farm with direct veterinary support.'),
          points: [
            { id: '01', title: t('capabilities.cap1Title', 'Instant Health Reporting'), text: t('howItWorks.step1Summary', 'Log symptom alerts directly to local veterinary officers.') },
            { id: '02', title: t('capabilities.cap4Title', 'Vaccination Schedules'), text: t('howItWorks.step4Summary', 'Never miss a booster with automated herd immunization alerts.') },
            { id: '03', title: t('about.benefit3Title', 'Emergency Assistance'), text: t('about.benefit3Desc', 'Request rapid field response when animals show distress.') }
          ],
          miniTitle: t('roles.farmerTitle', 'Farm Herd Protection'),
          miniSub: t('response.footer', 'Active Health Monitoring • Rapid Vet Alerting • Preventive Care'),
          svgGraphic: (
            <svg viewBox="0 0 240 180" fill="none" xmlns="http://www.w3.org/2000/svg" className="role-svg-graphic">
              <defs>
                <linearGradient id="farmGrad1" x1="0" y1="0" x2="240" y2="180" gradientUnits="userSpaceOnUse">
                  <stop stopColor="#10b981" stopOpacity="0.25"/>
                  <stop offset="1" stopColor="#059669" stopOpacity="0.05"/>
                </linearGradient>
                <linearGradient id="farmGrad2" x1="40" y1="20" x2="200" y2="160" gradientUnits="userSpaceOnUse">
                  <stop stopColor="#34d399"/>
                  <stop offset="1" stopColor="#059669"/>
                </linearGradient>
              </defs>
              <circle cx="120" cy="90" r="75" fill="url(#farmGrad1)" />
              <circle cx="120" cy="90" r="55" stroke="rgba(52, 211, 153, 0.3)" strokeDasharray="4 4" />
              <path d="M40 135L120 70L200 135H40Z" fill="rgba(255, 255, 255, 0.08)" stroke="rgba(255, 255, 255, 0.3)" strokeWidth="1.5"/>
              <path d="M70 135V105L120 65L170 105V135H70Z" fill="rgba(16, 185, 129, 0.15)" stroke="#34d399" strokeWidth="2"/>
              <path d="M20 120H70L82 95L98 140L114 85L130 130L142 110L154 120H220" stroke="url(#farmGrad2)" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round"/>
              <g transform="translate(165, 45)">
                <rect width="44" height="44" rx="12" fill="rgba(6, 78, 59, 0.7)" stroke="rgba(52, 211, 153, 0.5)" strokeWidth="1.5"/>
                <path d="M22 14C19 11 14 12 14 16C14 21 22 28 22 28C22 28 30 21 30 16C30 12 25 11 22 14Z" fill="#34d399"/>
              </g>
              <g transform="translate(30, 40)">
                <rect width="40" height="40" rx="10" fill="rgba(6, 78, 59, 0.7)" stroke="rgba(52, 211, 153, 0.5)" strokeWidth="1.5"/>
                <path d="M20 13V27M13 20H27" stroke="#34d399" strokeWidth="3" strokeLinecap="round"/>
              </g>
            </svg>
          )
        };

      case ROLES.VETERINARIAN:
        return {
          themeClass: 'theme-veterinary',
          badge: `🩺 ${t('roles.vetTitle', 'VETERINARY CLINIC').toUpperCase()}`,
          headline: t('auth.vetShowcaseTitle', 'Diagnose faster. Respond smarter.'),
          supportText: t('auth.vetShowcaseSub', 'Review clinical cases, prescribe digital treatments, and coordinate with field teams for comprehensive animal health care.'),
          points: [
            { id: '01', title: t('response.badge2', 'Clinical Case Management'), text: t('howItWorks.step2Summary', 'Examine incoming health reports and triage high-priority symptoms.') },
            { id: '02', title: t('dashboard.navDiagnosisTreatment', 'Digital Prescriptions'), text: t('howItWorks.step2Action', 'Issue verified treatment plans and dosage instructions digitally.') },
            { id: '03', title: t('capabilities.cap5Title', 'Lab Sample Requests'), text: t('howItWorks.step3Summary', 'Order laboratory diagnostics and track pathogen confirmation status.') }
          ],
          miniTitle: t('roles.vetCat', 'Clinical & Diagnostic Command'),
          miniSub: t('response.sub', 'Case Assessment • Tele-Diagnosis • Coordinated Treatment'),
          svgGraphic: (
            <svg viewBox="0 0 240 180" fill="none" xmlns="http://www.w3.org/2000/svg" className="role-svg-graphic">
              <defs>
                <linearGradient id="vetGrad" x1="20" y1="20" x2="220" y2="160" gradientUnits="userSpaceOnUse">
                  <stop stopColor="#10b981"/>
                  <stop offset="1" stopColor="#0d9488"/>
                </linearGradient>
              </defs>
              <circle cx="120" cy="90" r="70" fill="rgba(13, 148, 136, 0.15)" />
              <rect x="55" y="40" width="130" height="100" rx="16" fill="rgba(6, 78, 59, 0.7)" stroke="rgba(52, 211, 153, 0.4)" strokeWidth="2"/>
              <circle cx="120" cy="90" r="30" fill="rgba(16, 185, 129, 0.2)" stroke="#34d399" strokeWidth="2" strokeDasharray="3 3"/>
              <path d="M120 74V106M104 90H136" stroke="#34d399" strokeWidth="5" strokeLinecap="round"/>
              <rect x="70" y="55" width="40" height="8" rx="4" fill="rgba(255, 255, 255, 0.4)"/>
              <rect x="70" y="69" width="25" height="6" rx="3" fill="rgba(52, 211, 153, 0.4)"/>
              <path d="M35 130C35 100 80 100 80 130" stroke="url(#vetGrad)" strokeWidth="3" fill="none"/>
              <circle cx="35" cy="130" r="6" fill="#34d399"/>
              <circle cx="80" cy="130" r="6" fill="#0d9488"/>
            </svg>
          )
        };

      case ROLES.PARAVETERINARY:
        return {
          themeClass: 'theme-paraveterinary',
          badge: `🚜 ${t('roles.paravetTitle', 'FIELD PARA-VETERINARY').toUpperCase()}`,
          headline: t('auth.paravetShowcaseTitle', 'Bring animal healthcare closer to every herd.'),
          supportText: t('auth.paravetShowcaseSub', 'Log on-ground visits, collect diagnostic samples, administer vaccinations, and provide essential frontline care.'),
          points: [
            { id: '01', title: t('dashboard.navFieldVisits', 'Field Visit Logging'), text: t('howItWorks.step1Summary', 'Record real-time health checks directly from rural farms and pastures.') },
            { id: '02', title: t('dashboard.navSampleCollection', 'Sample Collection'), text: t('howItWorks.step3What', 'Bar-code and dispatch blood, tissue, and milk samples to regional labs.') },
            { id: '03', title: t('dashboard.navVaccinationActivities', 'Mass Vaccination Drives'), text: t('howItWorks.step4What', 'Execute community immunization campaigns with instant digital logs.') }
          ],
          miniTitle: t('roles.paravetCat', 'Frontline Field Response'),
          miniSub: t('response.sub', 'Mobile Reporting • Sample Dispatch • Community Herd Outreach'),
          svgGraphic: (
            <svg viewBox="0 0 240 180" fill="none" xmlns="http://www.w3.org/2000/svg" className="role-svg-graphic">
              <circle cx="120" cy="90" r="68" fill="rgba(20, 184, 166, 0.12)"/>
              <path d="M50 140L90 120L150 140L190 120" stroke="rgba(52, 211, 153, 0.4)" strokeWidth="2" strokeDasharray="4 4"/>
              <path d="M50 100L90 80L150 100L190 80" stroke="rgba(52, 211, 153, 0.2)" strokeWidth="1.5"/>
              <rect x="90" y="42" width="60" height="96" rx="10" fill="rgba(6, 78, 59, 0.85)" stroke="#2dd4bf" strokeWidth="2"/>
              <rect x="98" y="52" width="44" height="66" rx="6" fill="rgba(15, 23, 42, 0.6)"/>
              <circle cx="120" cy="128" r="4" fill="#2dd4bf"/>
              <g transform="translate(108, 62)">
                <path d="M12 0C5.37 0 0 5.37 0 12C0 21 12 32 12 32C12 32 24 21 24 12C24 5.37 18.63 0 12 0ZM12 16C9.79 16 8 14.21 8 12C8 9.79 9.79 8 12 8C14.21 8 16 9.79 16 12C16 14.21 14.21 16 12 16Z" fill="#2dd4bf"/>
              </g>
            </svg>
          )
        };

      case ROLES.GOVERNMENT:
        return {
          themeClass: 'theme-authority',
          badge: `🛰 ${t('roles.govTitle', 'SYSTEM AUTHORITY').toUpperCase()}`,
          headline: t('auth.govShowcaseTitle', 'See risks early. Coordinate response.'),
          supportText: t('auth.govShowcaseSub', 'Monitor district-wide disease surveillance, analyze epidemiological trends, and issue containment advisories.'),
          points: [
            { id: '01', title: t('capabilities.cap3Title', 'Surveillance Heatmaps'), text: t('howItWorks.step5Summary', 'Track real-time outbreak signals across districts and zones.') },
            { id: '02', title: t('response.badge4', 'Outbreak Alerts'), text: t('howItWorks.step5Action', 'Trigger instant containment protocols and quarantine advisories.') },
            { id: '03', title: t('howItWorks.spatialTitle', 'Resource Allocation'), text: t('howItWorks.step5Action', 'Direct vaccine stocks and veterinary personnel to risk hotspots.') }
          ],
          miniTitle: t('roles.govCat', 'State & Regional Surveillance'),
          miniSub: t('response.sub', 'Early Outbreak Warning • Risk Heatmaps • Resource Command'),
          svgGraphic: (
            <svg viewBox="0 0 240 180" fill="none" xmlns="http://www.w3.org/2000/svg" className="role-svg-graphic">
              <circle cx="120" cy="90" r="72" stroke="rgba(56, 189, 248, 0.25)" strokeWidth="1.5"/>
              <circle cx="120" cy="90" r="48" stroke="rgba(52, 211, 153, 0.3)" strokeWidth="1.5" strokeDasharray="4 4"/>
              <circle cx="120" cy="90" r="24" stroke="rgba(56, 189, 248, 0.5)" strokeWidth="1.5"/>
              <line x1="120" y1="90" x2="175" y2="45" stroke="#38bdf8" strokeWidth="2.5" strokeLinecap="round"/>
              <circle cx="175" cy="45" r="6" fill="#38bdf8"/>
              <circle cx="175" cy="45" r="14" stroke="#38bdf8" strokeOpacity="0.4" strokeWidth="1.5"/>
              <circle cx="75" cy="125" r="5" fill="#34d399"/>
              <circle cx="155" cy="130" r="4" fill="#34d399"/>
              <circle cx="65" cy="65" r="4" fill="#38bdf8"/>
              <path d="M65 65L120 90L175 45M120 90L75 125M120 90L155 130" stroke="rgba(255, 255, 255, 0.15)" strokeWidth="1"/>
            </svg>
          )
        };

      case ROLES.SYSTEM:
        return {
          themeClass: 'theme-administrator',
          badge: `⚙ ${t('roles.sysTitle', 'SYSTEM ADMINISTRATOR').toUpperCase()}`,
          headline: t('auth.sysShowcaseTitle', 'Power the network behind better animal health.'),
          supportText: t('auth.sysShowcaseSub', 'Manage system access, configure security parameters, audit operational logs, and ensure platform reliability.'),
          points: [
            { id: '01', title: t('dashboard.navUserManagement', 'User & Role Provisioning'), text: t('howItWorks.govDesc', 'Grant precise RBAC permissions across all 6 platform user tiers.') },
            { id: '02', title: t('dashboard.navAuditLogs', 'Security Audit Trail'), text: t('howItWorks.govDesc', 'Inspect complete system activity, API telemetry, and authentication logs.') },
            { id: '03', title: t('dashboard.navSystemMonitoring', 'Infrastructure Control'), text: t('howItWorks.govDesc', 'Monitor database synchronization, uptime metrics, and API health.') }
          ],
          miniTitle: t('roles.sysCat', 'Enterprise Security & Governance'),
          miniSub: t('howItWorks.govTitle', 'Identity Management • Audit Telemetry • Network Infrastructure'),
          svgGraphic: (
            <svg viewBox="0 0 240 180" fill="none" xmlns="http://www.w3.org/2000/svg" className="role-svg-graphic">
              <rect x="60" y="35" width="120" height="110" rx="16" fill="rgba(6, 78, 59, 0.75)" stroke="rgba(52, 211, 153, 0.4)" strokeWidth="2"/>
              <g transform="translate(100, 58)">
                <path d="M20 0L0 8V22C0 34.3 8.5 45.7 20 48C31.5 45.7 40 34.3 40 22V8L20 0Z" fill="rgba(16, 185, 129, 0.25)" stroke="#10b981" strokeWidth="2"/>
                <path d="M14 24L18 28L27 18" stroke="#34d399" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"/>
              </g>
              <circle cx="45" cy="90" r="18" fill="rgba(6, 78, 59, 0.9)" stroke="#34d399" strokeWidth="1.5"/>
              <path d="M45 78V102M33 90H57" stroke="#34d399" strokeWidth="2"/>
              <circle cx="195" cy="90" r="18" fill="rgba(6, 78, 59, 0.9)" stroke="#34d399" strokeWidth="1.5"/>
              <path d="M195 78V102M183 90H207" stroke="#34d399" strokeWidth="2"/>
            </svg>
          )
        };

      case ROLES.LABORATORY:
        return {
          themeClass: 'theme-laboratory',
          badge: `🧪 ${t('roles.labTitle', 'LAB DIAGNOSTIC').toUpperCase()}`,
          headline: t('auth.labShowcaseTitle', 'Turn samples into actionable insight.'),
          supportText: t('auth.labShowcaseSub', 'Process diagnostic samples, run pathogen tests, verify laboratory findings, and publish official test certificates.'),
          points: [
            { id: '01', title: t('dashboard.navSampleManagement', 'Sample Barcode Ingestion'), text: t('howItWorks.step3What', 'Scan and log incoming blood, serum, and tissue specimens.') },
            { id: '02', title: t('dashboard.navSampleTesting', 'Diagnostic Verification'), text: t('howItWorks.step3What', 'Enter PCR, ELISA, and bacterial culture test findings.') },
            { id: '03', title: t('dashboard.navResultsReports', 'Outbreak Confirmation'), text: t('howItWorks.step3Action', 'Escalate confirmed communicable pathogens to surveillance authorities.') }
          ],
          miniTitle: t('roles.labCat', 'Diagnostic Laboratory Center'),
          miniSub: t('response.sub', 'Sample Tracking • Pathogen Testing • Confirmed Results'),
          svgGraphic: (
            <svg viewBox="0 0 240 180" fill="none" xmlns="http://www.w3.org/2000/svg" className="role-svg-graphic">
              <circle cx="120" cy="90" r="70" fill="rgba(13, 148, 136, 0.12)"/>
              <g transform="translate(80, 40)">
                <path d="M35 15L45 15V35L70 80C73 85 69 90 63 90H17C11 90 7 85 10 80L35 35V15Z" fill="rgba(6, 78, 59, 0.8)" stroke="#2dd4bf" strokeWidth="2"/>
                <path d="M14 75C25 70 35 85 50 75L62 82C64 85 62 88 58 88H22C16 88 12 85 14 82L14 75Z" fill="rgba(45, 212, 191, 0.4)"/>
                <circle cx="35" cy="65" r="4" fill="#5eead4"/>
                <circle cx="45" cy="50" r="3" fill="#5eead4"/>
                <circle cx="30" cy="40" r="2" fill="#5eead4"/>
              </g>
              <path d="M35 45C50 65 50 115 35 135M50 45C35 65 35 115 50 135" stroke="rgba(94, 234, 212, 0.5)" strokeWidth="2"/>
              <line x1="38" y1="65" x2="47" y2="65" stroke="#5eead4" strokeWidth="2"/>
              <line x1="38" y1="90" x2="47" y2="90" stroke="#5eead4" strokeWidth="2"/>
              <line x1="38" y1="115" x2="47" y2="115" stroke="#5eead4" strokeWidth="2"/>
            </svg>
          )
        };

      default:
        return isSignup ? {
          themeClass: 'theme-default',
          badge: t('auth.signupSub', 'JOIN THE ANIMAL-HEALTH NETWORK').toUpperCase(),
          headline: `${t('hero.h1Line1', 'Connect every signal.')}\n${t('hero.h1Line2', 'Protect every animal.')}`,
          supportText: t('auth.signupSub', 'Create a role-based JeevRaksha workspace and connect with the people, records and workflows needed for faster animal-health response.'),
          points: [
            { id: '01', title: t('hero.trustEarly', 'Report early'), text: t('howItWorks.step1Summary', 'Capture symptoms, mortality and field observations before risks spread.') },
            { id: '02', title: t('response.connectedCare', 'Connect care'), text: t('roles.p', 'Link farmers, field teams, veterinarians and laboratories through one workflow.') },
            { id: '03', title: t('response.footer', 'Act faster'), text: t('howItWorks.p', 'Support referral, preventive action and coordinated response.') }
          ],
          miniTitle: t('roles.sectionLabel', 'One connected network'),
          miniSub: t('footer.footerSub', 'Farmers • Field teams • Veterinarians • Laboratories • Authorities'),
          svgGraphic: (
            <svg viewBox="0 0 240 180" fill="none" xmlns="http://www.w3.org/2000/svg" className="role-svg-graphic">
              <circle cx="120" cy="90" r="75" fill="rgba(16, 185, 129, 0.1)" stroke="rgba(52, 211, 153, 0.25)" strokeWidth="1"/>
              <circle cx="120" cy="90" r="50" stroke="rgba(52, 211, 153, 0.3)" strokeWidth="1.5" strokeDasharray="3 3"/>
              <g transform="translate(120, 90)">
                <circle cx="0" cy="0" r="16" fill="#0891b2" stroke="#38bdf8" strokeWidth="2"/>
                <circle cx="-50" cy="-35" r="12" fill="#059669" stroke="#34d399" strokeWidth="2"/>
                <circle cx="50" cy="-35" r="12" fill="#0d9488" stroke="#2dd4bf" strokeWidth="2"/>
                <circle cx="-45" cy="40" r="12" fill="#16a34a" stroke="#4ade80" strokeWidth="2"/>
                <circle cx="45" cy="40" r="12" fill="#0284c7" stroke="#38bdf8" strokeWidth="2"/>
                <line x1="0" y1="0" x2="-50" y2="-35" stroke="rgba(255,255,255,0.3)" strokeWidth="1.5"/>
                <line x1="0" y1="0" x2="50" y2="-35" stroke="rgba(255,255,255,0.3)" strokeWidth="1.5"/>
                <line x1="0" y1="0" x2="-45" y2="40" stroke="rgba(255,255,255,0.3)" strokeWidth="1.5"/>
                <line x1="0" y1="0" x2="45" y2="40" stroke="rgba(255,255,255,0.3)" strokeWidth="1.5"/>
              </g>
            </svg>
          )
        } : {
          themeClass: 'theme-default',
          badge: `🌿 ${t('nav.brand', 'JEEVRAKSHA PLATFORM').toUpperCase()}`,
          headline: `${t('roles.sectionLabel', 'One network.')}\n${t('hero.h1Line2', 'Every health signal.')}`,
          supportText: t('auth.loginSub', 'Access the tools and information for your role and continue coordinated animal-health reporting, care and surveillance.'),
          points: [
            { id: '01', title: t('hero.trustRole', 'Stay connected'), text: t('roles.h2', 'Access the information relevant to your animal-health role.') },
            { id: '02', title: t('about.benefit2Title', 'Track health'), text: t('about.benefit2Desc', 'Keep treatment, vaccination, diagnostic and case information connected.') },
            { id: '03', title: t('cta.h2', 'Respond with confidence'), text: t('howItWorks.p', 'Support faster assessment, referral and coordinated action.') }
          ],
          miniTitle: t('about.networkTitle', 'Connected animal-health surveillance'),
          miniSub: t('response.footer', 'Early detection • Faster referral • Coordinated response'),
          svgGraphic: (
            <svg viewBox="0 0 240 180" fill="none" xmlns="http://www.w3.org/2000/svg" className="role-svg-graphic">
              <circle cx="120" cy="90" r="75" fill="rgba(16, 185, 129, 0.1)" stroke="rgba(52, 211, 153, 0.25)" strokeWidth="1"/>
              <circle cx="120" cy="90" r="50" stroke="rgba(52, 211, 153, 0.3)" strokeWidth="1.5" strokeDasharray="3 3"/>
              <g transform="translate(120, 90)">
                <circle cx="0" cy="0" r="16" fill="#0891b2" stroke="#38bdf8" strokeWidth="2"/>
                <circle cx="-50" cy="-35" r="12" fill="#059669" stroke="#34d399" strokeWidth="2"/>
                <circle cx="50" cy="-35" r="12" fill="#0d9488" stroke="#2dd4bf" strokeWidth="2"/>
                <circle cx="-45" cy="40" r="12" fill="#16a34a" stroke="#4ade80" strokeWidth="2"/>
                <circle cx="45" cy="40" r="12" fill="#0284c7" stroke="#38bdf8" strokeWidth="2"/>
                <line x1="0" y1="0" x2="-50" y2="-35" stroke="rgba(255,255,255,0.3)" strokeWidth="1.5"/>
                <line x1="0" y1="0" x2="50" y2="-35" stroke="rgba(255,255,255,0.3)" strokeWidth="1.5"/>
                <line x1="0" y1="0" x2="-45" y2="40" stroke="rgba(255,255,255,0.3)" strokeWidth="1.5"/>
                <line x1="0" y1="0" x2="45" y2="40" stroke="rgba(255,255,255,0.3)" strokeWidth="1.5"/>
              </g>
            </svg>
          )
        };
    }
  };

  const content = getRoleContent();

  return (
    <aside className={`auth-showcase ${content.themeClass}`}>
      <div className="auth-showcase-backdrop">
        <div className="auth-blob auth-blob-1" />
        <div className="auth-blob auth-blob-2" />
        <div className="auth-grid-overlay" />
      </div>

      <div className="auth-showcase-header">
        <div className="auth-showcase-brand">
          <img src="/logo.png" alt="JeevRaksha Logo" />
          <span>JeevRaksha</span>
        </div>
        <div className="auth-role-pill-kicker">{content.badge}</div>
      </div>

      <div className="auth-showcase-body">
        <div className="auth-graphic-wrapper">
          {content.svgGraphic}
        </div>

        <h1 className="auth-headline">
          {content.headline.split('\n').map((line, idx) => (
            <React.Fragment key={idx}>
              {line}
              {idx === 0 && content.headline.includes('\n') && <br />}
            </React.Fragment>
          ))}
        </h1>
        <p className="auth-support-text">{content.supportText}</p>

        <div className="auth-showcase-list">
          {content.points.map((pt) => (
            <div key={pt.id} className="auth-point">
              <span className="auth-point-num">{pt.id}</span>
              <div className="auth-point-content">
                <strong>{pt.title}</strong>
                <p>{pt.text}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="auth-mini-panel">
        <div className="auth-mini-indicator" />
        <div>
          <span className="auth-mini-title">{content.miniTitle}</span>
          <p className="auth-mini-sub">{content.miniSub}</p>
        </div>
      </div>
    </aside>
  );
};

export default RoleVisual;
