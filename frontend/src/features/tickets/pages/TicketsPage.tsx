import { Badge } from '@/components/common/Badge';
import { Button } from '@/components/common/Button';
import { EmptyState } from '@/components/common/EmptyState';
import { Input } from '@/components/common/Input';
import { PageHeader } from '@/components/common/PageHeader';
import { Skeleton } from '@/components/common/Skeleton';
import { humanizeStatus, SESSION_STATUS_TONES } from '@/features/dashboard/utils/status';
import { apiErrorMessage } from '@/lib/api/errors';
import { formatDateTime } from '@/lib/format';
import { useMutation } from '@tanstack/react-query';
import { ArrowRight, KeyRound, QrCode, ShieldCheck, Ticket } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { TicketDetail } from '../components/TicketDetail';
import { TicketSectionCard } from '../components/TicketSectionCard';
import { TicketTokenField } from '../components/TicketTokenField';
import { ticketService } from '../services/ticketService';
import type { TicketResponse, TicketValidationResponse } from '../types';

export function TicketsPage() {
  const navigate = useNavigate();
  const [token, setToken] = useState('');
  const [validationLocalError, setValidationLocalError] = useState<string | null>(null);
  const [validationResult, setValidationResult] = useState<TicketValidationResponse | null>(null);
  const [sessionIdInput, setSessionIdInput] = useState('');
  const [generateLocalError, setGenerateLocalError] = useState<string | null>(null);
  const [generated, setGenerated] = useState<TicketResponse | null>(null);

  const validation = useMutation({
    mutationFn: (value: string) => ticketService.validate({ token: value }),
  });

  const generation = useMutation({
    mutationFn: (sessionId: number) => ticketService.generate(sessionId),
  });

  const validationServerError = validation.error
    ? apiErrorMessage(validation.error, 'The ticket could not be validated.')
    : null;
  const generationServerError = generation.error
    ? apiErrorMessage(generation.error, 'The ticket could not be generated.')
    : null;

  const submitValidation = () => {
    const value = token.trim();
    if (!value) {
      setValidationLocalError('Enter the token from a backend-issued QR ticket.');
      return;
    }

    setValidationLocalError(null);
    setValidationResult(null);
    validation.mutate(value, { onSuccess: setValidationResult });
  };

  const handleValidateSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    submitValidation();
  };

  const submitGeneration = () => {
    const sessionId = Number(sessionIdInput.trim());
    if (!Number.isInteger(sessionId) || sessionId <= 0) {
      setGenerateLocalError('Enter a positive backend session ID.');
      return;
    }

    setGenerateLocalError(null);
    setGenerated(null);
    generation.mutate(sessionId, {
      onSuccess: (result) => {
        setGenerated(result);
        setSessionIdInput('');
      },
    });
  };

  const handleGenerateSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    submitGeneration();
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Parking operations"
        title="Tickets"
        description="Generate and validate backend-issued QR tickets. Tokens are sensitive bearer credentials and are never stored by this frontend."
        actions={
          <Button
            variant="secondary"
            rightIcon={<ArrowRight aria-hidden="true" className="h-4 w-4" />}
            onClick={() => navigate('/operations')}
          >
            Parking operations
          </Button>
        }
      />

      <div className="grid gap-6 xl:grid-cols-2">
        <TicketSectionCard
          title="Generate a ticket"
          description="The backend creates a new QR credential for an existing parking session."
          icon={<Ticket aria-hidden="true" className="h-4 w-4" />}
        >
          <form className="space-y-5" onSubmit={handleGenerateSubmit} noValidate>
            <Input
              label="Session ID"
              type="number"
              min={1}
              step={1}
              value={sessionIdInput}
              onChange={(event) => {
                setSessionIdInput(event.target.value);
                setGenerateLocalError(null);
                setGenerated(null);
                generation.reset();
              }}
              placeholder="Enter an existing session ID"
              error={generateLocalError ?? undefined}
              hint="Use a session ID from the current sessions table. The backend validates the session."
              required
            />

            <div className="flex flex-wrap items-center gap-3">
              <Button
                type="submit"
                loading={generation.isPending}
                leftIcon={<Ticket aria-hidden="true" className="h-4 w-4" />}
              >
                Generate ticket
              </Button>
              <p className="text-xs text-slate-500">
                Credentials are created by the backend, never in the browser.
              </p>
            </div>
          </form>

          {generationServerError && (
            <div
              role="alert"
              className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-control bg-danger-50 px-3 py-3"
            >
              <p className="text-xs font-medium text-danger-700">{generationServerError}</p>
              <Button
                variant="secondary"
                size="sm"
                loading={generation.isPending}
                onClick={submitGeneration}
              >
                Retry
              </Button>
            </div>
          )}
        </TicketSectionCard>

        <TicketSectionCard
          title="Validate a ticket"
          description="Validation uses the backend JSON token endpoint."
          icon={<ShieldCheck aria-hidden="true" className="h-4 w-4" />}
        >
          <form className="space-y-5" onSubmit={handleValidateSubmit} noValidate>
            <Input
              label="Ticket token"
              value={token}
              onChange={(event) => {
                setToken(event.target.value);
                setValidationLocalError(null);
                setValidationResult(null);
                validation.reset();
              }}
              placeholder="Paste the token from a QR ticket"
              maxLength={500}
              autoComplete="off"
              spellCheck={false}
              error={validationLocalError ?? undefined}
              hint="Use the token from a ticket issued during check-in. Invalid tokens are rejected by the backend."
              required
            />

            <div className="flex flex-wrap items-center gap-3">
              <Button
                type="submit"
                loading={validation.isPending}
                leftIcon={<ShieldCheck aria-hidden="true" className="h-4 w-4" />}
              >
                Validate ticket
              </Button>
              <p className="text-xs text-slate-500">The token is sent only to the backend.</p>
            </div>
          </form>

          {validationServerError && (
            <div
              role="alert"
              className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-control bg-danger-50 px-3 py-3"
            >
              <p className="text-xs font-medium text-danger-700">{validationServerError}</p>
              <Button
                variant="secondary"
                size="sm"
                loading={validation.isPending}
                onClick={submitValidation}
              >
                Retry
              </Button>
            </div>
          )}
        </TicketSectionCard>
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <TicketSectionCard
          title="Generated ticket"
          description="Fresh QR credential returned by the backend."
          icon={<QrCode aria-hidden="true" className="h-4 w-4" />}
          actions={
            generated ? (
              <Badge tone="success" dot>
                Credential issued
              </Badge>
            ) : undefined
          }
        >
          {generation.isPending ? (
            <div className="space-y-3" aria-busy="true" aria-live="polite">
              <Skeleton className="h-32 w-32" />
              <Skeleton className="h-4 w-2/3" />
              <Skeleton className="h-4 w-1/2" />
            </div>
          ) : generated ? (
            <div className="grid gap-5 sm:grid-cols-[140px,minmax(0,1fr)]">
              <div className="flex flex-col items-center rounded-control border border-brand-100 bg-brand-50 p-3">
                <img
                  src={generated.qrCodeDataUri}
                  alt={`QR ticket for session ${generated.sessionId}`}
                  width={280}
                  height={280}
                  className="h-32 w-32 rounded-control border border-border bg-white p-2 shadow-card"
                />
              </div>
              <div className="space-y-4">
                <dl className="grid gap-4 sm:grid-cols-2">
                  <TicketDetail label="Session ID" value={`#${generated.sessionId}`} />
                  <TicketDetail label="Event" value={generated.eventType} />
                  <TicketDetail label="Issued at" value={formatDateTime(generated.issuedAt)} />
                </dl>
                <TicketTokenField token={generated.token} />
              </div>
            </div>
          ) : (
            <EmptyState
              title="No ticket generated"
              description="Generate a ticket to see the backend-issued QR credential."
            />
          )}
        </TicketSectionCard>

        <TicketSectionCard
          title="Validation result"
          description="Backend result for the supplied ticket token."
          icon={<KeyRound aria-hidden="true" className="h-4 w-4" />}
          actions={
            validationResult ? (
              <Badge tone={validationResult.valid ? 'success' : 'danger'} dot>
                {validationResult.valid ? 'Valid ticket' : 'Invalid ticket'}
              </Badge>
            ) : undefined
          }
        >
          {validation.isPending ? (
            <div className="space-y-3" aria-busy="true" aria-live="polite">
              <Skeleton className="h-4 w-1/3" />
              <Skeleton className="h-4 w-2/3" />
              <Skeleton className="h-4 w-1/2" />
            </div>
          ) : validationResult ? (
            <div className="space-y-5">
              <dl className="grid gap-4 sm:grid-cols-2">
                <TicketDetail label="Session ID" value={`#${validationResult.sessionId}`} />
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Session status
                  </dt>
                  <dd className="mt-1">
                    <Badge tone={SESSION_STATUS_TONES[validationResult.sessionStatus]} dot>
                      {humanizeStatus(validationResult.sessionStatus)}
                    </Badge>
                  </dd>
                </div>
                <TicketDetail label="Registration" value={validationResult.plateNumber ?? '—'} />
                <TicketDetail label="Parking facility" value={validationResult.lotName ?? '—'} />
                <TicketDetail
                  label="Entry time"
                  value={formatDateTime(validationResult.entryTime)}
                />
              </dl>
              <p className="rounded-control bg-surface-muted px-3 py-2 text-xs text-slate-600">
                The backend does not expose ticket-level status or pricing in validation responses,
                so the current session status is shown instead.
              </p>
            </div>
          ) : (
            <EmptyState
              title="No ticket validated"
              description="Submit a token to see the session details returned by the backend."
            />
          )}
        </TicketSectionCard>
      </div>
    </div>
  );
}
