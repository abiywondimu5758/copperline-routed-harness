// Development safeguard. Pi's bash timeout is in seconds, not milliseconds.
export function boundedBashTimeout(requested, remainingMs, {defaultSeconds=30,maxSeconds=120}={}) {
  if(!Number.isFinite(remainingMs)||remainingMs<1000)return null;
  const requestedSeconds=Number.isFinite(requested)&&requested>0?requested:defaultSeconds;
  return Math.max(1,Math.min(requestedSeconds,maxSeconds,Math.floor(remainingMs/1000)));
}

export const developmentGuidance = [
  'Copperline execution safeguards: use repository-scoped searches with explicit file paths.',
  'Do not run bare grep or other commands that wait on stdin. Give bash commands a timeout.',
  'Keep responses concise to leave room for tool calls within the response limit.',
  'Read bounded file ranges and narrow search output rather than dumping whole trees.',
  'Use a fresh scoped copperline_subtask when an independent bounded investigation is useful; supply only necessary context.',
  'Run focused acceptance checks after edits. A proposal or successful tool call does not prove task success.'
  ,'Follow the exact tool argument schema. If an edit repeatedly fails, reread its narrow target and use a fresh correct edit or bounded full-file write rather than repeating the same invalid arguments.'
  ,'Treat written requirements as authoritative. Do not change expected test results merely to match your implementation; reread the requirement and check edge cases.'
  ,'Before editing, write a concise requirement-to-test checklist covering the full original issue AND any Interface section. An Interface is an API constraint, not a replacement for the requested behavior.'
  ,'Trace configuration values through every layer and alternate path. Check precedence, defaults and direct/forwarded calls. For lifecycle work test exceptions and interruption before initialization finishes, not only normal exit.'
  ,'Use deterministic offline fixtures and mock external services for acceptance. Distinguish missing credentials or live-service failures from code failures; do not invent credentials or call paid services.'
  ,'Before finishing, compare the diff and executed tests to every checklist obligation. Report unmet requirements explicitly; a new enum, signature or self-written test alone does not prove the original issue is fixed.'
].join('\n');
