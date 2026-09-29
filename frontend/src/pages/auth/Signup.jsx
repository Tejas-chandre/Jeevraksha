import React, { useState } from 'react';
import { ArrowRight, CheckCircle2, ShieldCheck, UserRoundPlus, Globe2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import RoleSelector from '../../components/RoleSelector';
import SignupForm from '../../components/SignupForm';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import '../../styles/PublicAuth.css';

const AuthHeader = () => {
  const navigate = useNavigate();
  const { language, setLanguage } = useLanguage();

  return (
    <header className="jr-auth-header">
      <button type="button" className="jr-auth-brand" onClick={() => navigate('/')} aria-label="Go to JeevRaksha home">
        <img src="/logo.png" alt="JeevRaksha" />
        <span>Jeev<span>Raksha</span></span>
      </button>

      <div className="jr-auth-header-actions">
        <div className="jr-auth-language">
          <Globe2 size={15} />
          <select value={language} onChange={(e) => setLanguage(e.target.value)} aria-label="Language">
            <option value="en">English</option>
            <option value="hi">हिन्दी</option>
            <option value="mr">मराठी</option>
          </select>
        </div>
        <span className="jr-auth-header-divider" />
        <button type="button" className="jr-auth-header-link" onClick={() => navigate('/login')}>
          Already registered <ArrowRight size={15} />
        </button>
      </div>
    </header>
  );
};

const AuthJourney = () => (
  <aside className="jr-auth-journey">
    <div>
      <span className="jr-journey-kicker"><UserRoundPlus size={14} /> JOIN THE JEEVRAKSHA NETWORK</span>
      <h1>Create access for<br /><strong>your role in the chain.</strong></h1>
      <p>
        Your workspace is tailored to the responsibilities of your role, while health information stays connected across the animal-health workflow.
      </p>
    </div>

    <div className="jr-journey-flow">
      {[
        ['01', 'Farmer', 'Report symptoms, mortality and animal-health concerns.'],
        ['02', 'Veterinarian', 'Review clinical cases and guide diagnosis and treatment.'],
        ['03', 'Para-veterinary', 'Verify field conditions, visits, samples and vaccinations.'],
        ['04', 'Laboratory', 'Process samples and publish verified diagnostic findings.'],
        ['05', 'Government', 'Monitor trends, risk clusters and coordinated response.'],
      ].map(([num, title, text]) => (
        <div className="jr-journey-step" key={num}>
          <span className="jr-journey-number">{num}</span>
          <div><strong>{title}</strong><span>{text}</span></div>
        </div>
      ))}
    </div>

    <div className="jr-journey-footer">
      <div><ShieldCheck size={17} /><span><strong>Verified role access</strong> · Your permissions follow your workspace</span></div>
      <div><CheckCircle2 size={17} /><span><strong>Connected records</strong> · Information can move across the response chain</span></div>
    </div>
  </aside>
);

const Signup = () => {
  const [selectedRole, setSelectedRole] = useState(null);
  const { requestRegistrationOtp, verifyRegistrationOtp, getDashboardPath } = useAuth();
  const navigate = useNavigate();

  const handleSignupSubmit = async (userData) => requestRegistrationOtp(userData);

  const handleVerifyOtp = async (mobile, otp) => {
    const user = await verifyRegistrationOtp(mobile, otp);
    navigate(getDashboardPath(user.role));
    return user;
  };

  return (
    <div className="jr-auth-page">
      <AuthHeader />
      <main className="jr-auth-main">
        <div className="jr-auth-bg" aria-hidden="true">
          <span className="jr-auth-orb orb-a" />
          <span className="jr-auth-orb orb-b" />
          <span className="jr-auth-grid" />
        </div>

        <div className="jr-auth-layout signup-layout">
          <AuthJourney />

          <section className="jr-auth-card jr-auth-card-signup">
            <div className="jr-auth-card-head">
              <span className="jr-auth-eyebrow">SECURE ACCOUNT REGISTRATION</span>
              <h2>Create your account</h2>
              <p>Select your role first. We will then show only the information needed for that workspace.</p>
            </div>

            {!selectedRole ? (
              <div className="jr-auth-role-area">
                <RoleSelector selectedRole={selectedRole} onSelectRole={setSelectedRole} />
              </div>
            ) : (
              <div className="jr-auth-form-area">
                <SignupForm
                  role={selectedRole}
                  onSubmit={handleSignupSubmit}
                  onVerifyOtp={handleVerifyOtp}
                  onChangeRole={() => setSelectedRole(null)}
                  onSwitchToLogin={() => navigate('/login')}
                />
              </div>
            )}
          </section>
        </div>
      </main>
    </div>
  );
};

export default Signup;
