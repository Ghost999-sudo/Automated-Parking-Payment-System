import { Badge } from '@/components/common/Badge';
import { Button } from '@/components/common/Button';
import { Card } from '@/components/common/Card';
import { Input } from '@/components/common/Input';
import { ApiRequestError } from '@/lib/api/client';
import { Car, LockKeyhole, ShieldCheck } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Navigate, useLocation, useNavigate, type Location } from 'react-router-dom';
import { toast } from 'sonner';
import { z } from 'zod';
import { useAuth } from '../authContext';
import { AuthLoadingScreen } from '../components/AuthLoadingScreen';
import { getLandingPath } from '../permissions';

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

  const {
    register,
    handleSubmit,
    setError,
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
    <div className="grid min-h-screen lg:grid-cols-[1.05fr_0.95fr]">
      <section className="hidden flex-col justify-between bg-ink-950 px-10 py-12 text-white lg:flex">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-control bg-brand-600 text-white">
            <Car aria-hidden="true" className="h-5 w-5" />
          </span>
          <div>
            <p className="text-sm font-semibold">Parking Ops</p>
            <p className="text-xs text-slate-400">Management console</p>
          </div>
        </div>

        <div className="max-w-lg">
          <Badge tone="info" className="border border-white/10 bg-white/10 text-white">
            Secure access
          </Badge>
          <h1 className="mt-5 text-4xl font-semibold leading-tight tracking-tight">
            Parking operations, under control.
          </h1>
          <p className="mt-4 text-sm leading-6 text-slate-300">
            Sign in to manage vehicles, parking sessions, tickets and payments from one role-aware
            console.
          </p>

          <ul className="mt-8 space-y-4 text-sm text-slate-200">
            <li className="flex items-start gap-3">
              <ShieldCheck aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-brand-500" />
              <span>Access is enforced by the server for every role.</span>
            </li>
            <li className="flex items-start gap-3">
              <LockKeyhole aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-brand-500" />
              <span>Your password is never stored in the browser.</span>
            </li>
            <li className="flex items-start gap-3">
              <Car aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-brand-500" />
              <span>One clear view of daily parking activity.</span>
            </li>
          </ul>
        </div>

        <p className="text-xs text-slate-500">
          © {new Date().getFullYear()} Automated Parking System
        </p>
      </section>

      <main className="flex items-center justify-center bg-surface-muted px-4 py-10 sm:px-8">
        <div className="w-full max-w-md">
          <div className="mb-8 flex items-center gap-3 lg:hidden">
            <span className="flex h-10 w-10 items-center justify-center rounded-control bg-brand-600 text-white">
              <Car aria-hidden="true" className="h-5 w-5" />
            </span>
            <div>
              <p className="text-sm font-semibold text-ink-900">Parking Ops</p>
              <p className="text-xs text-slate-500">Management console</p>
            </div>
          </div>

          <Card>
            <div className="mb-6">
              <p className="text-eyebrow uppercase text-brand-700">Sign in</p>
              <h2 className="mt-2 text-2xl font-semibold tracking-tight text-ink-950">
                Welcome back
              </h2>
              <p className="mt-2 text-sm text-slate-500">Use your parking system credentials.</p>
            </div>

            {formError && (
              <div
                role="alert"
                className="mb-4 rounded-control border border-danger-600/30 bg-danger-50 px-4 py-3 text-sm text-danger-700"
              >
                {formError}
              </div>
            )}

            <form onSubmit={onSubmit} className="space-y-4" noValidate>
              <Input
                label="Email address"
                type="email"
                autoComplete="username"
                placeholder="you@example.com"
                error={errors.email?.message}
                {...register('email')}
              />
              <Input
                label="Password"
                type="password"
                autoComplete="current-password"
                placeholder="Enter your password"
                error={errors.password?.message}
                {...register('password')}
              />
              <Button type="submit" fullWidth loading={isSubmitting}>
                Sign in
              </Button>
            </form>

            <p className="mt-6 border-t border-border pt-4 text-xs leading-5 text-slate-500">
              Access is assigned by your administrator. Contact support if you cannot sign in.
            </p>
          </Card>
        </div>
      </main>
    </div>
  );
}
