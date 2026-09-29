import React from 'react';

const LoginAlert = ({ error, message }) => {
  if (!error && !message) return null;

  const getErrorTitleAndDesc = (errStr) => {
    if (!errStr) return { title: 'Notice', desc: '' };
    const lower = errStr.toLowerCase();

    if (lower.includes('failed to fetch') || lower.includes('networkerror') || lower.includes('network error')) {
      return {
        title: 'Unable to connect',
        desc: 'Please check your connection and try again.'
      };
    }

    return {
      title: 'Authentication notice',
      desc: errStr
    };
  };

  return (
    <div className="auth-alerts-container">
      {error && (() => {
        const { title, desc } = getErrorTitleAndDesc(error);
        return (
          <div className="auth-alert-card auth-alert-error" role="alert">
            <div className="auth-alert-icon" aria-hidden="true">!</div>
            <div className="auth-alert-content">
              <h4 className="auth-alert-title">{title}</h4>
              <p className="auth-alert-desc">{desc}</p>
            </div>
          </div>
        );
      })()}

      {message && (
        <div className="auth-alert-card auth-alert-success" role="status">
          <div className="auth-alert-icon" aria-hidden="true">✓</div>
          <div className="auth-alert-content">
            <h4 className="auth-alert-title">Success</h4>
            <p className="auth-alert-desc">{message}</p>
          </div>
        </div>
      )}
    </div>
  );
};

export default LoginAlert;
