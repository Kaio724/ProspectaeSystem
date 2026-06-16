import { supabase } from '../lib/supabase';

export enum AchievementId {
  FIRST_LEAD = 'first_lead',
  TEN_CITIES = 'ten_cities',
  FIFTY_LEADS = 'fifty_leads',
  FECHADOR = 'fechador',
  SCRIPT_MASTER = 'script_master'
}

export const ACHIEVEMENT_DEFINITIONS = [
  { 
    id: AchievementId.FIRST_LEAD, 
    title: 'Primeiro Lead', 
    desc: 'Salvou seu primeiro lead na plataforma', 
    xp_reward: 100 
  },
  { 
    id: AchievementId.TEN_CITIES, 
    title: 'Desbravador', 
    desc: 'Prospectou em 10 cidades diferentes', 
    xp_reward: 300 
  },
  { 
    id: AchievementId.FIFTY_LEADS, 
    title: 'Acumulador de Oportunidades', 
    desc: 'Salvou 50 leads no total', 
    xp_reward: 500 
  },
  { 
    id: AchievementId.FECHADOR, 
    title: 'Fechador de Negócios', 
    desc: 'Qualificou 5 leads para a sessão estratégica', 
    xp_reward: 1000 
  },
  { 
    id: AchievementId.SCRIPT_MASTER, 
    title: 'Mestre da Persuasão', 
    desc: 'Copiou scripts 20 vezes', 
    xp_reward: 200 
  }
];

export const addXP = async (userId: string, amount: number, action: string) => {
  try {
    // 1. Add to history
    await supabase.from('xp_historico').insert({
      usuario_id: userId,
      xp_ganho: amount,
      acao: action
    });

    // 2. Update total XP in usuarios table
    // Using a simple update for now, ideally this would be an RPC or atomic increment
    const { data: profile } = await supabase
      .from('usuarios')
      .select('xp_total')
      .eq('id', userId)
      .single();

    const newXp = (profile?.xp_total || 0) + amount;

    await supabase
      .from('usuarios')
      .update({ xp_total: newXp })
      .eq('id', userId);

    return newXp;
  } catch (error) {
    console.error('Error adding XP:', error);
    return null;
  }
};

export const checkAchievements = async (userId: string) => {
  try {
    const { data: unlocked } = await supabase
      .from('conquistas_usuario')
      .select('conquista_id')
      .eq('usuario_id', userId);

    const unlockedIds = new Set(unlocked?.map(u => u.conquista_id) || []);

    const { count: leadCount } = await supabase
      .from('leads')
      .select('*', { count: 'exact', head: true })
      .eq('usuario_id', userId);

    const { data: leads } = await supabase
      .from('leads')
      .select('cidade')
      .eq('usuario_id', userId);

    const uniqueCities = new Set(leads?.map(l => l.cidade) || []).size;

    // Check conditions
    const toUnlock: string[] = [];

    if (leadCount && leadCount >= 1 && !unlockedIds.has(AchievementId.FIRST_LEAD)) {
      toUnlock.push(AchievementId.FIRST_LEAD);
    }

    if (uniqueCities >= 10 && !unlockedIds.has(AchievementId.TEN_CITIES)) {
      toUnlock.push(AchievementId.TEN_CITIES);
    }

    if (leadCount && leadCount >= 50 && !unlockedIds.has(AchievementId.FIFTY_LEADS)) {
      toUnlock.push(AchievementId.FIFTY_LEADS);
    }

    // Check and reward
    for (const id of toUnlock) {
      const def = ACHIEVEMENT_DEFINITIONS.find(d => d.id === id);
      if (def) {
        console.log(`🏆 Desbloqueando conquista: ${def.title}`);
        const { error: insertError } = await supabase.from('conquistas_usuario').insert({
          usuario_id: userId,
          conquista_id: id
        });
        
        if (insertError) {
          console.error(`Erro ao inserir conquista ${id}:`, insertError);
          continue;
        }

        await addXP(userId, def.xp_reward, `Conquista: ${def.title}`);
      }
    }

    return toUnlock;
  } catch (error) {
    console.error('Error checking achievements:', error);
    return [];
  }
};
