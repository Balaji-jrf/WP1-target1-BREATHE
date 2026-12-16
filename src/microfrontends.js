// Registry of the microfrontends this shell embeds as tabs.
// `npm start` (development) points at local ports so everything runs locally;
// a production build points at the Amplify deployments. Either can be
// overridden with the REACT_APP_* variable named in `env`.
const DEV = process.env.NODE_ENV === 'development';

function pick(envValue, devUrl, prodUrl) {
  return envValue || (DEV ? devUrl : prodUrl);
}

export const MICROFRONTENDS = {
  vault: {
    title: 'Knowledge Vault',
    subtitle: 'Data extraction studio',
    env: 'REACT_APP_EXTRACTION_APP_URL',
    url: pick(process.env.REACT_APP_EXTRACTION_APP_URL, 'http://localhost:3001', 'https://main.dky6xgmkywjbd.amplifyapp.com'),
    handshake: { ready: 'BREATHE_EXTRACTION_READY', auth: 'BREATHE_EXTRACTION_AUTH' },
    localHint: 'In jrf-task-data-extract-repo/frontend run: PORT=3001 npm start',
  },
  atlas: {
    title: 'Knowledge Atlas',
    subtitle: 'Map of approved facts',
    env: 'REACT_APP_ATLAS_APP_URL',
    url: pick(process.env.REACT_APP_ATLAS_APP_URL, 'http://localhost:5173', 'https://main.d1g1u8rtpgjn48.amplifyapp.com'),
    handshake: { ready: 'BREATHE_ATLAS_READY', auth: 'BREATHE_ATLAS_AUTH' },
    localHint: 'Run the Atlas Vite app on port 5173.',
  },
  llm: {
    title: 'Research Assistant',
    subtitle: 'Chat with the archive',
    env: 'REACT_APP_LLM_APP_URL',
    url: process.env.REACT_APP_LLM_APP_URL || 'https://main.d1ab506kh0z1f0.amplifyapp.com',
    handshake: null,
    localHint: '',
  },
};
