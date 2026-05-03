export type NewsletterStatus =
  | 'subscribed'
  | 'unsubscribed'
  | 'complimentary'
  | 'paid'
  | 'none';

export type GhostStatusInput = {
  subscribed: boolean;
  status: 'free' | 'paid' | 'comped';
};

export type GhostStatusOutput = {
  newsletterStatus: NewsletterStatus;
  membershipTier: string;
};

export function mapGhostStatus(input: GhostStatusInput): GhostStatusOutput {
  if (!input.subscribed) {
    return { newsletterStatus: 'unsubscribed', membershipTier: input.status };
  }
  switch (input.status) {
    case 'free':
      return { newsletterStatus: 'subscribed', membershipTier: 'free' };
    case 'paid':
      return { newsletterStatus: 'paid', membershipTier: 'paid' };
    case 'comped':
      return { newsletterStatus: 'complimentary', membershipTier: 'comped' };
  }
}
