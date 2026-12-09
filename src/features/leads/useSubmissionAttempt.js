import { useRef } from 'react';
import { createSubmissionAttempt } from './submissionAttempt.js';

export function useSubmissionAttempt() {
  const ref = useRef(null);
  if (!ref.current) ref.current = createSubmissionAttempt();
  return ref.current;
}
