function ErrorMessage({ children, className = "" }) {
  if (!children) return null;
  return (
    <p role="alert" className={`rounded-xl bg-red-500/15 px-3 py-2 text-sm text-red-300 ${className}`}>
      {children}
    </p>
  );
}

export default ErrorMessage;
