import React, { createContext, useContext, useMemo, useState } from 'react';
import type { Client, Hearing, Matter } from '../types';
import { ClientForm, MatterForm, HearingForm } from './forms';
import { UploadModal } from './Uploader';
import { InvoiceForm } from './InvoiceForm';

type Quick = {
  client: (c?: Client | null) => void;
  matter: (o?: { clientId?: number; matter?: Matter | null }) => void;
  hearing: (o?: { matterId?: number; hearing?: Hearing | null }) => void;
  upload: (o?: { clientId?: number; matterId?: number; files?: File[] }) => void;
  invoice: (o?: { clientId?: number; matterId?: number }) => void;
};
const Ctx = createContext<Quick | null>(null);
export const useQuick = () => useContext(Ctx)!;

/** Hosts the create/edit dialogs once, so any page can open them with a single call. */
export function QuickProvider({ children }: { children: React.ReactNode }) {
  const [c, setC] = useState<{ open: boolean; client?: Client | null }>({ open: false });
  const [m, setM] = useState<{ open: boolean; clientId?: number; matter?: Matter | null }>({ open: false });
  const [h, setH] = useState<{ open: boolean; matterId?: number; hearing?: Hearing | null }>({ open: false });
  const [u, setU] = useState<{ open: boolean; clientId?: number; matterId?: number; files?: File[] }>({ open: false });
  const [i, setI] = useState<{ open: boolean; clientId?: number; matterId?: number }>({ open: false });

  const api = useMemo<Quick>(() => ({
    client: (client) => setC({ open: true, client }),
    matter: (o) => setM({ open: true, ...o }),
    hearing: (o) => setH({ open: true, ...o }),
    upload: (o) => setU({ open: true, ...o }),
    invoice: (o) => setI({ open: true, ...o }),
  }), []);

  return (
    <Ctx.Provider value={api}>
      {children}
      <ClientForm open={c.open} client={c.client} onClose={() => setC({ open: false })} />
      <MatterForm open={m.open} clientId={m.clientId} matter={m.matter} onClose={() => setM({ open: false })} />
      <HearingForm open={h.open} matterId={h.matterId} hearing={h.hearing} onClose={() => setH({ open: false })} />
      <UploadModal open={u.open} clientId={u.clientId} matterId={u.matterId} initialFiles={u.files} onClose={() => setU({ open: false })} />
      <InvoiceForm open={i.open} clientId={i.clientId} matterId={i.matterId} onClose={() => setI({ open: false })} />
    </Ctx.Provider>
  );
}
