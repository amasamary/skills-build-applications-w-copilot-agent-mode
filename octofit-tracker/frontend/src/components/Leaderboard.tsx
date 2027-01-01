import { useEffect, useState } from 'react';
import { getJson } from '../api/client.js';
import { CapabilityCard } from './CapabilityCard.js';

type Entry = { teamName: string; totalPoints: number; rank: number };

export default function Leaderboard() {
  const [leaderboard, setLeaderboard] = useState<Entry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  useEffect(() => {
    getJson<{ leaderboard: Entry[] }>('/api/leaderboard')
      .then((data) => setLeaderboard(data.leaderboard))
      .catch((caught: unknown) => setError(caught instanceof Error ? caught.message : 'Unavailable'))
      .finally(() => setLoading(false));
  }, []);
  return (
    <CapabilityCard title="Leaderboard" description="Compare team point totals." loading={loading} empty={leaderboard.length === 0} emptyText="No leaderboard scores available." error={error}>
      <ol>{leaderboard.map((entry) => <li key={entry.rank}>{entry.teamName}: {entry.totalPoints}</li>)}</ol>
    </CapabilityCard>
  );
}
