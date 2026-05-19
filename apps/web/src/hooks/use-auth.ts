import { useMutation, useQuery } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import api from '@/lib/api';
import { useAuthStore } from '@/stores/auth-store';
import { useToast } from './use-toast';

export function useLogin() {
  const { setAuth } = useAuthStore();
  const { toast } = useToast();
  const router = useRouter();

  return useMutation({
    mutationFn: async (data: { email: string; password: string }) => {
      const res = await api.post('/auth/login', data);
      return res.data.data;
    },
    onSuccess: (data) => {
      setAuth(data.user, data.accessToken);
      toast({ title: 'Welcome back!' });
      router.push('/dashboard');
    },
    onError: () => {
      toast({ title: 'Login failed', description: 'Invalid credentials', variant: 'destructive' });
    },
  });
}

export function useSignup() {
  const { setAuth } = useAuthStore();
  const { toast } = useToast();
  const router = useRouter();

  return useMutation({
    mutationFn: async (data: { email: string; password: string; firstName?: string; lastName?: string }) => {
      const res = await api.post('/auth/signup', data);
      return res.data.data;
    },
    onSuccess: (data) => {
      setAuth(data.user, data.accessToken);
      toast({ title: 'Account created!', description: 'Please verify your email.' });
      router.push('/dashboard');
    },
    onError: () => {
      toast({ title: 'Signup failed', variant: 'destructive' });
    },
  });
}

export function useLogout() {
  const { logout } = useAuthStore();
  const router = useRouter();

  return useMutation({
    mutationFn: async () => {
      await api.post('/auth/logout');
    },
    onSettled: () => {
      logout();
      router.push('/');
    },
  });
}

export function useProfile() {
  const { isAuthenticated } = useAuthStore();

  return useQuery({
    queryKey: ['profile'],
    queryFn: async () => {
      const res = await api.get('/auth/profile');
      return res.data.data;
    },
    enabled: isAuthenticated,
  });
}
