'use client';

import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import api from '@/lib/api';

export default function DashboardPage() {
  const { data: projects, isLoading: projectsLoading } = useQuery({
    queryKey: ['projects'],
    queryFn: async () => {
      const res = await api.get('/projects?limit=5');
      return res.data.data;
    },
  });

  const { data: usage, isLoading: usageLoading } = useQuery({
    queryKey: ['ai-usage'],
    queryFn: async () => {
      const res = await api.get('/ai/usage');
      return res.data.data;
    },
  });

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold">Dashboard</h1>
        <p className="text-muted-foreground">Welcome back! Here&apos;s an overview of your account.</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Total Projects</CardTitle>
          </CardHeader>
          <CardContent>
            {projectsLoading ? <Skeleton className="h-8 w-20" /> : (
              <p className="text-2xl font-bold">{projects?.meta?.total || 0}</p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">AI Tokens Used</CardTitle>
          </CardHeader>
          <CardContent>
            {usageLoading ? <Skeleton className="h-8 w-20" /> : (
              <p className="text-2xl font-bold">{usage?.tokenUsage?.toLocaleString() || 0}</p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Token Limit</CardTitle>
          </CardHeader>
          <CardContent>
            {usageLoading ? <Skeleton className="h-8 w-20" /> : (
              <p className="text-2xl font-bold">{usage?.tokenLimit?.toLocaleString() || 0}</p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Plan</CardTitle>
          </CardHeader>
          <CardContent>
            {usageLoading ? <Skeleton className="h-8 w-20" /> : (
              <p className="text-2xl font-bold">{usage?.plan || 'Free'}</p>
            )}
          </CardContent>
        </Card>
      </div>

      <div>
        <h2 className="mb-4 text-xl font-semibold">Recent Projects</h2>
        {projectsLoading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => <Skeleton key={i} className="h-16 w-full" />)}
          </div>
        ) : projects?.data?.length ? (
          <div className="space-y-3">
            {projects.data.map((project: { id: string; name: string; status: string; updatedAt: string }) => (
              <Card key={project.id} className="cursor-pointer transition-shadow hover:shadow-md">
                <CardContent className="flex items-center justify-between p-4">
                  <div>
                    <p className="font-medium">{project.name}</p>
                    <p className="text-sm text-muted-foreground">
                      Updated {new Date(project.updatedAt).toLocaleDateString()}
                    </p>
                  </div>
                  <span className={`rounded-full px-2 py-1 text-xs ${
                    project.status === 'PUBLISHED' ? 'bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300'
                    : 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900 dark:text-yellow-300'
                  }`}>
                    {project.status}
                  </span>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <Card>
            <CardContent className="p-8 text-center text-muted-foreground">
              No projects yet. Create your first project to get started!
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
