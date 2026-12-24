import { useEffect, useState } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { AlertCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useI18n } from '../i18n/I18nContext';
import type { AuthErrorCode } from '../types/auth';
import {
  getPostLoginRedirect,
  parseOAuthCallbackParams,
  sanitizeRedirectPath,
} from '../utils/rbac';
import { getButtonClasses } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { LoadingState } from '../components/ui/LoadingState';

const CALLBACK_TIMEOUT_MS = 8000;

/**
 * Handles Supabase Auth PKCE OAuth callbacks (/auth/callback), waiting for the
 * shared AuthProvider listener to exchange the authorization code without
 * triggering a duplicate code exchange, and routing users safely by role.
 */
export default function AuthCallbackPage() {
  const { isAuthenticated, isConfigured, isLoading, role } = useAuth();
  const { t } = useI18n();
  const location = useLocation();

  const parsed = parseOAuthCallbackParams(location.search);
  const [timedOut, setTimedOut] = useState(false);

  useEffect(() => {
    if (isAuthenticated || parsed.errorCode || !isConfigured) {
      return;
    }
    const timer = window.setTimeout(() => {
      setTimedOut(true);
    }, CALLBACK_TIMEOUT_MS);
    return () => {
      window.clearTimeout(timer);
    };
  }, [isAuthenticated, isConfigured, parsed.errorCode]);

  if (isAuthenticated) {
    const fallback = getPostLoginRedirect(role);
    const target = parsed.nextPath
      ? sanitizeRedirectPath(parsed.nextPath, fallback)
      : fallback;
    return <Navigate to={target} replace />;
  }

  let errorCode: AuthErrorCode | null = parsed.errorCode;
  if (!errorCode && !isConfigured) {
    errorCode = 'serviceUnavailable';
  } else if (!errorCode && !isLoading && (!parsed.hasCode || timedOut)) {
    errorCode = 'oauthCallbackFailed';
  }

  if (!errorCode) {
    return (
      <div className="portal-container py-16 md:py-20">
        <div className="mx-auto max-w-lg">
          <h1 className="font-display text-display-md font-bold text-ink-primary">
            {t.account.oauthCallbackTitle}
          </h1>
          <div className="mt-6">
            <Card padding="lg">
              <LoadingState label={t.account.oauthCallbackLoading} />
            </Card>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="portal-container py-16 md:py-20">
      <div className="mx-auto max-w-lg">
        <h1 className="font-display text-display-md font-bold text-ink-primary">
          {t.account.oauthCallbackErrorTitle}
        </h1>
        <div className="mt-6">
          <Card padding="lg">
            <div
              role="alert"
              className="mb-6 flex items-start gap-2.5 rounded-[var(--radius-sm)] border border-error-border bg-error-soft px-3.5 py-3 text-sm font-medium text-error"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{t.account.errors[errorCode]}</span>
            </div>
            <Link to="/login" className={getButtonClasses('primary', 'md', true)}>
              {t.account.oauthCallbackRetry}
            </Link>
          </Card>
        </div>
      </div>
    </div>
  );
}
