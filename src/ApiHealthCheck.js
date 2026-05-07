import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { API_BASE_URL } from './api/config';

/**
 * Optional connectivity check (replaces Firebase-specific verification).
 * Laravel exposes GET /up at the app root — adjust if your API uses a different health route.
 */
const ApiHealthCheck = () => {
  const [status, setStatus] = useState('checking');
  const [detail, setDetail] = useState('');

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(`${API_BASE_URL}/up`, { method: 'GET' });
        if (cancelled) return;
        if (res.ok) {
          setStatus('ok');
          setDetail(`API reachable at ${API_BASE_URL}`);
        } else {
          setStatus('warn');
          setDetail(`Unexpected status ${res.status} from ${API_BASE_URL}/up`);
        }
      } catch (e) {
        if (!cancelled) {
          setStatus('error');
          setDetail(e.message || 'Request failed');
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="container py-5">
      <h1 className="h4 mb-3">API connectivity</h1>
      <p>
        Status: <strong>{status}</strong>
      </p>
      <p className="text-muted">{detail}</p>
      <Link to="/">Back home</Link>
    </div>
  );
};

export default ApiHealthCheck;
