import { unsplash } from '../lib/media';
import Icon from './Icon';

export default function AuthShell({ image, title, subtitle, children }) {
  return (
    <div className="auth">
      <div className="auth-visual">
        <img src={unsplash(image, 1000, 1300)} alt="" />
        <div className="auth-quote">
          <span className="eyebrow light">Karigari</span>
          <p>“Luxury, fitting and feel good — in every piece.”</p>
          <ul>
            <li><Icon name="check" size={16} /> Track orders & easy cancellation</li>
            <li><Icon name="check" size={16} /> Faster checkout with saved address</li>
            <li><Icon name="check" size={16} /> Early access to new edits</li>
          </ul>
        </div>
      </div>
      <div className="auth-form-wrap">
        <div className="auth-form">
          <h1>{title}</h1>
          <p className="muted">{subtitle}</p>
          {children}
        </div>
      </div>
    </div>
  );
}
