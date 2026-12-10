'use client';

// Opened from the "switch side" rich menu button of a care facility that holds both
// PROVIDER and CUSTOMER roles: /switch?to=PROVIDER or /switch?to=CUSTOMER
import { useEffect, useState } from 'react';
import liff from '@line/liff';
import { ApiError, request } from '../../lib/api';
import { relogin } from '../register/RegisterForm';
import { api } from '../../lib/authed-api';
import { saveSession } from '../../lib/session';

const labels = { PROVIDER: 'ผู้ให้บริการ', CUSTOMER: 'ผู้รับบริการ' } as const;
const formFor = { PROVIDER: '/register/provider/facility', CUSTOMER: '/register/customer/facility' } as const;

export default function SwitchRole() {
  const [text, setText] = useState('กำลังเชื่อมต่อ LINE…');
  const [done, setDone] = useState(false);

  useEffect(() => {
    const to = new URLSearchParams(window.location.search).get('to');
    if (to !== 'PROVIDER' && to !== 'CUSTOMER') { setText('ลิงก์ไม่ถูกต้อง'); return; }
    const id = process.env.NEXT_PUBLIC_LIFF_ID;
    if (!id) { setText('ยังไม่ได้ตั้งค่า LIFF ID'); return; }
    liff.init({ liffId: id }).then(async () => {
      if (!liff.isLoggedIn()) { liff.login({ redirectUri: window.location.href }); return; }
      const idToken = liff.getIDToken();
      if (!idToken) { setText('ไม่พบ LINE ID Token'); return; }
      const login = await request('/auth/line/login', { lineIdToken: idToken });
      saveSession(login.data);
      if (!login.data.user.roles.includes(to)) {
        // The other side has not been filled in yet: open its form (facility data is prefilled there).
        window.location.replace(formFor[to]);
        return;
      }
      await api('/me/switch-role', { method: 'POST', body: { role: to } });
      setText(`เปลี่ยนเป็นโหมด${labels[to]}แล้ว`);
      setDone(true);
      if (liff.isInClient()) setTimeout(() => liff.closeWindow(), 1500);
    }).catch(error => {
      if (error instanceof ApiError && error.status === 401 && relogin()) return;
      setText(error instanceof Error ? error.message : 'เปลี่ยนโหมดไม่สำเร็จ');
    });
  }, []);

  return <main><section className="card"><div className="brand">LINE OA <span>MEMBERSHIP</span></div>
    {done && <div className="mark">✓</div>}<h1>{text}</h1></section></main>;
}
