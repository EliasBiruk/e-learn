'use client';

import { useForm } from 'react-hook-form';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useAuthStore } from '@/stores/auth-store';
import { useToast } from '@/hooks/use-toast';
import api from '@/lib/api';

export default function SettingsPage() {
  const { user } = useAuthStore();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const profileForm = useForm({
    defaultValues: {
      firstName: user?.firstName || '',
      lastName: user?.lastName || '',
    },
  });

  const passwordForm = useForm({
    defaultValues: { currentPassword: '', newPassword: '', confirmPassword: '' },
  });

  const updateProfile = useMutation({
    mutationFn: async (data: { firstName: string; lastName: string }) => {
      const res = await api.put('/users/profile', data);
      return res.data.data;
    },
    onSuccess: (data) => {
      useAuthStore.getState().setUser({ ...user!, ...data });
      queryClient.invalidateQueries({ queryKey: ['profile'] });
      toast({ title: 'Profile updated' });
    },
  });

  const changePassword = useMutation({
    mutationFn: async (data: { currentPassword: string; newPassword: string }) => {
      await api.post('/users/change-password', data);
    },
    onSuccess: () => {
      passwordForm.reset();
      toast({ title: 'Password changed' });
    },
    onError: () => {
      toast({ title: 'Failed to change password', variant: 'destructive' });
    },
  });

  const deleteAccount = useMutation({
    mutationFn: async () => {
      await api.delete('/users/account');
    },
    onSuccess: () => {
      useAuthStore.getState().logout();
      window.location.href = '/';
    },
  });

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <h1 className="text-3xl font-bold">Settings</h1>

      <Card>
        <CardHeader>
          <CardTitle>Profile</CardTitle>
          <CardDescription>Update your personal information</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={profileForm.handleSubmit((data) => updateProfile.mutate(data))} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>First name</Label>
                <Input {...profileForm.register('firstName')} />
              </div>
              <div className="space-y-2">
                <Label>Last name</Label>
                <Input {...profileForm.register('lastName')} />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Email</Label>
              <Input value={user?.email || ''} disabled />
            </div>
            <Button type="submit" disabled={updateProfile.isPending}>
              {updateProfile.isPending ? 'Saving...' : 'Save Changes'}
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Change Password</CardTitle>
        </CardHeader>
        <CardContent>
          <form
            onSubmit={passwordForm.handleSubmit((data) => changePassword.mutate(data))}
            className="space-y-4"
          >
            <div className="space-y-2">
              <Label>Current password</Label>
              <Input type="password" {...passwordForm.register('currentPassword')} />
            </div>
            <div className="space-y-2">
              <Label>New password</Label>
              <Input type="password" {...passwordForm.register('newPassword')} />
            </div>
            <div className="space-y-2">
              <Label>Confirm new password</Label>
              <Input type="password" {...passwordForm.register('confirmPassword')} />
            </div>
            <Button type="submit" disabled={changePassword.isPending}>
              {changePassword.isPending ? 'Changing...' : 'Change Password'}
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card className="border-destructive">
        <CardHeader>
          <CardTitle className="text-destructive">Danger Zone</CardTitle>
          <CardDescription>Permanently delete your account and all data</CardDescription>
        </CardHeader>
        <CardContent>
          <Button variant="destructive" onClick={() => {
            if (confirm('Are you sure? This action cannot be undone.')) {
              deleteAccount.mutate();
            }
          }}>
            Delete Account
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
