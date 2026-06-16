import React from 'react';
import { supabase } from '@/src/lib/supabase';
import { 
  Download, 
  Search, 
  Trash2, 
  MessageCircle, 
  Globe, 
  Copy, 
  Check, 
  MoreVertical,
  Filter,
  ExternalLink,
  AlertTriangle,
  X,
  Grid
} from 'lucide-react';
import Papa from 'papaparse';
import { formatWhatsApp, cn } from '@/src/lib/utils';
import { motion, AnimatePresence } from 'motion/react';

import { useUser } from '../contexts/UserContext';
import { useGoogleSheets } from '../contexts/GoogleSheetsContext';

export default function MyLeads() {
  const { addXP } = useUser();
  const { 
    isConnected, 
    connectGoogle, 
    saveToActiveSheet,
    spreadsheetId
  } = useGoogleSheets();

  const [savingToSheets, setSavingToSheets] = React.useState<Record<string, boolean>>({});
  const [savedSheets, setSavedSheets] = React.useState<Record<string, boolean>>({});
  const [exportingAll, setExportingAll] = React.useState(false);

  const exportSingleToSheets = async (lead: any) => {
    if (savingToSheets[lead.id]) return;
    setSavingToSheets(prev => ({ ...prev, [lead.id]: true }));
    try {
      if (!isConnected) {
        const wantsToConnect = window.confirm('Você precisa conectar o Google Planilhas primeiro. Deseja realizar a conexão agora?');
        if (wantsToConnect) {
          const success = await connectGoogle();
          if (!success) {
            setSavingToSheets(prev => ({ ...prev, [lead.id]: false }));
            return;
          }
        } else {
          setSavingToSheets(prev => ({ ...prev, [lead.id]: false }));
          return;
        }
      }

      const formattedLead = {
        nome: lead.nome,
        nicho: lead.nicho,
        cidade: lead.cidade,
        estado: lead.estado,
        telefone: lead.telefone,
        site: lead.site,
        nota: lead.nota,
        avaliacoes: lead.avaliacoes,
        endereco: lead.endereco,
        status: lead.status || 'Novo',
      };

      const success = await saveToActiveSheet([formattedLead]);
      if (success) {
        setSavedSheets(prev => ({ ...prev, [lead.id]: true }));
      }
    } catch (e: any) {
      console.error(e);
      alert('Erro ao exportar para o Google Planilhas.');
    } finally {
      setSavingToSheets(prev => ({ ...prev, [lead.id]: false }));
    }
  };

  const exportAllToSheets = async () => {
    if (filteredLeads.length === 0) return;
    setExportingAll(true);
    try {
      if (!isConnected) {
        const wantsToConnect = window.confirm('Conecte sua conta Google primeiro para exportar os leads filtrados. Continuar para login?');
        if (wantsToConnect) {
          const success = await connectGoogle();
          if (!success) {
            setExportingAll(false);
            return;
          }
        } else {
          setExportingAll(false);
          return;
        }
      }

      const formattedLeads = filteredLeads.map(l => ({
        nome: l.nome,
        nicho: l.nicho,
        cidade: l.cidade,
        estado: l.estado,
        telefone: l.telefone,
        site: l.site,
        nota: l.nota,
        avaliacoes: l.avaliacoes,
        endereco: l.endereco,
        status: l.status || 'Novo',
      }));

      const success = await saveToActiveSheet(formattedLeads);
      if (success) {
        alert(`${formattedLeads.length} leads foram enviados com sucesso para sua planilha do Google Sheets!`);
        // Marca todos como exportados na sessão atual
        const newSaved: Record<string, boolean> = {};
        filteredLeads.forEach(l => {
          newSaved[l.id] = true;
        });
        setSavedSheets(prev => ({ ...prev, ...newSaved }));
      }
    } catch (e) {
      console.error(e);
      alert('Erro ao exportar leads.');
    } finally {
      setExportingAll(false);
    }
  };

  const [leads, setLeads] = React.useState<any[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [searchTerm, setSearchTerm] = React.useState('');
  const [statusFilter, setStatusFilter] = React.useState('Todos');
  const [copiedId, setCopiedId] = React.useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = React.useState<string | null>(null);

  const fetchData = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('leads')
        .select('*')
        .order('created_at', { ascending: false });
      
      if (error) {
        throw error;
      }
      setLeads(data || []);
      // Atualiza o backup no localStorage caso consiga conectar com sucesso
      if (data) {
        localStorage.setItem('prospecta_local_leads', JSON.stringify(data));
      }
    } catch (err) {
      console.warn('Erro ao obter leads do Supabase; carregando do localStorage local...', err);
      try {
        const localLeads = JSON.parse(localStorage.getItem('prospecta_local_leads') || '[]');
        setLeads(localLeads);
      } catch (e) {
        setLeads([]);
      }
    } finally {
      setLoading(false);
    }
  };

  React.useEffect(() => {
    fetchData();
  }, []);

  const handleExport = () => {
    const csv = Papa.unparse(leads);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    addXP(50, 'Exportou lista de leads (CSV)');
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `prospectae-leads-${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const updateStatus = async (id: string, status: string) => {
    try {
      // Tenta no Supabase
      const { error } = await supabase.from('leads').update({ status }).eq('id', id);
      
      // Se deu erro, tentamos no localStorage (ou se o Supabase não carregou inicialmente)
      if (error) {
        console.warn('Erro ao atualizar no Supabase, atualizando localmente...', error);
      }

      if (status === 'Fechado') {
        addXP(200, 'Qualificou lead para Sessão Estratégica');
      } else if (status === 'Contatado') {
        addXP(20, 'Iniciou contato com lead');
      }

      // Atualiza o estado
      setLeads(prev => {
        const updated = prev.map(l => l.id === id ? { ...l, status } : l);
        localStorage.setItem('prospecta_local_leads', JSON.stringify(updated));
        return updated;
      });
    } catch (err) {
      console.error('Erro inesperado ao atualizar status:', err);
      // Fallback local
      setLeads(prev => {
        const updated = prev.map(l => l.id === id ? { ...l, status } : l);
        localStorage.setItem('prospecta_local_leads', JSON.stringify(updated));
        return updated;
      });
    }
  };

  const [isDeleting, setIsDeleting] = React.useState<string | null>(null);

  const confirmDelete = (id: string) => {
    setConfirmDeleteId(id);
  };

  const handleConfirmDelete = async () => {
    if (!confirmDeleteId) return;
    
    const id = confirmDeleteId;
    setConfirmDeleteId(null);
    setIsDeleting(id);
    
    try {
      const { error } = await supabase.from('leads').delete().eq('id', id);
      
      if (error) {
        console.warn('Erro ao deletar no Supabase, removendo localmente...', error);
      }

      setLeads(prev => {
        const filtered = prev.filter(l => l.id !== id);
        localStorage.setItem('prospecta_local_leads', JSON.stringify(filtered));
        return filtered;
      });
      addXP(10, 'Removeu lead da lista');
    } catch (err) {
      console.error('Erro inesperado ao deletar lead:', err);
      setLeads(prev => {
        const filtered = prev.filter(l => l.id !== id);
        localStorage.setItem('prospecta_local_leads', JSON.stringify(filtered));
        return filtered;
      });
    } finally {
      setIsDeleting(null);
    }
  };

  const deleteLead = async (id: string) => {
    // Mantendo a função mas redirecionando para o modal
    confirmDelete(id);
  };

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const filteredLeads = leads.filter(lead => {
    const matchesSearch = lead.nome.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          lead.nicho.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          lead.cidade.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === 'Todos' || lead.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const statusColors: Record<string, string> = {
    'Novo': 'bg-blue-500/10 text-blue-500',
    'Contatado': 'bg-yellow-500/10 text-yellow-500',
    'Respondeu': 'bg-primary/10 text-primary',
    'Fechado': 'bg-green-500/10 text-green-500',
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold mb-2">Meus Leads</h1>
          <p className="text-gray-400">Gerencie e acompanhe sua funil de prospecção.</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <button 
            type="button"
            onClick={handleExport}
            className="flex items-center gap-2 px-5 py-2.5 bg-white/5 border border-white/10 hover:bg-white/10 rounded-xl font-bold transition-all text-sm"
          >
            <Download size={18} />
            Exportar CSV
          </button>

          <button 
            type="button"
            onClick={exportAllToSheets}
            disabled={exportingAll || filteredLeads.length === 0}
            className="flex items-center gap-2 px-5 py-2.5 bg-emerald-600/10 hover:bg-emerald-600/25 border border-emerald-500/20 text-emerald-400 rounded-xl font-bold transition-all text-sm disabled:opacity-40"
          >
            {exportingAll ? (
              <div className="w-4 h-4 border-2 border-emerald-500/30 border-t-emerald-500 rounded-full animate-spin" />
            ) : (
              <Grid size={18} />
            )}
            Sincronizar c/ Planilha
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="glass-card p-4 flex flex-col md:flex-row gap-4">
        <div className="relative flex-1">
          <input
            type="text"
            placeholder="Buscar por nome, nicho ou cidade..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-2 pl-10 outline-none focus:border-primary/50"
          />
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" size={18} />
        </div>
        <div className="flex items-center gap-2">
          <Filter size={18} className="text-gray-500" />
          <select 
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="bg-white/5 border border-white/10 rounded-lg px-4 py-2 outline-none focus:border-primary/50"
          >
            <option value="Todos">Todos os Status</option>
            <option value="Novo">Novo</option>
            <option value="Contatado">Contatado</option>
            <option value="Respondeu">Respondeu</option>
            <option value="Fechado">Fechado</option>
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="glass-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-white/5 text-gray-500 text-xs font-black uppercase tracking-wider">
              <tr>
                <th className="px-6 py-4">Nome / Empresa</th>
                <th className="px-6 py-4">Localização</th>
                <th className="px-6 py-4">Nicho</th>
                <th className="px-6 py-4">Contato</th>
                <th className="px-6 py-4">Status</th>
                <th className="px-6 py-4 text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {loading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <tr key={i} className="animate-pulse">
                    <td colSpan={6} className="px-6 py-8">
                       <div className="h-4 bg-white/5 rounded w-1/4 mb-2" />
                       <div className="h-2 bg-white/5 rounded w-1/2" />
                    </td>
                  </tr>
                ))
              ) : filteredLeads.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-20 text-center text-gray-500">
                    Nenhum lead encontrado com os filtros aplicados.
                  </td>
                </tr>
              ) : (
                filteredLeads.map((lead) => (
                  <tr key={lead.id} className="hover:bg-white/5 transition-colors group">
                    <td className="px-6 py-4">
                      <div className="font-bold">{lead.nome}</div>
                      {lead.site && (
                        <a href={`http://${lead.site}`} target="_blank" className="text-xs text-primary flex items-center gap-1 hover:underline">
                          < Globe size={10} /> {lead.site}
                        </a>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm">{lead.cidade} - {lead.estado}</div>
                      <div className="text-[10px] text-gray-500 truncate max-w-[150px]">{lead.endereco}</div>
                    </td>
                    <td className="px-6 py-4">
                      <span className="text-xs bg-white/5 px-2 py-1 rounded text-gray-400 font-medium">
                        {lead.nicho}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-mono">{lead.telefone}</span>
                        {lead.whatsapp && (
                          <div className="flex items-center gap-1">
                            <button 
                              onClick={() => copyToClipboard(formatWhatsApp(lead.whatsapp) || '', lead.id)}
                              className="text-gray-500 hover:text-green-500 transition-colors"
                              title="Copiar link WhatsApp"
                            >
                              {copiedId === lead.id ? <Check size={14} className="text-green-500" /> : <Copy size={14} />}
                            </button>
                            <a href={formatWhatsApp(lead.whatsapp) || ''} target="_blank" className="text-green-500">
                              <MessageCircle size={14} />
                            </a>
                          </div>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <select
                        value={lead.status}
                        onChange={(e) => updateStatus(lead.id, e.target.value)}
                        className={cn(
                          "text-xs font-bold px-2 py-1 rounded border-none outline-none cursor-pointer",
                          statusColors[lead.status]
                        )}
                      >
                        <option value="Novo">Novo</option>
                        <option value="Contatado">Contatado</option>
                        <option value="Respondeu">Respondeu</option>
                        <option value="Fechado">Fechado</option>
                      </select>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-3">
                        <button
                          type="button"
                          onClick={() => exportSingleToSheets(lead)}
                          disabled={savingToSheets[lead.id]}
                          className={cn(
                            "text-gray-500 transition-all hover:scale-105 active:scale-95 group-hover:opacity-100",
                            savedSheets[lead.id] ? "text-emerald-500 opacity-100" : "hover:text-green-500 opacity-0"
                          )}
                          title={savedSheets[lead.id] ? "Enviado para Google Planilhas" : "Enviar para Google Planilhas"}
                        >
                          {savedSheets[lead.id] ? (
                            <Check size={18} strokeWidth={3} className="text-emerald-500" />
                          ) : savingToSheets[lead.id] ? (
                            <div className="w-4 h-4 border-2 border-emerald-500/30 border-t-emerald-500 rounded-full animate-spin" />
                          ) : (
                            <Grid size={18} />
                          )}
                        </button>

                        <button 
                          type="button"
                          onClick={() => deleteLead(lead.id)}
                          disabled={isDeleting === lead.id}
                          className={cn(
                            "text-gray-500 hover:text-red-500 transition-all group-hover:opacity-100",
                            isDeleting === lead.id ? "opacity-100 cursor-wait" : "opacity-0"
                          )}
                        >
                          {isDeleting === lead.id ? (
                            <div className="w-4 h-4 border-2 border-red-500/30 border-t-red-500 rounded-full animate-spin" />
                          ) : (
                            <Trash2 size={18} />
                          )}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Custom Confirmation Modal */}
      <AnimatePresence>
        {confirmDeleteId && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setConfirmDeleteId(null)}
              className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            />
            
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="bg-[#121212] border border-white/10 rounded-[32px] p-8 max-w-md w-full relative z-[101] shadow-2xl overflow-hidden"
            >
              {/* Decorative background glow */}
              <div className="absolute -top-24 -right-24 w-48 h-48 bg-red-500/10 blur-[60px] rounded-full" />
              
              <div className="flex flex-col items-center text-center">
                <div className="w-16 h-16 bg-red-500/10 rounded-full flex items-center justify-center mb-6 border border-red-500/20">
                  <AlertTriangle className="text-red-500" size={32} />
                </div>
                
                <h3 className="text-2xl font-black text-white mb-3">Excluir Lead?</h3>
                <p className="text-gray-400 mb-8 leading-relaxed">
                  Esta ação é irreversível. Todas as informações associadas a este lead serão removidas permanentemente do seu funil.
                </p>
                
                <div className="flex gap-4 w-full">
                  <button
                    onClick={() => setConfirmDeleteId(null)}
                    className="flex-1 py-4 bg-white/5 border border-white/10 hover:bg-white/10 rounded-2xl font-bold transition-all text-gray-300"
                  >
                    Cancelar
                  </button>
                  <button
                    onClick={handleConfirmDelete}
                    className="flex-1 py-4 bg-red-500 hover:bg-red-600 text-white rounded-2xl font-black transition-all shadow-lg shadow-red-500/20"
                  >
                    Confirmar Exclusão
                  </button>
                </div>
              </div>

              <button 
                onClick={() => setConfirmDeleteId(null)}
                className="absolute top-6 right-6 text-gray-500 hover:text-white transition-colors"
              >
                <X size={20} />
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
