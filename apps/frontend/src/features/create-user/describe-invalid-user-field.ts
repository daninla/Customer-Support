import { MAXIMUM_PERSON_NAME_LENGTH, MINIMUM_PASSWORD_LENGTH } from '@support-desk/shared';

/** Our wording for what the shared schema rejects. Its own messages stay where it has them. */
export function describeInvalidUserField(issue: {
  code?: string;
  path?: PropertyKey[] | undefined;
}): string | undefined {
  switch (issue.path?.[0]) {
    case 'name':
      return issue.code === 'too_big'
        ? `Keep the name within ${MAXIMUM_PERSON_NAME_LENGTH} characters.`
        : 'Enter a name.';
    case 'email':
      return 'Enter a valid email address.';
    case 'password':
      return `Use at least ${MINIMUM_PASSWORD_LENGTH} characters.`;
    default:
      return undefined;
  }
}
