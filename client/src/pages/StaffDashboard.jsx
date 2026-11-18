import { useCallback, useEffect, useMemo, useState } from 'react';
import { Check, PackageCheck, X, Inbox } from 'lucide-react';
import { useAuth, useOnReconnect, useSocketEvent } from '../auth.jsx';
import { EmptyState, ErrorState, Skeleton, StatusBadge, useToast } from '../ui.jsx';

const ACTIONS = {
  pending: [{ to: 'confirmed', label: 'Confirm', Icon: Check, cls: 'btn--primary' }, { to: 'cancelled', label: 'Cancel', Icon: X, cls: 'btn--danger' }],
  confirmed: [{ to: 'completed', label: 'Mark returned', Icon: PackageCheck, cls: 'btn--primary' }, { to: 'cancelled', label: 'Cancel', Icon: X, cls: 'btn--danger' }],
};
const STATUSES = ['pending', 'confirmed', 'completed', 'cancelled'];
const fmtDate = (d) => new Date(String(d).slice(0, 10) + 'T00:00:00').toLocaleDateString(undefined, { day: 'numeric', month: 'short' });

export default function StaffDashboard() {
  const { call } = useAuth();
  const toast = useToast();
  const [loans, setLoans] = useState(null);
  const [all, setAll] = useState([]); // unfiltered, for the stat tiles
  const [equipment, setEquipment] = useState([]);
  const [equipmentId, setEquipmentId] = useState('');
  const [status, setStatus] = useState('');
  const [busyId, setBusyId] = useState(null);
  const [changed, setChanged] = useState(null);
  const [loadError, setLoadError] = useState('');

  const load = useCallback(async () => {
    const qs = status ? `?status=${status}` : '';
    // Filtering by equipment uses the nested URI /equipment/:id/loans
    const path = equipmentId ? `/equipment/${equipmentId}/loans${qs}` : `/loans${qs}`;
    try { setLoans(await call(path)); setLoadError(''); } catch (e) { setLoadError(e.message); }
  }, [call, equipmentId, status]);

  const loadSide = useCallback(() => {
    call('/equipment').then(setEquipment).catch(() => {});
    call('/loans').then(setAll).catch(() => {});
  }, [call]);
  useEffect(() => { loadSide(); }, []); // eslint-disable-line
  useEffect(() => { load(); }, [equipmentId, status]); // eslint-disable-line
  // Requests made while we were offline never reached us as events: refetch
  useOnReconnect(useCallback(() => { loadSide(); load(); }, [loadSide, load]));

  // Staff room receives every loan change
  useSocketEvent('loan:changed', useCallback(({ loan, action }) => {
    const upsert = (prev) => (prev.some((l) => l.id === loan.id) ? prev.map((l) => (l.id === loan.id ? loan : l)) : [loan, ...prev]);
    setAll(upsert);
    setLoans((prev) => {
      const list = prev || [];
      const matches = (!equipmentId || loan.equipment_id === Number(equipmentId)) && (!status || loan.status === status);
      return matches ? upsert(list) : list.filter((l) => l.id !== loan.id);
    });
    setChanged(loan.id);
    setTimeout(() => setChanged(null), 1500);
    if (action === 'created') toast(`New request: ${loan.user_name} · ${loan.equipment_name}`);
  }, [equipmentId, status, toast]));

  async function move(loan, to) {
    setBusyId(loan.id);
    try { await call(`/loans/${loan.id}/status`, { method: 'PATCH', body: { status: to } }); }
    catch (e) { toast(`${e.status}: ${e.message}`, 'error'); }
    finally { setBusyId(null); }
  }

  const counts = useMemo(() => Object.fromEntries(STATUSES.map((s) => [s, all.filter((l) => l.status === s).length])), [all]);

  return (
    <section aria-labelledby="sd-title">
      <div className="page-head">
        <div>
          <h1 id="sd-title">Loan dashboard</h1>
          <p className="muted">New requests and status changes arrive live.</p>
        </div>
      </div>

      <div className="stats" role="group" aria-label="Filter by status">
        <button className="stat" aria-pressed={status === ''} onClick={() => setStatus('')}>
          <span className="stat__n">{all.length}</span><span className="stat__l">All loans</span>
        </button>
        {STATUSES.map((s) => (
          <button key={s} className={`stat stat--${s}`} aria-pressed={status === s} onClick={() => setStatus(status === s ? '' : s)}>
            <span className="stat__n">{counts[s]}</span><span className="stat__l">{s[0].toUpperCase() + s.slice(1)}</span>
          </button>
        ))}
      </div>

      <div className="toolbar">
        <div className="field field--inline">
          <label htmlFor="eq-filter">Equipment</label>
          <select id="eq-filter" value={equipmentId} onChange={(e) => setEquipmentId(e.target.value)}>
            <option value="">All equipment</option>
            {equipment.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}
          </select>
        </div>
      </div>

      {loadError && (loans === null || loans.length === 0) ? (
        <ErrorState message={loadError} onRetry={() => { setLoadError(''); loadSide(); load(); }} />
      ) : loans === null ? (
        <div className="table-card"><div className="pad stack"><Skeleton /><Skeleton /><Skeleton /></div></div>
      ) : loans.length === 0 ? (
        <EmptyState title="No loans match these filters" icon={Inbox} />
      ) : (
        <div className="table-card">
          <table className="table">
            <thead><tr><th>Student</th><th>Equipment</th><th className="num">Qty</th><th>Return by</th><th>Status</th><th><span className="sr-only">Actions</span></th></tr></thead>
            <tbody>
              {loans.map((l) => (
                <tr key={l.id} className={changed === l.id ? 'row-flash' : ''}>
                  <td data-label="Student"><strong>{l.user_name}</strong><div className="muted small">{l.user_email}</div></td>
                  <td data-label="Equipment">{l.equipment_name}<div className="muted small">#{l.id}</div></td>
                  <td data-label="Qty" className="num">{l.quantity}</td>
                  <td data-label="Return by">{fmtDate(l.due_date)}</td>
                  <td data-label="Status"><StatusBadge status={l.status} /></td>
                  <td className="actions">
                    {(ACTIONS[l.status] || []).map(({ to, label, Icon, cls }) => (
                      <button key={to} className={`btn btn--sm ${cls}`} disabled={busyId === l.id} onClick={() => move(l, to)}>
                        <Icon size={16} aria-hidden /> {label}
                      </button>
                    ))}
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
