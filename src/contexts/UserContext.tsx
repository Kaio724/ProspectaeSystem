import React, { createContext, useContext, useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { addXP as addXPService, checkAchievements as checkAchievementsService } from '../services/gamificationService';

interface UserContextType {
  profile: any;
  loading: boolean;
  addXP: (amount: number, action: string) => Promise<void>;
  resetAccount: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const UserContext = createContext<UserContextType | undefined>(undefined);

// Helper para conseguir ou criar credenciais de visitante determinísticas
const getOrCreateGuestCredentials = () => {
  let email = localStorage.getItem('prospecta_guest_email');
  let password = localStorage.getItem('prospecta_guest_password');
  let nome = localStorage.getItem('prospecta_guest_nome');
  if (!email || !password) {
    const randomId = Math.random().toString(36).substring(2, 11);
    email = `prospector_anon_${randomId}@prospecta.app`;
    password = `p_anon_pass_${randomId}_Z1!`;
    nome = `Prospectador Anon #${randomId.substring(0, 4).toUpperCase()}`;
    localStorage.setItem('prospecta_guest_email', email);
    localStorage.setItem('prospecta_guest_password', password);
    localStorage.setItem('prospecta_guest_nome', nome);
  }
  return { email, password, nome: nome || 'Prospectador Anon' };
};

export function UserProvider({ children }: { children: React.ReactNode }) {
  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  // Perfil mockado de fallback se o Supabase não estiver configurado
  const getMockProfile = () => {
    const creds = getOrCreateGuestCredentials();
    return {
      id: "00000000-0000-0000-0000-000000000000",
      nome: creds.nome,
      email: creds.email,
      xp_total: parseInt(localStorage.getItem('prospecta_local_xp') || '0', 10),
      status: 'ativo',
      plano: 'vitalicio'
    };
  };

  const urlEnv = import.meta.env?.VITE_SUPABASE_URL || (typeof process !== 'undefined' ? process.env?.VITE_SUPABASE_URL : undefined);
  const keyEnv = import.meta.env?.VITE_SUPABASE_ANON_KEY || (typeof process !== 'undefined' ? process.env?.VITE_SUPABASE_ANON_KEY : undefined);
  const isSupabaseConfigured = !(!urlEnv || !keyEnv || urlEnv === 'https://your-project-id.supabase.co');

  const fetchProfile = async () => {
    if (!isSupabaseConfigured) {
      setProfile(getMockProfile());
      setLoading(false);
      return;
    }

    try {
      // Garante autenticação automática
      let { data: { session } } = await supabase.auth.getSession();
      
      if (!session) {
        const creds = getOrCreateGuestCredentials();
        // Tenta fazer login automático
        const { data: signInData } = await supabase.auth.signInWithPassword({
          email: creds.email,
          password: creds.password
        });

        if (signInData?.session) {
          session = signInData.session;
        } else {
          // Se falhar o login, tenta se registrar automaticamente
          const { data: signUpData } = await supabase.auth.signUp({
            email: creds.email,
            password: creds.password,
            options: {
              data: { nome: creds.nome }
            }
          });
          if (signUpData?.session) {
            session = signUpData.session;
          }
        }
      }

      const user = session?.user;
      if (user) {
        const { data } = await supabase
          .from('usuarios')
          .select('*')
          .eq('id', user.id)
          .single();
        
        const nomeFromAuth = user.user_metadata?.nome || user.email?.split('@')[0];

        if (data) {
          setProfile({ ...data, nome: nomeFromAuth });
        } else {
          // Cria o perfil na tabela usuarios caso ainda não exista
          const { data: newProfile } = await supabase
            .from('usuarios')
            .insert({ id: user.id, email: user.email, xp_total: 0 })
            .select()
            .single();
          setProfile({ ...newProfile, nome: nomeFromAuth });
        }
      } else {
        setProfile(getMockProfile());
      }
    } catch (e) {
      console.warn('Erro ao carregar dados do Supabase; usando perfil simulado local', e);
      setProfile(getMockProfile());
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProfile();
    
    if (isSupabaseConfigured) {
      const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event) => {
        if (event === 'SIGNED_IN') {
          fetchProfile();
        } else if (event === 'SIGNED_OUT') {
          setProfile(getMockProfile());
        }
      });
      return () => {
        if (subscription) {
          subscription.unsubscribe();
        }
      };
    }
  }, []);

  const addXP = async (amount: number, action: string) => {
    if (!profile) return;
    
    if (!isSupabaseConfigured) {
      const newXp = (profile.xp_total || 0) + amount;
      localStorage.setItem('prospecta_local_xp', newXp.toString());
      setProfile({ ...profile, xp_total: newXp });
      return;
    }

    try {
      const newXp = await addXPService(profile.id, amount, action);
      if (newXp !== null) {
        setProfile({ ...profile, xp_total: newXp });
        // Checa conquistas após curto intervalo
        setTimeout(() => checkAchievementsService(profile.id), 2000);
      }
    } catch (e) {
      console.error(e);
      // Fallback local
      const newXp = (profile.xp_total || 0) + amount;
      localStorage.setItem('prospecta_local_xp', newXp.toString());
      setProfile({ ...profile, xp_total: newXp });
    }
  };

  const resetAccount = async () => {
    if (!profile) return;
    
    setLoading(true);
    
    if (!isSupabaseConfigured) {
      localStorage.setItem('prospecta_local_xp', '0');
      setProfile(getMockProfile());
      setLoading(false);
      return;
    }

    try {
      await Promise.all([
        supabase.from('leads').delete().eq('usuario_id', profile.id),
        supabase.from('conquistas_usuario').delete().eq('usuario_id', profile.id),
        supabase.from('xp_historico').delete().eq('usuario_id', profile.id),
        supabase.from('usuarios').update({ xp_total: 0 }).eq('id', profile.id)
      ]);
      await fetchProfile();
    } catch (err) {
      console.error('Error resetting account:', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <UserContext.Provider value={{ profile, loading, addXP, resetAccount, refreshProfile: fetchProfile }}>
      {children}
    </UserContext.Provider>
  );
}

export const useUser = () => {
  const context = useContext(UserContext);
  if (context === undefined) {
    throw new Error('useUser must be used within a UserProvider');
  }
  return context;
};
