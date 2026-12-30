import { zodResolver } from '@hookform/resolvers/zod';
import {
  createTicketRequestSchema,
  ticketPrioritySchema,
  type CreateTicketRequest,
  type CreateTicketRequestInput,
} from '@support-desk/shared';
import { TriangleAlertIcon } from 'lucide-react';
import { useCallback, useRef, useState, type ReactNode } from 'react';
import { Controller, useForm, type Control } from 'react-hook-form';
import { Link, useNavigate } from 'react-router';
import { TICKET_PRIORITY_APPEARANCE } from '@/entities/ticket/ticket-priority-appearance';
import { ApiError, describeFailure } from '@/shared/api/api-error';
import { Alert, AlertDescription } from '@/shared/ui/alert';
import { Button } from '@/shared/ui/button';
import { Field, FieldError, FieldGroup, FieldLabel } from '@/shared/ui/field';
import { Input } from '@/shared/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/shared/ui/select';
import { Textarea } from '@/shared/ui/textarea';
import { UnsavedChangesWarning } from '@/shared/ui/UnsavedChangesWarning';
import { describeInvalidTicketField } from './describe-invalid-ticket-field';

const FIELD_NAMES = [
  'title',
  'description',
  'priority',
  'customerName',
  'customerEmail',
  'assigneeId',
] as const;

const isFieldName = (name: string): name is (typeof FIELD_NAMES)[number] =>
  (FIELD_NAMES as readonly string[]).includes(name);

/** An Admin chooses who takes a new ticket (A40). */
export const createTicketWithAssigneeSchema = createTicketRequestSchema.required({
  assigneeId: true,
});

export type TicketFormControl = Control<CreateTicketRequestInput, unknown, CreateTicketRequest>;

interface TicketFormProps {
  /** What is stored now. Fields the user has not changed follow it when it changes. */
  savedValues: CreateTicketRequestInput;
  submitLabel: string;
  cancelAddress: string;
  /** The create schema, or a stricter version of it. */
  validationSchema?: typeof createTicketRequestSchema | typeof createTicketWithAssigneeSchema;
  /** Saves the ticket and answers with the address to show afterwards. */
  save: (ticket: CreateTicketRequest) => Promise<string>;
  /** Extra fields that only one of the two forms has. */
  renderExtraFields?: (control: TicketFormControl) => ReactNode;
}

/** The fields, validation and leaving rules shared by creating and editing a ticket. */
export function TicketForm({
  savedValues,
  submitLabel,
  cancelAddress,
  validationSchema = createTicketRequestSchema,
  save,
  renderExtraFields,
}: TicketFormProps) {
  const navigate = useNavigate();
  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors, isDirty },
  } = useForm<CreateTicketRequestInput, unknown, CreateTicketRequest>({
    resolver: zodResolver(validationSchema, { error: describeInvalidTicketField }),
    defaultValues: savedValues,
    values: savedValues,
    resetOptions: { keepDirtyValues: true, keepErrors: true, keepIsSubmitted: true },
  });
  const [failureOfWholeForm, setFailureOfWholeForm] = useState<string>();
  // Not the form's `isSubmitting`: that is cleared when the saved ticket arrives, too early.
  const [isSaving, setIsSaving] = useState(false);
  // A ref, because the redirect after saving happens before the form could render as clean.
  const isSaved = useRef(false);
  const hasUnsavedChanges = useCallback(() => isDirty && !isSaved.current, [isDirty]);

  const showSaveFailure = (failure: unknown) => {
    const fieldErrors = failure instanceof ApiError ? failure.fieldErrors : [];
    for (const { field, message } of fieldErrors) {
      if (isFieldName(field)) setError(field, { message });
    }
    const otherMessages = fieldErrors.filter(({ field }) => !isFieldName(field));
    if (fieldErrors.length === 0) setFailureOfWholeForm(describeFailure(failure));
    else if (otherMessages.length > 0) {
      setFailureOfWholeForm(otherMessages.map(({ message }) => message).join(' '));
    }
  };

  const saveAndLeave = async (ticket: CreateTicketRequest) => {
    setFailureOfWholeForm(undefined);
    setIsSaving(true);
    try {
      const nextAddress = await save(ticket);
      isSaved.current = true;
      await navigate(nextAddress);
    } catch (failure) {
      showSaveFailure(failure);
      setIsSaving(false);
    }
  };

  const textFieldProps = (name: 'title' | 'customerName' | 'customerEmail' | 'description') => ({
    id: name,
    'aria-invalid': Boolean(errors[name]),
    ...register(name),
  });

  return (
    <form
      noValidate
      className="w-full max-w-160"
      onSubmit={(event) => void handleSubmit(saveAndLeave)(event)}
    >
      <FieldGroup className="gap-4">
        {failureOfWholeForm && (
          <Alert variant="destructive">
            <TriangleAlertIcon />
            <AlertDescription>{failureOfWholeForm}</AlertDescription>
          </Alert>
        )}
        <Field data-invalid={Boolean(errors.title)}>
          <FieldLabel htmlFor="title">Title</FieldLabel>
          <Input {...textFieldProps('title')} />
          <FieldError errors={[errors.title]} />
        </Field>
        <Field data-invalid={Boolean(errors.description)}>
          <FieldLabel htmlFor="description">Description</FieldLabel>
          <Textarea className="min-h-32" {...textFieldProps('description')} />
          <FieldError errors={[errors.description]} />
        </Field>
        <Field data-invalid={Boolean(errors.priority)}>
          <FieldLabel htmlFor="priority">Priority</FieldLabel>
          <Controller
            control={control}
            name="priority"
            render={({ field }) => (
              <Select value={field.value ?? 'MEDIUM'} onValueChange={field.onChange}>
                <SelectTrigger id="priority" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent position="popper">
                  {ticketPrioritySchema.options.map((priority) => (
                    <SelectItem key={priority} value={priority}>
                      {TICKET_PRIORITY_APPEARANCE[priority].label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
          <FieldError errors={[errors.priority]} />
        </Field>
        {renderExtraFields?.(control)}
        <Field data-invalid={Boolean(errors.customerName)}>
          <FieldLabel htmlFor="customerName">Customer name</FieldLabel>
          <Input autoComplete="off" {...textFieldProps('customerName')} />
          <FieldError errors={[errors.customerName]} />
        </Field>
        <Field data-invalid={Boolean(errors.customerEmail)}>
          <FieldLabel htmlFor="customerEmail">Customer email</FieldLabel>
          <Input type="email" autoComplete="off" {...textFieldProps('customerEmail')} />
          <FieldError errors={[errors.customerEmail]} />
        </Field>
        <div className="flex justify-end gap-2">
          <Button asChild variant="outline">
            <Link to={cancelAddress}>Cancel</Link>
          </Button>
          <Button type="submit" disabled={isSaving}>
            {submitLabel}
          </Button>
        </div>
      </FieldGroup>
      <UnsavedChangesWarning hasUnsavedChanges={hasUnsavedChanges} />
    </form>
  );
}
