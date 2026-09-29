import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';

const Navbar = () => {
    const { user, logout, getDashboardPath } = useAuth();
    const { language, setLanguage, t } = useLanguage();
    const navigate = useNavigate();
    const location = useLocation();
    const [mobileOpen, setMobileOpen] = useState(false);

    const handleLogout = () => {
        logout();
        setMobileOpen(false);
        navigate('/login');
    };

    const handleLogoClick = (e) => {
        e.preventDefault();
        setMobileOpen(false);
        if (user) {
            navigate(getDashboardPath(user.role));
        } else {
            navigate('/');
        }
    };

    const goToSection = (section) => {
        setMobileOpen(false);
        if (location.pathname === '/') {
            document.getElementById(section)?.scrollIntoView({ behavior: 'smooth' });
        } else {
            navigate(`/#${section}`);
        }
    };

    const isHome = location.pathname === '/';

    return (
        <header className="navbar public-navbar">
            <div className="navbar-content">
                <button
                    type="button"
                    onClick={handleLogoClick}
                    className="nav-left nav-logo-button"
                    aria-label="Go to JeevRaksha home"
                >
                    <img src="/logo.png" alt="JeevRaksha" className="nav-logo" />
                    <span className="nav-brand-title">
                        Jeev<span>Raksha</span>
                    </span>
                </button>

                <nav className={`nav-center ${mobileOpen ? 'nav-center-open' : ''}`} aria-label="Primary navigation">
                    <button type="button" className={`nav-link nav-link-button ${isHome ? 'active' : ''}`} onClick={() => navigate('/')}>
                        {t('nav.home', 'Home')}
                    </button>
                    <button type="button" className="nav-link nav-link-button" onClick={() => goToSection('ecosystem')}>
                        {t('nav.forUsers', 'For Users')}
                    </button>
                    <button type="button" className="nav-link nav-link-button" onClick={() => goToSection('features')}>
                        {t('nav.capabilities', 'Capabilities')}
                    </button>
                    <button type="button" className="nav-link nav-link-button" onClick={() => goToSection('about')}>
                        {t('nav.about', 'About')}
                    </button>
                </nav>

                <div className="nav-right">
                    <div className="lang-selector-wrapper">
                        <select
                            value={language}
                            onChange={(e) => setLanguage(e.target.value)}
                            className="lang-dropdown-select"
                            aria-label="Select Language"
                            style={{
                                background: '#ffffff',
                                border: '1px solid #dce9e3',
                                borderRadius: '8px',
                                padding: '6px 12px',
                                color: '#102a43',
                                fontWeight: '700',
                                fontSize: '0.85rem',
                                cursor: 'pointer',
                                outline: 'none'
                            }}
                        >
                            <option value="en">English</option>
                            <option value="hi">हिन्दी</option>
                            <option value="mr">मराठी</option>
                        </select>
                    </div>

                    {user ? (
                        <div className="user-nav-profile">
                            <Link to={getDashboardPath(user.role)} className="dashboard-link-btn">
                                {t('dashboard.navDashboard', 'Dashboard')} ({user.role})
                            </Link>
                            <button type="button" className="logout-btn" onClick={handleLogout}>
                                {t('dashboard.logout', 'Logout')}
                            </button>
                        </div>
                    ) : (
                        <div className="nav-auth-actions">
                            <Link to="/login" className="login-btn">
                                {t('nav.login', 'Login')}
                            </Link>
                            <Link to="/signup" className="signup-btn">
                                {t('nav.createAccount', 'Create account')}
                            </Link>
                        </div>
                    )}

                    <button
                        type="button"
                        className="public-nav-mobile-toggle"
                        onClick={() => setMobileOpen((value) => !value)}
                        aria-label="Toggle navigation menu"
                        aria-expanded={mobileOpen}
                    >
                        <span />
                        <span />
                        <span />
                    </button>
                </div>
            </div>
        </header>
    );
};

export default Navbar;
