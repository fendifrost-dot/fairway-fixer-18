import { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import type { DbClient } from '@/types/database';

function IdentityDetails({ client }: { client: DbClient }) {
  const [showSSN, setShowSSN] = useState(false);
  const [showLicense, setShowLicense] = useState(false);
  const ssn = client.ssn_full?.trim() ? client.ssn_full : null;
  const license = client.dl_number?.trim() ? client.dl_number : null;

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm">Identity (staff only)</CardTitle>
      </CardHeader>
      <CardContent>
        <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 text-sm">
          <div className="min-w-0">
            <dt className="text-muted-foreground">SSN</dt>
            <dd className="flex items-center gap-2 min-h-10">
              <span className="break-all tabular-nums">{ssn ? (showSSN ? ssn : `***-**-${ssn.replace(/\D/g, '').slice(-4)}`) : '—'}</span>
              {ssn && (
                <Button type="button" variant="ghost" size="icon" className="shrink-0" aria-label={showSSN ? 'Mask SSN' : 'Reveal SSN'} title={showSSN ? 'Mask SSN' : 'Reveal SSN'} aria-pressed={showSSN} onClick={() => setShowSSN((value) => !value)}>
                  {showSSN ? <EyeOff /> : <Eye />}
                </Button>
              )}
            </dd>
          </div>
          <div className="min-w-0">
            <dt className="text-muted-foreground">Driver's license number</dt>
            <dd className="flex items-center gap-2 min-h-10">
              <span className="break-all tabular-nums">{license ? (showLicense ? license : `********${license.slice(-4)}`) : '—'}</span>
              {license && (
                <Button type="button" variant="ghost" size="icon" className="shrink-0" aria-label={showLicense ? "Mask driver's license number" : "Reveal driver's license number"} title={showLicense ? "Mask driver's license number" : "Reveal driver's license number"} aria-pressed={showLicense} onClick={() => setShowLicense((value) => !value)}>
                  {showLicense ? <EyeOff /> : <Eye />}
                </Button>
              )}
            </dd>
          </div>
          <div className="min-w-0">
            <dt className="text-muted-foreground">DL state</dt>
            <dd className="flex items-center min-h-10 break-all">{client.dl_state?.trim() ? client.dl_state : '—'}</dd>
          </div>
          <div className="min-w-0">
            <dt className="text-muted-foreground">DL expiration</dt>
            <dd className="flex items-center min-h-10 tabular-nums">{client.dl_expiration || '—'}</dd>
          </div>
        </dl>
      </CardContent>
    </Card>
  );
}

export function ClientIdentityCard({ client }: { client: DbClient }) {
  return <IdentityDetails key={client.id} client={client} />;
}