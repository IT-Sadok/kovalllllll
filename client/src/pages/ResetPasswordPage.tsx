import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useMutation } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import toast from 'react-hot-toast';
import { resetPassword } from '../api/auth';
import { getErrorMessage } from '../api/errors';
import AuthCard from '../components/auth/AuthCard';
import PasswordToggle from '../components/auth/PasswordToggle';
import Input from '../components/ui/Input';
import Button from '../components/ui/Button';
import { PASSWORD_HINT, passwordSchema } from '../utils/password';

const schema = z.object({
  password: passwordSchema,
  confirm: z.string(),
}).refine((d) => d.password === d.confirm, {
  path: ['confirm'],
  message: "Passwords don't match",
});
type FormData = z.infer<typeof schema>;

const ResetPasswordPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [showPass, setShowPass] = useState(false);
  const userId = searchParams.get('userId') ?? '';
  const token = searchParams.get('token') ?? '';
  const hasLink = userId !== '' && token !== '';

  const reset = useMutation({
    mutationFn: (data: FormData) => resetPassword(userId, token, data.password),
    onSuccess: () => {
      toast.success('Password changed. Sign in with the new one.');
      navigate('/login', { replace: true });
    },
  });

  const { register, handleSubmit, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
  });

  let problem: string | null = null;
  if (!hasLink) {
    problem = 'This link is incomplete. Open it from the email again or request a new one.';
  } else if (reset.isError) {
    problem = getErrorMessage(reset.error, 'Could not change the password');
  }

  return (
    <AuthCard title="Set a new password">
      {problem && (
        <p role="alert" className="mb-4 rounded-md bg-alert-pale px-4 py-3 text-sm font-semibold text-alert-ink">
          {problem}
        </p>
      )}

      {hasLink && (
        <form onSubmit={handleSubmit((data) => reset.mutate(data))} className="space-y-4">
          <Input
            label="New password"
            type={showPass ? 'text' : 'password'}
            id="reset-password-new"
            autoComplete="new-password"
            placeholder="••••••••"
            className="h-11"
            {...register('password')}
            error={errors.password?.message}
            hint={PASSWORD_HINT}
            rightIcon={<PasswordToggle shown={showPass} onToggle={() => setShowPass(!showPass)} />}
          />
          <Input
            label="Confirm password"
            type={showPass ? 'text' : 'password'}
            id="reset-password-confirm"
            autoComplete="new-password"
            placeholder="••••••••"
            className="h-11"
            {...register('confirm')}
            error={errors.confirm?.message}
          />
          <Button type="submit" variant="fit" size="lg" fullWidth loading={reset.isPending} id="reset-password-submit" className="mt-2">
            Change password
          </Button>
        </form>
      )}

      <p className="mt-5 text-sm">
        <Link to="/forgot-password" id="reset-password-request-link" className="font-semibold text-brand hover:underline">
          Request a new link
        </Link>
      </p>
    </AuthCard>
  );
};

export default ResetPasswordPage;
