import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { assertSupabaseConfigured, isSupabaseConfigured, supabase } from '../lib/supabaseClient';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchProfile = useCallback(async (userId) => {
    if (!userId || !isSupabaseConfigured) {
      setProfile(null);
      return null;
    }

    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .maybeSingle();

    if (error) {
      console.error('Error fetching profile:', error.message);
      return null;
    }
    setProfile(data || null);
    return data || null;
  }, []);

  useEffect(() => {
    let mounted = true;

    async function initAuth() {
      if (!isSupabaseConfigured) {
        if (mounted) setLoading(false);
        return;
      }
      try {
        const {
          data: { session: initialSession },
        } = await supabase.auth.getSession();

        if (!mounted) return;
        setSession(initialSession);
        setUser(initialSession?.user ?? null);

        if (initialSession?.user) {
          await fetchProfile(initialSession.user.id);
        }
      } catch (err) {
        console.error('Auth initialization error:', err);
      } finally {
        if (mounted) setLoading(false);
      }
    }

    initAuth();

    if (!isSupabaseConfigured) return undefined;

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (_event, nextSession) => {
      if (!mounted) return;
      setSession(nextSession);
      setUser(nextSession?.user ?? null);
      if (nextSession?.user) {
        await fetchProfile(nextSession.user.id);
      } else {
        setProfile(null);
      }
      setLoading(false);
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [fetchProfile]);

  const signIn = async ({ email, password }) => {
    assertSupabaseConfigured();
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;
    const loadedProfile = data.user ? await fetchProfile(data.user.id) : null;
    return { ...data, profile: loadedProfile };
  };

  const signUp = async ({
    email,
    password,
    fullName,
    phone,
    role,
    organizationName,
    address,
  }) => {
    assertSupabaseConfigured();
    // Enforce allowed self-registration roles only
    const safeRole = ['donor', 'receiver', 'volunteer'].includes(role) ? role : 'receiver';

    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: fullName,
          phone: phone || '',
          role: safeRole,
          organization_name: organizationName || '',
          address: address || '',
        },
      },
    });
    if (error) throw error;
    if (data.user && data.session) {
      await fetchProfile(data.user.id);
    }
    return data;
  };

  const signOut = async () => {
    if (isSupabaseConfigured) {
      await supabase.auth.signOut();
    }
    setSession(null);
    setUser(null);
    setProfile(null);
  };

  const resetPassword = async (email) => {
    assertSupabaseConfigured();
    const redirectTo = `${window.location.origin}/login`;
    const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo });
    if (error) throw error;
  };

  const updateProfile = async (updates) => {
    assertSupabaseConfigured();
    if (!user) throw new Error('Must be signed in to update profile');

    // Never send role, verification_status, or is_suspended from profile form
    const allowedPayload = {
      full_name: updates.full_name,
      phone: updates.phone,
      organization_name: updates.organization_name,
      address: updates.address,
      latitude: updates.latitude ?? null,
      longitude: updates.longitude ?? null,
    };

    const { data, error } = await supabase
      .from('profiles')
      .update(allowedPayload)
      .eq('id', user.id)
      .select()
      .single();

    if (error) throw error;
    setProfile(data);
    return data;
  };

  const value = {
    session,
    user,
    profile,
    role: profile?.role || null,
    loading,
    isAuthenticated: Boolean(user && session),
    isSuspended: Boolean(profile?.is_suspended),
    signIn,
    signUp,
    signOut,
    resetPassword,
    refreshProfile: () => fetchProfile(user?.id),
    updateProfile,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
