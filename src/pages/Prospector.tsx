import React from 'react';
import { supabase } from '@/src/lib/supabase';
import { importLibrary, setOptions } from '@googlemaps/js-api-loader';
import { 
  Search, 
  MapPin, 
  Filter, 
  Loader2, 
  MessageCircle, 
  Globe, 
  Star, 
  CheckCircle2, 
  Plus,
  Save,
  ChevronRight,
  ChevronDown,
  Calendar,
  DollarSign,
  Grid,
  ExternalLink
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { formatWhatsApp, cn } from '@/src/lib/utils';
import { useGoogleSheets } from '../contexts/GoogleSheetsContext';

const NICHES = [
  "Clínicas Médicas", "Clínicas Estéticas", "Odontologia", "Academias", 
  "Pet Shops", "Restaurantes", "Lanchonetes", "Pizzarias", "Advocacia", 
  "Imobiliárias", "Salões de Beleza", "Barbearias", "Auto Centers", 
  "Concessionárias", "Auto Escolas", "Peças Automotivas", "Venda de Veículos",
  "Escolas", "Cursos Livres", "Contadores", "Fotógrafos", 
  "Assistências Técnicas", "Lojas Físicas", "Fisioterapia", "Construtoras", 
  "Reformas e Decoração", "Agências de Viagem", "Eventos e Buffets", 
  "Farmácias", "Óticas", "Clínicas Veterinárias", "Psicólogos e Terapeutas", 
  "Nutricionistas", "Engenheiros e Arquitetos"
];

const STATES = [
  "AC", "AL", "AP", "AM", "BA", "CE", "DF", "ES", "GO", "MA", "MT", "MS", "MG", 
  "PA", "PB", "PR", "PE", "PI", "RJ", "RN", "RS", "RO", "RR", "SC", "SP", "SE", "TO"
];

import { useUser } from '../contexts/UserContext';

export default function Prospector() {
  const { addXP, profile } = useUser();
  const { 
    isConnected, 
    googleUser, 
    spreadsheetId, 
    connectGoogle, 
    connectCustomGoogle,
    disconnectGoogle, 
    createSheetsTable, 
    saveToActiveSheet,
    setManualSpreadsheetId,
    loadingAuth
  } = useGoogleSheets();

  const [savingToSheets, setSavingToSheets] = React.useState<Record<string, boolean>>({});
  const [savedSheets, setSavedSheets] = React.useState<Record<string, boolean>>({});
  const [manualSheetId, setManualSheetId] = React.useState('');
  const [showSheetSettings, setShowSheetSettings] = React.useState(false);
  const [customClientIdInput, setCustomClientIdInput] = React.useState(
    localStorage.getItem('prospecta_custom_google_client_id') || ''
  );
  const [showCustomAuthModal, setShowCustomAuthModal] = React.useState(false);

  React.useEffect(() => {
    if (spreadsheetId) {
      setManualSheetId(spreadsheetId);
    }
  }, [spreadsheetId]);

  const exportSingleLead = async (lead: any) => {
    if (savingToSheets[lead.id]) return;
    setSavingToSheets(prev => ({ ...prev, [lead.id]: true }));
    try {
      if (!isConnected) {
        const wantsToConnect = window.confirm('Deseja conectar sua conta Google para salvar o lead aprovado diretamente no Google Planilhas?');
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
        status: 'Novo',
      };

      const success = await saveToActiveSheet([formattedLead]);
      if (success) {
        setSavedSheets(prev => ({ ...prev, [lead.id]: true }));
      }
    } catch (e: any) {
      console.error(e);
      alert('Erro ao exportar lead para o Google Planilhas.');
    } finally {
      setSavingToSheets(prev => ({ ...prev, [lead.id]: false }));
    }
  };

  const [niche, setNiche] = React.useState('');
  const [state, setState] = React.useState('');
  const [city, setCity] = React.useState('');
  const [loading, setLoading] = React.useState(false);
  const [results, setResults] = React.useState<any[]>([]);

  const [savingAll, setSavingAll] = React.useState(false);
  const [placesService, setPlacesService] = React.useState<google.maps.places.PlacesService | null>(null);
  const [apiStatus, setApiStatus] = React.useState<'loading' | 'ready' | 'error' | 'missing_key'>('loading');

  // New states for advanced filters
  const [showAdvancedFilters, setShowAdvancedFilters] = React.useState(false);
  const [filterMinRating, setFilterMinRating] = React.useState(0);
  const [filterHasSite, setFilterHasSite] = React.useState(false);
  const [filterHasInsta, setFilterHasInsta] = React.useState(false);

  // Filtered results memo
  const filteredResults = React.useMemo(() => {
    return results.filter(lead => {
      if (filterHasSite && !lead.site) return false;
      if (parseFloat(lead.nota) < filterMinRating) return false;
      const isInsta = lead.site?.toLowerCase().includes('instagram.com');
      if (filterHasInsta && !isInsta) return false;
      
      return true;
    });
  }, [results, filterMinRating, filterHasSite, filterHasInsta]);

  const ensureUrl = (url: string) => {
    if (!url) return '';
    let cleaned = url.trim();
    // Fix common mistakes like http// or https//
    cleaned = cleaned.replace(/^(https?)\/\/+/, '$1://');
    
    // If it starts with // (protocol relative), add https:
    if (cleaned.startsWith('//')) {
      cleaned = 'https:' + cleaned;
    }
    
    // If it doesn't have a protocol at all, add https://
    if (!/^https?:\/\//i.test(cleaned)) {
      cleaned = 'https://' + cleaned;
    }
    
    return cleaned;
  };

  React.useEffect(() => {
    const initPlaces = async () => {
      const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;
      
      if (!apiKey || apiKey === 'your-google-maps-api-key' || apiKey.length < 10) {
        setApiStatus('missing_key');
        console.warn('⚠️ Google Maps API Key ausente ou inválida.');
        return;
      }

      try {
        setOptions({
          key: apiKey,
          v: 'weekly',
        });

        const { PlacesService } = await importLibrary('places') as google.maps.PlacesLibrary;
        const service = new PlacesService(document.createElement('div'));
        setPlacesService(service);
        setApiStatus('ready');
        console.log('✅ Google Places API pronta.');
      } catch (err) {
        console.error('❌ Erro ao carregar Google Maps API:', err);
        setApiStatus('error');
      }
    };

    initPlaces();
  }, []);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!(niche && state && city)) {
      alert('Por favor, preencha o Nicho, Estado e Cidade.');
      return;
    }

    if (!placesService) {
      if (apiStatus === 'missing_key') {
        alert('Chave de API do Google Maps não configurada. Por favor, adicione VITE_GOOGLE_MAPS_API_KEY nas configurações.');
      } else if (apiStatus === 'error') {
        alert('Houve um erro ao carregar o serviço do Google Maps. Tente recarregar a página.');
      } else if (apiStatus === 'loading') {
        alert('O serviço do Google Maps ainda está carregando. Aguarde um momento.');
      }
      return;
    }

    setLoading(true);
    setResults([]);

    const query = `${niche} em ${city}, ${state}`;
    console.log('Iniciando busca para:', query);

    try {
      const request: google.maps.places.TextSearchRequest = {
        query,
      };

      const searchResults = await new Promise<any[]>((resolve) => {
        placesService.textSearch(request, (results, status) => {
          if (status === google.maps.places.PlacesServiceStatus.OK && results) {
            resolve(results);
          } else {
            console.warn('Google Places Status:', status);
            resolve([]);
          }
        });
      });

      const enrichedResults = await Promise.all(
        searchResults.slice(0, 15).map(async (place) => {
          return new Promise((resolve) => {
            placesService.getDetails(
              { placeId: place.place_id as string, fields: ['name', 'formatted_address', 'formatted_phone_number', 'website', 'rating', 'user_ratings_total'] },
              (details, status) => {
                if (status === google.maps.places.PlacesServiceStatus.OK && details) {
                  resolve({
                    id: place.place_id,
                    nome: details.name || place.name,
                    endereco: details.formatted_address || place.formatted_address,
                    cidade: city,
                    estado: state,
                    nicho: niche,
                    telefone: details.formatted_phone_number || 'Não informado',
                    site: ensureUrl(details.website || ''),
                    nota: details.rating?.toFixed(1) || '0.0',
                    avaliacoes: details.user_ratings_total || 0,
                    hasWhatsapp: details.formatted_phone_number ? true : false,
                    saved: false
                  });
                } else {
                  resolve({
                    id: place.place_id,
                    nome: place.name,
                    endereco: place.formatted_address,
                    cidade: city,
                    estado: state,
                    nicho: niche,
                    telefone: 'Não informado',
                    site: '',
                    nota: place.rating?.toFixed(1) || '0.0',
                    avaliacoes: place.user_ratings_total || 0,
                    hasWhatsapp: false,
                    saved: false
                  });
                }
              }
            );
          });
        })
      );

      setResults(enrichedResults);
      if (enrichedResults.length === 0) {
        alert('Nenhum resultado encontrado. Tente ajustar os termos.');
      }
    } catch (error) {
      console.error('Erro na prospecção Maps:', error);
    } finally {
      setLoading(false);
    }
  };

  const [savingLeads, setSavingLeads] = React.useState<Record<string, boolean>>({});

  const saveLead = async (lead: any) => {
    if (savingLeads[lead.id]) return;
    
    setSavingLeads(prev => ({ ...prev, [lead.id]: true }));
    try {
      const usuarioId = profile?.id || "00000000-0000-0000-0000-000000000000";
      console.log('Tentando salvar lead:', lead.nome, 'ID do Usuário:', usuarioId);

      const novoLead = {
        id: lead.id || Math.random().toString(36).substring(2, 11),
        usuario_id: usuarioId,
        nome: lead.nome,
        endereco: lead.endereco || '',
        cidade: lead.cidade || '',
        estado: lead.estado || '',
        nicho: lead.nicho || '',
        telefone: lead.telefone || 'Não informado',
        whatsapp: lead.hasWhatsapp ? lead.telefone : null,
        site: lead.site || '',
        nota: lead.nota || '0.0',
        avaliacoes: lead.avaliacoes || 0,
        status: 'Novo',
        created_at: new Date().toISOString()
      };

      // 1. Tenta salvar no Supabase
      let salvouNoSupabase = false;
      try {
        const { error } = await supabase.from('leads').insert(novoLead);
        if (!error) {
          salvouNoSupabase = true;
          console.log('Lead salvo com sucesso no Supabase!');
        } else {
          console.warn('Erro retornado pelo Supabase:', error.message);
        }
      } catch (err) {
        console.warn('Erro ao conectar ao Supabase para salvar lead:', err);
      }

      // 2. Sempre salvamos também no localStorage como backup/modo local
      try {
        const localLeads = JSON.parse(localStorage.getItem('prospecta_local_leads') || '[]');
        // Evita duplicados locais
        if (!localLeads.some((l: any) => l.nome === lead.nome && l.nicho === lead.nicho)) {
          localLeads.push(novoLead);
          localStorage.setItem('prospecta_local_leads', JSON.stringify(localLeads));
        }
      } catch (e) {
        console.error('Erro ao salvar no localStorage:', e);
      }

      console.log('Lead salvo com sucesso localmente ou no cloud:', lead.nome);
      // Gamification
      await addXP(10, `Salvou lead: ${lead.nome}`);
      
      // Visual feedback
      setResults(prev => prev.map(r => r.id === lead.id ? { ...r, saved: true } : r));
    } catch (err) {
      console.error('Erro inesperado ao salvar lead:', err);
    } finally {
      setSavingLeads(prev => ({ ...prev, [lead.id]: false }));
    }
  };

  const saveAllLeads = async () => {
    if (results.length === 0) return;
    setSavingAll(true);
    let count = 0;
    try {
      for (const lead of results) {
        if (!lead.saved) {
          await saveLead(lead);
          count++;
        }
      }
      if (count > 0) {
        alert(`${count} leads foram salvos com sucesso!`);
      } else {
        alert('Todos os leads já estavam salvos.');
      }
    } catch (error) {
      console.error('Erro ao salvar todos os leads:', error);
      alert('Ocorreu um erro ao salvar alguns leads.');
    } finally {
      setSavingAll(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h1 className="text-3xl font-extrabold mb-1 tracking-tight">Prospector Inteligente</h1>
          <p className="text-text-muted text-sm">Encontre leads qualificados em segundos usando inteligência de localização.</p>
        </div>

        <div className="flex gap-2">
           <button 
             onClick={saveAllLeads}
             disabled={savingAll || results.length === 0}
             className="px-5 py-2.5 bg-card border border-line text-xs font-bold rounded-lg hover:text-white transition-all disabled:opacity-30"
           >
             {savingAll ? <Loader2 className="animate-spin" size={16} /> : <Save size={16} className="inline mr-2" />}
             Salvar Todos
           </button>
        </div>
      </div>

      {/* Barra de Integração com Google Sheets */}
      <div className="bg-card border border-line p-4 md:p-5 rounded-2xl flex flex-col md:flex-row md:items-center justify-between gap-4 animate-fade-in">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-green-500/10 text-green-500 flex items-center justify-center font-bold text-lg">
            田
          </div>
          <div>
            <h3 className="font-bold text-sm leading-snug">Conexão com Google Planilhas</h3>
            <p className="text-xs text-text-muted mt-0.5">
              {!isConnected 
                ? "Conecte sua conta Google para salvar os leads diretamente em uma planilha." 
                : `Conectado como ${googleUser?.email || 'Usuário Google'}.`}
            </p>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
          {!isConnected ? (
            <>
              <button
                type="button"
                onClick={connectGoogle}
                disabled={loadingAuth}
                className="px-4 py-2 bg-green-600 text-white hover:bg-green-500 font-bold text-xs rounded-lg transition-all flex items-center gap-2 cursor-pointer shadow-lg shadow-green-600/10 active:scale-95 text-center justify-center"
              >
                Conexão Padrão
              </button>
              <button
                type="button"
                onClick={() => setShowCustomAuthModal(true)}
                className="px-3.5 py-2 bg-white/5 hover:bg-white/10 border border-line text-emerald-400 hover:text-emerald-300 text-xs font-bold rounded-lg transition-all flex items-center gap-1.5 text-center justify-center active:scale-95 cursor-pointer"
              >
                Conectar grupoinfluxo@gmail.com (Erro 403 Bypass) 🔑
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => setShowSheetSettings(!showSheetSettings)}
                className="px-3.5 py-2 border border-line text-xs font-bold rounded-lg hover:bg-white/5 transition-all text-text-muted hover:text-white flex items-center gap-1.5"
              >
                Configurar Planilha
              </button>
              <button
                type="button"
                onClick={disconnectGoogle}
                className="px-3 py-2 border border-red-500/10 text-red-500/80 hover:text-red-500 hover:bg-red-500/10 text-xs font-bold rounded-lg transition-all"
              >
                Desconectar
              </button>
            </>
          )}
        </div>
      </div>

      {/* Modal / Painel de Configuração de Credenciais Próprias (Google Client ID) */}
      <AnimatePresence>
        {showCustomAuthModal && (
          <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-[#0D0F16] border border-line rounded-2xl w-full max-w-2xl overflow-hidden max-h-[90vh] flex flex-col shadow-2xl"
            >
              <div className="p-5 border-b border-line flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <span className="text-xl">🔑</span>
                  <h3 className="font-extrabold text-sm text-white uppercase tracking-wider">
                    Conectar seu projeto Google (grupoinfluxo@gmail.com)
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setShowCustomAuthModal(false)}
                  className="text-text-muted hover:text-white transition-all text-sm font-bold bg-white/5 hover:bg-white/10 w-8 h-8 rounded-full flex items-center justify-center"
                >
                  ✕
                </button>
              </div>

              <div className="p-6 overflow-y-auto space-y-5 text-sm leading-relaxed text-text">
                <div className="bg-emerald-500/10 border border-emerald-500/20 rounded-xl p-4 text-emerald-400 text-xs">
                  <p className="font-bold mb-1">💡 Bypasse de Erros de Verificação (Erro 403 / access_denied)</p>
                  O ambiente padrão do sandbox do app está limitado aos testadores registrados pelo desenvolvedor.
                  Utilizando o seu próprio <strong>Client ID do Google Cloud</strong>, seu e-mail <strong>grupoinfluxo@gmail.com</strong> poderá logar e gravar os dados diretamente no seu Google Planilhas sem limitações!
                </div>

                <div className="space-y-3">
                  <h4 className="font-bold text-white text-xs uppercase tracking-wider">Passo a Passo Rápido (Menos de 2 minutos):</h4>
                  <ol className="list-decimal list-inside space-y-2 text-xs text-text-muted">
                    <li>
                      Acesse o <a href="https://console.cloud.google.com/apis/credentials" target="_blank" rel="noreferrer" className="text-primary hover:underline font-bold inline-flex items-center gap-1">Google Cloud Console <ExternalLink size={10} /></a> logado na conta <strong>grupoinfluxo@gmail.com</strong>.
                    </li>
                    <li>
                      Crie um projeto novo. Vá em <strong>Tela de Consentimento OAuth</strong> (OAuth Consent Screen), configure como tipo <strong>Externo</strong> e preencha as informações básicas.
                    </li>
                    <li>
                      Adicione seu e-mail <strong>grupoinfluxo@gmail.com</strong> na área de <strong>Usuários de Teste (Test Users)</strong> do projeto.
                    </li>
                    <li>
                      Vá em <strong>Credenciais</strong> &gt; Clique em <strong>Criar Credenciais</strong> &gt; <strong>ID do cliente OAuth</strong>.
                    </li>
                    <li>
                      Selecione Tipo de Aplicativo: <strong className="text-white">Aplicativo da Web</strong>.
                    </li>
                    <li>
                      Adicione em <strong>Origens JavaScript autorizadas</strong>:<br />
                      <code className="bg-white/5 border border-line px-1.5 py-0.5 rounded text-primary block mt-1 font-mono">{window.location.origin}</code>
                    </li>
                    <li>
                      Adicione em <strong>URIs de redirecionamento autorizados</strong>:<br />
                      <code className="bg-white/5 border border-line px-1.5 py-0.5 rounded text-primary block mt-1 font-mono">{window.location.origin}/oauth-callback</code>
                    </li>
                    <li>
                      Clique em Criar, copie o <strong>ID do cliente (Client ID)</strong> gerado e cole-o logo abaixo!
                    </li>
                  </ol>
                </div>

                <div className="space-y-2 pt-2 border-t border-line">
                  <label className="text-[10px] font-black text-text-muted uppercase tracking-wider block">ID do Cliente Google (Google Client ID)</label>
                  <input
                    type="text"
                    placeholder="Ex: 1234567890-abcdefg.apps.googleusercontent.com"
                    value={customClientIdInput}
                    onChange={(e) => setCustomClientIdInput(e.target.value)}
                    className="w-full bg-white/5 border border-line rounded-lg px-3.5 py-2.5 text-xs outline-none focus:border-primary transition-all text-white font-mono"
                  />
                </div>
              </div>

              <div className="p-6 border-t border-line bg-white/[0.01] flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setShowCustomAuthModal(false)}
                  className="px-4 py-2 border border-line text-xs font-bold rounded-lg hover:bg-white/5 transition-all text-text-muted hover:text-white"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (!customClientIdInput.trim()) {
                      alert('Por favor, insira um Client ID válido!');
                      return;
                    }
                    connectCustomGoogle(customClientIdInput.trim());
                    setShowCustomAuthModal(false);
                  }}
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-lg transition-all shadow-lg active:scale-95"
                >
                  Conectar agora mesmo 🚀
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Opções extras da planilha se estiver conectada */}
      {isConnected && showSheetSettings && (
        <motion.div 
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-card border border-line p-5 rounded-2xl space-y-4"
        >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <label className="text-[10px] font-black text-text-muted uppercase tracking-wider block">ID da Planilha Ativa</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="Cole o ID da planilha do Google Sheets"
                  value={manualSheetId}
                  onChange={(e) => setManualSheetId(e.target.value)}
                  className="flex-1 bg-white/5 border border-line rounded-lg px-3.5 py-1.5 text-xs outline-none focus:border-primary transition-all text-white font-mono"
                />
                <button
                  type="button"
                  onClick={() => {
                    setManualSpreadsheetId(manualSheetId);
                    alert('ID da planilha atualizado com sucesso!');
                  }}
                  className="px-3.5 py-1.5 bg-primary text-black font-extrabold text-xs rounded-lg hover:brightness-110 active:scale-95 transition-all"
                >
                  Salvar ID
                </button>
              </div>
              <p className="text-[10px] text-text-muted">
                Opcional. Se deixado vazio, criaremos uma planilha nova no seu Drive automaticamente ao exportar.
              </p>
            </div>

            <div className="space-y-4 flex flex-col justify-end">
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={async () => {
                     try {
                       const newId = await createSheetsTable();
                       setManualSheetId(newId);
                       alert(`Nova planilha criada com sucesso no seu Google Drive!\nID: ${newId}`);
                     } catch (e) {
                       alert('Erro ao criar planilha.');
                     }
                  }}
                  className="px-4 py-2 bg-green-500/15 border border-green-500/20 hover:bg-green-500/20 text-green-500 font-bold text-xs rounded-lg transition-all flex items-center gap-1.5"
                >
                  Criar Nova Planilha Automatizada
                </button>
                {spreadsheetId && (
                  <a
                    href={`https://docs.google.com/spreadsheets/d/${spreadsheetId}`}
                    target="_blank"
                    rel="noreferrer"
                    className="px-4 py-2 bg-white/5 border border-line hover:bg-white/10 text-xs font-bold rounded-lg transition-all flex items-center gap-1.5 hover:text-primary"
                  >
                    Abrir Planilha <ExternalLink size={12} />
                  </a>
                )}
              </div>
            </div>
          </div>
        </motion.div>
      )}

      {/* Search Form */}
      <div className="bg-card border border-line p-5 rounded-2xl">
        <form onSubmit={handleSearch} className="grid grid-cols-1 md:grid-cols-[1fr_1fr_1fr_auto] gap-4 items-end">
            <div className="space-y-1.5 focus-within:text-primary transition-colors">
              <label className="text-[10px] font-black text-text-muted uppercase tracking-wider px-1">Nicho de Mercado</label>
              <div className="relative group">
                <select 
                  value={niche}
                  onChange={(e) => setNiche(e.target.value)}
                  className="w-full bg-white/5 border border-line rounded-lg px-4 py-2.5 text-sm outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all appearance-none cursor-pointer hover:bg-white/10"
                  required
                >
                  <option value="" disabled className="bg-card">Selecione o nicho</option>
                  {NICHES.map(n => <option key={n} value={n} className="bg-card">{n}</option>)}
                </select>
                <div className="absolute right-3.5 top-1/2 -translate-y-1/2 text-text-muted pointer-events-none group-focus-within:text-primary transition-colors">
                  <ChevronDown size={14} />
                </div>
              </div>
            </div>

            <div className="space-y-1.5 focus-within:text-primary transition-colors">
              <label className="text-[10px] font-black text-text-muted uppercase tracking-wider px-1">Estado</label>
              <div className="relative group">
                <select 
                  value={state}
                  onChange={(e) => setState(e.target.value)}
                  className="w-full bg-white/5 border border-line rounded-lg px-4 py-2.5 text-sm outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all appearance-none cursor-pointer hover:bg-white/10"
                  required
                >
                  <option value="" disabled className="bg-card">Estado</option>
                  {STATES.map(s => <option key={s} value={s} className="bg-card">{s}</option>)}
                </select>
                <div className="absolute right-3.5 top-1/2 -translate-y-1/2 text-text-muted pointer-events-none group-focus-within:text-primary transition-colors">
                  <ChevronDown size={14} />
                </div>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-[10px] font-black text-text-muted uppercase tracking-wider px-1">Cidade</label>
              <div className="relative">
                <input
                  type="text"
                  placeholder="Ex: Salvador"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="w-full bg-transparent border border-line rounded-lg px-4 py-2.5 pl-10 text-sm outline-none focus:border-primary transition-all"
                  required
                />
                <MapPin className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-muted" size={14} />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="px-8 py-2.5 bg-primary text-black font-extrabold rounded-lg hover:brightness-110 active:scale-95 transition-all text-sm disabled:opacity-50 h-[42px]"
            >
              {loading ? <Loader2 className="animate-spin" /> : "Buscar no Maps"}
            </button>
          </form>

        {/* Advanced Filters Button and Container */}

        <div className="mt-4 pt-4 border-t border-line/50">
          <button 
            onClick={() => setShowAdvancedFilters(!showAdvancedFilters)}
            className="flex items-center gap-2 text-[11px] font-bold text-text-muted hover:text-primary transition-colors mb-4"
          >
            <Filter size={14} />
            {showAdvancedFilters ? 'Ocultar Filtros Avançados' : 'Mostrar Filtros Avançados'}
          </button>

          <AnimatePresence>
            {showAdvancedFilters && (
              <motion.div 
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                className="overflow-hidden"
              >
                <div className="flex flex-wrap gap-6 items-center py-2">
                    <div className="space-y-1.5 flex flex-col">
                      <label className="text-[10px] font-black text-text-muted uppercase tracking-wider">Avaliação Mínima</label>
                      <div className="flex items-center gap-3">
                        <input 
                          type="range" 
                          min="0" 
                          max="5" 
                          step="1"
                          value={filterMinRating}
                          onChange={(e) => setFilterMinRating(parseInt(e.target.value))}
                          className="accent-primary w-32"
                        />
                        <span className="text-xs font-bold text-primary">{filterMinRating}+ ⭐</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-6">
                      <label className="flex items-center gap-2 cursor-pointer group">
                        <div 
                          onClick={() => setFilterHasSite(!filterHasSite)}
                          className={cn(
                            "w-5 h-5 rounded border border-line flex items-center justify-center transition-all",
                            filterHasSite ? "bg-primary border-primary" : "bg-white/5"
                          )}
                        >
                          {filterHasSite && <CheckCircle2 size={12} className="text-black" />}
                        </div>
                        <span className={cn("text-xs font-medium transition-colors", filterHasSite ? "text-white" : "text-text-muted")}>
                          Somente com Site
                        </span>
                      </label>

                      <label className="flex items-center gap-2 cursor-pointer group">
                        <div 
                          onClick={() => setFilterHasInsta(!filterHasInsta)}
                          className={cn(
                            "w-5 h-5 rounded border border-line flex items-center justify-center transition-all",
                            filterHasInsta ? "bg-primary border-primary" : "bg-white/5"
                          )}
                        >
                          {filterHasInsta && <CheckCircle2 size={12} className="text-black" />}
                        </div>
                        <span className={cn("text-xs font-medium transition-colors", filterHasInsta ? "text-white" : "text-text-muted")}>
                          Insta Detectado
                        </span>
                      </label>
                    </div>
                  </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Results */}
      <div className="space-y-6">
        {filteredResults.length > 0 && !loading && (
          <div className="flex items-center justify-between px-1">
            <span className="text-xs text-text-muted font-medium">
              Mostrando {filteredResults.length} de {results.length} resultados encontrados
            </span>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          <AnimatePresence>
            {!loading && filteredResults.map((lead, i) => {
              const isInsta = lead.site?.toLowerCase().includes('instagram.com');
              
              return (
                <motion.div
                  key={lead.id}
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: i * 0.05 }}
                  className="bg-card border border-line hover:border-text-muted p-6 rounded-[24px] relative transition-all flex flex-col gap-4 group"
                >
                  {/* Badges/Tags */}
                  <div className="absolute top-5 right-5 flex gap-1.5 flex-wrap justify-end max-w-[150px]">
                    {lead.hasWhatsapp && (
                      <div className="bg-primary/15 text-primary text-[9px] font-black px-2 py-0.5 rounded-full uppercase tracking-widest">
                        WhatsApp
                      </div>
                    )}
                  </div>
                  
                  {/* Header: Nota */}
                  <div className="flex items-center gap-2">
                    <div className="flex items-center gap-1.5 text-yellow-500 font-bold text-sm">
                      <Star size={14} fill="currentColor" /> {lead.nota} 
                      <span className="text-text-muted font-normal text-xs">({lead.avaliacoes})</span>
                    </div>
                  </div>

                  <div>
                    <h3 className="font-black text-lg leading-tight mb-1 text-white group-hover:text-primary transition-colors">
                      {lead.nome}
                    </h3>
                    {lead.fantasia && lead.fantasia !== lead.nome && (
                      <p className="text-[10px] text-text-muted font-bold uppercase tracking-tight mb-2">
                        {lead.fantasia}
                      </p>
                    )}
                    <div className="flex items-start gap-2 text-xs text-text-muted">
                      <MapPin size={14} className="mt-0.5 flex-shrink-0" />
                      <span className="line-clamp-2">{lead.endereco}</span>
                    </div>
                  </div>

                  <div className="mt-auto pt-2 flex flex-col gap-2">
                    <div className="flex gap-2">
                      {lead.site ? (
                        <a 
                          href={lead.site} 
                          target="_blank"
                          className="flex-1 py-1.5 bg-white/5 border border-line rounded-lg text-xs font-bold text-center hover:bg-white/10 transition-all flex items-center justify-center gap-1.5"
                        >
                          <Globe size={12} />
                          Site
                        </a>
                      ) : (
                        <div className="flex-1 py-1.5 bg-white/5 border border-line rounded-lg text-xs font-bold text-center opacity-30 cursor-not-allowed flex items-center justify-center gap-1.5 italic">
                          Sem Site
                        </div>
                      )}

                      {lead.hasWhatsapp ? (
                        <a 
                          href={formatWhatsApp(lead.telefone) || '#'} 
                          target="_blank"
                          className="flex-1 py-1.5 bg-green-500/10 text-green-500 border border-green-500/20 rounded-lg text-xs font-bold text-center hover:bg-green-500/20 transition-all flex items-center justify-center gap-1.5"
                        >
                          <MessageCircle size={12} />
                          WhatsApp
                        </a>
                      ) : (
                        <div className="flex-1 py-1.5 bg-white/5 border border-line rounded-lg text-xs font-bold text-center opacity-30 flex items-center justify-center gap-1.5 italic">
                          Indisponível
                        </div>
                      )}
                    </div>

                    <div className="flex gap-2">
                      <button
                        onClick={() => saveLead(lead)}
                        disabled={lead.saved || savingLeads[lead.id]}
                        className={cn(
                          "flex-1 py-2.5 rounded-xl text-xs font-black uppercase tracking-widest transition-all flex items-center justify-center gap-2 border",
                          lead.saved 
                            ? "bg-green-500/15 text-green-400 cursor-default border-green-500/20" 
                            : "bg-primary text-black border-transparent hover:brightness-110 active:scale-[0.98] disabled:opacity-50"
                        )}
                      >
                        {lead.saved ? (
                          <>
                            <CheckCircle2 size={13} />
                            Salvo
                          </>
                        ) : savingLeads[lead.id] ? (
                          <>
                            <Loader2 size={13} className="animate-spin" />
                            Salvando...
                          </>
                        ) : (
                          <>
                            <Plus size={13} strokeWidth={3} />
                            Salvar
                          </>
                        )}
                      </button>

                      <button
                        onClick={() => exportSingleLead(lead)}
                        disabled={savingToSheets[lead.id]}
                        className={cn(
                          "flex-1 py-2.5 rounded-xl text-xs font-black uppercase tracking-widest transition-all flex items-center justify-center gap-2 border",
                          savedSheets[lead.id]
                            ? "bg-emerald-600/15 border-emerald-500/30 text-emerald-400 cursor-default"
                            : "bg-transparent border-green-600/50 text-green-500 hover:bg-green-600/10 active:scale-[0.98]"
                        )}
                      >
                        {savedSheets[lead.id] ? (
                          <>
                            <CheckCircle2 size={13} />
                            Planilha 🟢
                          </>
                        ) : savingToSheets[lead.id] ? (
                          <>
                            <Loader2 size={13} className="animate-spin" />
                            Subindo...
                          </>
                        ) : (
                          <>
                            <Grid size={13} />
                            Planilha
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>

        {/* Loading Toast Overlay */}
        <AnimatePresence>
          {loading && (
            <motion.div 
              initial={{ opacity: 0, y: 50 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 50 }}
              className="fixed bottom-10 left-1/2 -translate-x-1/2 bg-primary text-black px-8 py-4 rounded-full font-bold shadow-2xl shadow-primary/20 flex items-center gap-4 z-[100]"
            >
              <div className="w-5 h-5 border-2 border-black/10 border-t-black rounded-full animate-spin" />
              <span>Rastreando novos leads em {city}, {state}...</span>
            </motion.div>
          )}
        </AnimatePresence>


        {!loading && results.length === 0 && !niche && (
          <div className="flex flex-col items-center justify-center py-20 text-center">
             <div className="w-20 h-20 bg-white/5 rounded-full flex items-center justify-center mb-4 text-gray-600">
               <Filter size={40} />
             </div>
             <h3 className="text-lg font-bold">Inicie sua busca</h3>
             <p className="text-gray-500 max-w-xs">Selecione o nicho e a cidade acima para encontrar novos leads hoje.</p>
          </div>
        )}
      </div>
    </div>
  );
}
