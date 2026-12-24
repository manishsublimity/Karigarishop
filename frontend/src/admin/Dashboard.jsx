import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ResponsiveContainer, ComposedChart, Area, Bar, XAxis, YAxis, Tooltip, CartesianGrid, Legend } from 'recharts';
import api, { errMsg, inr } from '../api/client';
import Loader from '../components/Loader';
import Icon from '../components/Icon';
import { sized } from '../lib/media';
import { useAuth } from '../context/AuthContext';
import { PageHead, Card, Stat, Seg, Donut, Bars, Ring, Badge, Empty, chartTooltip, fmtShort } from './kit';

const compact = (n) => (n >= 100000 ? `${(n / 100000).toFixed(1)}L` : n >= 1000 ? `${(n / 1000).toFixed(1)}k` : n);
const ORDER_COLORS = { Pending: '#a15c07', Processing: '#2054c9', Shipped: '#6d3fc0', Delivered: '#13795b', Cancelled: '#b42318', Returned: '#77777f' };
const greeting = () => { const h = new Date().getHours(); return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'; };

function Todo({ to, icon, tone, label, n, hint }) {
  return (
    <Link to={to} className={`todo ${n ? '' : 'zero'}`}>
      <span className={`stat-ic tone-${tone}`} style={{ display: 'grid' }}><Icon name={icon} size={15} /></span>
      <span><strong style={{ display: 'block', fontWeight: 600 }}>{label}</strong><span className="muted small">{hint}</span></span>
      <span className="todo-n">{n}</span>
      <Icon name="chevronRight" size={16} />
    </Link>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const [days, setDays] = useState(30);
  const [d, setD] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    setD(null);
    api.get('/admin/analytics', { params: { days } }).then((r) => setD(r.data)).catch((e) => setError(errMsg(e)));
  }, [days]);

  if (error) return <p className="fld-err">{error}</p>;
  const period = days === 365 ? '12 months' : `${days} days`;

  return (
    <div>
      <PageHead
        title={`${greeting()}, ${user?.name?.split(' ')[0] || 'there'}`}
        sub="Your shop and tailoring service at a glance. Click any number to open the list behind it."
        actions={<Seg value={days} onChange={setDays} options={[{ value: 7, label: '7 days' }, { value: 30, label: '30 days' }, { value: 90, label: '90 days' }, { value: 365, label: '12 months' }]} />}
      />

      {!d ? <Loader /> : (
        <>
          <div className="stats">
            <Stat icon="chart" tone="accent" label="Revenue" value={inr(d.totals.rangeRevenue)} sub={`Last ${period} · all time ${inr(d.totals.revenue)}`} spark={d.salesByDay.map((x) => x.revenue)} />
            <Stat icon="receipt" tone="blue" label="Orders" value={d.totals.rangeOrders} sub={`Avg. order ${inr(d.totals.avgOrderValue)}`} to="/admin/orders" spark={d.salesByDay.map((x) => x.orders)} />
            <Stat icon="calendar" tone="violet" label="Tailoring bookings" value={d.service.rangeBookings} sub={`${d.service.openBookings} jobs in progress`} to="/admin/bookings" spark={d.salesByDay.map((x) => x.bookings)} />
            <Stat icon="users" tone="green" label="New customers" value={d.salesByDay.reduce((a, x) => a + (x.customers || 0), 0)} sub={`${d.totals.customers} total · ${d.totals.subscribers} subscribers`} to="/admin/customers" spark={d.salesByDay.map((x) => x.customers)} />
          </div>

          <div className="grid-main stretch" style={{ marginBottom: 16 }}>
            <div>
              <Card title="Sales & bookings" sub={`Revenue (area), orders and bookings (bars) — last ${period}`} icon="chart">
                <div className="chart-fill"><ResponsiveContainer width="100%" height="100%">
                  <ComposedChart data={d.salesByDay} margin={{ left: -8, right: 4, top: 6 }}>
                    <defs>
                      <linearGradient id="revG" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#b4532a" stopOpacity={0.28} /><stop offset="100%" stopColor="#b4532a" stopOpacity={0} /></linearGradient>
                    </defs>
                    <CartesianGrid stroke="var(--a-line)" vertical={false} />
                    <XAxis dataKey="date" tickFormatter={fmtShort} tick={{ fontSize: 11.5, fill: '#77777f' }} axisLine={false} tickLine={false} minTickGap={26} />
                    <YAxis yAxisId="r" tickFormatter={compact} tick={{ fontSize: 11.5, fill: '#77777f' }} axisLine={false} tickLine={false} width={46} />
                    <YAxis yAxisId="n" orientation="right" allowDecimals={false} tick={{ fontSize: 11.5, fill: '#77777f' }} axisLine={false} tickLine={false} width={28} />
                    <Tooltip contentStyle={chartTooltip} labelFormatter={fmtShort} formatter={(v, k) => [k === 'Revenue' ? inr(v) : v, k]} />
                    <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12.5 }} />
                    <Bar yAxisId="n" dataKey="orders" name="Orders" fill="var(--a-ink)" radius={[4, 4, 0, 0]} maxBarSize={10} />
                    <Bar yAxisId="n" dataKey="bookings" name="Bookings" fill="#6d3fc0" radius={[4, 4, 0, 0]} maxBarSize={10} />
                    <Area yAxisId="r" type="monotone" dataKey="revenue" name="Revenue" stroke="#b4532a" strokeWidth={2.2} fill="url(#revG)" />
                  </ComposedChart>
                </ResponsiveContainer></div>
              </Card>
            </div>
            <div>
              <Card title="Needs your attention" icon="alert" pad={false}>
                <div className="todo-list">
                  <Todo to="/admin/bookings?status=New" icon="calendar" tone="accent" label="New bookings" hint="Call to confirm the visit" n={d.service.newBookings} />
                  <Todo to="/admin/bookings?assignedTo=none" icon="team" tone="amber" label="Jobs without a tailor" hint="Assign someone" n={d.service.unassigned} />
                  <Todo to="/admin/bookings?status=open" icon="clock" tone="red" label="Overdue jobs" hint="Past the ready-by date" n={d.service.overdue} />
                  <Todo to="/admin/orders?tab=Pending" icon="receipt" tone="blue" label="Orders to pack" hint="Pending & processing" n={(d.ordersByStatus.find((o) => o.status === 'Pending')?.count || 0) + (d.ordersByStatus.find((o) => o.status === 'Processing')?.count || 0)} />
                  <Todo to="/admin/orders?tab=returns" icon="return" tone="violet" label="Returns to handle" hint="Requested, approved or picked up" n={d.tasks?.openReturns || 0} />
                  <Todo to="/admin/consultations" icon="sparkle" tone="violet" label="New consultations" hint="Designer to call back" n={d.service.newConsultations} />
                  <Todo to="/admin/reviews?status=Pending" icon="star" tone="amber" label="Reviews to approve" hint="Waiting before they go live" n={d.tasks?.pendingReviews || 0} />
                  <Todo to="/admin/messages" icon="inbox" tone="blue" label="Unread messages" hint="From the contact form" n={d.tasks?.unreadMessages || 0} />
                  <Todo to="/admin/stock?status=low" icon="box" tone="red" label="Low or sold-out stock" hint={`${d.stock.low} low · ${d.stock.out} sold out`} n={d.stock.low + d.stock.out} />
                </div>
              </Card>
            </div>
          </div>

          <div className="grid-3" style={{ marginBottom: 16 }}>
            <Card title="Orders by status" sub="All orders" icon="receipt">
              <Donut data={d.ordersByStatus.filter((o) => o.count).map((o) => ({ name: o.status, value: o.count, color: ORDER_COLORS[o.status] }))} centerLabel="orders" />
            </Card>
            <Card title="Tailoring jobs by stage" sub="Where every booking is right now" icon="scissors">
              <Donut data={d.bookingsByStage.map((b) => ({ name: b.status, value: b.count }))} centerLabel="bookings" />
            </Card>
            <Card title="Stock health" sub={`${d.totals.products} products · ${d.stock.units} pieces in stock`} icon="box">
              <div className="ring-row" style={{ marginTop: 6 }}>
                <Ring value={d.stock.ok} max={d.totals.products} label="In stock" color="#13795b" display={d.stock.ok} />
                <Ring value={d.stock.low} max={d.totals.products} label="Running low" color="#a15c07" display={d.stock.low} />
                <Ring value={d.stock.out} max={d.totals.products} label="Sold out" color="#b42318" display={d.stock.out} />
              </div>
              <Link to="/admin/stock" className="ab ab-sm ab-block" style={{ marginTop: 16 }}>Open inventory <Icon name="arrowRight" size={14} /></Link>
            </Card>
          </div>

          <div className="grid-3" style={{ marginBottom: 16 }}>
            <Card title="Revenue by category" sub={`Last ${period}`} icon="layers">
              <Bars data={d.salesByCategory.map((c) => ({ label: c.category, value: c.revenue }))} format={(v) => `₹${compact(v)}`} />
            </Card>
            <Card title="Most booked garments" sub={`Tailoring · last ${period}`} icon="needle">
              <Bars data={(d.bookingsByGarment || []).map((g) => ({ label: g.garment, value: g.count }))} />
            </Card>
            <Card title="Top sellers" sub={`Last ${period}`} icon="star" pad={false} actions={<Link to="/admin/products" className="alink small">All products</Link>}>
              {d.topProducts.length ? d.topProducts.map((p, i) => (
                <div className="li" key={p._id}>
                  <span className="badge plain">{i + 1}</span>
                  <img className="thumb sq" src={sized(p.image, 100)} alt="" />
                  <span className="grow"><strong>{p.name}</strong><span className="muted small">{p.qty} sold</span></span>
                  <strong>{inr(p.revenue)}</strong>
                </div>
              )) : <Empty icon="bag" title="No sales yet" text="Best sellers show up here." />}
            </Card>
          </div>

          <Card title="Latest orders" icon="receipt" pad={false} actions={<Link to="/admin/orders" className="alink small">View all orders</Link>}>
            {d.recentOrders.length ? (
              <div className="tw">
                <table className="t">
                  <thead><tr><th>Order</th><th>Customer</th><th>Date</th><th className="n-r">Total</th><th>Status</th></tr></thead>
                  <tbody>
                    {d.recentOrders.map((o) => (
                      <tr key={o._id}>
                        <td><Link to={`/admin/orders?open=${o._id}`} className="alink">#{o._id.slice(-6).toUpperCase()}</Link></td>
                        <td>{o.user?.name || '—'}</td>
                        <td className="muted">{fmtShort(o.createdAt)}</td>
                        <td className="n-r"><strong>{inr(o.totalPrice)}</strong></td>
                        <td><Badge>{o.status}</Badge></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : <Empty icon="receipt" title="No orders yet" text="Orders from the shop appear here." />}
          </Card>
        </>
      )}
    </div>
  );
}
