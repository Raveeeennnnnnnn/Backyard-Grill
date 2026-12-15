export const RATINGS_ENDPOINT = '/api/reviews';
export const RESTAURANT_PHONE = '0920 797 5069';
export const RATING_LABELS = ['', 'Poor', 'Fair', 'Good', 'Very good', 'Excellent'] as const;
export const MY_RATING_STORAGE_KEY = 'backyard-grill-my-rating';

export interface GuestReview {
  id?: string;
  name: string;
  rating: number;
  comment: string;
  date: string;
  dish?: string;
}

export function isValidReview(value: unknown): value is GuestReview {
  if (!value || typeof value !== 'object') return false;
  const r = value as Record<string, unknown>;
  return (
    typeof r.name === 'string' &&
    typeof r.comment === 'string' &&
    typeof r.date === 'string' &&
    typeof r.rating === 'number' &&
    Number.isInteger(r.rating) &&
    r.rating >= 1 &&
    r.rating <= 5 &&
    (r.dish === undefined || typeof r.dish === 'string')
  );
}

export async function fetchReviews(signal?: AbortSignal): Promise<GuestReview[]> {
  const response = await fetch(`${RATINGS_ENDPOINT}?action=reviews`, {signal});
  if (!response.ok) {
    throw new Error('Failed to load guest reviews.');
  }
  const data = await response.json();
  if (!data || data.ok !== true || !Array.isArray(data.reviews)) {
    throw new Error('Unexpected response when loading reviews.');
  }
  return data.reviews.filter(isValidReview).slice(0, 50);
}

export interface SubmitReviewInput {
  rating: number;
  name: string;
  dish?: string;
  comment: string;
  website?: string;
}

export async function submitReview(
  input: SubmitReviewInput,
  signal?: AbortSignal,
): Promise<GuestReview> {
  const response = await fetch(RATINGS_ENDPOINT, {
    method: 'POST',
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify(input),
    signal,
  });

  const data = await response.json().catch(() => null);
  if (!response.ok || !data || data.ok !== true || !isValidReview(data.review)) {
    const serverMessage =
      data && typeof data.error === 'string' ? data.error : 'Rating submission failed.';
    throw new Error(serverMessage);
  }

  return data.review;
}
