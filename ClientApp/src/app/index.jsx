import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router';
import LoginPage from './pages/LoginPage';
import DashboardPage from './pages/DashboardPage';
import AdminPasswordModal from './pages/AdminPasswordModal';

// Module scope, not state: it survives client-side navigation back to "/" but resets on a full
// page load, which is what the return from the OAuth sign-in is. So a user with saved cases is
// sent to them once per sign-in, and can still get to the search page afterwards.
let landingChecked = false;

const shouldOpenSavedCases = async () => {
    if (landingChecked) return false;
    landingChecked = true;

    const params = new URLSearchParams(window.location.search);
    // Launched for a specific study: ?accession= is kept in localStorage across the sign-in,
    // and the search page picks it up. That request wins over any saved work.
    if (params.get('accession') || localStorage.getItem('rp_auto_accession')) return false;
    // Links from My Cases already say where they are going.
    if (params.get('appendTo') || params.get('resume')) return false;

    try {
        const res = await fetch('/api/cases/my-cases');
        if (!res.ok) return false;
        const cases = await res.json();
        return cases.some(c => c.status === 'Saved');
    } catch {
        // Not knowing is no reason to keep the user from the search page.
        return false;
    }
};

const HomePage = () => {
    const navigate = useNavigate();
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);
    const [settingsStatus, setSettingsStatus] = useState(null);

    // Capture query params for auto-search
    useEffect(() => {
        const params = new URLSearchParams(window.location.search);
        const accession = params.get('accession');
        const nodeName = params.get('node.name') || params.get('node');

        if (accession) {
            localStorage.setItem('rp_auto_accession', accession);
        }
        if (nodeName) {
            localStorage.setItem('rp_auto_node', nodeName);
        }
    }, []);

    // Check settings status
    useEffect(() => {
        const checkSettings = async () => {
            try {
                const res = await fetch('/api/settings/status');
                if (res.ok) {
                    const data = await res.json();
                    setSettingsStatus(data);
                }
            } catch (err) {
                console.error('Settings status check failed', err);
            }
        };
        checkSettings();
    }, []);

    // Check authentication status on mount
    useEffect(() => {
        fetch('/api/auth/me')
            .then((res) => {
                if (res.ok) return res.json();
                return null;
            })
            .then(async (data) => {
                if (data) {
                    setUser({ name: data.username, ...data });
                    // Still on the loading screen here, so the search page never flashes up first.
                    if (await shouldOpenSavedCases()) {
                        navigate('/my-cases', { state: { statusFilter: 'Saved' } });
                    }
                } else {
                    setUser(null);
                }
            })
            .catch((err) => {
                console.error('Auth check failed', err);
                setUser(null);
            })
            .finally(() => setLoading(false));
    }, [navigate]);

    const handleLogout = async () => {
        try {
            await fetch('/api/auth/logout', { method: 'POST' });
            setUser(null);
            window.location.reload();
        } catch (error) {
            console.error('Logout failed', error);
        }
    };

    const [showPasswordModal, setShowPasswordModal] = useState(false);

    const handleSettingsFromBanner = () => {
        setShowPasswordModal(true);
    };

    const handlePasswordSuccess = () => {
        setShowPasswordModal(false);
        navigate('/settings');
    };

    const handleSetupClick = () => {
        navigate('/setup');
    };

    if (loading) {
        return (
            <div className="flex min-h-screen items-center justify-center bg-white dark:bg-slate-900">
                <div className="text-lg text-slate-600">Loading...</div>
            </div>
        );
    }

    // Show Dashboard if logged in
    if (user) {
        return (
            <DashboardPage
                user={user}
                onLogout={handleLogout}
                settingsStatus={settingsStatus}
            />
        );
    }

    // Render Login View with optional setup banner
    return (
        <>
            {settingsStatus && !settingsStatus.isPasswordSet && (
                <div className="fixed top-0 left-0 right-0 z-50 bg-amber-500 text-white">
                    <div className="container mx-auto px-4 py-3 flex items-center justify-between">
                        <div className="flex items-center gap-2">
                            <svg className="w-5 h-5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L4.082 16.5c-.77.833.192 2.5 1.732 2.5z" />
                            </svg>
                            <span className="text-sm font-medium">
                                Admin password has not been set up yet. Complete the initial setup to configure this application.
                            </span>
                        </div>
                        <button
                            onClick={handleSetupClick}
                            className="flex-shrink-0 px-4 py-1.5 bg-white text-amber-700 text-sm font-semibold rounded-md hover:bg-amber-50 transition-colors"
                        >
                            Begin Setup
                        </button>
                    </div>
                </div>
            )}
            {settingsStatus && settingsStatus.isPasswordSet && !settingsStatus.isConfigured && (
                <div className="fixed top-0 left-0 right-0 z-50 bg-orange-500 text-white">
                    <div className="container mx-auto px-4 py-3 flex items-center justify-between">
                        <div className="flex items-center gap-2">
                            <svg className="w-5 h-5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L4.082 16.5c-.77.833.192 2.5 1.732 2.5z" />
                            </svg>
                            <span className="text-sm font-medium">
                                Application settings are incomplete. Enter the admin password to finish configuring the app.
                            </span>
                        </div>
                        <button
                            onClick={handleSettingsFromBanner}
                            className="flex-shrink-0 flex items-center gap-1.5 px-4 py-1.5 bg-white text-orange-700 text-sm font-semibold rounded-md hover:bg-orange-50 transition-colors"
                        >
                            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.066 2.573c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.573 1.066c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.066-2.573c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                            </svg>
                            Open Settings
                        </button>
                    </div>
                </div>
            )}
            <LoginPage hasTopBanner={settingsStatus && (!settingsStatus.isPasswordSet || !settingsStatus.isConfigured)} />
            <AdminPasswordModal
                isOpen={showPasswordModal}
                onClose={() => setShowPasswordModal(false)}
                onSuccess={handlePasswordSuccess}
            />
        </>
    );
};

export default HomePage;