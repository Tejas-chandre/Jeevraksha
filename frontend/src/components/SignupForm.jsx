import React, { useState } from 'react';
import { ROLES } from '../services/authService';
import { useLanguage } from '../context/LanguageContext';

const initialFormData = {
  fullName: '',
  email: '',
  mobile: '',
  password: '',
  confirmPassword: '',
  farmName: '',
  village: '',
  district: '',
  state: '',
  livestockType: '',
  employeeId: '',
  qualification: '',
  villageArea: '',
  regNumber: '',
  hospitalClinic: '',
  taluka: '',
  villageArea: '',
  specialization: '',
  availability: 'Available',
  labName: '',
  labId: '',
  authorityName: '',
  officerId: '',
  designation: '',
  systemAuthorityId: '',
  departmentName: '',
  businessName: '',
  businessAddress: '',
  pinCode: '',
  dealerType: '',
};

const SignupForm = ({ role, onSubmit, onVerifyOtp, onSwitchToLogin, onChangeRole }) => {
  const { t } = useLanguage();
  const isFarmer = role === ROLES.FARMER;
  const isDealer = role === ROLES.DEALER;
  const isOtpRole = isFarmer || isDealer;
  const [formData, setFormData] = useState(initialFormData);
  const [step, setStep] = useState('details');
  const [otp, setOtp] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');

    if (!isOtpRole && formData.password !== formData.confirmPassword) {
      setError(t('auth.passMatchErr', 'Passwords do not match.'));
      return;
    }

    try {
      setLoading(true);
      const payload = { ...formData, role };
      delete payload.confirmPassword;
      if (isOtpRole) delete payload.password;

      console.log('DEALER REGISTRATION PAYLOAD:', payload);

      await onSubmit(payload);
      setStep('otp');
      setMessage(t('auth.otpSentMsg', 'OTP sent to your registered mobile number. Verify it to complete registration.'));
    } catch (err) {
      setError(err.message || t('auth.regFailed', 'Registration failed.'));
    } finally {
      setLoading(false);
    }
  };

  const handleVerify = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');

    if (!otp.trim()) {
      setError(t('auth.otpRequired', 'Please enter the OTP.'));
      return;
    }

    try {
      setLoading(true);
      await onVerifyOtp(formData.mobile, otp.trim());
    } catch (err) {
      setError(err.message || t('auth.otpVerifyFailed', 'OTP verification failed.'));
    } finally {
      setLoading(false);
    }
  };

  if (step === 'otp') {
    return (
      <form className="auth-form" onSubmit={handleVerify}>
        <div className="selected-role-badge">
          <span>{t('auth.selectRole', 'Registration Role')}: <strong>{role}</strong></span>
          <button
            type="button"
            className="change-role-btn"
            onClick={() => {
              setStep('details');
              setOtp('');
              setError('');
              setMessage('');
            }}
          >
            {t('dashboard.edit', 'Edit Details')}
          </button>
        </div>

        {error && <div className="auth-error-msg">{error}</div>}
        {message && <div className="auth-success-msg">{message}</div>}

        <div className="form-group">
          <label className="form-label">{t('auth.mobile', 'Mobile Number')}</label>
          <input type="tel" className="form-input" value={formData.mobile} disabled />
        </div>

        <div className="form-group">
          <label className="form-label">{t('auth.otpCode', 'Registration OTP')}</label>
          <input
            type="text"
            inputMode="numeric"
            maxLength={6}
            className="form-input"
            placeholder={t('auth.enterOtp', 'Enter 6-digit OTP')}
            value={otp}
            onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
            required
            autoFocus
          />
        </div>

        <button type="submit" className="auth-submit-btn" disabled={loading}>
          {loading ? t('dashboard.inProgress', 'Verifying...') : t('auth.verifyOtp', 'Verify OTP & Create Account')}
        </button>
      </form>
    );
  }

  return (
    <form className="auth-form" onSubmit={handleSubmit}>
      <div className="selected-role-badge">
        <span>{t('auth.selectRole', 'Registration Role')}: <strong>{role}</strong></span>
        <button type="button" className="change-role-btn" onClick={onChangeRole}>
          {t('auth.changeRole', 'Change Role')}
        </button>
      </div>

      {error && <div className="auth-error-msg">{error}</div>}
      {message && <div className="auth-success-msg">{message}</div>}

      <div className="form-section-title">{t('auth.commonDetails', 'Common Details')}</div>

      <div className="form-grid-2">
        <div className="form-group">
          <label className="form-label">{t('auth.fullName', 'Full Name')} *</label>
          <input
            type="text"
            name="fullName"
            className="form-input"
            placeholder="Dr. Rajesh Kumar"
            value={formData.fullName}
            onChange={handleChange}
            required
          />
        </div>

        <div className="form-group">
          <label className="form-label">{t('auth.email', 'Email Address')}{!isOtpRole ? ' *' : ' (Optional)'}</label>
          <input
            type="email"
            name="email"
            className="form-input"
            placeholder="rajesh@jeevraksha.gov.in"
            value={formData.email}
            onChange={handleChange}
            required={!isOtpRole}
          />
        </div>
      </div>

      <div className="form-grid-2">
        <div className="form-group">
          <label className="form-label">{t('auth.mobile', 'Mobile Number')} *</label>
          <input
            type="tel"
            name="mobile"
            className="form-input"
            placeholder="+91 98765 43210"
            value={formData.mobile}
            onChange={handleChange}
            required
          />
        </div>

        <div className="form-group">
          <label className="form-label">{t('auth.state', 'State')} *</label>
          <input
            type="text"
            name="state"
            className="form-input"
            placeholder="Maharashtra"
            value={formData.state}
            onChange={handleChange}
            required
          />
        </div>
      </div>

      <div className="form-section-title">{t('auth.roleSpecificDetails', 'Role Specific Details')}</div>

      {role === ROLES.DEALER && (
        <>
          <div className="form-grid-2">
            <div className="form-group">
              <label className="form-label">Business / Shop Name *</label>
              <input type="text" name="businessName" className="form-input" placeholder="Rajesh Livestock & Dairy Procurement" value={formData.businessName} onChange={handleChange} required />
            </div>
            <div className="form-group">
              <label className="form-label">Dealer Type</label>
              <select name="dealerType" className="form-input" value={formData.dealerType || 'Wholesale Procurement Center'} onChange={handleChange}>
                <option value="Wholesale Procurement Center">Wholesale Procurement Center</option>
                <option value="Milk Collection Society / Dairy Union">Milk Collection Society / Dairy Union</option>
                <option value="Poultry & Egg Aggregator">Poultry & Egg Aggregator</option>
                <option value="Retail Agricultural Trader">Retail Agricultural Trader</option>
              </select>
            </div>
          </div>
          <div className="form-grid-2">
            <div className="form-group">
              <label className="form-label">Business Address / Location</label>
              <input type="text" name="businessAddress" className="form-input" placeholder="Main Market Yard, Sector 4" value={formData.businessAddress} onChange={handleChange} />
            </div>
            <div className="form-group">
              <label className="form-label">{t('auth.district', 'District')} *</label>
              <input type="text" name="district" className="form-input" placeholder="Pune" value={formData.district} onChange={handleChange} required />
            </div>
          </div>
          <div className="form-grid-2">
            <div className="form-group">
              <label className="form-label">PIN Code</label>
              <input type="text" name="pinCode" className="form-input" placeholder="411001" value={formData.pinCode} onChange={handleChange} />
            </div>
          </div>
        </>
      )}

      {role === ROLES.FARMER && (
        <>
          <div className="form-grid-2">
            <div className="form-group">
              <label className="form-label">{t('auth.farmName', 'Farm Name')}</label>
              <input type="text" name="farmName" className="form-input" placeholder="Green Pastures Dairy Farm" value={formData.farmName} onChange={handleChange} />
            </div>
            <div className="form-group">
              <label className="form-label">{t('auth.livestockType', 'Livestock Type')}</label>
              <input type="text" name="livestockType" className="form-input" placeholder="Cattle, Buffalo, Goat" value={formData.livestockType} onChange={handleChange} />
            </div>
          </div>
          <div className="form-grid-2">
            <div className="form-group">
              <label className="form-label">{t('auth.district', 'District')}</label>
              <input type="text" name="district" className="form-input" placeholder="Pune" value={formData.district} onChange={handleChange} />
            </div>
            <div className="form-group">
              <label className="form-label">Taluka / Tehsil / Block</label>
              <input type="text" name="taluka" className="form-input" placeholder="Haveli" value={formData.taluka} onChange={handleChange} />
            </div>
          </div>
          <div className="form-grid-2">
            <div className="form-group">
              <label className="form-label">{t('auth.village', 'Village / Area')}</label>
              <input type="text" name="village" className="form-input" placeholder="Rampur" value={formData.village} onChange={handleChange} />
            </div>
          </div>
        </>
      )}

      {role === ROLES.PARAVETERINARY && (
        <>
          <div className="form-grid-2">
            <div className="form-group">
              <label className="form-label">Employee / Worker ID *</label>
              <input type="text" name="employeeId" className="form-input" placeholder="PV-88492" value={formData.employeeId} onChange={handleChange} required />
            </div>
            <div className="form-group">
              <label className="form-label">Qualification</label>
              <input type="text" name="qualification" className="form-input" placeholder="Diploma in Animal Husbandry" value={formData.qualification} onChange={handleChange} />
            </div>
          </div>
          <div className="form-grid-2">
            <div className="form-group">
              <label className="form-label">{t('auth.village', 'Village / Area')}</label>
              <input type="text" name="villageArea" className="form-input" placeholder="Khadki Zone 2" value={formData.villageArea} onChange={handleChange} />
            </div>
            <div className="form-group">
              <label className="form-label">{t('auth.district', 'District')}</label>
              <input type="text" name="district" className="form-input" placeholder="Pune" value={formData.district} onChange={handleChange} />
            </div>
          </div>
        </>
      )}

      {role === ROLES.VETERINARIAN && (
        <>
          <div className="form-grid-2">
            <div className="form-group">
              <label className="form-label">{t('auth.vetLicense', 'Veterinary Reg. Number')} *</label>
              <input type="text" name="regNumber" className="form-input" placeholder="VCI-2024-99182" value={formData.regNumber} onChange={handleChange} required />
            </div>
            <div className="form-group">
              <label className="form-label">Qualification</label>
              <input type="text" name="qualification" className="form-input" placeholder="B.V.Sc & A.H / M.V.Sc" value={formData.qualification} onChange={handleChange} />
            </div>
          </div>
          <div className="form-grid-2">
            <div className="form-group">
              <label className="form-label">{t('auth.clinicName', 'Hospital / Clinic Name')}</label>
              <input type="text" name="hospitalClinic" className="form-input" placeholder="District Veterinary Polyclinic" value={formData.hospitalClinic} onChange={handleChange} />
            </div>
            <div className="form-group">
              <label className="form-label">{t('auth.district', 'District')}</label>
              <input type="text" name="district" className="form-input" placeholder="Nagpur" value={formData.district} onChange={handleChange} />
            </div>
          </div>
          <div className="form-grid-2">
            <div className="form-group">
              <label className="form-label">Taluka / Tehsil / Block</label>
              <input type="text" name="taluka" className="form-input" placeholder="Niphad" value={formData.taluka} onChange={handleChange} />
            </div>
            <div className="form-group">
              <label className="form-label">Village / Service Area</label>
              <input type="text" name="villageArea" className="form-input" placeholder="Pimpalgaon" value={formData.villageArea} onChange={handleChange} />
            </div>
          </div>
          <div className="form-grid-2">
            <div className="form-group">
              <label className="form-label">Specialization</label>
              <input type="text" name="specialization" className="form-input" placeholder="Large Animal Medicine" value={formData.specialization} onChange={handleChange} />
            </div>
            <div className="form-group">
              <label className="form-label">Availability</label>
              <select name="availability" className="form-input" value={formData.availability} onChange={handleChange}>
                <option value="Available">Available</option>
                <option value="Busy">Busy</option>
                <option value="Offline">Offline</option>
              </select>
            </div>
          </div>
        </>
      )}

      {role === ROLES.LABORATORY && (
        <>
          <div className="form-grid-2">
            <div className="form-group">
              <label className="form-label">{t('auth.labName', 'Laboratory Name')} *</label>
              <input type="text" name="labName" className="form-input" placeholder="Regional Diagnostic Lab" value={formData.labName} onChange={handleChange} required />
            </div>
            <div className="form-group">
              <label className="form-label">{t('auth.labLicense', 'Laboratory ID / License')} *</label>
              <input type="text" name="labId" className="form-input" placeholder="LAB-MH-4421" value={formData.labId} onChange={handleChange} required />
            </div>
          </div>
          <div className="form-grid-2">
            <div className="form-group">
              <label className="form-label">Qualification</label>
              <input type="text" name="qualification" className="form-input" placeholder="M.Sc Microbiology" value={formData.qualification} onChange={handleChange} />
            </div>
            <div className="form-group">
              <label className="form-label">{t('auth.district', 'District')}</label>
              <input type="text" name="district" className="form-input" placeholder="Thane" value={formData.district} onChange={handleChange} />
            </div>
          </div>
        </>
      )}

      {role === ROLES.GOVERNMENT && (
        <>
          <div className="form-grid-2">
            <div className="form-group">
              <label className="form-label">{t('auth.department', 'Authority / Department Name')} *</label>
              <input type="text" name="authorityName" className="form-input" placeholder="Dept of Animal Husbandry & Dairying" value={formData.authorityName} onChange={handleChange} required />
            </div>
            <div className="form-group">
              <label className="form-label">Officer ID *</label>
              <input type="text" name="officerId" className="form-input" placeholder="GOV-OFF-771" value={formData.officerId} onChange={handleChange} required />
            </div>
          </div>
          <div className="form-grid-2">
            <div className="form-group">
              <label className="form-label">{t('auth.department', 'Designation')}</label>
              <input type="text" name="designation" className="form-input" placeholder="District Veterinary Officer" value={formData.designation} onChange={handleChange} />
            </div>
            <div className="form-group">
              <label className="form-label">{t('auth.district', 'District')}</label>
              <input type="text" name="district" className="form-input" placeholder="Nashik" value={formData.district} onChange={handleChange} />
            </div>
          </div>
        </>
      )}

      {role === ROLES.SYSTEM && (
        <>
          <div className="form-grid-2">
            <div className="form-group">
              <label className="form-label">{t('auth.sysRole', 'Authority ID')} *</label>
              <input type="text" name="systemAuthorityId" className="form-input" placeholder="SYS-ADM-001" value={formData.systemAuthorityId} onChange={handleChange} required />
            </div>
            <div className="form-group">
              <label className="form-label">{t('auth.department', 'Department Name')}</label>
              <input type="text" name="departmentName" className="form-input" placeholder="National Health Data Infrastructure" value={formData.departmentName} onChange={handleChange} />
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">{t('auth.department', 'Designation')}</label>
            <input type="text" name="designation" className="form-input" placeholder="Lead System Administrator" value={formData.designation} onChange={handleChange} />
          </div>
        </>
      )}

      {!isOtpRole && (
        <div className="form-grid-2" style={{ marginTop: '0.5rem' }}>
          <div className="form-group">
            <label className="form-label">{t('auth.password', 'Password')} *</label>
            <input type="password" name="password" className="form-input" placeholder="••••••••" value={formData.password} onChange={handleChange} required />
          </div>
          <div className="form-group">
            <label className="form-label">{t('auth.confirmPassword', 'Confirm Password')} *</label>
            <input type="password" name="confirmPassword" className="form-input" placeholder="••••••••" value={formData.confirmPassword} onChange={handleChange} required />
          </div>
        </div>
      )}

      <button type="submit" className="auth-submit-btn" disabled={loading}>
        {loading ? t('dashboard.inProgress', 'Sending OTP...') : `${t('auth.registerBtn', 'Register Account')} (${role})`}
      </button>

      <div className="auth-footer-text">
        {t('auth.alreadyAccount', 'Already have an account?')}{' '}
        <button type="button" className="auth-inline-link" onClick={onSwitchToLogin}>
          {t('nav.login', 'Login')}
        </button>
      </div>
    </form>
  );
};

export default SignupForm;
