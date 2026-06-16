import React from 'react';
import { supabase } from '@/src/lib/supabase';
import { Link } from 'react-router-dom';
import { 
  Users, 
  MessageCircle, 
  Globe, 
  Briefcase,
  TrendingUp,
  Clock
} from 'lucide-react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  Cell
} from 'recharts';
import { cn } from '@/src/lib/utils';


import { useUser } from '../contexts/UserContext';

export default function Dashboard() {
  const { profile } = useUser();
  const [stats, setStats] = React.useState({
    totalLeads: 0,
    whatsappLeads: 0,
    cities: 0,
    niches: 0
  });
  const [chartData, setChartData] = React.useState<any[]>([]);
  const [recentLeads, setRecentLeads] = React.useState<any[]>([]);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    async function fetchData() {
      let leads: any[] = [];
      try {
        // Fetch all leads for current user calculation
        const { data: allLeads, error } = await supabase
          .from('leads')
          .select('*');

        if (error) {
          throw error;
        }
        leads = allLeads || [];
      } catch (err) {
        console.warn('Erro ao obter leads do Supabase no Dashboard; usando localStorage como fallback:', err);
        try {
          leads = JSON.parse(localStorage.getItem('prospecta_local_leads') || '[]');
        } catch (e) {
          leads = [];
        }
      }

      // Calculate Stats
      const whatsappLeads = leads.filter(l => l.whatsapp).length;
      const uniqueCities = new Set(leads.map(l => l.cidade)).size;
      const uniqueNiches = new Set(leads.map(l => l.nicho)).size;

      // Process Chart Data (Last 7 days)
      const dayNames = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
      const last7Days = Array.from({ length: 7 }, (_, i) => {
        const d = new Date();
        d.setDate(d.getDate() - i);
        return d;
      }).reverse();

      const newChartData = last7Days.map(date => {
        const dateStr = date.toISOString().split('T')[0];
        const count = leads.filter(l => {
          const createdAtStr = l.created_at || new Date().toISOString();
          return createdAtStr.startsWith(dateStr);
        }).length;
        return {
          name: dayNames[date.getDay()],
          leads: count,
          isToday: dateStr === new Date().toISOString().split('T')[0]
        };
      });

      // Recent leads (already fetched 5 above in original code, but let's use the local data for speed)
      const recent = [...leads].sort((a, b) => {
        const timeB = new Date(b.created_at || 0).getTime();
        const timeA = new Date(a.created_at || 0).getTime();
        return timeB - timeA;
      }).slice(0, 5);

      setStats({
        totalLeads: leads.length,
        whatsappLeads,
        cities: uniqueCities,
        niches: uniqueNiches
      });
      setChartData(newChartData);
      setRecentLeads(recent);
      setLoading(false);
    }

    fetchData();

    // Set up realtime
    const channel = supabase.channel('leads-changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'leads' }, () => {
        fetchData();
      })
      .subscribe();

    return () => { channel.unsubscribe(); };
  }, []);

  const cards = [
    { label: 'Total de Leads', value: stats.totalLeads, icon: Users, color: 'text-blue-500' },
    { label: 'Leads com WhatsApp', value: stats.whatsappLeads, icon: MessageCircle, color: 'text-primary' },
    { label: 'Cidades Rastradas', value: stats.cities, icon: Globe, color: 'text-orange-500' },
    { label: 'Nichos Trabalhados', value: stats.niches, icon: Briefcase, color: 'text-purple-500' },
  ];

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] gap-4">
        <div className="w-12 h-12 border-4 border-primary/20 border-t-primary rounded-full animate-spin" />
        <p className="text-gray-400 font-medium animate-pulse">Carregando dados reais...</p>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold mb-2">Resumo Geral</h1>
        <p className="text-gray-400">Acompanhe seu progresso e resultados em tempo real.</p>
      </div>

      {/* Metric Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {cards.map((card, i) => (
          <div key={i} className="bg-card border border-line p-6 rounded-2xl hover:border-primary/40 transition-all">
            <div className="flex items-center justify-between mb-4">
              <div className={cn("p-2 bg-white/5 rounded-lg", card.color)}><card.icon size={20} /></div>
              <span className="text-[10px] font-black text-text-muted uppercase tracking-widest">Tempo Real</span>
            </div>
            <div className="text-3xl font-extrabold tracking-tight">{card.value}</div>
            <div className="text-xs font-bold text-text-muted mt-1 uppercase tracking-tight">{card.label}</div>
          </div>
        ))}
      </div>

      {/* Gamification Quick Stats */}
      <div className="glass-card p-6 bg-gradient-to-r from-primary/10 via-black to-black border-primary/20">
         <div className="flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="flex items-center gap-4">
               <div className="w-16 h-16 bg-primary/20 rounded-2xl flex items-center justify-center text-primary border border-primary/20 shadow-lg shadow-primary/10">
                  <TrendingUp size={32} />
               </div>
               <div>
                  <h4 className="text-lg font-bold">Nível de Performance: {profile?.xp_total >= 500 ? 'Prospector Elite' : 'Iniciante'}</h4>
                  <p className="text-sm text-gray-500">Você já acumulou <span className="text-primary font-bold">{profile?.xp_total || 0} XP</span> prospecção estratégica.</p>
               </div>
            </div>
            <div className="flex-1 max-w-md w-full">
               <div className="flex justify-between text-[10px] font-black text-gray-500 uppercase mb-2">
                  <span>Progresso para o próximo nível</span>
                  <span>{profile?.xp_total || 0} / 500 XP</span>
               </div>
               <div className="h-2 bg-white/5 rounded-full overflow-hidden border border-white/5">
                  <div 
                    className="h-full bg-primary rounded-full transition-all duration-1000" 
                    style={{ width: `${Math.min(((profile?.xp_total || 0) / 500) * 100, 100)}%` }}
                  />
               </div>
            </div>
            <Link to="/conquistas" className="px-6 py-2.5 bg-primary text-black font-bold rounded-xl hover:brightness-110 transition-all text-sm whitespace-nowrap">
               Minhas Conquistas
            </Link>
         </div>
      </div>

      <div className="grid lg:grid-cols-3 gap-8">
        {/* Chart */}
        <div className="lg:col-span-2 bg-card border border-line p-8 rounded-2xl">
          <div className="flex items-center justify-between mb-10">
            <div className="flex items-center gap-2">
              <TrendingUp size={18} className="text-primary" />
              <h3 className="font-extrabold text-lg tracking-tight">Desempenho da Semana</h3>
            </div>
          </div>
          <div className="h-[300px]">
             <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#333" />
                  <XAxis 
                    dataKey="name" 
                    axisLine={false} 
                    tickLine={false} 
                    tick={{ fill: '#666', fontSize: 12 }}
                  />
                  <YAxis 
                    axisLine={false} 
                    tickLine={false} 
                    tick={{ fill: '#666', fontSize: 12 }}
                  />
                  <Tooltip 
                    cursor={{ fill: 'rgba(255,255,255,0.05)' }}
                    contentStyle={{ backgroundColor: '#1A1A1A', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px' }}
                  />
                  <Bar dataKey="leads" radius={[4, 4, 0, 0]}>
                    {chartData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.isToday ? '#3b82f6' : '#333'} />
                    ))}
                  </Bar>
                </BarChart>
             </ResponsiveContainer>
          </div>
        </div>

        {/* Recent Leads */}
        <div className="glass-card p-6">
          <div className="flex items-center gap-2 mb-6">
            <Clock size={20} className="text-primary" />
            <h3 className="font-bold">Últimos Leads</h3>
          </div>
          <div className="space-y-4">
            {recentLeads.length === 0 ? (
              <div className="text-center py-10 text-gray-500 text-sm">
                Nenhum lead salvo ainda.
              </div>
            ) : (
              recentLeads.map((lead, i) => (
                <div key={i} className="flex items-center justify-between p-3 rounded-lg hover:bg-white/5 transition-colors border border-white/5">
                  <div className="min-w-0">
                    <div className="font-bold text-sm truncate">{lead.nome}</div>
                    <div className="text-xs text-gray-500">{lead.nicho}</div>
                  </div>
                  <div className="text-xs font-bold text-primary bg-primary/10 px-2 py-1 rounded">
                    {lead.status}
                  </div>
                </div>
              ))
            )}
          </div>
          <button className="w-full mt-6 py-2 text-sm font-bold text-primary hover:underline">
            Ver Todos os Leads
          </button>
        </div>
      </div>
    </div>
  );
}
