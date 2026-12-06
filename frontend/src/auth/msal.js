import { LogLevel, PublicClientApplication } from '@azure/msal-browser'

const clientId = import.meta.env.VITE_ENTRA_CLIENT_ID || '201f514e-1208-4763-8338-885d2b35b6a7'
const tenantId = import.meta.env.VITE_ENTRA_TENANT_ID || '6ee124ad-b988-4f3b-80f7-4c04da218a10'

export const msalConfig = {
  auth: {
    clientId,
    authority: import.meta.env.VITE_ENTRA_AUTHORITY || `https://login.microsoftonline.com/${tenantId}`,
    redirectUri: import.meta.env.VITE_REDIRECT_URI || 'http://localhost:5173',
    postLogoutRedirectUri: '/',
    navigateToLoginRequestUrl: false,
  },
  cache: {
    cacheLocation: 'sessionStorage',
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
            break;
          case LogLevel.Info:
            console.info(message);
            break;
          case LogLevel.Verbose:
            console.debug(message);
            break;
          case LogLevel.Warning:
            console.warn(message);
            break;
          default:
            break;
        }
      },
    },
  },
}

// Scope que el frontend pide al recurso de la API. Los microservicios validan el claim aud de ese token.
export const API_SCOPE = import.meta.env.VITE_API_SCOPE || `api://${clientId}/.default`

const JWT_KEY = 'jwt_token'
const JWT_EXP_KEY = 'jwt_token_expira'

export const msalInstance = new PublicClientApplication(msalConfig)

function tokenVigente() {
  const token = localStorage.getItem(JWT_KEY)
  const expira = Number(localStorage.getItem(JWT_EXP_KEY) || 0)
  // Se renueva 60 s antes de vencer para que ninguna petición salga con un token caducado.
  return token && Date.now() < expira - 60000 ? token : null
}

// Devuelve el access token de Entra ID, pidiéndolo de forma silenciosa si todavía no está en cache.
export async function getAccessToken() {
  const vigente = tokenVigente()
  if (vigente) {
    return vigente
  }

  await msalInstance.initialize()
  const account = msalInstance.getActiveAccount() || msalInstance.getAllAccounts()[0]
  if (!account) {
    return null
  }

  try {
    const resultado = await msalInstance.acquireTokenSilent({ scopes: [API_SCOPE], account })
    localStorage.setItem(JWT_KEY, resultado.accessToken)
    localStorage.setItem(JWT_EXP_KEY, String(resultado.expiresOn ? resultado.expiresOn.getTime() : Date.now() + 300000))
    return resultado.accessToken
  } catch (error) {
    console.error(
      'No se pudo obtener el access token de Microsoft Entra ID. Revisa que la API este expuesta en el registro ' +
        'de aplicacion (Expose an API) y que VITE_API_SCOPE corresponda a su Application ID URI.',
      error,
    )
    localStorage.removeItem(JWT_KEY)
    localStorage.removeItem(JWT_EXP_KEY)
    return null
  }
}

export function clearAccessToken() {
  localStorage.removeItem(JWT_KEY)
  localStorage.removeItem(JWT_EXP_KEY)
}
