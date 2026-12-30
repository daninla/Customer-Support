import { zodResolver } from '@hookform/resolvers/zod';
import {
  createUserRequestSchema,
  userRoleSchema,
  type CreateUserRequest,
} from '@support-desk/shared';
import { TriangleAlertIcon } from 'lucide-react';
import { useCallback, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { USER_ROLE_LABELS } from '@/entities/user/user-role-labels';
import { useCreateUser } from '@/services/user.service';
import { ApiError, describeFailure } from '@/shared/api/api-error';
import { Alert, AlertDescription } from '@/shared/ui/alert';
import { Button } from '@/shared/ui/button';
import { Field, FieldError, FieldGroup, FieldLabel } from '@/shared/ui/field';
import { Input } from '@/shared/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/shared/ui/select';
import { UnsavedChangesWarning } from '@/shared/ui/UnsavedChangesWarning';
import { describeInvalidUserField } from './describe-invalid-user-field';

const EMPTY_USER: CreateUserRequest = {
  name: '',
  email: '',
  role: 'SUPPORT_AGENT',
  password: '',
};

const isFieldName = (name: string): name is keyof CreateUserRequest => name in EMPTY_USER;

export function CreateUserForm() {
  const { mutateAsync: createUser } = useCreateUser();
  const {
    register,
    control,
    handleSubmit,
    setError,
    reset,
    formState: { errors, isDirty, isSubmitting },
  } = useForm<CreateUserRequest>({
    resolver: zodResolver(createUserRequestSchema, { error: describeInvalidUserField }),
    defaultValues: EMPTY_USER,
  });
  const [failureOfWholeForm, setFailureOfWholeForm] = useState<string>();
  const hasUnsavedChanges = useCallback(() => isDirty, [isDirty]);

  const showFailedCreation = (failure: unknown) => {
    if (failure instanceof ApiError && failure.code === 'EMAIL_ALREADY_USED') {
      setError('email', { message: 'A user with this email already exists.' });
      return;
    }
    const fieldErrors = failure instanceof ApiError ? failure.fieldErrors : [];
    for (const { field, message } of fieldErrors) {
      if (isFieldName(field)) setError(field, { message });
    }
    if (fieldErrors.length === 0) setFailureOfWholeForm(describeFailure(failure));
  };

  const createAndStartOver = async (newUser: CreateUserRequest) => {
    setFailureOfWholeForm(undefined);
    try {
      const createdUser = await createUser(newUser);
      // Said by name: a new admin does not show up in the workload table.
      toast.success(`Created ${createdUser.name} (${USER_ROLE_LABELS[createdUser.role]}).`);
      reset();
    } catch (failure) {
      showFailedCreation(failure);
    }
  };

  const textFieldProps = (name: 'name' | 'email' | 'password') => ({
    id: name,
    'aria-invalid': Boolean(errors[name]),
    ...register(name),
  });

  return (
    <form noValidate onSubmit={(event) => void handleSubmit(createAndStartOver)(event)}>
      <FieldGroup className="gap-4">
        {failureOfWholeForm && (
          <Alert variant="destructive">
            <TriangleAlertIcon />
            <AlertDescription>{failureOfWholeForm}</AlertDescription>
          </Alert>
        )}
        <Field data-invalid={Boolean(errors.name)}>
          <FieldLabel htmlFor="name">Name</FieldLabel>
          <Input autoComplete="off" {...textFieldProps('name')} />
          <FieldError errors={[errors.name]} />
        </Field>
        <Field data-invalid={Boolean(errors.email)}>
          <FieldLabel htmlFor="email">Email</FieldLabel>
          <Input type="email" autoComplete="off" {...textFieldProps('email')} />
          <FieldError errors={[errors.email]} />
        </Field>
        <Field data-invalid={Boolean(errors.role)}>
          <FieldLabel htmlFor="role">Role</FieldLabel>
          <Controller
            control={control}
            name="role"
            render={({ field }) => (
              <Select value={field.value} onValueChange={field.onChange}>
                <SelectTrigger id="role" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent position="popper">
                  {userRoleSchema.options.map((role) => (
                    <SelectItem key={role} value={role}>
                      {USER_ROLE_LABELS[role]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
          <FieldError errors={[errors.role]} />
        </Field>
        <Field data-invalid={Boolean(errors.password)}>
          <FieldLabel htmlFor="password">Password</FieldLabel>
          <Input type="password" autoComplete="new-password" {...textFieldProps('password')} />
          <FieldError errors={[errors.password]} />
        </Field>
        <Button type="submit" className="self-end" disabled={isSubmitting}>
          Create user
        </Button>
      </FieldGroup>
      <UnsavedChangesWarning hasUnsavedChanges={hasUnsavedChanges} />
    </form>
  );
}
