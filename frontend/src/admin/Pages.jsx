import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import api from '../api/client';
import Icon from '../components/Icon';
import { PAGES, LAYOUT } from '../lib/cms';
import { PageHead, HelpBox, Badge, ago, Tabs } from './kit';
import ContentEditor from './ContentEditor';

/** Website → Pages: every page on the site, grouped, with "edited" status. */
export function PagesList() {
  const [edited, setEdited] = useState({});
  useEffect(() => { api.get('/admin/content').then((r) => setEdited(Object.fromEntries(r.data.map((d) => [d.key, d])))).catch(() => {}); }, []);
  const groups = Object.entries(PAGES).reduce((acc, [key, p]) => { (acc[p.group] ||= []).push([key, p]); return acc; }, {});
  return (
    <div>
      <PageHead title="Pages" sub="Change the words, pictures and buttons on any page of your website, and how each page shows up on Google. Pick a page to edit." actions={<Link to="/admin/navigation" className="ab"><Icon name="layout" size={15} /> Header & footer</Link>} />
      <HelpBox>Nothing you do here can break the layout — every page keeps its design, you only change what's inside it. Use <strong>Restore original</strong> on a page to undo all edits.</HelpBox>
      {Object.entries(groups).map(([group, pages]) => (
        <section key={group} style={{ marginBottom: 22 }}>
          <h3 style={{ fontSize: 13, textTransform: 'uppercase', letterSpacing: '.08em', color: '#77777f', margin: '0 0 10px' }}>{group}</h3>
          <div className="pages-grid">
            {pages.map(([key, p]) => (
              <Link key={key} to={`/admin/pages/${key}`} className="page-card">
                <span className="row-between"><span className="pc-ic"><Icon name={p.icon} size={18} /></span>{edited[key] ? <Badge tone="green" plain>Edited</Badge> : <Badge tone="" plain>Original</Badge>}</span>
                <strong>{p.label}</strong>
                <p>{p.blurb}</p>
                <span className="pc-foot"><span>{p.path}</span><span>{edited[key] ? `Edited ${ago(edited[key].updatedAt)}` : p.seoOnly ? 'Google settings' : `${p.sections.length} sections`}</span></span>
              </Link>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}

export function PageEdit() {
  const { key } = useParams();
  const p = PAGES[key];
  return (
    <div>
      <PageHead back={{ to: '/admin/pages', label: 'All pages' }} title={p ? p.label : 'Page'} sub={p?.blurb} />
      {p ? <ContentEditor key={key} contentKey={key} /> : <p>This page doesn't exist.</p>}
    </div>
  );
}

export function Navigation() {
  const { part } = useParams();
  const key = part === 'footer' ? 'footer' : 'header';
  return (
    <div>
      <PageHead
        title={key === 'header' ? 'Header & menu' : 'Footer'}
        sub={key === 'header' ? 'The bar at the top of every page: announcement messages, menu (with your own links and dropdowns) and the button on the right.' : 'The bottom of every page: about text, social links, link columns, newsletter box and the copyright line.'}
        actions={<Link to={key === 'header' ? '/admin/navigation/footer' : '/admin/navigation/header'} className="ab"><Icon name={key === 'header' ? 'list' : 'layout'} size={15} /> Edit the {key === 'header' ? 'footer' : 'header'}</Link>}
      />
      <ContentEditor key={key} contentKey={key} withSeo={false} />
    </div>
  );
}

export default PagesList;
export { LAYOUT };
