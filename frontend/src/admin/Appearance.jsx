import Icon from '../components/Icon';
import { PageHead, Card, HelpBox } from './kit';
import { ACCENTS, setAdminTheme, useAdminTheme } from './theme';

/** Settings → Appearance: light / dark / auto, and an accent colour for the whole admin. */
export default function Appearance() {
  const t = useAdminTheme();
  const modes = [
    { key: 'light', label: 'Light', icon: 'sparkle', text: 'Bright and clear — best in daylight.' },
    { key: 'dark', label: 'Dark', icon: 'eye', text: 'Easy on the eyes at night.' },
    { key: 'auto', label: 'Auto', icon: 'refresh', text: 'Follows your phone or computer setting.' },
  ];
  return (
    <div>
      <PageHead title="Appearance & theme" sub="How the admin panel looks on this device. Pick light, dark or auto, and a colour for buttons, links and highlights." />
      <Card title="Mode" icon="layout">
        <div className="theme-modes">
          {modes.map((m) => (
            <button key={m.key} type="button" className={`theme-mode ${t.mode === m.key ? 'on' : ''}`} onClick={() => setAdminTheme({ mode: m.key })} aria-pressed={t.mode === m.key}>
              <span className={`theme-preview ${m.key}`}><i /><i /><i /></span>
              <strong><Icon name={m.icon} size={14} /> {m.label}</strong>
              <span className="muted small">{m.text}</span>
            </button>
          ))}
        </div>
      </Card>
      <Card title="Colour" icon="palette" sub="Used for buttons, the active menu item, badges and charts.">
        <div className="theme-accents">
          {ACCENTS.map((a) => (
            <button key={a.key} type="button" className={`theme-accent ${t.accent === a.key ? 'on' : ''}`} onClick={() => setAdminTheme({ accent: a.key })} aria-pressed={t.accent === a.key}>
              <span className="theme-dot" style={{ background: a.color }}>{t.accent === a.key && <Icon name="check" size={14} stroke={3} />}</span>
              <span>{a.label}</span>
            </button>
          ))}
        </div>
        <div className="row" style={{ marginTop: 16 }}>
          <button type="button" className="ab ab-primary">Primary button</button>
          <button type="button" className="ab">Normal button</button>
          <span className="badge accent">Badge</span>
          <span className="alink">A link</span>
        </div>
      </Card>
      <HelpBox>Team-role colours are set in <strong>Team & roles</strong> (click the pencil next to a role). This setting only changes the admin panel — your website's design stays the same.</HelpBox>
    </div>
  );
}
