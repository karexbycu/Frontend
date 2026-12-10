'use client';

import { FormEvent, useEffect, useState } from 'react';
import liff from '@line/liff';
import { ApiError, request } from '../../lib/api';
import { api } from '../../lib/authed-api';
import { saveSession } from '../../lib/session';
import { Field, forms, FormSpec, ProfileType, typeLabels } from './forms';

type Profile = {
  registered: boolean;
  firstName: string | null;
  lastName: string | null;
  phoneNumber: string | null;
  primaryRole: string | null;
  roles: string[];
  profiles: ProfileType[];
  institution: Record<string, string | null> | null;
};

// new: first registration · addSide: a registered facility adds its other side
// done: this form is already filled · other: registered as a different type
type Mode = 'loading' | 'new' | 'addSide' | 'done' | 'other' | 'submitting' | 'success' | 'error' | 'preview';

const top = new Set(['firstName', 'lastName', 'phoneNumber']);

// LIFF can hand back a cached ID token that has expired; LINE then rejects it (API 401).
// Log in again once to get a fresh token. Returns false if that was already tried.
export function relogin(): boolean {
  const key = 'liff-relogin-at';
  const last = Number(window.sessionStorage.getItem(key) ?? 0);
  if (Date.now() - last < 60_000) return false;
  window.sessionStorage.setItem(key, String(Date.now()));
  liff.logout();
  // Inside the LINE app liff.login() is not available; reloading makes liff.init fetch a new token.
  if (liff.isInClient()) window.location.reload();
  else liff.login({ redirectUri: window.location.href });
  return true;
}

function setPath(target: Record<string, unknown>, path: string, value: string) {
  const keys = path.split('.');
  let node = target;
  for (const key of keys.slice(0, -1)) node = (node[key] ??= {}) as Record<string, unknown>;
  node[keys[keys.length - 1]] = value;
}

function toPayload(form: HTMLFormElement) {
  const data = new FormData(form);
  const body: Record<string, string> = {};
  const profile: Record<string, unknown> = {};
  data.forEach((raw, name) => {
    const value = String(raw).trim();
    if (!value) return;
    if (top.has(name)) body[name] = value;
    else setPath(profile, name, value);
  });
  return { body, profile };
}

export default function RegisterForm({ path }: { path: string }) {
  const spec = forms[path] as FormSpec | undefined;
  const [mode, setMode] = useState<Mode>('loading');
  const [message, setMessage] = useState('');
  const [token, setToken] = useState('');
  const [profile, setProfile] = useState<Profile | null>(null);
  const [values, setValues] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!spec) return;
    if (new URLSearchParams(window.location.search).get('preview') === '1') {
      setMode('preview');
      return;
    }
    const id = process.env.NEXT_PUBLIC_LIFF_ID;
    if (!id) {
      setMessage('ยังไม่ได้ตั้งค่า LIFF ID');
      setMode('error');
      return;
    }
    liff.init({ liffId: id }).then(async () => {
      if (!liff.isLoggedIn()) {
        liff.login({ redirectUri: window.location.href });
        return;
      }
      const idToken = liff.getIDToken();
      if (!idToken) {
        setMessage('ไม่พบ LINE ID Token กรุณาเปิดผ่าน LINE แล้วลองใหม่');
        setMode('error');
        return;
      }
      setToken(idToken);
      try {
        const login = await request('/auth/line/login', { lineIdToken: idToken });
        saveSession(login.data);
        const me = await api<Profile>('/me/profile');
        setProfile(me);
        if (me.profiles.includes(spec.type)) setMode('done');
        else if (me.institution && (spec.type === 'PROVIDER_FACILITY' || spec.type === 'CLIENT_FACILITY')) {
          const prefill: Record<string, string> = {};
          for (const [key, value] of Object.entries(me.institution)) if (value) prefill[`institution.${key}`] = value;
          setValues(prefill);
          setMode('addSide');
        } else setMode('other');
      } catch (error) {
        if (error instanceof ApiError && error.status === 404) setMode('new');
        else if (error instanceof ApiError && error.status === 401 && relogin()) return;
        else {
          setMessage(error instanceof Error ? error.message : 'เข้าสู่ระบบไม่สำเร็จ');
          setMode('error');
        }
      }
    }).catch(error => {
      setMessage(error instanceof Error ? error.message : 'เริ่มต้น LINE Mini App ไม่สำเร็จ');
      setMode('error');
    });
  }, [spec]);

  if (!spec) return <Shell><h1>ไม่พบแบบฟอร์ม</h1></Shell>;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!spec) return;
    const { body, profile: details } = toPayload(event.currentTarget);
    if (mode === 'preview') {
      setMessage(JSON.stringify({ ...body, profileType: spec.type, profile: details }, null, 2));
      setMode('success');
      return;
    }
    const wasAddSide = mode === 'addSide';
    setMode('submitting');
    setMessage('');
    try {
      if (wasAddSide) {
        await api('/me/facility-side', { method: 'POST', body: { side: spec.side, ...details } });
      } else {
        const response = await request('/auth/line/register', { lineIdToken: token, profileType: spec.type, ...body, profile: details });
        if (response.data?.accessToken) saveSession(response.data);
      }
      setMessage('ลงทะเบียนสำเร็จ');
      setMode('success');
      if (liff.isInClient()) setTimeout(() => liff.closeWindow(), 2500);
    } catch (error) {
      if (!wasAddSide && error instanceof ApiError && error.status === 401 && relogin()) return;
      setMessage(error instanceof Error ? error.message : 'ลงทะเบียนไม่สำเร็จ');
      setMode(wasAddSide ? 'addSide' : 'new');
    }
  }

  const header = <><p className="eyebrow">{spec.group}</p><h1>{spec.title}</h1></>;

  if (mode === 'loading') return <Shell>{header}<p>กำลังเชื่อมต่อ LINE…</p></Shell>;
  if (mode === 'submitting') return <Shell>{header}<p>กำลังบันทึกข้อมูล…</p></Shell>;
  if (mode === 'error') return <Shell>{header}<p className="error" role="alert">{message}</p></Shell>;
  if (mode === 'success') return <Shell><div className="mark">✓</div><h1>{message.startsWith('{') ? 'ตัวอย่างข้อมูลที่จะส่ง' : message}</h1>
    {message.startsWith('{') ? <pre className="payload-preview">{message}</pre> : <p>{spec.group} · {spec.title}<br />กลับไปที่แชท LINE OA ได้เลย เมนูจะเปลี่ยนตามประเภทที่สมัคร</p>}</Shell>;
  if (mode === 'done') return <Shell>{header}<div className="mark">✓</div><p>บัญชีนี้ลงทะเบียนเป็น <strong>{typeLabels[spec.type]}</strong> แล้ว</p></Shell>;
  if (mode === 'other') return <Shell>{header}<p>บัญชี LINE นี้ลงทะเบียนเป็น <strong>{profile?.profiles.map(t => typeLabels[t]).join(', ') || profile?.primaryRole || 'ประเภทอื่น'}</strong> แล้ว</p>
    <p className="privacy">หากต้องการเปลี่ยนประเภท กรุณาติดต่อเจ้าหน้าที่</p></Shell>;

  const addSide = mode === 'addSide';
  const sections = spec.sections.filter(section => !(addSide && section.fields.every(f => top.has(f.name))));
  return <Shell>
    {header}
    {mode === 'preview' && <p className="mock-note">โหมดตัวอย่าง · ไม่เชื่อมต่อ LINE และไม่บันทึกข้อมูล</p>}
    {addSide && <p className="intro">สถานบริบาลนี้ลงทะเบียนอีกฝั่งไว้แล้ว ข้อมูลสถานบริบาลถูกกรอกไว้ให้ กรอกเพิ่มเฉพาะส่วนที่เหลือ</p>}
    <form className="register-form" onSubmit={submit}>
      {sections.map(section => <fieldset key={section.title}>
        <legend>{section.title}</legend>
        {section.description && <p className="section-note">{section.description}</p>}
        {section.fields.filter(f => !f.showIf || values[f.showIf.field] === f.showIf.equals).map(f =>
          <FieldInput key={f.name} field={f} value={values[f.name] ?? ''} onChange={v => setValues(s => ({ ...s, [f.name]: v }))} />)}
      </fieldset>)}
      {message && <p className="error" role="alert">{message}</p>}
      <button type="submit">{addSide ? `เพิ่มบทบาท${spec.group}` : 'ลงทะเบียน'}</button>
      <p className="privacy">ระบบใช้ชื่อ รูปโปรไฟล์ และอีเมล (ถ้ามี) จากบัญชี LINE ของคุณร่วมด้วย</p>
    </form>
  </Shell>;
}

function Shell({ children }: { children: React.ReactNode }) {
  return <main><section className="card"><div className="brand">LINE OA <span>MEMBERSHIP</span></div>{children}</section></main>;
}

function FieldInput({ field: f, value, onChange }: { field: Field; value: string; onChange: (v: string) => void }) {
  const label = <>{f.label}{f.required ? <span className="req"> *</span> : <small> (ไม่บังคับ)</small>}</>;
  const common = { name: f.name, required: f.required, value, onChange: (e: { target: { value: string } }) => onChange(e.target.value) };
  if (f.type === 'radio') return <div className="radio-field" role="radiogroup" aria-label={f.label}><span className="field-label">{label}</span>
    <div className="radio-options">{f.options?.map(o => <label key={o} className="radio-option">
      <input type="radio" name={f.name} value={o} required={f.required} checked={value === o} onChange={() => onChange(o)} />{o}</label>)}</div></div>;
  if (f.type === 'select') return <label>{label}<select {...common}><option value="">— เลือก —</option>{f.options?.map(o => <option key={o} value={o}>{o}</option>)}</select></label>;
  if (f.type === 'textarea') return <label>{label}<textarea {...common} rows={3} maxLength={f.maxLength} placeholder={f.placeholder} /></label>;
  return <label>{label}<input {...common} type={f.type ?? 'text'} min={f.min} max={f.max} step={f.step} maxLength={f.maxLength} placeholder={f.placeholder}
    inputMode={f.type === 'number' ? 'decimal' : f.type === 'tel' ? 'tel' : undefined} /></label>;
}
