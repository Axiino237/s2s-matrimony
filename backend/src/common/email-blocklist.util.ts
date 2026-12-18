import { BadRequestException } from '@nestjs/common';

const BLOCKED_EMAIL_DOMAINS = new Set([
  'example.com',
  'example.org',
  'example.net',
  'test.com',
  'mailinator.com',
  'tempmail.com',
  'guerrillamail.com',
  '10minutemail.com',
  'yopmail.com',
  'throwaway.email',
  'trashmail.com',
  'sharklasers.com',
]);

/** Rejects example/disposable email domains on public registration and contact endpoints. */
export function assertAllowedEmailDomain(email: string): void {
  const domain = (email || '').trim().toLowerCase().split('@')[1];
  if (!domain || BLOCKED_EMAIL_DOMAINS.has(domain)) {
    throw new BadRequestException('Please use a valid, non-disposable email address.');
  }
}
