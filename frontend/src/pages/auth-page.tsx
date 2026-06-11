import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { Navigate, useNavigate } from 'react-router-dom';
import { login, register } from '../lib/api';
import { useAppStore } from '../store/app-store';

const inputClass =
  'h-[42px] rounded-[14px] border border-[var(--kenar)] bg-[var(--kart)] px-4 text-sm text-[var(--baslik)] outline-none placeholder:text-[var(--altmetin)]';

export function AuthPage() {
  const navigate = useNavigate();
  const token = useAppStore((state) => state.token);
  const setToken = useAppStore((state) => state.setToken);
  const [isRegister, setIsRegister] = useState(false);
  const [form, setForm] = useState({
    fullName: '',
    phone: '',
    email: 'demo@arkasholdingbv.com',
    password: '123456',
  });
  const [message, setMessage] = useState<string | null>(null);

  const loginMutation = useMutation({
    mutationFn: login,
    onSuccess: (data) => {
      setToken(data.token);
      navigate('/profile', { replace: true });
    },
    onError: (error) => {
      const e = error as { response?: { status?: number }; code?: string };
      if (!e.response) {
        // Sunucudan yanit yok = aglara erisilemiyor / timeout (sifre sorunu degil).
        setMessage('Sunucuya ulasilamadi. Internet baglantisini kontrol et.');
      } else if (e.response.status === 401 || e.response.status === 403) {
        setMessage('Giris basarisiz. E-posta veya sifre hatali.');
      } else {
        setMessage(`Giris basarisiz (sunucu hatasi ${e.response.status ?? '?'}).`);
      }
    },
  });

  const registerMutation = useMutation({
    mutationFn: register,
    onSuccess: async () => {
      setMessage('Kayit olusturuldu. Hesabina giris yapiliyor...');
      await loginMutation.mutateAsync({
        email: form.email,
        password: form.password,
      });
    },
    onError: () => {
      setMessage('Kayit tamamlanamadi. E-posta zaten kullaniliyor olabilir.');
    },
  });

  if (token) {
    return <Navigate to="/profile" replace />;
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-[480px] flex-col px-4 py-5">
      <div className="mb-8 flex items-center justify-between text-xs text-[var(--baslik)]">
        <span>9:41</span>
        <span>100%</span>
      </div>

      <section className="space-y-5 px-2 pt-8 text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[var(--kart)] text-xl font-semibold text-[var(--baslik)]">
          S
        </div>
        <div className="space-y-2">
          <h1 className="text-[28px] font-semibold text-[var(--baslik)]">Hos geldin</h1>
          <p className="text-sm text-[var(--altmetin)]">Devam etmek icin giris yap</p>
        </div>
      </section>

      <section className="mt-8 space-y-4">
        <div className="flex rounded-[14px] border border-[var(--kenar)] p-1">
          <button
            type="button"
            className={`h-10 flex-1 rounded-[12px] text-sm font-medium ${
              !isRegister ? 'bg-[var(--kiremit)] text-white' : 'text-[var(--altmetin)]'
            }`}
            onClick={() => {
              setMessage(null);
              setIsRegister(false);
            }}
          >
            Giris
          </button>
          <button
            type="button"
            className={`h-10 flex-1 rounded-[12px] text-sm font-medium ${
              isRegister ? 'bg-[var(--kiremit)] text-white' : 'text-[var(--altmetin)]'
            }`}
            onClick={() => {
              setMessage(null);
              setIsRegister(true);
            }}
          >
            Kayit
          </button>
        </div>

        <div className="space-y-3">
          {isRegister ? (
            <>
              <input
                className={inputClass}
                placeholder="Ad Soyad"
                value={form.fullName}
                onChange={(event) => setForm((current) => ({ ...current, fullName: event.target.value }))}
              />
              <input
                className={inputClass}
                placeholder="Telefon"
                value={form.phone}
                onChange={(event) => setForm((current) => ({ ...current, phone: event.target.value }))}
              />
            </>
          ) : null}

          <input
            className={inputClass}
            placeholder="Email"
            type="email"
            inputMode="email"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            value={form.email}
            onChange={(event) => setForm((current) => ({ ...current, email: event.target.value }))}
          />
          <input
            className={inputClass}
            placeholder="Sifre"
            type="password"
            value={form.password}
            onChange={(event) => setForm((current) => ({ ...current, password: event.target.value }))}
          />
        </div>

        {message ? <p className="text-sm text-[var(--altmetin)]">{message}</p> : null}

        <button
          type="button"
          className="h-[42px] w-full rounded-[14px] bg-[var(--kiremit)] text-sm font-semibold text-white"
          onClick={() =>
            isRegister
              ? registerMutation.mutate({ ...form, email: form.email.trim().toLowerCase() })
              : loginMutation.mutate({
                  email: form.email.trim().toLowerCase(),
                  password: form.password,
                })
          }
          disabled={loginMutation.isPending || registerMutation.isPending}
        >
          {loginMutation.isPending || registerMutation.isPending
            ? 'Hazirlaniyor...'
            : isRegister
              ? 'Kayit ol'
              : 'Giris yap'}
        </button>

        <div className="py-1 text-center text-sm text-[var(--altmetin)]">veya</div>

        <button
          type="button"
          className="h-[42px] w-full rounded-[14px] border border-[var(--kenar)] bg-transparent text-sm font-medium text-[var(--baslik)]"
          onClick={() => setMessage('Google ile giris butonu hazir. Baglanti sonra eklenebilir.')}
        >
          Google ile devam et
        </button>

        <p className="text-center text-sm text-[var(--altmetin)]">
          <button
            type="button"
            className="text-sm text-[var(--altmetin)]"
            onClick={() => {
              setMessage(null);
              setIsRegister((current) => !current);
            }}
          >
            {isRegister ? 'Zaten hesabin var mi? Giris yap' : 'Hesabin yok mu? Kayit ol'}
          </button>
        </p>
      </section>
    </main>
  );
}
