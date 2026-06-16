import React from 'react';
import { 
  Copy, 
  Check, 
  MessageCircle, 
  Send, 
  Clock, 
  AlertTriangle, 
  BadgeCheck,
  Search,
  Layout as Presentation,
  ArrowUpRight
} from 'lucide-react';
import { cn } from '@/src/lib/utils';

const FLOWS = [
  { id: 'all', label: 'Todos', icon: Search },
  { id: 'prospeccao', label: '1. Abordagem', icon: Send },
  { id: 'qualificacao', label: '2. Qualificação', icon: MessageCircle },
  { id: 'sessao', label: '3. Convite Sessão', icon: Presentation },
  { id: 'objecao', label: '4. Objeções', icon: AlertTriangle },
  { id: 'followup', label: '5. Follow-up', icon: Clock },
];

const SCRIPTS = [
  // --- 1. ABORDAGEM / CONEXÃO ---
  {
    flow: "prospeccao",
    categoria: "Conexão GMB",
    titulo: "Gancho de Presença Digital",
    conteudo: "Olá [NOME DO RESPONSÁVEL], tudo bem? Estava analisando o posicionamento da [NOME DO NEGÓCIO] aqui em [CIDADE] e notei que vocês têm um potencial de busca muito alto que não está sendo convertido em clientes no WhatsApp. Você é a pessoa que cuida dessa parte estratégica ou me indicaria alguém?"
  },
  {
    flow: "prospeccao",
    categoria: "Conexão Direta",
    titulo: "Abordagem Consultiva",
    conteudo: "Oi! Vi o trabalho de vocês na [NOME DO NEGÓCIO] e achei nota dez. Notei um detalhe no perfil de vocês que pode estar fazendo clientes de [CIDADE] irem para o concorrente por falta de uma configuração boba. Podemos falar 2 minutos?"
  },

  // --- 2. QUALIFICAÇÃO ---
  {
    flow: "qualificacao",
    categoria: "Diagnóstico",
    titulo: "Entendendo o Momento",
    conteudo: "Perfeito! Só para eu entender melhor: hoje a [NOME DO NEGÓCIO] já tem um processo previsível de vendas que vem da internet ou vocês dependem mais da indicação de quem já conhece a loja em [CIDADE]?"
  },
  {
    flow: "qualificacao",
    categoria: "Triagem",
    titulo: "Volume de Demanda",
    conteudo: "Entendi. E hoje, se eu te enviasse mais 5 ou 10 leads qualificados por semana procurando por [NICHO], a sua operação atual daria conta de atender ou você precisaria de mais braço?"
  },

  // --- 3. CONVITE SESSÃO ESTRATÉGICA ---
  {
    flow: "sessao",
    categoria: "Call to Action",
    titulo: "O Convite para Sessão",
    conteudo: "Pelos pontos que você me trouxe, acredito que consigo te ajudar a destravar isso. Eu faço uma 'Sessão Estratégica' gratuita de 15 min onde eu abro o seu painel e te mostro exatamente onde está o erro e como corrigi-lo. Você tem disponibilidade amanhã às 14h ou sexta às 10h?"
  },
  {
    flow: "sessao",
    categoria: "Autoridade",
    titulo: "A Entrega de Valor",
    conteudo: "Vou fazer o seguinte: antes de qualquer coisa, quero te dar um diagnóstico real. Vamos marcar uma Sessão Estratégica rápida? Nela eu vou desenhar o fluxo de vendas ideal para a [NOME DO NEGÓCIO] sair da invisibilidade aqui em [CIDADE]. Qual o melhor horário pra você?"
  },

  // --- 4. OBJEÇÕES ---
  {
    flow: "objecao",
    categoria: "Tempo",
    titulo: "Sem tempo para a sessão",
    conteudo: "Eu entendo que a rotina na [NOME DO NEGÓCIO] é corrida. Justamente por isso a Sessão é rápida e direto ao ponto: o objetivo é te devolver tempo criando um sistema que trabalha sozinho para você. Podemos fazer em 10 min?"
  },
  {
    flow: "objecao",
    categoria: "Insegurança",
    titulo: "É venda?",
    conteudo: "Não é uma reunião de vendas, [NOME]. É uma Sessão Estratégica de diagnóstico. Se ao final você fizer sentido para o meu modelo de acompanhamento, a gente fala disso. Se não, você fica com o plano de ação que eu desenhar pra você de graça. justo?"
  },

  // --- 5. FOLLOW-UP ---
  {
    flow: "followup",
    categoria: "Reativação",
    titulo: "Lembrete de Sessão",
    conteudo: "Oi [NOME]! Passando para confirmar nosso compromisso amanhã para a Sessão Estratégica da [NOME DO NEGÓCIO]. Conseguiu reservar o horário ou precisamos ajustar?"
  },
  {
    flow: "followup",
    categoria: "Recuperação",
    titulo: "Lead que parou de responder",
    conteudo: "Oi! Acredito que a correria em [CIDADE] tenha te impedido de ver minha última mensagem. Ainda faz sentido para você entender como escalar as vendas da [NOME DO NEGÓCIO] ou prefere que eu guarde essa vaga da sessão para outro parceiro do nicho?"
  }
];

import { useUser } from '../contexts/UserContext';

export default function Scripts() {
  const { addXP } = useUser();
  const [searchTerm, setSearchTerm] = React.useState('');
  const [currentFlow, setCurrentFlow] = React.useState('all');
  const [copiedIndex, setCopiedIndex] = React.useState<number | null>(null);

  const copyScript = (text: string, index: number) => {
    navigator.clipboard.writeText(text);
    setCopiedIndex(index);
    addXP(5, 'Copiou script de vendas');
    setTimeout(() => setCopiedIndex(null), 2000);
  };

  const filteredScripts = SCRIPTS.filter(s => {
    const matchesSearch = s.titulo.toLowerCase().includes(searchTerm.toLowerCase()) || 
                         s.categoria.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         s.conteudo.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesFlow = currentFlow === 'all' || s.flow === currentFlow;
    return matchesSearch && matchesFlow;
  });

  return (
    <div className="space-y-8 pb-10">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <h1 className="text-3xl font-bold mb-2">Fluxos de Conversão</h1>
          <p className="text-gray-400">Scripts estratégicos organizados pela etapa da jornada do lead.</p>
        </div>

        {/* Search */}
        <div className="w-full md:w-80">
          <div className="relative">
            <input
              type="text"
              placeholder="Buscar no script..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 pl-11 outline-none focus:border-primary/50 text-sm"
            />
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500" size={16} />
          </div>
        </div>
      </div>

      {/* Flow Navigation */}
      <div className="flex overflow-x-auto pb-4 gap-2 no-scrollbar">
        {FLOWS.map((flow) => {
          const Icon = flow.icon;
          const isActive = currentFlow === flow.id;
          return (
            <button
              key={flow.id}
              onClick={() => setCurrentFlow(flow.id)}
              className={cn(
                "flex items-center gap-2 px-4 py-2 rounded-full border transition-all whitespace-nowrap text-sm font-medium",
                isActive 
                  ? "bg-primary border-primary text-background shadow-lg shadow-primary/20" 
                  : "bg-white/5 border-white/10 text-gray-400 hover:border-white/20 hover:bg-white/10"
              )}
            >
              {Icon && <Icon size={16} />}
              {flow.label}
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredScripts.map((script, i) => (
          <div key={i} className="glass-card flex flex-col hover:border-primary/20 transition-all group relative overflow-hidden">
             {/* Flow Indicator Gradient */}
             <div className="absolute top-0 left-0 w-1 h-full bg-primary/20 group-hover:bg-primary transition-colors" />
             
            <div className="p-6 flex-1">
              <div className="flex items-center justify-between mb-4">
                <span className="text-[10px] font-black uppercase tracking-widest bg-primary/10 text-primary px-2 py-1 rounded">
                  {script.categoria}
                </span>
                <div className="text-gray-600 group-hover:text-primary transition-colors">
                  {script.flow === 'prospeccao' && <Send size={18} />}
                  {script.flow === 'qualificacao' && <MessageCircle size={18} />}
                  {script.flow === 'sessao' && <Presentation size={18} />}
                  {script.flow === 'objecao' && <AlertTriangle size={18} />}
                  {script.flow === 'followup' && <Clock size={18} />}
                </div>
              </div>
              <h3 className="text-lg font-bold mb-4">{script.titulo}</h3>
              <div className="bg-black/40 rounded-lg p-4 text-sm text-gray-300 leading-relaxed min-h-[120px] italic border border-white/5">
                "{script.conteudo}"
              </div>
            </div>
            <div className="p-4 border-t border-white/5 bg-white/5 rounded-b-xl flex gap-2">
              <button 
                onClick={() => copyScript(script.conteudo, i)}
                className="flex-1 py-2.5 bg-primary text-background font-bold rounded-lg flex items-center justify-center gap-2 hover:scale-[1.02] active:scale-95 transition-all text-sm"
              >
                {copiedIndex === i ? (
                  <><Check size={16} /> Copiado</>
                ) : (
                  <><Copy size={16} /> Copiar Mensagem</>
                )}
              </button>
            </div>
          </div>
        ))}
      </div>

      {filteredScripts.length === 0 && (
        <div className="py-20 text-center">
          <div className="bg-white/5 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4 border border-white/10">
             <Search size={24} className="text-gray-500" />
          </div>
          <p className="text-gray-500">Nenhum script encontrado neste fluxo.</p>
          <button 
            onClick={() => {setCurrentFlow('all'); setSearchTerm('');}}
            className="text-primary text-sm font-bold mt-2 hover:underline"
          >
            Limpar filtros
          </button>
        </div>
      )}
      
      <div className="glass-card p-6 bg-primary/5 border-primary/20">
         <div className="flex flex-col sm:flex-row gap-4">
            <div className="bg-primary/20 p-3 rounded-xl text-primary h-fit w-fit">
               <MessageCircle size={24} />
            </div>
            <div>
               <h4 className="font-bold mb-1">Dica de Conversão por Fluxo</h4>
               <p className="text-sm text-gray-400">
                  O segredo não é o script perfeito, mas a <strong>condução</strong>. 
                  Ao terminar uma mensagem de "Qualificação", sempre faça uma pergunta aberta que force o lead a responder algo além de "sim" ou "não". 
                  Ex: "Como vocês lidam com [PROBLEMA] hoje?" em vez de "Vocês têm esse problema?".
               </p>
            </div>
         </div>
      </div>
    </div>
  );
}
