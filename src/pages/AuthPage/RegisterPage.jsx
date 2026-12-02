import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Eye, EyeOff } from 'lucide-react';

import { Link, useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { useLanguage } from '../../contexts/LanguageContext';
import { useAppTranslation } from '../../hooks/useAppTranslation';
import FormHookInput from '../../components/ui/FormHookInput';
import Button from '../../components/ui/Button';
import logo from '@/assets/warsha-logo-sm.png';
import { useNotify } from '../../hooks/useNotify';
import { useServerFieldErrors } from '../../hooks/useServerFieldErrors';

// The form's fields that the backend can report errors for.
const REGISTER_FIELDS = ['name', 'email', 'phone', 'addressEn', 'addressAr', 'password'];

// Warm focus glow, plus mobile-friendly sizing: taller touch targets and 16px text on
// phones (avoids the iOS zoom-on-focus), back to the compact size from `sm` up.
const INPUT_FOCUS =
  'h-11 text-base sm:h-10 sm:text-sm focus:shadow-[0_0_0_3px_rgba(224,139,47,0.18)]';

const EYE_BTN =
  'absolute end-2 top-[34px] rounded-md p-1.5 text-primary-500 sm:top-8 transition-colors hover:bg-primary-100 hover:text-primary';

export default function RegisterPage() {
  const { register } = useAuth();
  const { dir } = useLanguage();
  const { t } = useAppTranslation('common');
  const { t: tNav } = useAppTranslation('nav');
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);
  const notify = useNotify();
  const showFieldErrors = useServerFieldErrors();
  // Stays on screen (with a link to login) until the admin verifies the account.
  const [pendingVerification, setPendingVerification] = useState(false);
  const { lang = 'en' } = useParams();

  const {
    register: registerField,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    mode: 'onChange',
    defaultValues: {
      name: '',
      email: '',
      phone: '',
      addressEn: '',
      addressAr: '',
      password: '',
      confirmPassword: '',
    },
  });

  const onSubmit = async (formData) => {
    setPendingVerification(false);

    try {
      const result = await register({
        name: formData.name,
        email: formData.email,
        phone: formData.phone,
        // The endpoint takes the address in both languages (an "address" field is ignored).
        addressEn: formData.addressEn.trim(),
        addressAr: formData.addressAr.trim(),
        password: formData.password,
      });

      // The .NET backend does NOT return a JWT on workshop registration — the
      // account must first be verified by an admin (POST /api/v1/Admin/verify-workshop/{id}).
      // So we do NOT auto-login. Show a clear banner and send the user to /login.
      if (result?.pendingVerification) {
        setPendingVerification(true);
        // Keep the user on the register page so they see the banner; offer a link to /login.
        return;
      }

      // If the backend DID return a token (some configurations do), go to the dashboard.
      notify.success('registered');
      navigate(`/${lang}/`, { replace: true });
    } catch (err) {
      // A field the backend refused is marked on the form; anything else is a toast.
      if (!showFieldErrors(err, setError, { fields: REGISTER_FIELDS })) {
        notify.error(err, 'auth.register');
      }
    }
  };

  const brandName = tNav('brand.name', { defaultValue: 'Warsha' });

  return (
    <div dir={dir} className="bg-surface-page flex min-h-dvh">
      {/* ===== Brand panel (desktop only) — same dark tone as the sidebar ===== */}
      <aside className="relative hidden w-[44%] max-w-xl flex-col justify-between self-start overflow-hidden bg-[#1C1712] p-10 text-white lg:sticky lg:top-0 lg:flex lg:h-screen">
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
                {t('register.title', { defaultValue: 'Create your account' })}
              </h1>
              <p className="text-primary-500 mt-1 text-sm">
                {t('register.subtitle', { defaultValue: 'Get started with your dashboard' })}
              </p>
            </div>

            {pendingVerification && (
              <div
                role="status"
                className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
              >
                {t('register.pendingVerification', {
                  defaultValue: 'Account created. An admin must verify it before you can sign in.',
                })}{' '}
                <Link to={`/${lang}/login`} className="font-semibold underline">
                  {t('register.goToLogin', { defaultValue: 'Go to login' })}
                </Link>
              </div>
            )}

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <FormHookInput
                id="register-name"
                type="text"
                label={t('register.name', { defaultValue: 'Full name' })}
                placeholder={t('placeholders.workshopName', {
                  defaultValue: 'e.g. Al Amal Auto Service',
                })}
                autoComplete="name"
                error={errors.name?.message}
                className={INPUT_FOCUS}
                register={registerField}
                name="name"
                rules={{ required: 'Name is required' }}
              />

              <FormHookInput
                id="register-email"
                type="email"
                label={t('register.email', { defaultValue: 'Email address' })}
                placeholder={t('placeholders.email', { defaultValue: 'you@example.com' })}
                autoComplete="email"
                error={errors.email?.message}
                className={INPUT_FOCUS}
                register={registerField}
                name="email"
                rules={{ required: 'Email is required' }}
              />

              <FormHookInput
                id="register-phone"
                type="tel"
                label={t('register.phone', { defaultValue: 'Phone' })}
                placeholder={t('placeholders.phone', { defaultValue: '01012345678' })}
                autoComplete="tel"
                error={errors.phone?.message}
                className={INPUT_FOCUS}
                register={registerField}
                name="phone"
                rules={{
                  required: 'Phone is required',
                  pattern: {
                    // Egyptian mobile: 01 followed by 9 digits (e.g. 01012345678)
                    value: /^01[0-9]{9}$/,
                    message: 'Enter a valid Egyptian mobile (e.g. 01012345678)',
                  },
                }}
              />

              <FormHookInput
                id="register-address-en"
                type="text"
                label={t('register.addressEn', { defaultValue: 'Address (English)' })}
                placeholder={t('placeholders.addressEn', {
                  defaultValue: 'e.g. 25 Tahrir St, Dokki, Giza',
                })}
                autoComplete="street-address"
                error={errors.addressEn?.message}
                className={INPUT_FOCUS}
                register={registerField}
                name="addressEn"
                rules={{
                  required: t('register.addressEnRequired', {
                    defaultValue: 'Address is required',
                  }),
                }}
              />

              <FormHookInput
                id="register-address-ar"
                type="text"
                dir="rtl"
                lang="ar"
                label={t('register.addressAr', { defaultValue: 'Address (Arabic)' })}
                placeholder={t('placeholders.addressAr', {
                  defaultValue: 'مثال: ٢٥ شارع التحرير، الدقي، الجيزة',
                })}
                error={errors.addressAr?.message}
                className={INPUT_FOCUS}
                register={registerField}
                name="addressAr"
                rules={{
                  required: t('register.addressArRequired', {
                    defaultValue: 'Arabic address is required',
                  }),
                }}
              />

              <div className="relative">
                <FormHookInput
                  id="register-password"
                  type={showPassword ? 'text' : 'password'}
                  label={t('register.password', { defaultValue: 'Password ' })}
                  placeholder="••••••••"
                  autoComplete="new-password"
                  error={errors.password?.message}
                  className={`pe-12 ${INPUT_FOCUS}`}
                  register={registerField}
                  name="password"
                  rules={{
                    required: 'Password is required',
                    pattern: {
                      value: /^(?=.*[a-z])(?=.*[A-Z])(?=.*[0-9])(?=.*[@&-]).{8,}$/,
                      message: '',
                    },
                  }}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((current) => !current)}
                  className={EYE_BTN}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  title={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
                <p className="text-primary-500 mt-1 text-xs">
                  Use at least 8 characters, including one lowercase letter, one uppercase letter,
                  one number, and one special character (@, -, or &).
                </p>
              </div>

              <div className="relative">
                <FormHookInput
                  id="register-confirm-password"
                  type={showPassword ? 'text' : 'password'}
                  label={t('register.confirmPassword', { defaultValue: 'Confirm password' })}
                  placeholder="••••••••"
                  autoComplete="new-password"
                  error={errors.confirmPassword?.message}
                  className={`pe-12 ${INPUT_FOCUS}`}
                  register={registerField}
                  name="confirmPassword"
                  rules={{
                    required: 'Please confirm your password',
                    validate: (value, formValues) =>
                      value === formValues.password || 'Passwords do not match',
                    deps: ['password'],
                  }}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((current) => !current)}
                  className={EYE_BTN}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  title={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>

              <Button type="submit" size="lg" disabled={isSubmitting} className="w-full">
                {isSubmitting
                  ? t('register.loading', { defaultValue: 'Creating account…' })
                  : t('register.submit', { defaultValue: 'Create account' })}
              </Button>
            </form>

            <p className="border-surface-border text-primary-500 mt-6 border-t pt-5 text-center text-sm">
              {t('register.hasAccount', { defaultValue: 'Already have an account?' })}{' '}
              <Link
                to={`/${lang}/login`}
                className="text-accent-dark font-semibold hover:underline"
              >
                {t('register.loginLink', { defaultValue: 'Sign in' })}
              </Link>
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
