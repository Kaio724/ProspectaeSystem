import { createClient, SupabaseClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env?.VITE_SUPABASE_URL || (typeof process !== 'undefined' ? process.env?.VITE_SUPABASE_URL : undefined);
const supabaseAnonKey = import.meta.env?.VITE_SUPABASE_ANON_KEY || (typeof process !== 'undefined' ? process.env?.VITE_SUPABASE_ANON_KEY : undefined);

// Inicialização segura para evitar crash no carregamento da página
export const supabase = (() => {
  if (!supabaseUrl || !supabaseAnonKey || supabaseUrl === 'https://your-project-id.supabase.co') {
    console.warn('⚠️ CREDENCIAIS DO SUPABASE AUSENTES: Configure VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY no painel de Secrets.');
    
    // Retornamos um proxy recursivo seguro para evitar crashes se os métodos forem invocados sem chaves
    const createNoop = (): any => {
      const fn = () => {};
      const proxy: any = new Proxy(fn, {
        get: (target, prop) => {
          if (prop === 'then') return undefined;
          return createNoop();
        },
        apply: (target, thisArg, argArray) => {
          // Retornamos um objeto que funciona como promise
          const result = { data: [] as any[], error: null as any };
          const p = Promise.resolve(result);
          Object.assign(p, result);
          return p;
        }
      });
      return proxy;
    };
    
    return createNoop() as SupabaseClient;
  }

  return createClient(supabaseUrl, supabaseAnonKey);
})() as SupabaseClient;

