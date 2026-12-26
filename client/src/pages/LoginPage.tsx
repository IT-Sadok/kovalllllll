import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import toast from 'react-hot-toast';
import { signIn } from '../api/auth';
import { getErrorMessage } from '../api/errors';
import { useAuthStore } from '../store/authStore';
import AccountBenefits from '../components/auth/AccountBenefits';
import AuthCard from '../components/auth/AuthCard';
import PasswordToggle from '../components/auth/PasswordToggle';
import Input from '../components/ui/Input';
import Button from '../components/ui/Button';

const schema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});
type FormData = z.infer<typeof schema>;

const LoginPage: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const hydrate = useAuthStore((state) => state.hydrate);
  const [showPass, setShowPass] = useState(false);
  const requested = (location.state as { from?: { pathname: string; search?: string } })?.from;
  const from = requested ? `${requested.pathname}${requested.search ?? ''}` : '/';

  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<FormData>({
    resolver: zodResolver(schema),
  });

  const onSubmit = async (data: FormData) => {
    try {
      await signIn(data.email, data.password);

      // The cookie is set by now; the identity itself comes from the server.
      await hydrate();
      toast.success('Welcome back!');
      navigate(from, { replace: true });
    } catch (error: unknown) {
      toast.error(getErrorMessage(error, 'Invalid credentials'));
    }
  };

  return (
    <AuthCard title="Welcome back" subtitle="Sign in to your DroneBuilder account" aside={<AccountBenefits />}>
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <Input
          label="Email"
          type="email"
          id="login-email"
          placeholder="pilot@example.com"
          className="h-11"
          {...register('email')}
          error={errors.email?.message}
        />
        <Input
          label="Password"
          type={showPass ? 'text' : 'password'}
          id="login-password"
          placeholder="••••••••"
          className="h-11"
          {...register('password')}
          error={errors.password?.message}
          rightIcon={<PasswordToggle shown={showPass} onToggle={() => setShowPass(!showPass)} />}
        />
        <Button type="submit" variant="fit" size="lg" fullWidth loading={isSubmitting} id="login-submit" className="mt-2">
          Sign In
        </Button>
      </form>

      <p className="mt-5 text-sm text-ink-soft">
        Don't have an account?{' '}
        <Link to="/register" id="login-register-link" className="font-semibold text-brand hover:underline">
          Create one
        </Link>
      </p>
      <p className="mt-2 text-sm">
        <Link to="/forgot-password" id="login-forgot-password-link" className="font-semibold text-brand hover:underline">
          Forgot your password?
        </Link>
      </p>
      <p className="mt-2 text-sm">
        <Link to="/confirm-email" id="login-resend-confirmation-link" className="font-semibold text-brand hover:underline">
          Didn't get the confirmation email?
        </Link>
      </p>
    </AuthCard>
  );
};

export default LoginPage;
