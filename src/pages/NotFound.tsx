import { useLocation, Link } from "react-router-dom";
import { useEffect } from "react";
import { ArrowLeft } from "lucide-react";

const NotFound = () => {
  const location = useLocation();

  useEffect(() => {
    console.error("404 Error: User attempted to access non-existent route:", location.pathname);
  }, [location.pathname]);

  return (
    <div className="min-h-screen bg-background text-foreground flex items-center justify-center px-4">
      <div className="specimen-sheet rounded-lg p-8 sm:p-10 max-w-md w-full space-y-4">
        <span className="font-mono text-xs font-semibold text-primary">404 — NOT FOUND</span>
        <h1 className="font-display text-3xl font-bold tracking-tight text-foreground">
          This page does not exist.
        </h1>
        <p className="text-sm text-muted-foreground leading-relaxed">
          No route matched <code className="font-mono text-xs px-1.5 py-0.5 rounded bg-secondary text-foreground">{location.pathname}</code>.
        </p>
        <div className="pt-2">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline underline-offset-4"
          >
            <ArrowLeft className="w-4 h-4" />
            Return to README.gen
          </Link>
        </div>
      </div>
    </div>
  );
};

export default NotFound;
