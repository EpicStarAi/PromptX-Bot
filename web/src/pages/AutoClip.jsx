import React, { useEffect, useState } from 'react';

export default function AutoClip({ onNavigate }) {
  const [status, setStatus] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const refresh = async () => {
    setLoading(true);
    setError('');
    try {
      const response = await fetch('/api/autoclip/status', { cache: 'no-store' });
      if (!response.ok) throw new Error('Сервис проверки недоступен.');
      setStatus(await response.json());
    } catch (e) { setStatus(null); setError(e.message); }
    finally { setLoading(false); }
  };
  useEffect(() => { refresh(); }, []);
  const launch = () => {
    if (!status?.available || !status?.webUrl) return;
    const url = new URL(status.webUrl);
    if (!['http:', 'https:'].includes(url.protocol)) return;
    if (window.Telegram?.WebApp?.openLink) window.Telegram.WebApp.openLink(url.href);
    else window.open(url.href, '_blank', 'noopener,noreferrer');
  };
  return (
    <div className="page fade-in">
      <div className="page-header">
        <button className="back-btn" onClick={() => onNavigate('main')}>←</button>
        <span className="page-title">AutoClip Studio</span>
      </div>
      <section style={{ margin: '12px 16px', padding: 22, borderRadius: 20,
        border: '1px solid var(--border)', background: 'var(--bg-card)' }}>
        <div style={{ fontSize: 32, marginBottom: 12 }}>✂️</div>
        <h2 style={{ margin: '0 0 8px' }}>Из длинного видео — короткие клипы</h2>
        <p style={{ color: 'var(--text-secondary)', lineHeight: 1.6 }}>
          Импорт видео или ссылки, подбор моментов, кадрирование, субтитры и экспорт для Shorts, Reels и TikTok.
        </p>
        <div role="status" style={{ margin: '18px 0', color: status?.available ? '#54d792' : 'var(--text-secondary)' }}>
          {loading ? 'Проверяем движок…' : error || (!status?.configured ? 'Движок не настроен' :
            status.available ? '● Движок доступен' : '● Движок не отвечает')}
        </div>
        <button className="btn-primary" disabled={loading || !status?.available} onClick={launch}>
          Открыть AutoClip
        </button>
        <button onClick={refresh} disabled={loading} style={{ marginTop: 12, width: '100%', padding: 12,
          color: 'var(--text-primary)', background: 'transparent', border: '1px solid var(--border)', borderRadius: 12 }}>
          Обновить статус
        </button>
        <p style={{ marginTop: 14, color: 'var(--text-secondary)', fontSize: 13 }}>
          Редактор открывается отдельно. Для частного развёртывания подключитесь к Tailscale.
        </p>
      </section>
    </div>
  );
}
