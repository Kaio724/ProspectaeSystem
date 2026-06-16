import React from 'react';
import { supabase } from '@/src/lib/supabase';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line
} from 'recharts';
import { TrendingUp, Target, MapPin, Briefcase, PieChart as PieChartIcon } from 'lucide-react';

export default function Reports() {
  const [data, setData] = React.useState<any[]>([]);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    async function fetchData() {
      try {
        const { data, error } = await supabase.from('leads').select('*');
        if (error) throw error;
        setData(data || []);
      } catch (err) {
        console.warn('Erro ao obter leads do Supabase nos Relatórios; carregando do localStorage...', err);
        try {
          const localLeads = JSON.parse(localStorage.getItem('prospecta_local_leads') || '[]');
          setData(localLeads);
        } catch (e) {
          setData([]);
        }
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, []);

  const nicheData = React.useMemo(() => {
    const counts: Record<string, number> = {};
    data.forEach(lead => {
      counts[lead.nicho] = (counts[lead.nicho] || 0) + 1;
    });
    return Object.entries(counts).map(([name, value]) => ({ name, value }));
  }, [data]);

  const cityData = React.useMemo(() => {
    const counts: Record<string, number> = {};
    data.forEach(lead => {
      counts[lead.cidade] = (counts[lead.cidade] || 0) + 1;
    });
    return Object.entries(counts)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 5);
  }, [data]);

  const timelineData = React.useMemo(() => {
    // Group leads by week
    const weeks: Record<string, number> = {};
    const now = new Date();
    
    // Last 4 weeks
    for (let i = 0; i < 4; i++) {
      const d = new Date();
      d.setDate(now.getDate() - (i * 7));
      const weekLabel = `Semana ${4 - i}`;
      weeks[weekLabel] = 0;
    }

    data.forEach(lead => {
      const leadDate = new Date(lead.created_at);
      const diffDays = Math.floor((now.getTime() - leadDate.getTime()) / (1000 * 60 * 60 * 24));
      const weekIndex = Math.floor(diffDays / 7);
      
      if (weekIndex >= 0 && weekIndex < 4) {
        const weekLabel = `Semana ${4 - weekIndex}`;
        weeks[weekLabel]++;
      }
    });

    return Object.entries(weeks)
      .map(([week, leads]) => ({ week, leads }))
      .sort((a, b) => a.week.localeCompare(b.week));
  }, [data]);

  const statusData = React.useMemo(() => {
    const counts: Record<string, number> = {
      'Novo': 0,
      'Contatado': 0,
      'Respondeu': 0,
      'Fechado': 0
    };
    data.forEach(lead => {
      if (counts[lead.status] !== undefined) {
        counts[lead.status]++;
      } else {
        counts[lead.status] = (counts[lead.status] || 0) + 1;
      }
    });
    return Object.entries(counts).map(([name, value]) => ({ name, value }));
  }, [data]);

  const totalLeads = data.length;
  const respondedLeads = data.filter(l => l.status === 'Respondeu' || l.status === 'Fechado').length;
  const responseRate = totalLeads > 0 ? ((respondedLeads / totalLeads) * 100).toFixed(1) : 0;

  const COLORS = ['#3b82f6', '#2563eb', '#60a5fa', '#1d4ed8', '#93c5fd'];
  const STATUS_COLORS = {
    'Novo': '#94a3b8',
    'Contatado': '#3b82f6',
    'Respondeu': '#f59e0b',
    'Fechado': '#32D74B'
  };

  if (loading) {
     return <div className="animate-pulse">Aguarde...</div>;
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold mb-2">Relatórios Analíticos</h1>
        <p className="text-gray-400">Dados estratégicos para otimizar suas campanhas de prospecção.</p>
      </div>

      {/* Main Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="glass-card p-6 bg-primary/5 border-primary/10">
          <Target className="text-primary mb-4" size={32} />
          <div className="text-3xl font-bold">{responseRate}%</div>
          <div className="text-sm text-gray-400">Taxa de Resposta Estimada</div>
        </div>
        <div className="glass-card p-6">
          <Briefcase className="text-blue-500 mb-4" size={32} />
          <div className="text-3xl font-bold">{nicheData.length}</div>
          <div className="text-sm text-gray-400">Nichos Diferentes</div>
        </div>
        <div className="glass-card p-6">
          <MapPin className="text-orange-500 mb-4" size={32} />
          <div className="text-3xl font-bold">{cityData.length}</div>
          <div className="text-sm text-gray-400">Cidades Prospectadas</div>
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-8">
        {/* Status Distribution */}
        <div className="glass-card p-6">
          <h3 className="font-bold mb-8 flex items-center gap-2">
            <PieChartIcon size={20} className="text-primary" />
            Status dos Leads
          </h3>
          <div className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={statusData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={100}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {statusData.map((entry, index) => (
                    <Cell 
                      key={`cell-${index}`} 
                      fill={STATUS_COLORS[entry.name as keyof typeof STATUS_COLORS] || COLORS[index % COLORS.length]} 
                      stroke="none" 
                    />
                  ))}
                </Pie>
                <Tooltip 
                  contentStyle={{ backgroundColor: '#1A1A1A', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px' }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="flex flex-wrap justify-center gap-4 mt-4">
            {statusData.map((entry, index) => (
              <div key={entry.name} className="flex items-center gap-1.5 text-xs text-gray-400">
                <div 
                  className="w-2 h-2 rounded-full" 
                  style={{ backgroundColor: STATUS_COLORS[entry.name as keyof typeof STATUS_COLORS] || COLORS[index % COLORS.length] }} 
                />
                {entry.name}: {entry.value}
              </div>
            ))}
          </div>
        </div>

        {/* Niche Distribution */}
        <div className="glass-card p-6">
          <h3 className="font-bold mb-8 flex items-center gap-2">
            <PieChartIcon size={20} className="text-primary" />
            Distribuição por Nicho
          </h3>
          <div className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={nicheData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={100}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {nicheData.map((_, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} stroke="none" />
                  ))}
                </Pie>
                <Tooltip 
                  contentStyle={{ backgroundColor: '#1A1A1A', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px' }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Weekly Progress */}
        <div className="glass-card p-6">
          <h3 className="font-bold mb-8 flex items-center gap-2">
            <TrendingUp size={20} className="text-primary" />
            Evolução Semanal
          </h3>
          <div className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={timelineData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#333" />
                <XAxis dataKey="week" stroke="#666" fontSize={12} axisLine={false} tickLine={false} />
                <YAxis stroke="#666" fontSize={12} axisLine={false} tickLine={false} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#1A1A1A', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px' }}
                />
                <Line 
                  type="monotone" 
                  dataKey="leads" 
                  stroke="#3b82f6" 
                  strokeWidth={3} 
                  dot={{ r: 4, fill: '#3b82f6', strokeWidth: 2, stroke: '#0D0D0D' }} 
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Top Cities */}
        <div className="lg:col-span-2 glass-card p-6">
           <h3 className="font-bold mb-8 flex items-center gap-2">
            <MapPin size={20} className="text-primary" />
            Top Cidades com Mais Leads
          </h3>
          <div className="h-[250px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={cityData} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#333" />
                <XAxis type="number" hide />
                <YAxis dataKey="name" type="category" stroke="#fff" fontSize={12} width={100} axisLine={false} tickLine={false} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#1A1A1A', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px' }}
                />
                <Bar dataKey="value" fill="#3b82f6" radius={[0, 4, 4, 0]} barSize={20} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
