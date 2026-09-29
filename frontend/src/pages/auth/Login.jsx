import React, { useState } from 'react';
import { ArrowRight, CheckCircle2, ShieldCheck, Activity, Globe2 } from 'lucide-react';
import RoleSelector from '../../components/RoleSelector';
import { useNavigate } from 'react-router-dom';
import LoginForm from '../../components/LoginForm';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import '../../styles/PublicAuth.css';

const AuthHeader = ({ isSignup }) => {
  const navigate = useNavigate();
  const { language, setLanguage, t } = useLanguage();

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

        {isSignup ? (
          <button type="button" className="jr-auth-header-link" onClick={() => navigate('/login')}>
            Already have an account <ArrowRight size={15} />
          </button>
        ) : (
          <button type="button" className="jr-auth-header-link" onClick={() => navigate('/signup')}>
            Create account <ArrowRight size={15} />
          </button>
        )}
      </div>
    </header>
  );
};

const AuthJourney = () => (
  <aside className="jr-auth-journey">
    <div>
      <span className="jr-journey-kicker"><Activity size={14} /> CONNECTED ANIMAL HEALTH NETWORK</span>
      <h1>One platform.<br /><strong>Every stage of animal health.</strong></h1>
      <p>
        JeevRaksha connects the complete reporting and response chain so important health information can move from the field to coordinated action.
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
      <div><ShieldCheck size={17} /><span><strong>Role-based access</strong> · Secure, coordinated workflows</span></div>
      <div><CheckCircle2 size={17} /><span><strong>Field-ready</strong> · Built for multilingual animal-health operations</span></div>
    </div>
  </aside>
);

const Login = () => {
  const [selectedRole, setSelectedRole] = useState(null);
  const {
    loginWithPassword,
    requestFarmerLoginOtp,
    verifyFarmerLoginOtp,
    requestDealerLoginOtp,
    verifyDealerLoginOtp,
    requestPasswordResetOtp,
    verifyPasswordResetOtp,
    resetPassword,
    getDashboardPath,
  } = useAuth();
  const navigate = useNavigate();

  const handleLoginSubmit = async (payload) => {
    let user;
    if (payload.action === 'request-farmer-otp') return requestFarmerLoginOtp(payload.mobile);
    if (payload.action === 'verify-farmer-otp') {
      user = await verifyFarmerLoginOtp(payload.mobile, payload.otp);
    } else if (payload.action === 'request-dealer-otp') {
      return requestDealerLoginOtp(payload.mobile);
    } else if (payload.action === 'verify-dealer-otp') {
      user = await verifyDealerLoginOtp(payload.mobile, payload.otp);
    } else {
      user = await loginWithPassword(payload.email, payload.password, payload.role);
    }
    navigate(getDashboardPath(user.role));
    return user;
  };

  return (
    <div className="jr-auth-page">
      <AuthHeader isSignup={false} />
      <main className="jr-auth-main">
        <div className="jr-auth-bg" aria-hidden="true">
          <span className="jr-auth-orb orb-a" />
          <span className="jr-auth-orb orb-b" />
          <span className="jr-auth-grid" />
        </div>

        <div className="jr-auth-layout">
          <AuthJourney />

          <section className="jr-auth-card">
            <div className="jr-auth-card-head">
              <span className="jr-auth-eyebrow">SECURE WORKSPACE ACCESS</span>
              <h2>Welcome back</h2>
              <p>Choose your JeevRaksha role and sign in to your workspace.</p>
            </div>

            {!selectedRole ? (
              <div className="jr-auth-role-area">
                <RoleSelector selectedRole={selectedRole} onSelectRole={setSelectedRole} />
              </div>
            ) : (
              <div className="jr-auth-form-area">
                <LoginForm
                  role={selectedRole}
                  onSubmit={handleLoginSubmit}
                  onForgotPasswordRequestOtp={requestPasswordResetOtp}
                  onForgotPasswordVerifyOtp={verifyPasswordResetOtp}
                  onResetPassword={resetPassword}
                  onChangeRole={() => setSelectedRole(null)}
                  onSwitchToSignup={() => navigate('/signup')}
                />
              </div>
            )}
          </section>
        </div>
      </main>
    </div>
  );
};

export default Login;
