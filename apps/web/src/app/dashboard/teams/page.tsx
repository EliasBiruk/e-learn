'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/hooks/use-toast';
import api from '@/lib/api';

export default function TeamsPage() {
  const [showCreate, setShowCreate] = useState(false);
  const [teamName, setTeamName] = useState('');
  const [teamDesc, setTeamDesc] = useState('');
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: teams, isLoading } = useQuery({
    queryKey: ['teams'],
    queryFn: async () => {
      const res = await api.get('/teams');
      return res.data.data;
    },
  });

  const createTeam = useMutation({
    mutationFn: async () => {
      const res = await api.post('/teams', { name: teamName, description: teamDesc });
      return res.data.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['teams'] });
      setShowCreate(false);
      setTeamName('');
      setTeamDesc('');
      toast({ title: 'Team created!' });
    },
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Teams</h1>
          <p className="text-muted-foreground">Collaborate with your team</p>
        </div>
        <Button onClick={() => setShowCreate(!showCreate)}>
          {showCreate ? 'Cancel' : 'Create Team'}
        </Button>
      </div>

      {showCreate && (
        <Card>
          <CardContent className="space-y-4 p-6">
            <Input placeholder="Team name" value={teamName} onChange={(e) => setTeamName(e.target.value)} />
            <Input placeholder="Description (optional)" value={teamDesc} onChange={(e) => setTeamDesc(e.target.value)} />
            <Button onClick={() => createTeam.mutate()} disabled={!teamName || createTeam.isPending}>
              {createTeam.isPending ? 'Creating...' : 'Create Team'}
            </Button>
          </CardContent>
        </Card>
      )}

      {isLoading ? (
        <div className="grid gap-4 md:grid-cols-2">
          {[1, 2].map((i) => <Skeleton key={i} className="h-40" />)}
        </div>
      ) : teams?.length ? (
        <div className="grid gap-4 md:grid-cols-2">
          {teams.map((team: { id: string; name: string; description: string | null; _count: { members: number; projects: number }; members: Array<{ role: string }> }) => (
            <Card key={team.id}>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle>{team.name}</CardTitle>
                  <Badge variant="secondary">{team.members[0]?.role}</Badge>
                </div>
                {team.description && <CardDescription>{team.description}</CardDescription>}
              </CardHeader>
              <CardContent>
                <div className="flex gap-4 text-sm text-muted-foreground">
                  <span>{team._count.members} members</span>
                  <span>{team._count.projects} projects</span>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <Card>
          <CardContent className="p-12 text-center">
            <p className="text-lg font-medium">No teams yet</p>
            <p className="text-muted-foreground">Create a team to start collaborating.</p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
