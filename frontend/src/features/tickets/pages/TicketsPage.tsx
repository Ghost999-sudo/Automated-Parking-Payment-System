import { Badge } from '@/components/common/Badge';
import { Button } from '@/components/common/Button';
import { Card } from '@/components/common/Card';
import { Input } from '@/components/common/Input';
import { PageHeader } from '@/components/common/PageHeader';
import { humanizeStatus, SESSION_STATUS_TONES } from '@/features/dashboard/utils/status';
import { apiErrorMessage } from '@/lib/api/errors';
import { formatDateTime } from '@/lib/format';
import { useMutation } from '@tanstack/react-query';
import { ArrowRight, Eye, EyeOff, ShieldCheck, Ticket } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { ticketService } from '../services/ticketService';
import type { TicketResponse, TicketValidationResponse } from '../types';
import { maskTicketToken } from '../utils/ticketToken';

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</dt>
      <dd className="mt-1 text-sm font-semibold text-ink-900">{value}</dd>
    </div>
  );
}

export function TicketsPage() {
  const navigate = useNavigate();
  const [token, setToken] = useState('');
  const [validationLocalError, setValidationLocalError] = useState<string | null>(null);
  const [validationResult, setValidationResult] = useState<TicketValidationResponse | null>(null);
  const [sessionIdInput, setSessionIdInput] = useState('');
  const [generateLocalError, setGenerateLocalError] = useState<string | null>(null);
  const [generated, setGenerated] = useState<TicketResponse | null>(null);
  const [generatedTokenVisible, setGeneratedTokenVisible] = useState(false);

  const validation = useMutation({
    mutationFn: (value: string) => ticketService.validate({ token: value }),
  });

  const generation = useMutation({
    mutationFn: (sessionId: number) => ticketService.generate(sessionId),
  });

  const validationServerError = validation.error
    ? apiErrorMessage(validation.error, 'The ticket could not be validated.')
    : null;
  const validationError = validationLocalError ?? validationServerError;

  const generationServerError = generation.error
    ? apiErrorMessage(generation.error, 'The ticket could not be generated.')
    : null;
  const generationError = generateLocalError ?? generationServerError;

  const handleValidateSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const value = token.trim();
    if (!value) {
      setValidationLocalError('Enter the token from a backend-issued QR ticket.');
      return;
    }

    setValidationLocalError(null);
    setValidationResult(null);
    validation.mutate(value, { onSuccess: setValidationResult });
  };

  const handleGenerateSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const sessionId = Number(sessionIdInput.trim());
    if (!Number.isInteger(sessionId) || sessionId <= 0) {
      setGenerateLocalError('Enter a positive backend session ID.');
      return;
    }

    setGenerateLocalError(null);
    setGenerated(null);
    setGeneratedTokenVisible(false);
    generation.mutate(sessionId, {
      onSuccess: (result) => {
        setGenerated(result);
        setSessionIdInput('');
      },
    });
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
        <Card
          title="Generate a ticket"
          description="The backend creates a new QR credential for an existing parking session."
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
              }}
              placeholder="Enter an existing session ID"
              error={generationError ?? undefined}
              hint="Use a session ID from the active sessions table. The backend validates the session."
              required
            />

            <Button
              type="submit"
              loading={generation.isPending}
              leftIcon={<Ticket aria-hidden="true" className="h-4 w-4" />}
            >
              Generate ticket
            </Button>
          </form>
        </Card>

        <Card
          title="Validate a ticket"
          description="Validation uses the backend JSON token endpoint."
        >
          <form className="space-y-5" onSubmit={handleValidateSubmit} noValidate>
            <Input
              label="Ticket token"
              value={token}
              onChange={(event) => {
                setToken(event.target.value);
                setValidationLocalError(null);
                setValidationResult(null);
              }}
              placeholder="Paste the token from a QR ticket"
              maxLength={500}
              autoComplete="off"
              spellCheck={false}
              error={validationError ?? undefined}
              hint="Use the token from a ticket issued during check-in. Invalid tokens are rejected by the backend."
              required
            />

            <Button
              type="submit"
              loading={validation.isPending}
              leftIcon={<ShieldCheck aria-hidden="true" className="h-4 w-4" />}
            >
              Validate ticket
            </Button>
          </form>
        </Card>
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        {generated ? (
          <Card title="Generated ticket" description="Fresh QR credential returned by the backend.">
            <div className="grid gap-5 sm:grid-cols-[140px,minmax(0,1fr)]">
              <img
                src={generated.qrCodeDataUri}
                alt={`QR ticket for session ${generated.sessionId}`}
                width={280}
                height={280}
                className="h-32 w-32 rounded-control border border-border bg-white p-2"
              />
              <div className="space-y-4">
                <Badge tone="success" dot>
                  Credential issued
                </Badge>
                <dl className="grid gap-4 sm:grid-cols-2">
                  <Detail label="Session ID" value={`#${generated.sessionId}`} />
                  <Detail label="Event" value={generated.eventType} />
                  <Detail label="Issued at" value={formatDateTime(generated.issuedAt)} />
                </dl>
                <div className="rounded-control bg-surface-muted px-3 py-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs font-semibold text-ink-800">
                      Ticket token · sensitive bearer credential
                    </p>
                    <Button
                      variant="ghost"
                      size="sm"
                      leftIcon={
                        generatedTokenVisible ? (
                          <EyeOff aria-hidden="true" className="h-4 w-4" />
                        ) : (
                          <Eye aria-hidden="true" className="h-4 w-4" />
                        )
                      }
                      onClick={() => setGeneratedTokenVisible((current) => !current)}
                    >
                      {generatedTokenVisible ? 'Hide token' : 'Reveal token'}
                    </Button>
                  </div>
                  <p className="mt-2 break-all font-mono text-xs text-slate-700">
                    {generatedTokenVisible ? generated.token : maskTicketToken(generated.token)}
                  </p>
                </div>
              </div>
            </div>
          </Card>
        ) : (
          <Card title="Generated ticket" description="No ticket has been generated yet.">
            <p className="text-sm text-slate-600">
              Generate a ticket to see the backend-issued QR credential.
            </p>
          </Card>
        )}

        {validationResult ? (
          <Card
            title="Validation result"
            description="Backend result for the supplied ticket token."
          >
            <div className="space-y-5">
              <Badge tone="success" dot>
                Valid ticket
              </Badge>
              <dl className="grid gap-4 sm:grid-cols-2">
                <Detail label="Session ID" value={`#${validationResult.sessionId}`} />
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
                <Detail label="Registration" value={validationResult.plateNumber ?? '—'} />
                <Detail label="Parking facility" value={validationResult.lotName ?? '—'} />
                <Detail label="Entry time" value={formatDateTime(validationResult.entryTime)} />
              </dl>
              <p className="rounded-control bg-surface-muted px-3 py-2 text-xs text-slate-600">
                The backend does not expose ticket-level status or pricing in validation responses,
                so the current session status is shown instead.
              </p>
            </div>
          </Card>
        ) : (
          <Card title="Validation result" description="No ticket has been validated yet.">
            <p className="text-sm text-slate-600">
              Submit a token to see the session details returned by the backend.
            </p>
          </Card>
        )}
      </div>
    </div>
  );
}
