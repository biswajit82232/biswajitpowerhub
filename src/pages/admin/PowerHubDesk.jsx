import { LoadingRegion } from '@/components/ui/Loading';
import { Skeleton } from '@/components/ui/Skeleton';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { DESK_CHANNELS, DESK_FILE_LIMIT, DESK_STOCK } from '@/lib/powerHubDesk';

const field = 'min-w-0 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-slate-950 focus-visible:outline focus-visible:outline-2 focus-visible:outline-sky-700';
const solid = 'rounded-xl bg-slate-900 px-4 py-2.5 font-semibold text-white hover:bg-slate-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700 disabled:cursor-not-allowed disabled:opacity-50';
const ghost = 'rounded-xl border border-slate-300 bg-white px-3 py-2 font-semibold text-slate-900 hover:bg-sky-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700 disabled:opacity-50';
const panel = 'min-w-0 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6';
const initialCatalog = { operation: 'catalog.stock', kind: 'model', id: '', name: '', price: '', stockStatus: 'in_stock', position: '1' };
const initialPost = { id: '', title: '', body: '', channel: 'website', revision: 0 };
const operations = {
  'catalog.stock': 'Change availability',
  'catalog.add': 'Add a private draft item',
  'catalog.edit': 'Rename a draft item',
  'photo.add': 'Upload a model photo',
  'photo.detach': 'Remove a photo from the draft',
};
const reportNames = { leads: 'Leads', callbacks: 'Callback requests', testRides: 'Test rides', services: 'Service requests', messages: 'Messages' };

async function toBase64(file) {
  const bytes = new Uint8Array(await file.arrayBuffer());
  let binary = '';
  for (let offset = 0; offset < bytes.length; offset += 0x4000) {
    binary += String.fromCharCode(...bytes.subarray(offset, offset + 0x4000));
  }
  return btoa(binary);
}

export default function PowerHubDesk() {
  const { session } = useAuth();
  const token = session?.access_token;
  const [desk, setDesk] = useState(null);
  const [problem, setProblem] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const operationLock = useRef(false);
  const newPostId = useRef('');
  const [catalog, setCatalog] = useState(initialCatalog);
  const [file, setFile] = useState(null);
  const [photoKey, setPhotoKey] = useState(0);
  const [post, setPost] = useState(initialPost);
  const [days, setDays] = useState('7');
  const [report, setReport] = useState(null);

  const request = useCallback(async (payload, signal) => {
    if (!token) throw new Error('Sign into Power Hub Admin first.');
    const response = await fetch('/api/power-hub-desk', {
      method: payload ? 'POST' : 'GET', cache: 'no-store', signal,
      headers: {
        Authorization: `Bearer ${token}`, Accept: 'application/json',
        ...(payload ? { 'Content-Type': 'application/json' } : {}),
      },
      ...(payload ? { body: JSON.stringify(payload) } : {}),
    });
    let data;
    try { data = await response.json(); } catch { throw new Error('The Admin Desk API is not available here.'); }
    if (!response.ok) throw new Error(data.error || 'This request did not complete.');
    return data;
  }, [token]);

  useEffect(() => {
    const control = new AbortController();
    request(null, control.signal).then((next) => {
      setDesk(next);
      setProblem('');
    }).catch((e) => {
      if (e.name !== 'AbortError') setProblem(e.message);
    });
    return () => control.abort();
  }, [request]);

  const run = async (work) => {
    if (operationLock.current) return;
    operationLock.current = true;
    setBusy(true);
    setNotice('');
    setProblem('');
    try { await work(); } catch (e) { setProblem(e.message); }
    finally { operationLock.current = false; setBusy(false); }
  };
  const refresh = async () => setDesk(await request());
  const changePostPage = (offset, archived) => run(async () => {
    const result = await request({ operation: 'post.list', offset, archived });
    setDesk((current) => ({ ...current, ...result }));
  });
  const refreshAfterWrite = async () => {
    try { await refresh(); }
    catch { setProblem('Saved, but the display did not refresh. Refresh before making another change.'); }
  };
  const isPhoto = catalog.operation.startsWith('photo.');
  const isAdd = catalog.operation === 'catalog.add';
  const kind = isPhoto ? 'model' : catalog.kind;
  const collection = desk?.draft?.payload?.[kind === 'model' ? 'models' : 'batteries'] || [];
  const selected = collection.find((item) => item.id === catalog.id);
  const updateCatalog = (patch) => setCatalog((curr) => ({ ...curr, ...patch }));
  const updatePost = (patch) => setPost((curr) => ({ ...curr, ...patch }));
  const canUndo = desk?.canUndoCatalog === true;

  return (
    <div className="mx-auto max-w-6xl space-y-5 pb-8">
      <header className="rounded-2xl border border-sky-100 bg-sky-50 p-5 sm:p-7">
        <p className="text-xs font-bold uppercase tracking-widest text-sky-800">Biswajit Power Hub · Private</p>
        <h1 className="mt-1 text-3xl font-bold text-slate-950">Admin Desk</h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-700">Manage catalogue drafts, scooter photos, and post drafts. Nothing here posts publicly or changes live prices.</p>
        <div className="mt-4 flex flex-wrap gap-2">
          <button className={ghost} disabled={busy} onClick={() => run(refresh)}>Refresh</button>
          <Link className={ghost} to="/admin/inventory">Inventory &amp; publish review</Link>
        </div>
        {desk && <p className="mt-3 text-sm text-slate-700">Catalogue draft revision {desk.draft.revision}</p>}
      </header>
      {problem && <p className="rounded-xl border border-red-300 bg-red-50 p-3 text-red-950" role="alert">{problem}</p>}
      {notice && <p className="rounded-xl border border-emerald-300 bg-emerald-50 p-3 text-emerald-950" role="status">{notice}</p>}
      {!desk && !problem && (
        <LoadingRegion label="Loading Admin Desk">
          <div className="grid gap-3 sm:grid-cols-2">
            <Skeleton className="h-32" />
            <Skeleton className="h-32" />
          </div>
        </LoadingRegion>
      )}
      {desk && (
        <div className="grid items-start gap-5 lg:grid-cols-2">
          <section className={panel}>
            <h2 className="text-xl font-bold">Inventory &amp; photos</h2>
            <form className="mt-4 grid gap-3" onSubmit={(event) => {
              event.preventDefault();
              run(async () => {
                const b = { ...catalog, kind, revision: desk.draft.revision };
                if (isAdd) b.price = Number(catalog.price);
                if (b.operation === 'photo.detach') b.position = Number(catalog.position);
                if (b.operation === 'photo.add') {
                  if (!file || file.size > DESK_FILE_LIMIT) throw new Error('Choose a JPEG, PNG or WebP up to 2 MB. Larger photos can go through Inventory.');
                  b.base64 = await toBase64(file);
                }
                const result = await request(b);
                setNotice(`Saved privately as revision ${result.revision}.`);
                setFile(null);
                setPhotoKey((n) => n + 1);
                await refreshAfterWrite();
              });
            }}>
              <label>Action<select className={field} value={catalog.operation} onChange={(e) => updateCatalog({ operation: e.target.value, id: '', name: '' })}>{Object.entries(operations).map(([v, label]) => <option key={v} value={v}>{label}</option>)}</select></label>
              {!isPhoto && <label>Item type<select className={field} value={kind} onChange={(e) => updateCatalog({ kind: e.target.value, id: '', name: '' })}><option value="model">Scooter model</option><option value="battery">Battery pack</option></select></label>}
              {isAdd
                ? <label>New catalogue ID<input className={field} required maxLength="80" pattern="[a-z0-9]+(-[a-z0-9]+)*" placeholder="e.g. city-runner" value={catalog.id} onChange={(e) => updateCatalog({ id: e.target.value })} /></label>
                : <label>Catalogue item<select className={field} required value={catalog.id} onChange={(e) => updateCatalog({ id: e.target.value, name: collection.find((x) => x.id === e.target.value)?.name || '' })}><option value="">Choose an item</option>{collection.map((x) => <option key={x.id} value={x.id}>{x.name} · {x.id}</option>)}</select></label>}
              {selected && <p className="text-sm text-slate-600">Current stock: {DESK_STOCK[selected.stockStatus] || 'Not recorded'}</p>}
              {(isAdd || catalog.operation === 'catalog.edit') && <label>Name<input className={field} required maxLength="100" value={catalog.name} onChange={(e) => updateCatalog({ name: e.target.value })} /></label>}
              {isAdd && <label>{kind === 'model' ? 'Scooter-only price (₹)' : 'Battery-only price (₹)'}<input className={field} type="number" required min="1" max="10000000" step="1" value={catalog.price} onChange={(e) => updateCatalog({ price: e.target.value })} /></label>}
              {catalog.operation === 'catalog.stock' && <label>New availability<select className={field} value={catalog.stockStatus} onChange={(e) => updateCatalog({ stockStatus: e.target.value })}>{Object.entries(DESK_STOCK).map(([v, n]) => <option key={v} value={v}>{n}</option>)}</select></label>}
              {catalog.operation === 'photo.add' && <label>Photo (max. 2 MB)<input key={photoKey} className={field} type="file" required accept="image/jpeg,image/png,image/webp" onChange={(e) => setFile(e.target.files?.[0] || null)} /></label>}
              {catalog.operation === 'photo.detach' && <label>Photo position (1 is cover)<input className={field} type="number" required min="1" max="6" value={catalog.position} onChange={(e) => updateCatalog({ position: e.target.value })} /><span className="text-sm text-slate-600">Removes only the draft reference; it does not erase the stored file.</span></label>}
              <button className={solid} disabled={busy}>Save private draft change</button>
            </form>
            {canUndo && <button className={`mt-3 ${ghost}`} disabled={busy} onClick={() => run(async () => {
              const x = await request({ operation: 'catalog.undo', revision: desk.draft.revision });
              setNotice(`Reverted the last Desk catalogue change in revision ${x.revision}.`);
              await refreshAfterWrite();
            })}>Undo latest Desk change</button>}
          </section>
          <section className={panel}>
            <h2 className="text-xl font-bold">Post drafts</h2>
            <p className="mt-1 text-sm text-slate-600">Save copy for the website, Google Business, or social. Posting stays manual.</p>
            <form className="mt-4 grid gap-3" onSubmit={(event) => {
              event.preventDefault();
              run(async () => {
                if (!post.id && !newPostId.current) newPostId.current = crypto.randomUUID();
                const editing = Boolean(post.id);
                const id = post.id || newPostId.current;
                try {
                  await request({ ...post, id, operation: editing ? 'post.edit' : 'post.create' });
                } catch (error) {
                  if (editing) throw error;
                  // Confirm whether a response was lost after the private draft saved.
                  const found = await request({ operation: 'post.get', id }).catch(() => null);
                  if (!found?.post) throw error;
                  newPostId.current = '';
                  if (found.post.title !== post.title.trim() || found.post.body !== post.body.trim() || found.post.channel !== post.channel) {
                    await refreshAfterWrite();
                    throw new Error('An earlier version was saved. Select it from the list to edit it, or save this text as a new draft.');
                  }
                }
                if (!editing) newPostId.current = '';
                setNotice('Post draft saved. It was not published.');
                setPost(initialPost);
                await refreshAfterWrite();
              });
            }}>
              <label>Channel<select className={field} value={post.channel} onChange={(e) => updatePost({ channel: e.target.value })}>{DESK_CHANNELS.map((c) => <option key={c}>{c}</option>)}</select></label>
              <label>Title<input className={field} required maxLength="120" value={post.title} onChange={(e) => updatePost({ title: e.target.value })} /></label>
              <label>Post text<textarea className={field} required maxLength="1600" rows="4" value={post.body} onChange={(e) => updatePost({ body: e.target.value })} /></label>
              <div className="flex flex-wrap gap-2"><button className={solid} disabled={busy}>{post.id ? 'Update post draft' : 'Save post draft'}</button>{post.id && <button type="button" className={ghost} onClick={() => setPost(initialPost)}>Cancel editing</button>}</div>
            </form>
            <div className="mt-4 flex flex-wrap gap-2" aria-label="Post draft view">
              <button className={ghost} disabled={busy} aria-pressed={!desk.postPage.archived} onClick={() => changePostPage(0, false)}>Active drafts</button>
              <button className={ghost} disabled={busy} aria-pressed={desk.postPage.archived} onClick={() => changePostPage(0, true)}>Archived drafts</button>
            </div>
            {desk.posts.length === 0 && <p className="mt-3 text-sm text-slate-600">No {desk.postPage.archived ? 'archived' : 'active'} drafts on this page.</p>}
            <ul className="mt-2 divide-y divide-slate-200">
              {desk.posts.map((x) => <li key={x.id} className="flex flex-wrap items-center justify-between gap-2 py-3"><div className="min-w-0"><p className="break-words font-semibold">{x.title}</p><p className="text-xs text-slate-600">{x.channel}{x.archived ? ' · Archived' : ''}</p></div><div className="flex flex-wrap gap-2">
                {!x.archived && <button className={ghost} disabled={busy} onClick={() => setPost(x)}>Edit</button>}
                <button className={ghost} disabled={busy} onClick={() => run(async () => {
                  await request({ operation: x.archived ? 'post.restore' : 'post.archive', id: x.id, revision: x.revision });
                  if (post.id === x.id) setPost(initialPost);
                  setNotice(x.archived ? 'Draft restored.' : 'Draft archived. You can restore it.');
                  await refreshAfterWrite();
                })}>{x.archived ? 'Restore' : 'Archive'}</button>
              </div></li>)}
            </ul>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <button className={ghost} disabled={busy || desk.postPage.offset === 0} onClick={() => changePostPage(Math.max(0, desk.postPage.offset - desk.postPage.pageSize), desk.postPage.archived)}>Previous page</button>
              <span className="text-sm text-slate-600">Page {Math.floor(desk.postPage.offset / desk.postPage.pageSize) + 1}</span>
              <button className={ghost} disabled={busy || !desk.postPage.hasMore} onClick={() => changePostPage(desk.postPage.offset + desk.postPage.pageSize, desk.postPage.archived)}>Next page</button>
            </div>
          </section>
          <section className={panel}>
            <h2 className="text-xl font-bold">Enquiry counts</h2>
            <p className="mt-1 text-sm text-slate-600">Totals only, without customer names or phone numbers. A visitor may appear in more than one category.</p>
            <form className="mt-4 flex flex-wrap items-end gap-2" onSubmit={(e) => {
              e.preventDefault();
              run(async () => setReport(await request({ operation: 'report.enquiries', days: Number(days) })));
            }}><label>Days back<input className={field} type="number" min="1" max="90" required value={days} onChange={(e) => setDays(e.target.value)} /></label><button className={solid} disabled={busy}>Run report</button></form>
            {report && <dl className="mt-3 grid grid-cols-2 gap-2 rounded-xl bg-sky-50 p-3">{Object.entries(report.counts).map(([k, value]) => <div key={k}><dt className="text-sm">{reportNames[k] || k}</dt><dd className="text-lg font-bold">{value}</dd></div>)}</dl>}
          </section>
          <section className={panel}>
            <h2 className="text-xl font-bold">Recent Desk changes</h2>
            {desk.changes.length === 0 ? <p className="mt-2 text-sm text-slate-600">No Desk edits yet.</p> : <ul className="mt-2 divide-y divide-slate-200">{desk.changes.map((x) => <li key={x.id} className="break-words py-2 text-sm"><span className="font-semibold">{x.operation}</span> · {x.target} <span className="text-slate-600">· {new Date(x.changed_at).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })} IST</span></li>)}</ul>}
          </section>
        </div>
      )}
    </div>
  );
}
