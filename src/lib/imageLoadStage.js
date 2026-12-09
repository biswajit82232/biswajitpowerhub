/** A missing source or changed URL starts with a fresh fallback chain. */
export function imageLoadStage(failure, src) {
  return failure && src && failure.src === src ? failure.stage : 0;
}
