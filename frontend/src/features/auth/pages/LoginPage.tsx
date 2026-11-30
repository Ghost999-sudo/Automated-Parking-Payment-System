import parkingFacilityImage from '@/assets/parking-facility.jpg';
import { Button } from '@/components/common/Button';
import { Input } from '@/components/common/Input';
import { ApiRequestError } from '@/lib/api/client';
import { CarFront, CircleAlert, Eye, EyeOff } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Navigate, useLocation, useNavigate, type Location } from 'react-router-dom';
import { toast } from 'sonner';
import { z } from 'zod';
import { useAuth } from '../authContext';
import { AuthLoadingScreen } from '../components/AuthLoadingScreen';
import { getLandingPath } from '../permissions';
import './LoginPage.css';

const loginSchema = z.object({
  email: z.string().trim().min(1, 'Email address is required').email('Enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

type LoginFormValues = z.infer<typeof loginSchema>;

interface LoginLocationState {
  from?: Location;
}

function resolveLoginError(error: unknown): string {
  if (!(error instanceof ApiRequestError)) {
    return 'Unable to sign in right now. Please try again.';
  }

  switch (error.errorCode) {
    case 'INVALID_CREDENTIALS':
      return 'Invalid email or password.';
    case 'USER_INACTIVE':
      return 'This account is inactive. Contact an administrator.';
    case 'LOGIN_RATE_LIMITED':
      return 'Too many login attempts. Please wait before trying again.';
    case 'VALIDATION_FAILED':
      return 'Check the email address and try again.';
    default:
      return error.message || 'Unable to sign in right now. Please try again.';
  }
}

export function LoginPage() {
  const { status, user, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [formError, setFormError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);

  const {
    register,
    handleSubmit,
    setError,
    clearErrors,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    defaultValues: { email: '', password: '' },
  });

  if (status === 'loading') {
    return <AuthLoadingScreen label="Loading sign in" />;
  }

  if (status === 'authenticated' && user) {
    return <Navigate to={getLandingPath(user.role)} replace />;
  }

  const emailField = register('email');
  const passwordField = register('password');

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);

    const parsed = loginSchema.safeParse(values);
    if (!parsed.success) {
      const reportedFields = new Set<string>();

      for (const issue of parsed.error.issues) {
        const field = issue.path[0];
        if ((field === 'email' || field === 'password') && !reportedFields.has(field)) {
          reportedFields.add(field);
          setError(field, { type: 'manual', message: issue.message });
        }
      }
      return;
    }

    try {
      const authenticatedUser = await login(parsed.data);
      const from = (location.state as LoginLocationState | null)?.from?.pathname;
      const destination = from && from !== '/login' ? from : getLandingPath(authenticatedUser.role);

      toast.success(`Welcome back, ${authenticatedUser.fullName}`);
      navigate(destination, { replace: true });
    } catch (error) {
      if (error instanceof ApiRequestError && error.errors) {
        for (const [field, message] of Object.entries(error.errors)) {
          if (field === 'email' || field === 'password') {
            setError(field, { type: 'server', message });
          }
        }
      }

      setFormError(resolveLoginError(error));
    }
  });

  return (
    <div className="login-page">
      <section className="login-visual" aria-label="Parking facility">
        <img
          className="login-visual__image"
          src={parkingFacilityImage}
          alt="Modern multi-level concrete parking structure under a clear sky"
        />
        <div className="login-visual__overlay" aria-hidden="true" />

        <div className="login-visual__content">
          <div className="login-brand">
            <span className="login-brand__mark">
              <CarFront aria-hidden="true" className="h-5 w-5" />
            </span>
            <div>
              <p className="login-brand__name">Automated Parking System</p>
              <p className="login-brand__descriptor">Parking Management Platform</p>
            </div>
          </div>

          <div className="login-visual__copy">
            <h1 className="login-visual__title">Parking operations, made simpler.</h1>
            <p className="login-visual__description">
              Manage vehicle entry, parking sessions, QR tickets and payments from one central
              workspace.
            </p>
            <p className="login-visual__note">
              One workspace for everyday parking facility operations.
            </p>
          </div>

          <p className="login-visual__footer">
            © {new Date().getFullYear()} Automated Parking System
          </p>
        </div>
      </section>

      <main className="login-panel">
        <div className="login-form-card">
          <header>
            <p className="login-header__eyebrow">Sign in</p>
            <h2 className="login-header__title">Welcome back</h2>
            <p className="login-header__description">
              Sign in to access your parking management workspace.
            </p>
          </header>

          {formError && (
            <div role="alert" className="login-alert">
              <CircleAlert aria-hidden="true" className="h-4 w-4" />
              <span>{formError}</span>
            </div>
          )}

          <form onSubmit={onSubmit} className="login-form" noValidate>
            <Input
              label="Email address"
              type="email"
              autoComplete="username"
              placeholder="you@example.com"
              className="login-input"
              error={errors.email?.message}
              {...emailField}
              onChange={(event) => {
                emailField.onChange(event);
                clearErrors('email');
                setFormError(null);
              }}
            />

            <Input
              id="login-password"
              label="Password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              placeholder="Enter your password"
              className="login-input"
              error={errors.password?.message}
              {...passwordField}
              onChange={(event) => {
                passwordField.onChange(event);
                clearErrors('password');
                setFormError(null);
              }}
              trailingIcon={
                <button
                  type="button"
                  className="login-password-toggle"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  aria-pressed={showPassword}
                  aria-controls="login-password"
                  onClick={() => setShowPassword((visible) => !visible)}
                >
                  {showPassword ? (
                    <EyeOff aria-hidden="true" className="h-4 w-4" />
                  ) : (
                    <Eye aria-hidden="true" className="h-4 w-4" />
                  )}
                </button>
              }
            />

            <Button type="submit" fullWidth loading={isSubmitting} className="login-submit">
              {isSubmitting ? 'Signing in…' : 'Sign in'}
            </Button>
          </form>

          <p className="login-footer">Need access? Contact your system administrator.</p>
        </div>
      </main>
    </div>
  );
}
