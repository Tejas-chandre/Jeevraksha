import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useLanguage } from '../../context/LanguageContext';
import {
  Activity,
  ArrowRight,
  BarChart3,
  BellRing,
  CheckCircle2,
  Database,
  FileHeart,
  HeartPulse,
  Languages,
  Map,
  MapPinned,
  Menu,
  Microscope,
  Route,
  ScanSearch,
  ShieldCheck,
  Sparkles,
  Syringe,
  Stethoscope,
  Wifi,
  X,
} from 'lucide-react';
import '../../LandingPage.css';

const HERO_ANIMALS = '/jeevraksha-hero-background.png';
const heroCopy = {
  en: {
    line1: 'Protect every animal.',
    line2: 'Act before disease spreads.',
    lead: 'JeevRaksha connects livestock owners, field teams, veterinarians, laboratories and authorities through one coordinated platform for earlier detection, faster response and healthier herds.',
  },
  hi: {
    line1: 'हर पशु की सुरक्षा।',
    line2: 'बीमारी फैलने से पहले कार्रवाई।',
    lead: 'जीवरक्षा पशुपालकों, फील्ड टीम, पशु चिकित्सकों, प्रयोगशालाओं और सरकारी अधिकारियों को एक ही समन्वित प्लेटफॉर्म से जोड़ता है।',
  },
  mr: {
    line1: 'प्रत्येक प्राण्याचे संरक्षण.',
    line2: 'रोग पसरण्यापूर्वी कृती करा.',
    lead: 'जीवरक्षा पशुपालक, फील्ड टीम, पशुवैद्यक, प्रयोगशाळा आणि सरकारी यंत्रणांना एका समन्वित प्लॅटफॉर्मवर जोडते.',
  },
};

const featureList = [
  {
    icon: 'activity',
    titleKey: 'capabilities.cap1Title',
    descKey: 'capabilities.cap1Desc',
    fallbackTitle: 'Early health reporting',
    fallbackDesc: 'Capture symptoms, mortality events and field observations before risks spread.',
  },
  {
    icon: 'file',
    titleKey: 'capabilities.cap2Title',
    descKey: 'capabilities.cap2Desc',
    fallbackTitle: 'Animal & herd records',
    fallbackDesc: 'Keep vaccination, treatment, diagnostic and case history connected.',
  },
  {
    icon: 'scan',
    titleKey: 'capabilities.cap3Title',
    descKey: 'capabilities.cap3Desc',
    fallbackTitle: 'Risk intelligence',
    fallbackDesc: 'Bring symptom, history and location signals together for structured risk assessment.',
  },
  {
    icon: 'lab',
    titleKey: 'capabilities.cap5Title',
    descKey: 'capabilities.cap5Desc',
    fallbackTitle: 'Laboratory referral',
    fallbackDesc: 'Move samples from field collection to testing, results and case escalation.',
  },
  {
    icon: 'syringe',
    titleKey: 'capabilities.cap4Title',
    descKey: 'capabilities.cap4Desc',
    fallbackTitle: 'Vaccination & prevention',
    fallbackDesc: 'Track due care, preventive actions and coverage gaps across locations.',
  },
  {
    icon: 'bell',
    titleKey: 'capabilities.cap6Title',
    descKey: 'capabilities.cap6Desc',
    fallbackTitle: 'Alerts & advisories',
    fallbackDesc: 'Deliver practical multilingual guidance to the people who need it.',
  },
];

const roleList = [
  {
    icon: '👨‍🌾',
    titleKey: 'roles.farmerTitle',
    descKey: 'roles.farmerDesc',
    fallbackTitle: 'Farmers / Livestock Owners',
    fallbackDesc: 'Report symptoms, mortality and animal-health concerns.',
  },
  {
    icon: '⚕️',
    titleKey: 'roles.vetTitle',
    descKey: 'roles.vetDesc',
    fallbackTitle: 'Veterinarians',
    fallbackDesc: 'Review cases, diagnose, prescribe treatment and follow up.',
  },
  {
    icon: '🩺',
    titleKey: 'roles.paravetTitle',
    descKey: 'roles.paravetDesc',
    fallbackTitle: 'Field Team / Para-veterinary Workers',
    fallbackDesc: 'Verify cases, conduct field visits, collect samples and update records.',
  },
  {
    icon: '🧪',
    titleKey: 'roles.labTitle',
    descKey: 'roles.labDesc',
    fallbackTitle: 'Laboratory Officers',
    fallbackDesc: 'Receive samples, process tests and publish verified findings.',
  },
  {
    icon: '🏛️',
    titleKey: 'roles.govTitle',
    descKey: 'roles.govDesc',
    fallbackTitle: 'Government Authorities',
    fallbackDesc: 'Monitor disease signals, trends and coordinated response.',
  },
];

const workflow = [
  ['01', 'Report', 'Farmers capture symptoms, mortality and animal-health concerns.'],
  ['02', 'Veterinary review', 'Veterinarians review reported cases and guide clinical assessment.'],
  ['03', 'Field verification', 'Para-veterinary workers verify conditions, visits, samples and vaccinations.'],
  ['04', 'Laboratory confirmation', 'Laboratories process samples and publish verified findings.'],
  ['05', 'Government action', 'Authorities use connected surveillance, risk intelligence and trends for coordinated response.'],
];

const outcomes = [
  ['clock', 'Earlier detection', 'Health concerns can be reported before they become larger outbreaks.'],
  ['route', 'Faster response', 'Cases can move from report to field and veterinary action with less delay.'],
  ['database', 'Connected history', 'Animal and herd records support better clinical and preventive decisions.'],
  ['chart', 'Evidence-based surveillance', 'Authorities can act on verified trends, clusters and response information.'],
];

const iconMap = {
  activity: Activity,
  file: FileHeart,
  scan: ScanSearch,
  lab: Microscope,
  syringe: Syringe,
  bell: BellRing,
  clock: HeartPulse,
  route: Route,
  database: Database,
  chart: BarChart3,
};

const workflowIcons = [
  FileHeart,
  ScanSearch,
  Stethoscope,
  Syringe,
  ShieldCheck,
];

function Icon({ name, size = 20 }) {
  const Component = iconMap[name] || Activity;

  return (
    <Component
      size={size}
      strokeWidth={1.9}
      aria-hidden="true"
    />
  );
}

function SectionHeading({ eyebrow, title, sub }) {
  return (
    <div className="jr-section-heading">
      <span className="jr-eyebrow">{eyebrow}</span>
      <h2>{title}</h2>
      <p>{sub}</p>
    </div>
  );
}

export default function LandingPage() {
  const {
    language,
    setLanguage,
    t,
  } = useLanguage();

  const navigate = useNavigate();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [selectedRole, setSelectedRole] = useState(null);
  const [selectedFeature, setSelectedFeature] = useState(null);

  const hero = useMemo(
    () => heroCopy[language] || heroCopy.en,
    [language]
  );

  useEffect(() => {
    document.title =
      'JeevRaksha | Livestock Health & Early Warning';
  }, []);

  const scrollTo = (id) => {
    setMobileOpen(false);

    document
      .getElementById(id)
      ?.scrollIntoView({
        behavior: 'smooth',
        block: 'start',
      });
  };

  const navItems = [
    ['home', t('nav.home', 'Home')],
    ['how', t('nav.howItWorks', 'How It Works')],
    ['features', t('nav.capabilities', 'Features')],
    ['impact', 'Impact'],
    ['about', t('nav.about', 'About')],
  ];

  return (
    <div className="jr-landing">

      {/* =====================================================
          NAVIGATION
      ===================================================== */}

      <header className="jr-nav">
        <div className="jr-shell">
          <div className="jr-wide jr-nav-inner">

            <button
              className="jr-brand"
              type="button"
              onClick={() => navigate('/')}
              aria-label="JeevRaksha home"
            >
              <img
                src="/jeevraksha-logo-full.png"
                alt="JeevRaksha"
              />
            </button>

            <nav
              className={`jr-nav-links ${mobileOpen ? 'open' : ''
                }`}
              aria-label="Primary navigation"
            >
              {navItems.map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => scrollTo(id)}
                >
                  {label}
                </button>
              ))}
            </nav>

            <div className="jr-nav-actions">

              <label className="jr-language">
                <Languages size={16} />

                <select
                  value={language}
                  onChange={(e) =>
                    setLanguage(e.target.value)
                  }
                  aria-label="Select language"
                >
                  <option value="en">
                    English
                  </option>

                  <option value="hi">
                    हिन्दी
                  </option>

                  <option value="mr">
                    मराठी
                  </option>
                </select>
              </label>

              <Link
                to="/login"
                className="jr-login"
              >
                {t('nav.login', 'Login')}
              </Link>

              <Link
                to="/signup"
                className="jr-primary"
              >
                {t(
                  'nav.createAccount',
                  'Get Started'
                )}

                <ArrowRight size={16} />
              </Link>

              <button
                className="jr-menu"
                type="button"
                onClick={() =>
                  setMobileOpen((value) => !value)
                }
                aria-label="Toggle menu"
              >
                {mobileOpen ? (
                  <X size={19} />
                ) : (
                  <Menu size={19} />
                )}
              </button>

            </div>
          </div>
        </div>
      </header>

      <main>

        {/* =====================================================
            HERO
        ===================================================== */}

        <section
          className="jr-hero"
          id="home"
          style={{
            '--jr-hero-image':
              `url("${HERO_ANIMALS}")`,
          }}
        >
          <div className="jr-shell">

            <div className="jr-wide jr-hero-content">

              <div className="jr-hero-copy">

                <span className="jr-hero-eyebrow">
                  <span className="jr-dot" />

                  {language === 'hi'
                    ? 'स्मार्ट पशु स्वास्थ्य और प्रारंभिक चेतावनी'
                    : language === 'mr'
                      ? 'स्मार्ट पशुधन आरोग्य आणि पूर्वसूचना'
                      : 'Intelligent livestock health & early warning'}
                </span>

                <h1>
                  {hero.line1}
                  <br />
                  <span>
                    {hero.line2}
                  </span>
                </h1>

                <p className="jr-hero-lead">
                  {hero.lead}
                </p>

                <div className="jr-hero-buttons">

                  <Link
                    to="/signup"
                    className="jr-primary jr-hero-primary"
                  >
                    {language === 'hi'
                      ? 'स्वास्थ्य समस्या रिपोर्ट करें'
                      : language === 'mr'
                        ? 'आरोग्य समस्या नोंदवा'
                        : 'Report a Health Issue'}

                    <ArrowRight size={18} />
                  </Link>

                  <button
                    type="button"
                    className="jr-outline"
                    onClick={() => scrollTo('how')}
                  >
                    {language === 'hi'
                      ? 'प्लेटफॉर्म देखें'
                      : language === 'mr'
                        ? 'प्लॅटफॉर्म पहा'
                        : 'Explore the Platform'}
                  </button>

                </div>

                <div className="jr-trust">

                  <span>
                    <CheckCircle2 size={15} />

                    {language === 'hi'
                      ? 'बहु-प्रजाति रिकॉर्ड'
                      : language === 'mr'
                        ? 'अनेक प्रजातींचे रेकॉर्ड'
                        : 'Multi-species records'}
                  </span>

                  <span>
                    <CheckCircle2 size={15} />

                    {language === 'hi'
                      ? 'भूमिका-आधारित प्रतिक्रिया'
                      : language === 'mr'
                        ? 'भूमिका-आधारित प्रतिसाद'
                        : 'Role-based response'}
                  </span>

                  <span>
                    <CheckCircle2 size={15} />

                    {language === 'hi'
                      ? 'बहुभाषी सहायता'
                      : language === 'mr'
                        ? 'बहुभाषिक सहाय्य'
                        : 'Multilingual support'}
                  </span>

                </div>

              </div>

            </div>
          </div>


        </section>

        {/* =====================================================
            HOW IT WORKS
        ===================================================== */}

        <section
          className="jr-section jr-section-white"
          id="how"
        >
          <div className="jr-shell">

            <div className="jr-wide">

              <SectionHeading
                eyebrow={t(
                  'howItWorks.label',
                  'HOW JEEVRAKSHA WORKS'
                )}
                title={t(
                  'howItWorks.h2',
                  'One health signal. One connected response.'
                )}
                sub={t(
                  'howItWorks.p',
                  'JeevRaksha connects the people and workflows needed for early detection, response and prevention.'
                )}
              />

              <div className="jr-step-grid">

                {workflow.map((step, index) => {

                  const StepIcon =
                    workflowIcons[index];

                  return (
                    <article
                      className="jr-step-card"
                      key={step[0]}
                    >

                      <div className="jr-step-icon">
                        <StepIcon size={21} />
                      </div>

                      <span className="jr-step-no">
                        {step[0]}
                      </span>

                      <h3>
                        {step[1]}
                      </h3>

                      <p>
                        {step[2]}
                      </p>

                    </article>
                  );
                })}

              </div>

            </div>
          </div>
        </section>

        {/* =====================================================
            ROLE NETWORK
        ===================================================== */}

        <section
          className="jr-section jr-section-soft"
          id="ecosystem"
        >
          <div className="jr-shell">

            <div className="jr-wide">

              <SectionHeading
                eyebrow={t(
                  'roles.sectionLabel',
                  'ONE CONNECTED NETWORK'
                )}
                title={t(
                  'roles.h2',
                  'Every role sees the information they need.'
                )}
                sub={t(
                  'roles.p',
                  'JeevRaksha connects farmers, field teams, veterinarians, laboratories and authorities into one coordinated animal-health response.'
                )}
              />

              <div className="jr-role-grid">

                {roleList.map((role, index) => (
                  <article
                    className="jr-role-card"
                    key={role.titleKey}
                    onClick={() =>
                      setSelectedRole(role)
                    }
                  >

                    <div className="jr-role-top">
                      <span>
                        0{index + 1}
                      </span>

                      <small>
                        CONNECTED ROLE
                      </small>
                    </div>

                    <div className="jr-role-icon">
                      {role.icon}
                    </div>

                    <h3>
                      {t(
                        role.titleKey,
                        role.fallbackTitle
                      )}
                    </h3>

                    <p>
                      {t(
                        role.descKey,
                        role.fallbackDesc
                      )}
                    </p>

                    <span className="jr-card-link">
                      View role
                      <ArrowRight size={14} />
                    </span>

                  </article>
                ))}

              </div>

            </div>
          </div>
        </section>

        {/* =====================================================
            FEATURES
        ===================================================== */}

        <section
          className="jr-section jr-section-white"
          id="features"
        >
          <div className="jr-shell">

            <div className="jr-wide">

              <SectionHeading
                eyebrow={t(
                  'capabilities.sectionLabel',
                  'BUILT FOR SIH 26128'
                )}
                title={t(
                  'capabilities.h2',
                  'Everything needed for earlier disease detection.'
                )}
                sub={t(
                  'capabilities.p',
                  'A practical digital layer for reporting, records, triage, referral, surveillance and prevention.'
                )}
              />

              <div className="jr-feature-grid">

                {featureList.map((feature) => (
                  <article
                    className="jr-feature-card"
                    key={feature.titleKey}
                    onClick={() =>
                      setSelectedFeature(feature)
                    }
                  >

                    <div className="jr-feature-icon">
                      <Icon
                        name={feature.icon}
                        size={21}
                      />
                    </div>

                    <h3>
                      {t(
                        feature.titleKey,
                        feature.fallbackTitle
                      )}
                    </h3>

                    <p>
                      {t(
                        feature.descKey,
                        feature.fallbackDesc
                      )}
                    </p>

                    <span className="jr-card-link">
                      Explore capability
                      <ArrowRight size={14} />
                    </span>

                  </article>
                ))}

              </div>

            </div>
          </div>
        </section>

        {/* =====================================================
            SURVEILLANCE
        ===================================================== */}

        <section
          className="jr-section jr-surveillance-section"
          id="impact"
        >
          <div className="jr-shell">

            <div className="jr-wide">

              <SectionHeading
                eyebrow="SURVEILLANCE & DECISION SUPPORT"
                title="See the bigger picture without inventing the data."
                sub="The landing page demonstrates the surveillance workflow. Live risk values, district alerts and maps will be populated by the platform when verified records are available."
              />

              <div className="jr-surveillance">

                <div className="jr-surveillance-copy">

                  <span className="jr-dark-eyebrow">
                    RISK INTELLIGENCE
                  </span>

                  <h3>
                    From local signals to smarter decisions.
                  </h3>

                  <p>
                    JeevRaksha is designed to combine
                    verified case records, animal history
                    and location signals into a
                    decision-support layer for
                    veterinarians and authorities.
                  </p>

                  <div className="jr-points">

                    <span>
                      <CheckCircle2 size={15} />
                      Location-aware case records
                    </span>

                    <span>
                      <CheckCircle2 size={15} />
                      Disease trend analysis
                    </span>

                    <span>
                      <CheckCircle2 size={15} />
                      Risk-zone visualization
                    </span>

                    <span>
                      <CheckCircle2 size={15} />
                      Field response visibility
                    </span>

                  </div>

                  <button
                    type="button"
                    className="jr-primary"
                    onClick={() => scrollTo('about')}
                  >
                    Understand the workflow
                    <ArrowRight size={16} />
                  </button>

                </div>

                <div className="jr-intel-board">

                  <div className="jr-board-top">

                    <div>
                      <small>
                        PLATFORM INTELLIGENCE
                      </small>

                      <h3>
                        Surveillance view
                      </h3>
                    </div>

                    <MapPinned size={21} />

                  </div>

                  <div className="jr-board-grid">

                    <div className="jr-map-visual">

                      <div className="jr-map-grid" />
                      <div className="jr-map-shape" />

                      <div className="jr-map-zone zone-a" />
                      <div className="jr-map-zone zone-b" />
                      <div className="jr-map-zone zone-c" />

                      <div className="jr-map-caption">
                        <Map size={13} />
                        Risk visualization • platform data
                      </div>

                    </div>

                    <div className="jr-board-side">

                      <div className="jr-intel-card">

                        <small>
                          DATA STATUS
                        </small>

                        <h4>
                          Ready for connected records
                        </h4>

                        <p>
                          Risk values, alerts and
                          district views appear here
                          when verified platform data
                          is available.
                        </p>

                      </div>

                      <div className="jr-intel-card">

                        <small>
                          Trend intelligence
                        </small>

                        <div className="jr-bars">
                          <span className="jr-bar bar1" />
                          <span className="jr-bar bar2" />
                          <span className="jr-bar bar3" />
                          <span className="jr-bar bar4" />
                          <span className="jr-bar bar5" />
                          <span className="jr-bar bar6" />
                        </div>

                        <div className="jr-bar-labels">
                          <span>R1</span>
                          <span>R2</span>
                          <span>R3</span>
                          <span>R4</span>
                          <span>R5</span>
                          <span>R6</span>
                        </div>

                      </div>

                    </div>

                  </div>
                </div>

              </div>
            </div>
          </div>
        </section>

        {/* =====================================================
            OUTCOMES
        ===================================================== */}

        <section className="jr-section jr-section-white">

          <div className="jr-shell">

            <div className="jr-wide">

              <SectionHeading
                eyebrow="THE OUTCOME"
                title="Better information. Better action. Better animal health."
                sub="JeevRaksha is designed around meaningful operational improvements instead of decorative or fictional statistics."
              />

              <div className="jr-outcome-grid">

                {outcomes.map((item) => (
                  <article
                    className="jr-outcome"
                    key={item[1]}
                  >

                    <div className="jr-outcome-icon">
                      <Icon
                        name={item[0]}
                        size={20}
                      />
                    </div>

                    <h3>
                      {item[1]}
                    </h3>

                    <p>
                      {item[2]}
                    </p>

                  </article>
                ))}

              </div>

            </div>
          </div>
        </section>

        {/* =====================================================
            ABOUT
        ===================================================== */}

        <section
          className="jr-section jr-section-soft"
          id="about"
        >
          <div className="jr-shell">

            <div className="jr-wide jr-about-grid">

              <div className="jr-about-copy">

                <span className="jr-eyebrow">
                  {t(
                    'about.sectionLabel',
                    'WHY JEEVRAKSHA'
                  )}
                </span>

                <h2>
                  {t(
                    'about.h2',
                    'Designed for the realities of livestock healthcare in India.'
                  )}
                </h2>

                <p>
                  {t(
                    'about.lead',
                    'Timely reporting, accessible field care, reliable records, diagnostics and coordinated response are essential for better livestock health.'
                  )}
                </p>

                <div className="jr-about-list">

                  <div>
                    <CheckCircle2 size={17} />
                    Supports multiple livestock and poultry species.
                  </div>

                  <div>
                    <CheckCircle2 size={17} />
                    Connects farmer, veterinary, para-veterinary and laboratory workflows.
                  </div>

                  <div>
                    <CheckCircle2 size={17} />
                    Designed for multilingual and field-friendly access.
                  </div>

                  <div>
                    <CheckCircle2 size={17} />
                    Ready to evolve toward AI-assisted risk and outbreak intelligence.
                  </div>

                </div>

              </div>

              <div className="jr-about-card">

                <div className="jr-about-card-top">

                  <HeartPulse size={20} />

                  <div>

                    <h3>
                      Connected Animal Health Network
                    </h3>

                    <p>
                      Farmer → Veterinary → Para-veterinary → Laboratory → Government
                    </p>

                  </div>

                </div>

                <div className="jr-network-line">

                  {roleList.map((role, index) => (
                    <React.Fragment key={role.titleKey}>

                      <div className="jr-network-item">

                        <div className="jr-network-icon">
                          {role.icon}
                        </div>

                        <div>

                          <strong>
                            {t(
                              role.titleKey,
                              role.fallbackTitle
                            )}
                          </strong>

                          <span>
                            {t(
                              role.descKey,
                              role.fallbackDesc
                            )}
                          </span>

                        </div>

                      </div>

                      {index < roleList.length - 1 ? (
                        <div className="jr-network-connector" />
                      ) : null}

                    </React.Fragment>
                  ))}

                </div>

              </div>

            </div>
          </div>
        </section>

        {/* =====================================================
            CTA
        ===================================================== */}

        <section className="jr-cta">

          <div className="jr-shell">

            <div className="jr-wide jr-cta-card">

              <div>

                <span className="jr-dark-eyebrow">
                  JEEVRAKSHA • ONE HEALTH PLATFORM
                </span>

                <h2>
                  Turn every health signal into earlier action.
                </h2>

                <p>
                  Explore the platform built to connect
                  reporting, field response, veterinary care,
                  diagnostics and surveillance.
                </p>

              </div>

              <div className="jr-cta-actions">

                <Link
                  to="/signup"
                  className="jr-primary jr-light-btn"
                >
                  {t(
                    'nav.createAccount',
                    'Get Started'
                  )}

                  <ArrowRight size={16} />
                </Link>

                <Link
                  to="/login"
                  className="jr-outline"
                >
                  {t(
                    'nav.login',
                    'Login'
                  )}
                </Link>

              </div>

            </div>
          </div>
        </section>

      </main>

      {/* =====================================================
          FOOTER
      ===================================================== */}

      <footer className="jr-footer">

        <div className="jr-shell">

          <div className="jr-wide jr-footer-main">

            <div className="jr-footer-brand">

              <button
                className="jr-brand"
                type="button"
                onClick={() => navigate('/')}
              >
                <img
                  src="/jeevraksha-logo-full.png"
                  alt="JeevRaksha"
                />
              </button>

              <p>
                {t(
                  'footer.tagline',
                  'Intelligent livestock health, early warning and coordinated response.'
                )}
              </p>

            </div>

            <div>

              <h4>
                {t(
                  'footer.platform',
                  'Platform'
                )}
              </h4>

              <a href="#how">
                How It Works
              </a>

              <a href="#features">
                Features
              </a>

              <a href="#impact">
                Surveillance
              </a>

            </div>

            <div>

              <h4>
                Explore
              </h4>

              <a href="#ecosystem">
                For Users
              </a>

              <a href="#about">
                About JeevRaksha
              </a>

              <a href="#home">
                Back to top
              </a>

            </div>

            <div>

              <h4>
                {t(
                  'footer.account',
                  'Account'
                )}
              </h4>

              <Link to="/login">
                {t(
                  'nav.login',
                  'Login'
                )}
              </Link>

              <Link to="/signup">
                {t(
                  'nav.createAccount',
                  'Get Started'
                )}
              </Link>

            </div>

          </div>

          <div className="jr-footer-bottom">

            <div className="jr-wide jr-footer-bottom-inner">

              <span>
                © {new Date().getFullYear()} JeevRaksha.
                {' '}
                {t(
                  'footer.rights',
                  'All rights reserved.'
                )}
              </span>

              <span>
                Animal health • Surveillance • Response
              </span>

            </div>

          </div>

        </div>

      </footer>

      {/* =====================================================
          ROLE MODAL
      ===================================================== */}

      {selectedRole && (
        <div
          className="jr-modal-backdrop"
          onClick={() => setSelectedRole(null)}
          role="dialog"
          aria-modal="true"
        >

          <div
            className="jr-modal"
            onClick={(e) =>
              e.stopPropagation()
            }
          >

            <button
              className="jr-modal-close"
              type="button"
              onClick={() =>
                setSelectedRole(null)
              }
              aria-label="Close"
            >
              <X size={18} />
            </button>

            <div className="jr-modal-icon">
              {selectedRole.icon}
            </div>

            <h3>
              {t(
                selectedRole.titleKey,
                selectedRole.fallbackTitle
              )}
            </h3>

            <p>
              {t(
                selectedRole.descKey,
                selectedRole.fallbackDesc
              )}
            </p>

            <div className="jr-modal-flow">

              <div>
                <CheckCircle2 size={15} />
                Report or receive the health signal
              </div>

              <div>
                <CheckCircle2 size={15} />
                Assess and update the connected case record
              </div>

              <div>
                <CheckCircle2 size={15} />
                Coordinate the next action with the network
              </div>

            </div>

          </div>
        </div>
      )}

      {/* =====================================================
          FEATURE MODAL
      ===================================================== */}

      {selectedFeature && (
        <div
          className="jr-modal-backdrop"
          onClick={() =>
            setSelectedFeature(null)
          }
          role="dialog"
          aria-modal="true"
        >

          <div
            className="jr-modal"
            onClick={(e) =>
              e.stopPropagation()
            }
          >

            <button
              className="jr-modal-close"
              type="button"
              onClick={() =>
                setSelectedFeature(null)
              }
              aria-label="Close"
            >
              <X size={18} />
            </button>

            <div className="jr-modal-icon">
              <Sparkles size={22} />
            </div>

            <h3>
              {t(
                selectedFeature.titleKey,
                selectedFeature.fallbackTitle
              )}
            </h3>

            <p>
              {t(
                selectedFeature.descKey,
                selectedFeature.fallbackDesc
              )}
            </p>

            <div className="jr-modal-flow">

              <div>
                <ShieldCheck size={15} />
                Designed for role-based access and verified workflows
              </div>

              <div>
                <Activity size={15} />
                Built to connect records across the animal-health journey
              </div>

              <div>
                <ArrowRight size={15} />
                Expandable as backend intelligence and live data are connected
              </div>

            </div>

          </div>
        </div>
      )}

    </div>
  );
}