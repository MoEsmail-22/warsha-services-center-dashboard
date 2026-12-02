import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Eye, EyeOff, ShieldAlert } from 'lucide-react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { useLanguage } from '../../contexts/LanguageContext';
import { useAppTranslation } from '../../hooks/useAppTranslation';
import { useParams } from 'react-router-dom';
import FormHookInput from '../../components/ui/FormHookInput';
import Button from '../../components/ui/Button';
import logo from '@/assets/warsha-logo-sm.png';
import { forgotPassword } from '../../API/Auth/ForgotPassword';
import { useNotify } from '../../hooks/useNotify';
import { useErrorMessage } from '../../hooks/useErrorMessage';
import { findKnownBackendError } from '../../utils/knownBackendErrors';
import { useServerFieldErrors } from '../../hooks/useServerFieldErrors';

// Warm focus glow, plus mobile-friendly sizing: taller touch targets and 16px text on
// phones (avoids the iOS zoom-on-focus), back to the compact size from `sm` up.
const INPUT_FOCUS =
  'h-11 text-base sm:h-10 sm:text-sm focus:shadow-[0_0_0_3px_rgba(224,139,47,0.18)]';

export default function LoginPage() {
  const { login, loginAsDemo } = useAuth();
  const { dir } = useLanguage();
  const { t } = useAppTranslation('common');
  const { t: tNav } = useAppTranslation('nav');
  const navigate = useNavigate();
  const location = useLocation();

  const [showPassword, setShowPassword] = useState(false);
  const notify = useNotify();
  const showFieldErrors = useServerFieldErrors();
  const { getErrorMessage } = useErrorMessage();
  const [forgotLoading, setForgotLoading] = useState(false);
  // A message about the account itself (e.g. not verified yet), shown above the form.
  const [accountNotice, setAccountNotice] = useState('');
  const { lang = 'en' } = useParams();

  const {
    register: registerField,
    handleSubmit,
    getValues,
    setError: setFieldError,
    clearErrors,
    formState: { errors, isSubmitting },
  } = useForm({
    mode: 'onChange',
    defaultValues: {
      email: '',
      password: '',
    },
  });

  const from = location.state?.from?.pathname || `/${lang}/`;

  const handleDemoLogin = () => {
    loginAsDemo();
    navigate(from, { replace: true });
  };

  const handleForgotPassword = async () => {
    const currentEmail = getValues('email').trim();

    if (!currentEmail) {
      setFieldError('email', { type: 'manual', message: t('login.emailRequired') });
      return;
    }

    setForgotLoading(true);
    try {
      await forgotPassword(currentEmail);
      notify.success('codeSent');
      navigate(`/${lang}/reset-password`, {
        state: { email: currentEmail },
      });
    } catch (err) {
      // Shown under the email field, since the problem is usually the email itself.
      setFieldError('email', { type: 'server', message: getErrorMessage(err, 'auth.forgot') });
    } finally {
      setForgotLoading(false);
    }
  };

  const onSubmit = async (formData) => {
    clearErrors(['email', 'password']);
    setAccountNotice('');
    try {
      await login(formData);
      navigate(from, { replace: true });
    } catch (err) {
      if (showFieldErrors(err, setFieldError, { fields: ['email', 'password'] })) return;
      const message = getErrorMessage(err, 'auth.login');
      const knownError = findKnownBackendError(err.details)?.key;

      // Wrong credentials belong next to the fields; anything else is a toast.
      if (knownError === 'auth.invalidCredentials') {
        setFieldError('email', { type: 'server', message });
        setFieldError('password', { type: 'server', message });
      } else if (knownError === 'auth.notVerified') {
        // Not a typing mistake: shown as a notice that stays until the next attempt.
        setAccountNotice(message);
      } else if (knownError === 'auth.userNotFound') {
        setFieldError('email', { type: 'server', message });
      } else {
        notify.error(err, 'auth.login');
      }
    }
  };

  const brandName = tNav('brand.name', { defaultValue: 'Warsha' });

  return (
    <div dir={dir} className="bg-surface-page flex min-h-dvh">
      {/* ===== Brand panel (desktop only) — same dark tone as the sidebar ===== */}
      <aside className="relative hidden w-[44%] max-w-xl flex-col justify-between overflow-hidden bg-[#1C1712] p-10 text-white lg:flex">
        <div
          aria-hidden="true"
          className="bg-accent/15 pointer-events-none absolute -end-24 -top-24 h-72 w-72 rounded-full blur-3xl"
        />
        <div
          aria-hidden="true"
          className="bg-accent/10 pointer-events-none absolute -start-24 bottom-0 h-64 w-64 rounded-full blur-3xl"
        />

        <div className="relative flex items-center gap-2">
          <img src={logo} alt="" width={56} height={43} />
          <p className="text-xl font-semibold text-white">{brandName}</p>
        </div>

        <div className="relative">
          <span className="bg-accent mb-5 block h-1 w-12 rounded-full" aria-hidden="true" />
          <h2 className="text-3xl leading-tight font-semibold text-[#FBEEE0]">
            {t('login.brandHeadline', { defaultValue: 'Run your workshop with confidence' })}
          </h2>
          <p className="mt-3 max-w-sm text-sm leading-relaxed text-[#A89A8A]">
            {t('login.brandTagline', {
              defaultValue: 'Bookings, quotes, jobs and reviews, all in one place.',
            })}
          </p>
        </div>

        <p className="relative text-xs text-[#7D7166]">
          © {new Date().getFullYear()} {brandName}
        </p>
      </aside>

      {/* ===== Form side ===== */}
      <main className="flex min-w-0 flex-1 items-center justify-center px-4 py-6 sm:py-10">
        <div className="w-full max-w-md">
          <div className="card p-5 sm:p-8">
            <div className="mb-6 text-center sm:mb-8">
              <img
                src={logo}
                alt={brandName}
                width={84}
                height={65}
                className="mx-auto mb-3 h-auto w-[72px] sm:mb-4 sm:w-[84px]"
              />
              <h1 className="text-primary text-xl font-bold sm:text-2xl">
                {t('login.title', { defaultValue: 'Welcome back' })}
              </h1>
              <p className="text-primary-500 mt-1 text-sm">
                {t('login.subtitle', { defaultValue: 'Sign in to your dashboard' })}
              </p>
            </div>

            {accountNotice && (
              <div
                role="alert"
                className="mb-4 flex items-start gap-2.5 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900"
              >
                <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <p>{accountNotice}</p>
              </div>
            )}

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <FormHookInput
                id="login-email"
                type="email"
                label={t('login.email', { defaultValue: 'Email address' })}
                autoComplete="email"
                placeholder="you@example.com"
                error={errors.email?.message}
                className={INPUT_FOCUS}
                register={registerField}
                name="email"
                rules={{ required: t('login.emailRequired') }}
              />

              <div className="relative">
                <FormHookInput
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  label={t('login.password', { defaultValue: 'Password' })}
                  autoComplete="current-password"
                  placeholder="••••••••"
                  error={errors.password?.message}
                  className={`pe-12 ${INPUT_FOCUS}`}
                  register={registerField}
                  name="password"
                  rules={{ required: t('login.passwordRequired') }}
                />
                <div className="absolute end-2 top-[34px] sm:top-8">
                  <button
                    type="button"
                    onClick={() => setShowPassword((current) => !current)}
                    className="text-primary-500 hover:bg-primary-100 hover:text-primary rounded-md p-1.5 transition-colors"
                    aria-label={showPassword ? t('login.hidePassword') : t('login.showPassword')}
                    title={showPassword ? t('login.hidePassword') : t('login.showPassword')}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={handleForgotPassword}
                  disabled={forgotLoading}
                  className="text-accent-dark py-1 text-sm font-medium hover:underline disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {forgotLoading ? t('login.sendingCode') : t('login.forgotPassword')}
                </button>
              </div>

              <Button type="submit" size="lg" disabled={isSubmitting} className="w-full">
                {isSubmitting
                  ? t('login.loading', { defaultValue: 'Signing in…' })
                  : t('login.submit', { defaultValue: 'Sign in' })}
              </Button>
            </form>

            <p className="border-surface-border text-primary-500 mt-6 border-t pt-5 text-center text-sm">
              {t('login.noAccount', { defaultValue: "Don't have an account?" })}{' '}
              <Link
                to={`/${lang}/register`}
                className="text-accent-dark font-semibold hover:underline"
              >
                {t('login.registerLink', { defaultValue: 'Create one' })}
              </Link>
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
