import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import './styles/theme.css';
import App from './App';
import { startOutbox } from './state/outbox';
import { reloadOnUpdate } from './lib/reloadOnUpdate';
import { startSync } from './state/sync';
import DeviceFrame from './ui/DeviceFrame';
import { shouldFrame } from './ui/phoneModels';

// A returning visitor gets the new build on the first open, not the cached one (both the frame page and the app).
reloadOnUpdate();

const root = createRoot(document.getElementById('root')!);

// On a wide window the app runs inside a phone; the frame page itself holds no app state and starts no sync.
if (shouldFrame({
  inIframe: window.self !== window.top,
  width: window.innerWidth,
  pathname: location.pathname,
  search: location.search,
})) {
  root.render(<StrictMode><DeviceFrame /></StrictMode>);
} else {
  startSync();
  startOutbox();
  root.render(
    <StrictMode>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </StrictMode>,
  );
}
