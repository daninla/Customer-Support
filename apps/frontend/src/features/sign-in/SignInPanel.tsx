import { zodResolver } from '@hookform/resolvers/zod';
import { loginRequestSchema, type LoginRequest } from '@support-desk/shared';
import { TriangleAlertIcon } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { useSignIn } from '@/services/auth.service';
import { ApiError, describeFailure } from '@/shared/api/api-error';
import { Alert, AlertDescription } from '@/shared/ui/alert';
import { Button } from '@/shared/ui/button';
import { Field, FieldError, FieldGroup, FieldLabel } from '@/shared/ui/field';
import { Input } from '@/shared/ui/input';
import { DemoAccountList } from './DemoAccountList';

export function SignInPanel() {
  const { mutate: signIn, isPending, error } = useSignIn();
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<LoginRequest>({
    // The shared schema carries no wording of its own for these two.
    resolver: zodResolver(loginRequestSchema, {
      error: (issue) =>
        issue.path?.[0] === 'email' ? 'Enter a valid email address.' : 'Enter your password.',
    }),
    defaultValues: { email: '', password: '' },
  });

  const signInWith = (credentials: LoginRequest) =>
    signIn(credentials, {
      onError: (failure) => {
        if (!(failure instanceof ApiError)) return;
        for (const { field, message } of failure.fieldErrors) {
          if (field === 'email' || field === 'password') setError(field, { message });
        }
      },
    });

  const isShownNextToFields = error instanceof ApiError && error.fieldErrors.length > 0;

  return (
    <div className="flex flex-col gap-6">
      {error && !isShownNextToFields && (
        <Alert variant="destructive">
          <TriangleAlertIcon />
          <AlertDescription>{describeFailure(error)}</AlertDescription>
        </Alert>
      )}
      <form noValidate onSubmit={(event) => void handleSubmit(signInWith)(event)}>
        <FieldGroup className="gap-4">
          <Field data-invalid={Boolean(errors.email)}>
            <FieldLabel htmlFor="email">Email</FieldLabel>
            <Input
              id="email"
              type="email"
              autoComplete="username"
              aria-invalid={Boolean(errors.email)}
              {...register('email')}
            />
            <FieldError errors={[errors.email]} />
          </Field>
          <Field data-invalid={Boolean(errors.password)}>
            <FieldLabel htmlFor="password">Password</FieldLabel>
            <Input
              id="password"
              type="password"
              autoComplete="current-password"
              aria-invalid={Boolean(errors.password)}
              {...register('password')}
            />
            <FieldError errors={[errors.password]} />
          </Field>
          <Button type="submit" size="lg" disabled={isPending}>
            Sign in
          </Button>
        </FieldGroup>
      </form>
      {/* Read here, so that a build with "false" leaves the accounts out of the bundle. */}
      {import.meta.env.VITE_SHOW_DEMO_ACCOUNTS !== 'false' && (
        <DemoAccountList isSigningIn={isPending} onChooseAccount={signInWith} />
      )}
    </div>
  );
}
