import { OPERATOR } from '@/lib/operator';

export const ContactLink = () => <a href={`mailto:${OPERATOR.email}`}>{OPERATOR.email}</a>;
