export function Notice({
  error,
  success,
}: {
  error?: string | string[];
  success?: string | string[];
}) {
  const err = Array.isArray(error) ? error[0] : error;
  const ok = Array.isArray(success) ? success[0] : success;
  return (
    <>
      {err ? <div className="error-box">{err}</div> : null}
      {ok ? <div className="success-box">{ok}</div> : null}
    </>
  );
}
