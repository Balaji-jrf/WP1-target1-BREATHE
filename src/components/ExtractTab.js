import { useRef, useState } from 'react';
import { saveDocumentMeta, uploadDocument } from '../api';
import ResultPanel from './ResultPanel';
import Icon from './Icon';
import { PRESET_DOCUMENT_TAGS } from '../documentTags';

const ACCEPTED_TYPES = '.png,.jpg,.jpeg,.tif,.tiff,.pdf';
const SUPPORTED = /\.(pdf|png|jpe?g|tiff?)$/i;
const MAX_FILES = 20;
const CONCURRENCY = 2;

let nextId = 1;
const fmtSize = (b) => (b > 1024 * 1024 ? `${(b / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(b / 1024))} KB`);

/**
 * Upload & Digitize: queue several documents, give each a name and tag,
 * then OCR them (two at a time) and inspect each result when it finishes.
 */
export default function ExtractTab() {
  const [items, setItems] = useState([]);
  const [defaultTag, setDefaultTag] = useState(PRESET_DOCUMENT_TAGS[0]);
  const [customTag, setCustomTag] = useState('');
  const [running, setRunning] = useState(false);
  const [selected, setSelected] = useState(null);
  const [notice, setNotice] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const inputRef = useRef(null);

  const tagValue = defaultTag === '__custom__' ? customTag.trim() : defaultTag;
  const update = (id, patch) => setItems((list) => list.map((it) => (it.id === id ? { ...it, ...patch } : it)));

  function addFiles(fileList) {
    const files = [...(fileList || [])];
    const bad = files.filter((f) => !SUPPORTED.test(f.name));
    const good = files.filter((f) => SUPPORTED.test(f.name));
    setItems((list) => {
      const room = MAX_FILES - list.length;
      const added = good.slice(0, Math.max(0, room)).map((file) => ({
        id: nextId++, file, name: file.name.replace(/\.[^.]+$/, ''), tag: tagValue || PRESET_DOCUMENT_TAGS[0],
        status: 'ready', message: 'Ready', result: null,
      }));
      const skipped = good.length - added.length;
      const notes = [];
      if (bad.length) notes.push(`${bad.length} file${bad.length > 1 ? 's' : ''} skipped (only PDF, PNG, JPEG, TIFF).`);
      if (skipped > 0) notes.push(`Queue is limited to ${MAX_FILES} files per batch.`);
      setNotice(notes.join(' '));
      return [...list, ...added];
    });
  }

  async function processOne(item) {
    update(item.id, { status: 'working', message: 'Preparing upload…' });
    try {
      const payload = await uploadDocument(item.file, (msg) => update(item.id, { message: msg }));
      const meta = { doc_name: item.name.trim() || item.file.name, doc_tag: item.tag.trim() || 'Untagged' };
      let message = 'Digitised';
      try { await saveDocumentMeta(payload.document_id, meta); }
      catch (e) { message = `Digitised · name/tag not saved: ${e.message}`; }
      update(item.id, { status: 'done', message, result: { ...payload, ...meta } });
    } catch (e) {
      update(item.id, { status: 'error', message: e.message || 'Could not reach the OCR service.' });
    }
  }

  async function runQueue() {
    const queue = items.filter((it) => it.status === 'ready' || it.status === 'error');
    if (!queue.length) return;
    setRunning(true);
    queue.forEach((it) => update(it.id, { status: 'queued', message: 'Waiting…' }));
    let index = 0;
    const worker = async () => {
      while (index < queue.length) {
        const it = queue[index++];
        await processOne(it); // eslint-disable-line no-await-in-loop
      }
    };
    await Promise.all(Array.from({ length: Math.min(CONCURRENCY, queue.length) }, worker));
    setRunning(false);
  }

  const counts = items.reduce((c, it) => ({ ...c, [it.status]: (c[it.status] || 0) + 1 }), {});
  const pending = (counts.ready || 0) + (counts.error || 0);
  const selectedItem = items.find((it) => it.id === selected);

  return (
    <div className="upload-page">
      <header className="page-head">
        <div>
          <p className="page-eyebrow">Digitise</p>
          <h1>Upload &amp; Digitize</h1>
          <p className="page-lede">Add one or many historical or policy documents. Each file is OCR'd for text, layout, tables and figures, then appears in the Document Library and the Knowledge Vault.</p>
        </div>
        <ol className="steps">
          <li><b>1</b>Add files</li>
          <li><b>2</b>Name &amp; tag</li>
          <li><b>3</b>Digitise</li>
          <li><b>4</b>Review OCR</li>
        </ol>
      </header>

      <div
        className={`drop${isDragging ? ' is-dragging' : ''}${items.length ? ' is-compact' : ''}`}
        onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(e) => { e.preventDefault(); setIsDragging(false); addFiles(e.dataTransfer.files); }}
        onClick={() => inputRef.current?.click()}
        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') inputRef.current?.click(); }}
        role="button"
        tabIndex={0}
      >
        <input ref={inputRef} type="file" multiple accept={ACCEPTED_TYPES} onChange={(e) => { addFiles(e.target.files); e.target.value = ''; }} hidden />
        <span className="drop-icon"><Icon name="upload" size={22} /></span>
        <div>
          <strong>{items.length ? 'Add more documents' : 'Drop documents here, or click to browse'}</strong>
          <small>PDF, PNG, JPEG or TIFF · up to {MAX_FILES} files per batch</small>
        </div>
      </div>
      {notice && <p className="inline-note">{notice}</p>}

      {items.length > 0 && (
        <section className="queue">
          <div className="queue-bar">
            <div className="queue-title">
              <strong>{items.length} document{items.length === 1 ? '' : 's'}</strong>
              <span>
                {counts.done ? `${counts.done} done` : ''}{counts.working ? ` · ${counts.working} processing` : ''}{counts.queued ? ` · ${counts.queued} waiting` : ''}{counts.error ? ` · ${counts.error} failed` : ''}
              </span>
            </div>
            <label className="queue-tag">
              <span>Tag for new files</span>
              <select value={defaultTag} onChange={(e) => setDefaultTag(e.target.value)}>
                {PRESET_DOCUMENT_TAGS.map((t) => <option key={t} value={t}>{t}</option>)}
                <option value="__custom__">Custom…</option>
              </select>
              {defaultTag === '__custom__' && <input value={customTag} onChange={(e) => setCustomTag(e.target.value)} placeholder="Custom tag" />}
            </label>
            <button type="button" className="btn-ghost" disabled={running || !tagValue} onClick={() => setItems((l) => l.map((it) => (it.status === 'ready' ? { ...it, tag: tagValue } : it)))}>
              Apply tag to all
            </button>
            <button type="button" className="btn-ghost" disabled={running} onClick={() => { setItems((l) => l.filter((it) => it.status === 'working')); setSelected(null); }}>
              Clear
            </button>
            <button type="button" className="btn-solid" disabled={running || !pending} onClick={runQueue}>
              {running ? <><span className="spinner" /> Digitising…</> : <>Digitise {pending} document{pending === 1 ? '' : 's'} <Icon name="arrowRight" size={14} /></>}
            </button>
          </div>

          <div className="queue-table" role="table" aria-label="Upload queue">
            <div className="queue-row queue-head" role="row">
              <span>File</span><span>Document name</span><span>Tag</span><span>Status</span><span />
            </div>
            {items.map((it) => {
              const locked = it.status === 'working' || it.status === 'queued' || it.status === 'done';
              return (
                <div key={it.id} className={`queue-row status-${it.status}${selected === it.id ? ' is-selected' : ''}`} role="row">
                  <span className="q-file">
                    <Icon name="file" size={16} />
                    <span><b title={it.file.name}>{it.file.name}</b><small>{fmtSize(it.file.size)}</small></span>
                  </span>
                  <input className="q-input" value={it.name} disabled={locked} onChange={(e) => update(it.id, { name: e.target.value })} aria-label="Document name" />
                  <input className="q-input" value={it.tag} disabled={locked} list="tag-options" onChange={(e) => update(it.id, { tag: e.target.value })} aria-label="Document tag" />
                  <span className={`q-status q-${it.status}`}>
                    {it.status === 'working' && <span className="spinner" />}
                    {it.status === 'done' && <Icon name="check" size={14} />}
                    {it.status === 'error' && <Icon name="alert" size={14} />}
                    <span title={it.message}>{it.message}</span>
                  </span>
                  <span className="q-actions">
                    {it.status === 'done' && (
                      <button type="button" className="btn-ghost small" onClick={() => setSelected(selected === it.id ? null : it.id)}>
                        <Icon name="eye" size={14} /> {selected === it.id ? 'Hide' : 'View OCR'}
                      </button>
                    )}
                    {!locked && (
                      <button type="button" className="icon-only" aria-label={`Remove ${it.file.name}`} onClick={() => setItems((l) => l.filter((x) => x.id !== it.id))}>
                        <Icon name="close" size={14} />
                      </button>
                    )}
                  </span>
                </div>
              );
            })}
          </div>
          <datalist id="tag-options">{PRESET_DOCUMENT_TAGS.map((t) => <option key={t} value={t} />)}</datalist>
        </section>
      )}

      {selectedItem?.result && (
        <ResultPanel result={selectedItem.result} docUrl={selectedItem.result.s3_presigned_url || null} kicker={`OCR result · ${selectedItem.name}`} />
      )}
    </div>
  );
}
