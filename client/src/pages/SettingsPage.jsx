import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { settingsApi } from '../api/settings.js';
import { Skeleton } from '../components/Skeleton.jsx';

function SettingRow({ setting }) {
  const [value, setValue] = useState(setting.value);
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: () => settingsApi.update(setting.key, Number(value)),
    onSuccess: () => { toast.success(`${setting.label} updated`); queryClient.invalidateQueries({ queryKey: ['settings'] }); },
    onError: (err) => toast.error(err.message),
  });

  const dirty = Number(value) !== setting.value;

  return (
    <div className="card card-pad" style={{ marginBottom: 12, display: 'flex', alignItems: 'flex-end', gap: 16 }}>
      <div style={{ flex: 1 }}>
        <div style={{ fontWeight: 600, fontSize: 14 }}>{setting.label}</div>
        <div className="page-subtitle" style={{ marginTop: 2 }}>{setting.description}</div>
      </div>
      <div className="field" style={{ marginBottom: 0, width: 140 }}>
        <input className="input" type="number" value={value} onChange={(e) => setValue(e.target.value)} />
      </div>
      <button className="btn btn-primary" disabled={!dirty || mutation.isPending} onClick={() => mutation.mutate()}>
        {mutation.isPending ? 'Saving...' : 'Save'}
      </button>
    </div>
  );
}

export function SettingsPage() {
  const { data, isLoading } = useQuery({ queryKey: ['settings'], queryFn: settingsApi.list });

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Reconciliation rules</h1>
          <p className="page-subtitle">Thresholds the matching engine uses — change these instead of redeploying code</p>
        </div>
      </div>

      {isLoading ? <Skeleton height={80} style={{ marginBottom: 12 }} /> : data.data.map((s) => <SettingRow key={s.key} setting={s} />)}
    </div>
  );
}
