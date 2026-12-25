import React from 'react';
import { Link } from 'react-router-dom';
import { useMutation } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import toast from 'react-hot-toast';
import { requestPasswordReset } from '../api/auth';
import { getErrorMessage } from '../api/errors';
import AuthCard from '../components/auth/AuthCard';
import Input from '../components/ui/Input';
import Button from '../components/ui/Button';

const schema = z.object({
  email: z.string().email('Invalid email address'),
});
type FormData = z.infer<typeof schema>;

const ForgotPasswordPage: React.FC = () => {
  const resetRequest = useMutation({
    mutationFn: (data: FormData) => requestPasswordReset(data.email),
    onError: (error: unknown) => toast.error(getErrorMessage(error, 'Could not send the email')),
  });

  const { register, handleSubmit, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
  });

  return (
    <AuthCard title="Reset password">
      {resetRequest.isSuccess ? (
        <p role="status" className="text-[15px]">
          If there is an account for <strong className="break-words">{resetRequest.variables.email}</strong>, a link to
          set a new password is on its way. It works for 24 hours.
        </p>
      ) : (
        <form onSubmit={handleSubmit((data) => resetRequest.mutate(data))} className="space-y-4">
          <p className="text-[15px] text-ink-soft">
            Enter your email and we will send you a link to set a new password.
          </p>
          <Input
            label="Email"
            type="email"
            id="forgot-password-email"
            autoComplete="email"
            placeholder="pilot@example.com"
            className="h-11"
            {...register('email')}
            error={errors.email?.message}
          />
          <Button type="submit" variant="fit" size="lg" fullWidth loading={resetRequest.isPending} id="forgot-password-submit" className="mt-2">
            Send reset link
          </Button>
        </form>
      )}

      <p className="mt-5 text-sm">
        <Link to="/login" id="forgot-password-login-link" className="font-semibold text-brand hover:underline">
          Back to sign in
        </Link>
      </p>
    </AuthCard>
  );
};

export default ForgotPasswordPage;
