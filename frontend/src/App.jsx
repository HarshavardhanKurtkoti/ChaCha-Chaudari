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
import { SettingsProvider } from 'context/SettingsContext';
import ScrollToTop from 'components/ScrollToTop';
import RouteSkeleton from 'components/SkullLoader';
import ErrorBoundary from 'components/ErrorBoundary';
import { AuthProvider } from 'context/AuthContext';

const App = () => {
	const [botState, setBotState] = useState('idle');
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
                                <SettingsProvider>
                                  <Router>
                                    <ScrollToTop />
                                    <Suspense fallback={<RouteSkeleton />}><RouteContainer /></Suspense>
                                  </Router>
                                </SettingsProvider>
						</MantineProvider>
					</BotStateContext.Provider>
				</MessageProvider>
			</AuthProvider>
		</ErrorBoundary>
	);
};

export default App;
