import { useEffect, useState } from 'react';
import { getJson } from '../api/client.js';
import { CapabilityCard } from './CapabilityCard.js';

type Team = { name: string; members?: string[] };

export default function Teams() {
  const [teams, setTeams] = useState<Team[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  useEffect(() => {
    getJson<{ teams: Team[] }>('/api/teams')
      .then((data) => setTeams(data.teams))
      .catch((caught: unknown) => setError(caught instanceof Error ? caught.message : 'Unavailable'))
      .finally(() => setLoading(false));
  }, []);
  return (
    <CapabilityCard title="Teams" description="Manage teams and members." loading={loading} empty={teams.length === 0} emptyText="No teams available." error={error}>
      <ul>{teams.map((team, index) => <li key={index}>{team.name}{team.members?.length ? ` (${team.members.length} members)` : ''}</li>)}</ul>
    </CapabilityCard>
  );
}
