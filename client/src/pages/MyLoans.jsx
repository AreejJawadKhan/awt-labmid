import { useCallback, useEffect, useState } from 'react';
import { ClipboardList } from 'lucide-react';
import { useAuth, useOnReconnect, useSocketEvent } from '../auth.jsx';
import { EmptyState, ErrorState, Skeleton, StatusBadge, useToast } from '../ui.jsx';

const STEPS = ['pending', 'confirmed', 'completed'];
const fmtDate = (d) => new Date(String(d).slice(0, 10) + 'T00:00:00').toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });

/** Forward-only lifecycle, drawn as a three-step track. */
function Progress({ status }) {
  if (status === 'cancelled') return <span className="muted small">Cancelled</span>;
  const at = STEPS.indexOf(status);
  return (
    <ol className="steps" aria-label={`Step ${at + 1} of 3: ${status}`}>
      {STEPS.map((s, i) => <li key={s} className={i <= at ? 'on' : ''}><span className="sr-only">{s}</span></li>)}
    </ol>
  );
}

export default function MyLoans() {
  const { call } = useAuth();
  const toast = useToast();
  const [loans, setLoans] = useState(null);
  const [filter, setFilter] = useState('active');
  const [changed, setChanged] = useState(null);

  const [loadError, setLoadError] = useState('');
  const load = useCallback(
    () => call('/loans').then((d) => { setLoans(d); setLoadError(''); }).catch((e) => setLoadError(e.message)),
    [call]
  );
  useEffect(() => { load(); }, []); // eslint-disable-line
  useOnReconnect(load); // status changes made while we were offline

  // The server only sends this student's own loans to room user:<id>
  useSocketEvent('loan:changed', useCallback(({ loan, action }) => {
    setLoans((prev) => {
      const list = prev || [];
      return list.some((l) => l.id === loan.id) ? list.map((l) => (l.id === loan.id ? loan : l)) : [loan, ...list];
    });
    setChanged(loan.id);
    setTimeout(() => setChanged(null), 1500);
    if (action === 'status' && loan.status !== 'cancelled') toast(`Loan #${loan.id} is now ${loan.status}`);
  }, [toast]));

  async function cancel(loan) {
    if (!window.confirm(`Cancel your request for ${loan.equipment_name}?`)) return;
    try { await call(`/loans/${loan.id}/status`, { method: 'PATCH', body: { status: 'cancelled' } }); toast('Request cancelled'); }
    catch (e) { toast(e.message, 'error'); }
  }

  const shown = (loans || []).filter((l) => (filter === 'active' ? ['pending', 'confirmed'].includes(l.status) : true));

  return (
    <section aria-labelledby="ml-title">
      <div className="page-head">
        <div>
          <h1 id="ml-title">My loans</h1>
          <p className="muted">Status changes appear here as soon as staff act on them.</p>
        </div>
        <div className="segmented" role="group" aria-label="Show">
          <button aria-pressed={filter === 'active'} onClick={() => setFilter('active')}>Active</button>
          <button aria-pressed={filter === 'all'} onClick={() => setFilter('all')}>All</button>
        </div>
      </div>

      {loans === null && loadError ? (
        <ErrorState message={loadError} onRetry={() => { setLoadError(''); load(); }} />
      ) : loans === null ? (
        <div className="table-card"><div className="pad stack"><Skeleton /><Skeleton /><Skeleton /></div></div>
      ) : shown.length === 0 ? (
        <EmptyState title={filter === 'active' ? 'No active loans' : 'No loans yet'} icon={ClipboardList}>
          Request equipment from the <a href="#/equipment">Equipment</a> page.
        </EmptyState>
      ) : (
        <div className="table-card">
          <table className="table">
            <thead><tr><th>Equipment</th><th className="num">Qty</th><th>Return by</th><th>Status</th><th>Progress</th><th><span className="sr-only">Actions</span></th></tr></thead>
            <tbody>
              {shown.map((l) => (
                <tr key={l.id} className={changed === l.id ? 'row-flash' : ''}>
                  <td data-label="Equipment"><strong>{l.equipment_name}</strong><div className="muted small">#{l.id} · requested {new Date(l.created_at).toLocaleDateString()}</div></td>
                  <td data-label="Qty" className="num">{l.quantity}</td>
                  <td data-label="Return by">{fmtDate(l.due_date)}</td>
                  <td data-label="Status"><StatusBadge status={l.status} /></td>
                  <td data-label="Progress"><Progress status={l.status} /></td>
                  <td className="actions">
                    {['pending', 'confirmed'].includes(l.status) && <button className="btn btn--sm btn--danger" onClick={() => cancel(l)}>Cancel</button>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
