import { useEffect, useState } from 'react';
import { session, db } from './api.js';
import { useSession } from '../shared/session.js';
import { useAsync } from '../shared/hooks.js';
import { getConfig } from '../shared/config.js';
import { useL } from './components/hooks.js';
import { Loading, ErrorBox } from './components/Status.jsx';
import Login from './components/Login.jsx';
import Header from './components/Header.jsx';
import OrderDetail from './tabs/OrderDetail.jsx';
import Overview from './tabs/Overview.jsx';
import Orders from './tabs/Orders.jsx';
import Products from './tabs/Products.jsx';
import Customers from './tabs/Customers.jsx';
import Categories from './tabs/Categories.jsx';
import Discounts from './tabs/Discounts.jsx';
import Settings from './tabs/Settings.jsx';
import Staff from './tabs/Staff.jsx';
import Subscribers from './tabs/Subscribers.jsx';

// admin: true means the tab is hidden from staff. The database refuses their requests as well.
const TABS = [
  { id: 'ov', key: 't_ov', C: Overview },
  { id: 'od', key: 't_od', C: Orders },
  { id: 'pr', key: 't_pr', C: Products },
  { id: 'cu', key: 't_cu', C: Customers },
  { id: 'ct', key: 't_ct', C: Categories, admin: true },
  { id: 'dc', key: 't_dc', C: Discounts, admin: true },
  { id: 'st', key: 't_st', C: Settings, admin: true },
  { id: 'sf', key: 't_sf', C: Staff, admin: true },
  { id: 'nl', key: 't_nl', C: Subscribers, admin: true },
];

export default function App() {
  const { t, fr } = useL();
  const sess = useSession(session);
  const cfg = useAsync(getConfig, []);
  useEffect(() => { document.title = t('doc_title'); }, [t]);

  if (cfg.error) return <main className="wrap py-12"><ErrorBox error={cfg.error} onRetry={cfg.reload} /></main>;
  if (!cfg.data) return <main className="wrap py-12"><Loading /></main>;
  return sess ? <Shell sess={sess} cfg={cfg.data} t={t} fr={fr} /> : <Login />;
}

function Shell({ sess, cfg }) {
  const { t } = useL();
  const [orderId, setOrderId] = useState(null);
  const [rev, setRev] = useState(0); // bumped when an order changes, so lists reload
  const [storeRev, setStoreRev] = useState(0);
  const roles = useAsync(() => db(`user_roles?select=role&user_id=eq.${sess.uid}`), [sess.uid]);
  const intake = useAsync(() => db('store_settings?select=value&key=eq.orders'), [storeRev, roles.data && roles.data.length]);
  const isAdmin = !!(roles.data && roles.data.some((x) => x.role === 'admin'));
  const tabs = TABS.filter((x) => !x.admin || isAdmin);
  const [tab, setTab] = useState(() => (TABS.some((x) => x.id === location.hash.slice(1)) ? location.hash.slice(1) : 'ov'));
  const current = tabs.find((x) => x.id === tab) || tabs[0];

  useEffect(() => { if (roles.error && roles.error.status === 401) session.signOut(); }, [roles.error]);
  const go = (id) => { setTab(id); try { history.replaceState(null, '', '#' + id); } catch { /* ignore */ } };

  if (roles.error) return <main className="wrap py-12"><ErrorBox error={roles.error} onRetry={roles.reload} /></main>;
  if (!roles.data) return <main className="wrap py-12"><Loading /></main>;
  if (!roles.data.length) {
    return (
      <main className="wrap grid max-w-md gap-4 py-12">
        <p role="alert" className="msg">{t('no_staff_access')}</p>
        <div><button type="button" className="btn btn-ghost" onClick={() => session.signOut()}>{t('signout')}</button></div>
      </main>
    );
  }

  const paused = !!(intake.data && intake.data[0] && intake.data[0].value.accepting === false);
  const Page = current.C;
  return (
    <>
      <Header tabs={tabs} tab={current.id} onTab={go} onSignOut={() => session.signOut()} paused={paused} />
      <main className="wrap py-8" id="panel">
        <Page key={current.id} cfg={cfg} isAdmin={isAdmin} rev={rev} openOrder={setOrderId} onStoreChanged={() => setStoreRev((n) => n + 1)} />
      </main>
      <OrderDetail id={orderId} onClose={() => setOrderId(null)} onChanged={() => setRev((n) => n + 1)} />
    </>
  );
}
