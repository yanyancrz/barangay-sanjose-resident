import { useEffect, useState } from 'react';
import { api } from '../services/api';
import { fullResidentName } from '../utils/registration';

export function requestResidentName(request) {
  const name = request.requesterFullName?.trim();
  return name && name !== 'Resident information unavailable' ? name : '';
}

// Older API builds omit requesterFullName. Resolve the account owner's profile,
// never the document's beneficiary or a username. Nothing is put in browser storage.
export function useRequestResidentNames(items) {
  const [names, setNames] = useState({});
  const [revision, setRevision] = useState(0);
  const idsKey = JSON.stringify([...new Set(items.filter(item => !requestResidentName(item)).map(item => item.residentId).filter(Boolean))].sort());
  useEffect(() => {
    const controller = new AbortController();
    const ids = JSON.parse(idsKey);
    setNames({});
    for (const id of ids) {
      api.get(`/admin/residents/${encodeURIComponent(id)}`, { signal: controller.signal })
        .then(({ data }) => {
          const name = data.profile?.fullName?.trim() || (data.profile ? fullResidentName(data.profile) : '');
          if (!controller.signal.aborted) setNames(previous => ({ ...previous, [id]: { name, missing: !name } }));
        })
        .catch(() => {
          if (!controller.signal.aborted) setNames(previous => ({ ...previous, [id]: { error: true } }));
        });
    }
    return () => controller.abort();
  }, [idsKey, revision]);
  return { names, retry: () => setRevision(value => value + 1) };
}
