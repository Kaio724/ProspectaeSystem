import React from 'react';
import { supabase } from '@/src/lib/supabase';
import { cn } from '@/src/lib/utils';
import { motion } from 'motion/react';
import { 
  Trophy, 
  Target, 
  Zap, 
  Star, 
  Award,
  Crown,
  ChevronRight,
  CheckCircle2,
  Lock,
  Globe,
  Settings,
  ShieldCheck,
  AlertTriangle,
  Trash2
} from 'lucide-react';
import { ACHIEVEMENT_DEFINITIONS, AchievementId } from '@/src/services/gamificationService';
import { useUser } from '@/src/contexts/UserContext';

export default function Achievements() {
  const { profile, loading: profileLoading, resetAccount } = useUser();
  const [unlockedAchievements, setUnlockedAchievements] = React.useState<Set<string>>(new Set());
  const [xpHistory, setXpHistory] = React.useState<any[]>([]);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    async function fetchData() {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const [unlockedRes, historyRes] = await Promise.all([
        supabase.from('conquistas_usuario').select('conquista_id').eq('usuario_id', user.id),
        supabase.from('xp_historico').select('*').eq('usuario_id', user.id).order('created_at', { ascending: false }).limit(10)
      ]);

      const unlockedSet = new Set(unlockedRes.data?.map(u => u.conquista_id) || []);
      setUnlockedAchievements(unlockedSet);
      setXpHistory(historyRes.data || []);
      setLoading(false);
    }
    fetchData();
  }, []);

  const getLevel = (xp: number) => {
    if (xp >= 10000) return { title: 'Lenda Imortal', color: 'text-yellow-500', bg: 'bg-yellow-500/10', next: 0, nextTitle: 'Nível Máximo' };
    if (xp >= 5000) return { title: 'Máquina de Vendas', color: 'text-red-500', bg: 'bg-red-500/10', next: 10000, nextTitle: 'Lenda' };
    if (xp >= 2000) return { title: 'Especialista', color: 'text-purple-500', bg: 'bg-purple-500/10', next: 5000, nextTitle: 'Máquina' };
    if (xp >= 500) return { title: 'Prospector', color: 'text-primary', bg: 'bg-primary/10', next: 2000, nextTitle: 'Especialista' };
    return { title: 'Iniciante', color: 'text-blue-500', bg: 'bg-blue-500/10', next: 500, nextTitle: 'Prospector' };
  };

  const getIcon = (id: string) => {
    switch(id) {
      case AchievementId.FIRST_LEAD: return Star;
      case AchievementId.TEN_CITIES: return Globe;
      case AchievementId.FIFTY_LEADS: return Target;
      case AchievementId.FECHADOR: return Crown;
      case AchievementId.SCRIPT_MASTER: return ShieldCheck;
      default: return Award;
    }
  };

  if (loading || profileLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] gap-4">
        <div className="w-12 h-12 border-4 border-primary/20 border-t-primary rounded-full animate-spin" />
        <p className="text-gray-400 font-medium animate-pulse">Sincronizando suas conquistas...</p>
      </div>
    );
  }

  const xp = profile?.xp_total || 0;
  const levelData = getLevel(xp);
  const progress = levelData.next > 0 ? (xp / levelData.next) * 100 : 100;

  return (
    <div className="space-y-8 pb-10">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold mb-2 tracking-tight">Evolução do Prospector</h1>
          <p className="text-gray-400 font-medium">Você ganha XP por cada ação estratégica que realiza no Saas.</p>
        </div>
        <div className="flex items-center gap-2 px-4 py-2 bg-white/5 border border-white/10 rounded-xl text-xs font-bold text-gray-400">
           <Zap size={14} className="text-primary" /> Multiplicador Atual: 1.0x
        </div>
      </div>

      {/* Level Header */}
      <div className="glass-card p-8 bg-gradient-to-br from-primary/10 via-black to-black relative overflow-hidden group">
        <div className="absolute right-[-100px] top-[-100px] h-64 w-64 bg-primary/20 blur-[120px] -z-10 rounded-full group-hover:scale-125 transition-transform duration-1000" />
        <div className="flex flex-col md:flex-row items-center gap-10">
          <div className={cn("w-28 h-28 rounded-[32px] flex items-center justify-center text-5xl font-black shadow-2xl relative", levelData.bg, levelData.color)}>
            {levelData.title.charAt(0)}
            <div className="absolute -bottom-2 -right-2 bg-black border border-white/10 w-10 h-10 rounded-full flex items-center justify-center text-sm">
               <Trophy size={16} />
            </div>
          </div>
          <div className="flex-1 space-y-6 text-center md:text-left">
            <div>
              <div className={cn("text-xs font-black uppercase tracking-[0.2em] mb-2", levelData.color)}>
                Nível Atual: {levelData.title}
              </div>
              <div className="text-5xl font-black tracking-tighter">{xp} <span className="text-xl text-gray-500 font-bold ml-1">XP ACUMULADOS</span></div>
            </div>
            <div className="space-y-3">
              <div className="flex justify-between text-[10px] font-black text-gray-500 uppercase tracking-widest">
                <span>Progresso para {levelData.nextTitle}</span>
                <span className="text-primary">{xp} / {levelData.next || 'MAX'} XP</span>
              </div>
              <div className="h-4 bg-white/5 rounded-full p-1 overflow-hidden border border-white/10">
                <motion.div 
                  initial={{ width: 0 }}
                  animate={{ width: `${progress}%` }}
                  className="h-full bg-primary rounded-full shadow-[0_0_15px_rgba(59,130,246,0.5)]"
                />
              </div>
            </div>
          </div>
          <div className="flex gap-4">
             <div className="glass-card-no-bg bg-white/5 border-white/10 p-5 rounded-2xl text-center min-w-[120px]">
                <div className="text-3xl font-black text-white">{unlockedAchievements.size}</div>
                <div className="text-[10px] text-gray-500 font-bold uppercase tracking-wider mt-1">Conquistas</div>
             </div>
             <div className="glass-card-no-bg bg-white/5 border-white/10 p-5 rounded-2xl text-center min-w-[120px]">
                <div className="text-3xl font-black text-gradient">#1</div>
                <div className="text-[10px] text-gray-500 font-bold uppercase tracking-wider mt-1">Sua Posição</div>
             </div>
          </div>
        </div>
      </div>

      <div className="grid lg:grid-cols-3 gap-8">
        {/* Badges List */}
        <div className="lg:col-span-2 space-y-6">
          <div className="flex items-center justify-between">
            <h3 className="text-xl font-bold flex items-center gap-2">
               <Trophy size={20} className="text-primary" />
               Galeria de Troféus
            </h3>
            <span className="text-xs font-bold text-gray-500 uppercase">
              {unlockedAchievements.size} de {ACHIEVEMENT_DEFINITIONS.length} Desbloqueados
            </span>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {ACHIEVEMENT_DEFINITIONS.map((item) => {
              const isUnlocked = unlockedAchievements.has(item.id);
              const Icon = getIcon(item.id);
              
              return (
                <div 
                  key={item.id} 
                  className={cn(
                    "p-5 rounded-2xl border transition-all flex items-center gap-5 group relative overflow-hidden",
                    isUnlocked 
                      ? "bg-white/5 border-white/10 hover:border-primary/50" 
                      : "bg-black/40 border-white/5 grayscale saturate-50 opacity-60"
                  )}
                >
                  {isUnlocked && (
                    <div className="absolute top-0 right-0 w-20 h-20 bg-primary/5 blur-2xl -z-10 group-hover:bg-primary/10 transition-colors" />
                  )}
                  
                  <div className={cn(
                    "w-14 h-14 rounded-2xl flex items-center justify-center transition-all duration-500", 
                    isUnlocked 
                      ? "bg-primary/20 text-primary group-hover:scale-110 shadow-lg shadow-primary/10" 
                      : "bg-white/5 text-gray-600"
                  )}>
                     <Icon size={28} strokeWidth={isUnlocked ? 2.5 : 2} />
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2 font-black text-sm uppercase tracking-tight">
                      {item.title}
                      {!isUnlocked && <Lock size={12} className="text-gray-600" />}
                    </div>
                    <p className="text-xs text-gray-500 leading-snug mt-1 font-medium">{item.desc}</p>
                    <div className="mt-2 text-[10px] font-bold text-primary flex items-center gap-1">
                       <Zap size={10} /> +{item.xp_reward} XP RECOMPENSA
                    </div>
                  </div>
                  {isUnlocked && (
                    <div className="bg-primary/10 p-1 rounded-full">
                       <CheckCircle2 size={24} className="text-primary" />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* XP Rules & History */}
        <div className="space-y-6">
          <div className="glass-card p-6 border-white/5">
             <h3 className="font-bold mb-5 flex items-center gap-2 text-xs uppercase tracking-[0.2em] text-gray-500">
               <Zap size={14} className="text-primary" /> Regras de Pontuação
             </h3>
             <div className="space-y-4">
                {[
                  { label: "Salvar Lead", xp: "+10", detail: "Prospecção ativa" },
                  { label: "Copiar Script", xp: "+5", detail: "Uso de inteligência" },
                  { label: "Exportar CSV", xp: "+50", detail: "Organização" },
                  { label: "Novo Contato", xp: "+20", detail: "Início do funil" },
                  { label: "Sessão Marcada", xp: "+200", detail: "Lead quente" },
                ].map((rule, i) => (
                  <div key={i} className="flex justify-between items-center group">
                    <div className="flex flex-col">
                      <span className="text-sm font-bold text-gray-200 group-hover:text-white transition-colors">{rule.label}</span>
                      <span className="text-[10px] text-gray-600 font-medium">{rule.detail}</span>
                    </div>
                    <span className="font-mono font-black text-primary text-sm flex items-center gap-1">
                       {rule.xp} <span className="text-[10px] text-gray-500">XP</span>
                    </span>
                  </div>
                ))}
             </div>
          </div>

          <div className="glass-card p-6 border-white/5 relative overflow-hidden">
             <div className="absolute inset-x-0 top-0 h-1 bg-primary/20" />
             <h3 className="font-bold mb-5 flex items-center gap-2 text-xs uppercase tracking-[0.2em] text-gray-500">
               Atividade Recente
             </h3>
             <div className="space-y-5">
               {xpHistory.length === 0 ? (
                 <div className="text-center py-6">
                    <p className="text-xs text-gray-600 font-medium">Nenhuma atividade de XP registrada ainda. Comece a prospectar para evoluir!</p>
                 </div>
               ) : (
                 xpHistory.map((h, i) => (
                   <div key={i} className="flex gap-3 group">
                     <div className="w-1 h-8 bg-white/10 group-hover:bg-primary transition-colors rounded-full" />
                     <div className="flex-1">
                        <div className="flex justify-between items-center mb-0.5">
                          <span className="text-xs font-bold text-gray-300 capitalize">{h.acao}</span>
                        </div>
                        <div className="flex justify-between items-center">
                           <span className="text-[10px] text-gray-600 font-medium">
                              {new Date(h.created_at).toLocaleDateString('pt-BR')} às {new Date(h.created_at).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
                           </span>
                           <span className="text-xs font-black text-primary">+{h.xp_ganho} XP</span>
                        </div>
                     </div>
                   </div>
                 ))
               )}
             </div>
          </div>
        </div>
      </div>

      {/* Danger Zone */}
      <div className="pt-10 border-t border-white/5">
        <div className="glass-card p-8 bg-red-500/5 border-red-500/10">
          <div className="flex flex-col md:flex-row items-center justify-between gap-8">
            <div>
              <h3 className="text-xl font-bold text-red-500 flex items-center gap-3">
                <AlertTriangle size={24} /> Zona Crítica: Reset de Dados
              </h3>
              <p className="text-sm text-gray-500 mt-2 max-w-xl leading-relaxed">
                Esta ação irá formatar permanentemente todos os dados vinculados à sua conta: 
                <strong> leads salvos, histórico de prospecção, medalhas conquistadas e XP acumulado</strong>. 
                Utilize apenas se desejar recomeçar sua jornada do zero.
              </p>
            </div>
            <button 
              onClick={() => {
                if (window.confirm('ATENÇÃO: Você está prestes a formatar todos os seus dados. Tem certeza que deseja apagar todos os leads, XP e conquistas permanentemente?')) {
                  resetAccount();
                }
              }}
              className="px-8 py-3 bg-red-600/10 text-red-500 border border-red-500/30 rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-red-600 hover:text-white transition-all flex items-center gap-2 active:scale-95 shadow-lg shadow-red-900/10"
            >
              <Trash2 size={18} /> Formatar Minha Conta
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
