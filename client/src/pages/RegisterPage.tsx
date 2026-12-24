import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import toast from 'react-hot-toast';
import { signUp } from '../api/auth';
import { getErrorMessage } from '../api/errors';
import AuthCard from '../components/auth/AuthCard';
import PasswordToggle from '../components/auth/PasswordToggle';
import { SignUpSteps, SignUpStepsRow } from '../components/auth/SignUpSteps';
import Input from '../components/ui/Input';
import Button from '../components/ui/Button';

const schema = z.object({
  email: z.string().email('Invalid email address'),
  password: z
    .string()
    .min(6, 'Password must be at least 6 characters')
    .regex(/[a-z]/, 'Password must contain a lowercase letter')
    .regex(/[A-Z]/, 'Password must contain an uppercase letter')
    .regex(/\d/, 'Password must contain a digit')
    .regex(/[^a-zA-Z0-9]/, 'Password must contain a special character'),
  confirm: z.string(),
}).refine((d) => d.password === d.confirm, {
  path: ['confirm'],
  message: "Passwords don't match",
});
type FormData = z.infer<typeof schema>;

const RegisterPage: React.FC = () => {
  const navigate = useNavigate();
  const [showPass, setShowPass] = useState(false);

  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<FormData>({
    resolver: zodResolver(schema),
  });

  const onSubmit = async (data: FormData) => {
    try {
      await signUp(data.email, data.password);
      toast.success('Check your inbox to confirm your email');
      navigate('/login');
    } catch (error: unknown) {
      toast.error(getErrorMessage(error, 'Registration failed'));
    }
  };

  return (
    <AuthCard
      title="Create account"
      subtitle="Join DroneBuilder and start flying"
      top={<SignUpStepsRow />}
      aside={<SignUpSteps />}
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <Input
          label="Email"
          type="email"
          id="register-email"
          placeholder="pilot@example.com"
          className="h-11"
          {...register('email')}
          error={errors.email?.message}
        />
        <Input
          label="Password"
          type={showPass ? 'text' : 'password'}
          id="register-password"
          placeholder="••••••••"
          className="h-11"
          {...register('password')}
          error={errors.password?.message}
          hint="At least 6 characters, with an uppercase and a lowercase letter, a digit and a special character."
          rightIcon={<PasswordToggle shown={showPass} onToggle={() => setShowPass(!showPass)} />}
        />
        <Input
          label="Confirm Password"
          type={showPass ? 'text' : 'password'}
          id="register-confirm"
          placeholder="••••••••"
          className="h-11"
          {...register('confirm')}
          error={errors.confirm?.message}
        />
        <Button type="submit" variant="fit" size="lg" fullWidth loading={isSubmitting} id="register-submit" className="mt-2">
          Create Account
        </Button>
      </form>

      <p className="mt-5 text-sm text-ink-soft">
        Already have an account?{' '}
        <Link to="/login" id="register-login-link" className="font-semibold text-brand hover:underline">
          Sign in
        </Link>
      </p>
    </AuthCard>
  );
};

export default RegisterPage;
