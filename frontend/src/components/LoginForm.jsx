import React, { useState } from 'react';
import { ROLES } from '../services/authService';
import { Mail, Smartphone, KeyRound, LockKeyhole, Eye, EyeOff } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import RoleBadge from './auth/RoleBadge';
import LoginAlert from './auth/LoginAlert';

const LoginForm = ({
  role,
  onSubmit,
  onForgotPasswordRequestOtp,
  onForgotPasswordVerifyOtp,
  onResetPassword,
  onSwitchToSignup,
  onChangeRole,
}) => {
  const { t } = useLanguage();
  const isFarmer = role === ROLES.FARMER;
  const isDealer = role === ROLES.DEALER;
  const isOtpRole = isFarmer || isDealer;
  const [mode, setMode] = useState('login');
  const [loginStep, setLoginStep] = useState('credentials');
  const [forgotStep, setForgotStep] = useState('mobile');
  const [identifier, setIdentifier] = useState('');
  const [mobile, setMobile] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);

  const clearFeedback = () => {
    setError('');
    setMessage('');
  };

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    clearFeedback();

    try {
      setLoading(true);
      if (isOtpRole) {
        if (!identifier.trim()) throw new Error(t('auth.mobileRequired', 'Please enter your mobile number.'));

        const actionPrefix = isDealer ? 'dealer' : 'farmer';
        if (loginStep === 'credentials') {
          await onSubmit({ action: `request-${actionPrefix}-otp`, mobile: identifier.trim(), role });
          setLoginStep('otp');
          setMessage(t('auth.otpSentMsg', 'OTP sent successfully to your mobile number.'));
        } else {
          if (!otp.trim()) throw new Error(t('auth.otpRequired', 'Please enter the 6-digit OTP.'));
          await onSubmit({ action: `verify-${actionPrefix}-otp`, mobile: identifier.trim(), otp: otp.trim(), role });
        }
      } else {
        if (!identifier.trim() || !password) throw new Error(t('auth.emailPassRequired', 'Please enter both email and password.'));
        await onSubmit({ action: 'password-login', email: identifier.trim(), password, role });
      }
    } catch (err) {
      setError(err.message || t('auth.loginFailed', 'Login failed. Please check your credentials.'));
    } finally {
      setLoading(false);
    }
  };

  const handleForgotSubmit = async (e) => {
    e.preventDefault();
    clearFeedback();

    try {
      setLoading(true);
      if (forgotStep === 'mobile') {
        if (!mobile.trim()) throw new Error(t('auth.mobileRequired', 'Please enter your registered mobile number.'));
        await onForgotPasswordRequestOtp(mobile.trim());
        setForgotStep('otp');
        setMessage(t('auth.resetOtpSent', 'Password reset OTP sent to your registered mobile number.'));
      } else if (forgotStep === 'otp') {
        if (!otp.trim()) throw new Error(t('auth.otpRequired', 'Please enter the 6-digit OTP.'));
        const token = await onForgotPasswordVerifyOtp(mobile.trim(), otp.trim());
        setResetToken(token);
        setForgotStep('password');
        setMessage(t('auth.otpVerifiedMsg', 'OTP verified. Set your new password.'));
      } else {
        if (newPassword.length < 8) throw new Error(t('auth.passLengthErr', 'Password must be at least 8 characters.'));
        if (newPassword !== confirmNewPassword) throw new Error(t('auth.passMatchErr', 'Passwords do not match.'));
        await onResetPassword(resetToken, newPassword);
        setMessage(t('auth.passResetSuccess', 'Password reset successfully. You can now log in.'));
        setMode('login');
        setForgotStep('mobile');
        setOtp('');
        setNewPassword('');
        setConfirmNewPassword('');
        setResetToken('');
      }
    } catch (err) {
      setError(err.message || t('auth.resetFailed', 'Password reset failed.'));
    } finally {
      setLoading(false);
    }
  };

  if (mode === 'forgot') {
    return (
      <form className="auth-form" onSubmit={handleForgotSubmit}>
        <div className="auth-form-header">
          <RoleBadge role={role} onChangeRole={onChangeRole} />
          <h2 className="auth-form-title">{t('auth.forgotPassword', 'Reset Password')}</h2>
          <p className="auth-form-sub">{t('auth.resetHelp', 'Follow the steps below to recover access to your account.')}</p>
        </div>

        <LoginAlert error={error} message={message} />

        {forgotStep === 'mobile' && (
          <div className="form-group">
            <label htmlFor="forgot-mobile-input" className="form-label">{t('auth.mobile', 'Registered Mobile Number')}</label>
            <div className="custom-input-wrapper">
              <span className="input-country-prefix">+91</span>
              <span className="input-icon" aria-hidden="true"><Smartphone size={16} strokeWidth={2} /></span>
              <input
                id="forgot-mobile-input"
                type="tel"
                className="form-input with-prefix"
                placeholder="98765 43210"
                value={mobile}
                onChange={(e) => setMobile(e.target.value.replace(/\D/g, '').slice(0, 10))}
                required
              />
            </div>
          </div>
        )}

        {forgotStep === 'otp' && (
          <div className="form-group">
            <label htmlFor="forgot-otp-input" className="form-label">{t('auth.otpCode', 'Security OTP Code')}</label>
            <div className="custom-input-wrapper">
              <span className="input-icon" aria-hidden="true"><KeyRound size={16} strokeWidth={2} /></span>
              <input
                id="forgot-otp-input"
                type="text"
                inputMode="numeric"
                maxLength={6}
                className="form-input"
                placeholder={t('auth.enterOtp', 'Enter 6-digit OTP')}
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                required
              />
            </div>
          </div>
        )}

        {forgotStep === 'password' && (
          <>
            <div className="form-group">
              <label htmlFor="new-password-input" className="form-label">{t('auth.newPassword', 'New Password')}</label>
              <div className="custom-input-wrapper">
                <span className="input-icon" aria-hidden="true"><LockKeyhole size={16} strokeWidth={2} /></span>
                <input
                  id="new-password-input"
                  type={showPassword ? "text" : "password"}
                  className="form-input"
                  placeholder="At least 8 characters"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  required
                />
                <button
                  type="button"
                  className="input-eye-btn"
                  onClick={() => setShowPassword(!showPassword)}
                  tabIndex="-1"
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>
            <div className="form-group">
              <label htmlFor="confirm-password-input" className="form-label">{t('auth.confirmPassword', 'Confirm New Password')}</label>
              <div className="custom-input-wrapper">
                <span className="input-icon" aria-hidden="true"><LockKeyhole size={16} strokeWidth={2} /></span>
                <input
                  id="confirm-password-input"
                  type={showPassword ? "text" : "password"}
                  className="form-input"
                  placeholder="Re-enter new password"
                  value={confirmNewPassword}
                  onChange={(e) => setConfirmNewPassword(e.target.value)}
                  required
                />
              </div>
            </div>
          </>
        )}

        <button type="submit" className="auth-submit-btn" disabled={loading}>
          {loading ? (
            <span className="btn-loading-content">
              <span className="spinner" /> {t('dashboard.inProgress', 'Processing...')}
            </span>
          ) : (
            <span>
              {forgotStep === 'mobile' ? `${t('auth.requestOtp', 'Send Reset OTP')} →` : forgotStep === 'otp' ? `${t('auth.verifyOtp', 'Verify OTP')} →` : `${t('auth.forgotPassword', 'Reset Password')} →`}
            </span>
          )}
        </button>

        <div className="auth-footer-actions">
          <button
            type="button"
            className="auth-inline-link"
            onClick={() => {
              clearFeedback();
              setMode('login');
              setForgotStep('mobile');
            }}
          >
            ← {t('nav.login', 'Back to Login')}
          </button>
        </div>
      </form>
    );
  }

  return (
    <form className="auth-form" onSubmit={handleLoginSubmit}>
      <RoleBadge role={role} onChangeRole={onChangeRole} />

      <LoginAlert error={error} message={message} />

      <div className="form-group">
        <label htmlFor="login-identifier-input" className="form-label">
          {isOtpRole ? t('auth.mobile', 'Registered Mobile Number') : t('auth.email', 'Work Email Address')}
        </label>
        
        <div className="custom-input-wrapper">
          {isOtpRole ? (
            <>
              <span className="input-country-prefix">+91</span>
              <span className="input-icon" aria-hidden="true"><Smartphone size={16} strokeWidth={2} /></span>
              <input
                id="login-identifier-input"
                type="tel"
                className="form-input with-prefix"
                placeholder="98765 43210"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                required
                disabled={isOtpRole && loginStep === 'otp'}
                autoComplete="tel"
              />
            </>
          ) : (
            <>
              <span className="input-icon" aria-hidden="true"><Mail size={16} strokeWidth={2} /></span>
              <input
                id="login-identifier-input"
                type="email"
                className="form-input"
                placeholder="user@jeevraksha.gov.in"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                required
                autoComplete="email"
              />
            </>
          )}
        </div>
      </div>

      {isOtpRole && loginStep === 'otp' && (
        <div className="form-group animated-fade-in">
          <div className="form-label-row">
            <label htmlFor="farmer-otp-input" className="form-label">{t('auth.enterOtp', 'Enter 6-Digit OTP')}</label>
            <button
              type="button"
              className="auth-inline-link sm"
              onClick={() => {
                setLoginStep('credentials');
                setOtp('');
                clearFeedback();
              }}
            >
              {t('auth.changeMobile', 'Change Mobile')}
            </button>
          </div>
          <div className="custom-input-wrapper">
            <span className="input-icon" aria-hidden="true"><KeyRound size={16} strokeWidth={2} /></span>
            <input
              id="farmer-otp-input"
              type="text"
              inputMode="numeric"
              maxLength={6}
              className="form-input otp-input"
              placeholder="••••••"
              value={otp}
              onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
              required
              autoFocus
            />
          </div>
        </div>
      )}

      {!isOtpRole && (
        <div className="form-group">
          <div className="form-label-row">
            <label htmlFor="login-password-input" className="form-label">{t('auth.password', 'Password')}</label>
            <button
              type="button"
              className="auth-inline-link sm"
              onClick={() => {
                clearFeedback();
                setMode('forgot');
              }}
            >
              {t('auth.forgotPassword', 'Forgot password?')}
            </button>
          </div>
          <div className="custom-input-wrapper">
            <span className="input-icon" aria-hidden="true"><LockKeyhole size={16} strokeWidth={2} /></span>
            <input
              id="login-password-input"
              type={showPassword ? "text" : "password"}
              className="form-input"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              autoComplete="current-password"
            />
            <button
              type="button"
              className="input-eye-btn"
              onClick={() => setShowPassword(!showPassword)}
              tabIndex="-1"
              aria-label={showPassword ? "Hide password" : "Show password"}
            >
              {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
        </div>
      )}

      <button type="submit" className="auth-submit-btn" disabled={loading}>
        {loading ? (
          <span className="btn-loading-content">
            <span className="spinner" /> {t('dashboard.inProgress', 'Authenticating...')}
          </span>
        ) : (
          <span className="btn-text-content">
            {isOtpRole
              ? loginStep === 'credentials'
                ? `${t('auth.requestOtp', 'Send Login OTP')} →`
                : `${t('auth.verifyOtp', 'Verify OTP & Login')} →`
              : `${t('auth.signInBtn', 'Login to Workspace')} →`}
          </span>
        )}
      </button>

      <div className="auth-footer-prompt">
        <span>{t('auth.noAccount', 'New to JeevRaksha?')}</span>{' '}
        <button type="button" className="auth-create-account-link" onClick={onSwitchToSignup}>
          {t('auth.registerBtn', 'Create your account')} →
        </button>
      </div>
    </form>
  );
};

export default LoginForm;
