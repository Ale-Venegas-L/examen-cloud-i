import React from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App'
import { MsalProvider } from '@azure/msal-react'
import { PublicClientApplication, LogLevel } from '@azure/msal-browser'

const msalConfig = {
  auth: {
    clientId: '201f514e-1208-4763-8338-885d2b35b6a7',
    authority: 'https://login.microsoftonline.com/6ee124ad-b988-4f3b-80f7-4c04da218a10',
    redirectUri: 'http://localhost:5173',
    postLogoutRedirectUri: '/',
    navigateToLoginRequestUrl: false,
  },
  cache: {
    cacheLocation: 'localStorage',
    storeAuthStateInCookie: false,
  },
  system: {
    loggerOptions: {
      loggerCallback: (level, message, containsPii) => {
        if (containsPii) {
          return;
        }
        switch (level) {
          case LogLevel.Error:
            console.error(message);
            return;
          case LogLevel.Info:
            console.info(message);
            return;
          case LogLevel.Verbose:
            console.debug(message);
            return;
          case LogLevel.Warning:
            console.warn(message);
            return;
          default:
            return;
        }
      },
    },
  },
}

// Create MSAL instance from config
const msalInstance = new PublicClientApplication(msalConfig);

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <MsalProvider instance={msalInstance}>
      <App />
    </MsalProvider>
  </React.StrictMode>
)