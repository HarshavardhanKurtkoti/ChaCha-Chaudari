import 'regenerator-runtime/runtime';
import React, { useState, Suspense } from 'react';
import { MantineProvider } from '@mantine/core';
import MessageProvider from 'context/MessageProvider';
import { BotStateContext } from 'context/BotState';
import { BrowserRouter as Router } from 'react-router-dom';
// Lazy-load the RouteContainer so framer-motion is not in the initial App bundle
const RouteContainer = React.lazy(() => import('./RouteContainer'));
import bhashini from 'bhashini-translation';
import { AuthorizationToken, userId, ulcaApiKey } from '../config';
import { getApiUrl } from 'config/api';
const UserDetailsModal = React.lazy(() => import('./components/UserDetailsModal'));
const LoginSignupModal = React.lazy(() => import('./components/LoginSignupModal'));
import { SettingsProvider } from 'context/SettingsContext';
import ScrollToTop from 'components/ScrollToTop';
import RouteSkeleton from 'components/SkullLoader';
import ErrorBoundary from 'components/ErrorBoundary';
import { AuthProvider, AuthContext } from 'context/AuthContext';

const App = () => {
	const [botState, setBotState] = useState('idle');
	const [showModal, setShowModal] = useState(false);


	// Do NOT auto-open the login/signup modal on initial load.
	// The welcome flow (pages/Greeting.jsx) decides when to open it
	// after the user dismisses the welcome popup, and other pages can
	// open it via AuthUIContext (e.g., Account page button).
	React.useEffect(() => {
		// intentionally left blank
	}, []);

	const handleSaveUserDetails = async (details) => {
		// Persist locally as profile; do not overwrite JWT
		try {
			const prev = JSON.parse(localStorage.getItem('userProfile') || 'null') || {};
			const profile = { ...prev, ...details, updatedAt: Date.now() };
			localStorage.setItem('userProfile', JSON.stringify(profile));
			window.dispatchEvent(new CustomEvent('profile-updated', { detail: profile }));
			// If JWT exists, update backend as well and refresh token
			const userToken = localStorage.getItem('userToken');
			if (userToken) {
				try {
					const res = await fetch(getApiUrl('/auth/update_profile'), {
						method: 'POST',
						headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${userToken}` },
						body: JSON.stringify({ name: profile.name, age: profile.age }),
					});
					const data = await res.json().catch(() => ({}));
					if (res.ok && data?.token) {
						localStorage.setItem('userToken', data.token);
						window.dispatchEvent(new CustomEvent('user-logged-in', { detail: { token: data.token } }));
					}
				} catch {/* ignore */}
			}
		} catch {/* ignore */}
	};

	const handleLoginSignup = async (details, isSignup) => {
		const endpoint = isSignup ? getApiUrl('/auth/register') : getApiUrl('/auth/login');
		const response = await fetch(endpoint, {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify(details),
		});
		const data = await response.json();
		if (!response.ok || !data.token) throw new Error(data.error || 'Unable to sign in. Please retry.');
		return data;
	};

	const token = AuthorizationToken;
	const user_Id = userId;
	const apiKey = ulcaApiKey;
	if (token && token !== 'your_auth_token') {
		try {
			bhashini.auth(user_Id, apiKey, token);
		} catch {
			// Ignore invalid credentials in dev
		}
	}

	return (
		<ErrorBoundary>
			<AuthProvider>
				<MessageProvider>
					<BotStateContext.Provider value={{ botState, setBotState }}>
						<MantineProvider
							withGlobalStyles
							withNormalizeCSS
							theme={{
								colorScheme: 'dark',
								fontFamily: 'Geist, Inter, sans-serif',
								headings: { fontFamily: 'Geist, Inter, sans-serif' }
							}}>
								<AuthContext.Consumer>
									{() => (
										<SettingsProvider>
											<Router>
												<ScrollToTop />
												<Suspense fallback={<RouteSkeleton />}>
													<RouteContainer />
												</Suspense>
											</Router>
										</SettingsProvider>
									)}
								</AuthContext.Consumer>
								<Suspense fallback={null}>
									<UserDetailsModal
										isOpen={showModal}
										onClose={() => setShowModal(false)}
										onSave={handleSaveUserDetails}
									/>
								</Suspense>
								<Suspense fallback={null}>
									<AuthContext.Consumer>{auth => <LoginSignupModal isOpen={auth.showLoginModal} onClose={auth.closeLoginModal} onAuthenticate={async (details, signup) => { const data = await handleLoginSignup(details, signup); auth.login(data.token, { name: details.name || data.name || details.email.split('@')[0], email: details.email, age: details.age ?? null }); }} />}</AuthContext.Consumer>
								</Suspense>
						</MantineProvider>
					</BotStateContext.Provider>
				</MessageProvider>
			</AuthProvider>
		</ErrorBoundary>
	);
};

export default App;
