import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Pencil, Plus, Search, Trash2, PackageOpen, Loader2 } from 'lucide-react';
import { useAuth, useOnReconnect, useSocketEvent } from '../auth.jsx';
import { Dialog, EmptyState, ErrorState, InlineError, Skeleton, useToast, fieldErrors } from '../ui.jsx';

const EMPTY = { name: '', description: '', category: '', totalQty: 1 };
const inAWeek = () => new Date(Date.now() + 7 * 864e5).toISOString().slice(0, 10);
const today = () => new Date().toISOString().slice(0, 10);

function Availability({ item, flash }) {
  const pct = item.total_qty ? (item.available_qty / item.total_qty) * 100 : 0;
  const tone = item.available_qty === 0 ? 'none' : pct <= 34 ? 'low' : 'ok';
  return (
    <div className={`avail avail--${tone} ${flash ? 'avail--flash' : ''}`}>
      <div className="avail__nums">
        <span className="avail__n">{item.available_qty}</span>
        <span className="muted">of {item.total_qty} available</span>
      </div>
      <div className="meter" role="presentation"><span style={{ width: `${pct}%` }} /></div>
    </div>
  );
}

export default function EquipmentList() {
  const { call, isStaff } = useAuth();
  const toast = useToast();
  const [items, setItems] = useState(null);
  const [loadError, setLoadError] = useState('');
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('');
  const [flash, setFlash] = useState({});
  const [announce, setAnnounce] = useState('');

  const [editing, setEditing] = useState(null); // null | 'new' | item
  const [form, setForm] = useState(EMPTY);
  const [formErr, setFormErr] = useState({});
  const [requesting, setRequesting] = useState(null);
  const [req, setReq] = useState({ quantity: 1, dueDate: inAWeek() });
  const [reqErr, setReqErr] = useState('');
  const [busy, setBusy] = useState(false);
  const itemsRef = useRef([]);
  itemsRef.current = items || [];

  const load = useCallback(
    () => call('/equipment')
      .then((data) => { setItems(data); setLoadError(''); })
      .catch((e) => setLoadError(e.message)),
    [call]
  );
  useEffect(() => { load(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useOnReconnect(load); // catch up on availability changes missed while offline

  // Everyone sees availability live
  useSocketEvent('availability:changed', useCallback((ev) => {
    const known = itemsRef.current.find((i) => i.id === ev.equipmentId);
    if (!known) { if (!ev.deleted) load(); return; }
    if (ev.deleted) { setItems((p) => p.filter((i) => i.id !== ev.equipmentId)); return; }
    setItems((p) => p.map((i) => (i.id === ev.equipmentId ? { ...i, available_qty: ev.availableQty, total_qty: ev.totalQty } : i)));
    setAnnounce(`${known.name}: ${ev.availableQty} of ${ev.totalQty} available`);
    setFlash((f) => ({ ...f, [ev.equipmentId]: Date.now() }));
    setTimeout(() => setFlash((f) => { const n = { ...f }; delete n[ev.equipmentId]; return n; }), 1200);
  }, [load]));

  const categories = useMemo(() => [...new Set((items || []).map((i) => i.category))].sort(), [items]);
  const shown = useMemo(() => (items || []).filter((i) =>
    (!category || i.category === category) &&
    (!query || `${i.name} ${i.description}`.toLowerCase().includes(query.toLowerCase()))
  ), [items, query, category]);

  function openEdit(item) {
    setFormErr({});
    setForm(item === 'new' ? EMPTY : { name: item.name, description: item.description, category: item.category, totalQty: item.total_qty });
    setEditing(item);
  }

  async function saveItem(e) {
    e.preventDefault();
    setFormErr({});
    setBusy(true);
    const body = { ...form, totalQty: Number(form.totalQty) };
    if (!body.category) delete body.category;
    try {
      if (editing === 'new') await call('/equipment', { method: 'POST', body });
      else await call(`/equipment/${editing.id}`, { method: 'PATCH', body });
      toast(editing === 'new' ? `Added ${body.name}` : `Saved ${body.name}`);
      setEditing(null);
      await load();
    } catch (err) {
      const fe = fieldErrors(err);
      setFormErr(Object.keys(fe).length ? fe : { _: err.message });
    } finally { setBusy(false); }
  }

  async function removeItem(item) {
    if (!window.confirm(`Delete "${item.name}"? This can't be undone.`)) return;
    try {
      await call(`/equipment/${item.id}`, { method: 'DELETE' });
      toast(`Deleted ${item.name}`);
      await load();
    } catch (err) { toast(err.message, 'error'); }
  }

  async function requestLoan(e) {
    e.preventDefault();
    setReqErr('');
    setBusy(true);
    try {
      await call('/loans', { method: 'POST', body: { equipmentId: requesting.id, quantity: Number(req.quantity), dueDate: req.dueDate } });
      toast(`Requested ${req.quantity} × ${requesting.name}. Track it in My loans.`);
      setRequesting(null);
    } catch (err) {
      setReqErr(err.status === 409 ? `Only ${err.details?.available ?? 0} left. Lower the quantity.` : err.message);
    } finally { setBusy(false); }
  }

  const live = requesting && itemsRef.current.find((i) => i.id === requesting.id);

  return (
    <section aria-labelledby="eq-title">
      <div className="page-head">
        <div>
          <h1 id="eq-title">Lab equipment</h1>
          <p className="muted">{isStaff ? 'Manage the catalogue. Counts update live as students borrow.' : 'Availability updates live. Request what you need.'}</p>
        </div>
        {isStaff && <button className="btn btn--primary" onClick={() => openEdit('new')}><Plus size={18} aria-hidden /> Add equipment</button>}
      </div>

      <div className="toolbar">
        <label className="search">
          <Search size={18} aria-hidden />
          <span className="sr-only">Search equipment</span>
          <input type="search" placeholder="Search equipment" value={query} onChange={(e) => setQuery(e.target.value)} />
        </label>
        <div className="chips" role="group" aria-label="Filter by category">
          {['', ...categories].map((c) => (
            <button key={c || 'all'} className="chip" aria-pressed={category === c} onClick={() => setCategory(c)}>{c || 'All'}</button>
          ))}
        </div>
      </div>

      <p className="sr-only" role="status" aria-atomic="true">{announce}</p>
      {items !== null && loadError && <InlineError>Couldn't refresh: {loadError}</InlineError>}

      {items === null && loadError ? (
        <ErrorState message={loadError} onRetry={() => { setLoadError(''); load(); }} />
      ) : items === null ? (
        <div className="grid">
          {[0, 1, 2, 3].map((i) => (
            <div className="card" key={i}><Skeleton w="60%" h={20} /><Skeleton w="90%" /><Skeleton h={8} /><Skeleton w={120} h={40} r={8} /></div>
          ))}
        </div>
      ) : shown.length === 0 ? (
        <EmptyState title={items.length ? 'Nothing matches that search' : 'No equipment yet'} icon={PackageOpen}>
          {items.length ? 'Try another word or category.' : isStaff ? 'Add the first item to the catalogue.' : 'Check back soon.'}
        </EmptyState>
      ) : (
        <ul className="grid" role="list">
          {shown.map((item) => (
            <li key={item.id} className="card eq">
              <div className="eq__head">
                <h2 className="eq__name">{item.name}</h2>
                <span className="tag">{item.category}</span>
              </div>
              {item.description && <p className="muted eq__desc">{item.description}</p>}
              <Availability item={item} flash={Boolean(flash[item.id])} />
              <div className="eq__actions">
                {!isStaff && (
                  <button className="btn btn--primary" disabled={item.available_qty === 0}
                    onClick={() => { setReq({ quantity: 1, dueDate: inAWeek() }); setReqErr(''); setRequesting(item); }}>
                    {item.available_qty === 0 ? 'All on loan' : 'Request loan'}
                  </button>
                )}
                {isStaff && <>
                  <button className="btn" onClick={() => openEdit(item)}><Pencil size={16} aria-hidden /> Edit</button>
                  <button className="btn btn--danger" onClick={() => removeItem(item)}><Trash2 size={16} aria-hidden /> Delete</button>
                </>}
              </div>
            </li>
          ))}
        </ul>
      )}

      {editing && (
        <Dialog title={editing === 'new' ? 'Add equipment' : `Edit ${editing.name}`} onClose={() => setEditing(null)}>
          <form onSubmit={saveItem} className="stack">
            <div className="field">
              <label htmlFor="f-name">Name</label>
              <input id="f-name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
              <InlineError>{formErr.name}</InlineError>
            </div>
            <div className="field">
              <label htmlFor="f-desc">Description <span className="muted">(optional)</span></label>
              <textarea id="f-desc" rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
            </div>
            <div className="row-2">
              <div className="field">
                <label htmlFor="f-cat">Category</label>
                <input id="f-cat" list="cats" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} placeholder="General" />
                <datalist id="cats">{categories.map((c) => <option key={c} value={c} />)}</datalist>
              </div>
              <div className="field">
                <label htmlFor="f-qty">Total units</label>
                <input id="f-qty" type="number" inputMode="numeric" min="0" value={form.totalQty} onChange={(e) => setForm({ ...form, totalQty: e.target.value })} required />
                <InlineError>{formErr.totalQty}</InlineError>
              </div>
            </div>
            <InlineError>{formErr._}</InlineError>
            <div className="dialog__foot">
              <button type="button" className="btn" onClick={() => setEditing(null)}>Cancel</button>
              <button className="btn btn--primary" disabled={busy}>{busy && <Loader2 size={16} className="spin" aria-hidden />} Save</button>
            </div>
          </form>
        </Dialog>
      )}

      {requesting && (
        <Dialog title={`Request ${requesting.name}`} onClose={() => setRequesting(null)}>
          <form onSubmit={requestLoan} className="stack">
            {live ? (
              <p className="muted" role="status"><strong>{live.available_qty}</strong> of {live.total_qty} available right now</p>
            ) : (
              <InlineError>This item was just removed from the catalogue.</InlineError>
            )}
            <div className="row-2">
              <div className="field">
                <label htmlFor="r-qty">Quantity</label>
                <input id="r-qty" type="number" inputMode="numeric" min="1" max={live?.available_qty || 1} value={req.quantity}
                  onChange={(e) => { setReq({ ...req, quantity: e.target.value }); setReqErr(''); }} required aria-describedby="r-err" />
              </div>
              <div className="field">
                <label htmlFor="r-due">Return by</label>
                <input id="r-due" type="date" min={today()} value={req.dueDate} onChange={(e) => setReq({ ...req, dueDate: e.target.value })} required />
              </div>
            </div>
            <InlineError id="r-err">{reqErr}</InlineError>
            <p className="hint">Staff confirm requests. You'll see the status change live.</p>
            <div className="dialog__foot">
              <button type="button" className="btn" onClick={() => setRequesting(null)}>Cancel</button>
              <button className="btn btn--primary" disabled={busy || !live || live.available_qty === 0}>{busy && <Loader2 size={16} className="spin" aria-hidden />} Send request</button>
            </div>
          </form>
        </Dialog>
      )}
    </section>
  );
}
