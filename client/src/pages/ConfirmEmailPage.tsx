import React from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useMutation, useQuery } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import toast from 'react-hot-toast';
import { confirmEmail, resendEmailConfirmation } from '../api/auth';
import { getErrorMessage } from '../api/errors';
import AuthCard from '../components/auth/AuthCard';
import Input from '../components/ui/Input';
import Button from '../components/ui/Button';

const schema = z.object({
  email: z.string().email('Invalid email address'),
});
type FormData = z.infer<typeof schema>;

const ConfirmEmailPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const userId = searchParams.get('userId');
  const token = searchParams.get('token');
  const hasLink = Boolean(userId && token);

  const confirmation = useQuery({
    queryKey: ['confirm-email', userId, token],
    queryFn: () => confirmEmail(userId!, token!),
    enabled: hasLink,
    retry: false,
    staleTime: Infinity,
  });

  const resendMutation = useMutation({
    mutationFn: (data: FormData) => resendEmailConfirmation(data.email),
    onSuccess: () => toast.success('If that account is awaiting confirmation, a new link is on its way.'),
    onError: (error: unknown) => toast.error(getErrorMessage(error, 'Could not send the email')),
  });

  const { register, handleSubmit, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
  });

  const showResendForm = !hasLink || confirmation.isError;

  return (
    <AuthCard title="Email confirmation">
      {hasLink && confirmation.isLoading && (
        <div
          className="w-8 h-8 rounded-full border-4 border-line border-t-brand animate-spin"
          role="status"
          aria-label="Confirming"
        />
      )}

      {confirmation.isSuccess && (
        <div className="space-y-5">
          <p className="text-[15px]">Your email is confirmed. You can sign in now.</p>
          <Link
            to="/login"
            id="confirm-email-login-link"
            className="py-3 flex items-center justify-center rounded-md bg-fit hover:bg-fit-dark font-semibold transition-colors"
          >
            Sign In
          </Link>
        </div>
      )}

      {confirmation.isError && (
        <p role="alert" className="mb-4 rounded-md bg-alert-pale px-4 py-3 text-sm font-semibold text-alert-ink">
          {getErrorMessage(confirmation.error, 'This confirmation link is invalid or has expired.')}
        </p>
      )}

      {showResendForm && (
        <form onSubmit={handleSubmit((data) => resendMutation.mutate(data))} className="space-y-4">
          <p className="text-[15px] text-ink-soft">
            Enter your email and we will send you a new confirmation link.
          </p>
          <Input
            label="Email"
            type="email"
            id="confirm-email-address"
            placeholder="pilot@example.com"
            className="h-11"
            {...register('email')}
            error={errors.email?.message}
          />
          <Button type="submit" variant="fit" size="lg" fullWidth loading={resendMutation.isPending} id="confirm-email-resend" className="mt-2">
            Send confirmation link
          </Button>
        </form>
      )}
    </AuthCard>
  );
};

export default ConfirmEmailPage;
