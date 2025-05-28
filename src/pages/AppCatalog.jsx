









  import React, { useEffect, useState } from 'react';
import AppCatalogCard from '../components/AppCatalogCard';

export default function AppCatalog() {
  const [apps, setApps] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetch('/bitnamiCatalog.json')
      .then(res => {
        if (!res.ok) throw new Error('Failed to load catalog');
        return res.json();
      })
      .then(setApps)
      .catch(e => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div style={{ padding: 32 }}>Loading catalog...</div>;
  if (error) return <div style={{ color: 'red', padding: 32 }}>{error}</div>;

  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 24, padding: 32 }}>
      {apps.map(app => (
        <AppCatalogCard key={app.name} app={app} />
      ))}
    </div>
  );
}
