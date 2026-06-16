import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { 
  CheckCircle2, 
  Search, 
  Download, 
  TrendingUp, 
  ShieldCheck, 
  ChevronRight,
  MessageCircle,
  BarChart3,
  Rocket,
  Trophy
} from 'lucide-react';

export default function LandingPage() {
  const fadeInUp = {
    initial: { opacity: 0, y: 20 },
    whileInView: { opacity: 1, y: 0 },
    viewport: { once: true },
    transition: { duration: 0.5 }
  };

  return (
    <div className="bg-background min-h-screen text-white">
      {/* Navbar */}
      <nav className="fixed top-0 left-0 right-0 z-50 bg-background/80 backdrop-blur-md border-b border-white/5">
        <div className="max-w-7xl mx-auto px-4 h-20 flex items-center justify-between">
          <div className="flex items-center gap-2 group cursor-default">
            <motion.div 
              whileHover={{ rotate: -10, scale: 1.1 }}
              className="w-10 h-10 bg-gradient-to-br from-primary to-blue-700 rounded-xl flex items-center justify-center font-bold text-black text-xl shadow-lg shadow-primary/20"
            >
              P
            </motion.div>
            <span className="text-xl font-black text-gradient tracking-tighter">Prospectaê</span>
          </div>
          <div className="hidden md:flex items-center gap-8 text-sm font-medium text-gray-400">
            <a href="#funcionalidades" className="hover:text-white transition-colors">Funcionalidades</a>
            <a href="#como-funciona" className="hover:text-white transition-colors">Como Funciona</a>
            <a href="#preco" className="hover:text-white transition-colors">Preço</a>
          </div>
          <Link 
            to="/login" 
            className="px-6 py-2 rounded-full border border-white/10 hover:border-primary/50 hover:bg-primary/5 transition-all text-sm font-semibold"
          >
            Entrar
          </Link>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="pt-40 pb-20 px-4 relative overflow-hidden">
        <div className="absolute top-20 left-1/2 -translate-x-1/2 w-[800px] h-[400px] bg-primary/20 blur-[120px] rounded-full -z-10 opacity-50" />
        <div className="max-w-4xl mx-auto text-center">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5 }}
            className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-bold mb-6 border border-primary/20"
          >
            <Rocket size={14} />
            MAIS DE 10.000 LEADS GERADOS ESTE MÊS
          </motion.div>
          <motion.h1 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-5xl md:text-7xl font-extrabold mb-6 tracking-tight"
          >
            Seu próximo cliente está a <span className="text-primary italic">um clique.</span>
          </motion.h1>
          <motion.p 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="text-lg md:text-xl text-gray-400 mb-10 max-w-2xl mx-auto"
          >
            Extraia leads qualificados do Google Maps automaticamente e transforme dados brutos em listas de vendas prontas para abordar no WhatsApp.
          </motion.p>
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="flex flex-col sm:flex-row items-center justify-center gap-4"
          >
            <Link 
              to="/cadastro" 
              className="w-full sm:w-auto px-8 py-4 bg-primary text-background font-bold rounded-xl hover:scale-105 transition-transform flex items-center justify-center gap-2 shadow-lg shadow-primary/20"
            >
              Começar Prospecção Agora
              <ChevronRight size={20} />
            </Link>
            <div className="flex items-center gap-2 text-sm text-gray-500">
               <ShieldCheck size={18} className="text-primary" />
               Garantia de 7 dias incondicional
            </div>
          </motion.div>
        </div>
      </section>

      {/* Como Funciona */}
      <section id="como-funciona" className="py-20 px-4 bg-white/5">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
             <h2 className="text-3xl md:text-4xl font-bold mb-4">Resultados em 3 Passos</h2>
             <p className="text-gray-400">Deixe a mineração de dados com a gente e foque no fechamento.</p>
          </div>
          <div className="grid md:grid-cols-3 gap-8">
            {[
              { icon: Search, title: "Pesquise", desc: "Escolha o nicho e a cidade. Nosso robô vasculha o Google Maps em tempo real." },
              { icon: Download, title: "Exporte", desc: "Baixe sua lista completa com Nome, Telefone, WhatsApp e Site em CSV." },
              { icon: MessageCircle, title: "Venda", desc: "Use nossos scripts validados e comece a fechar novos contratos." }
            ].map((step, i) => (
              <motion.div 
                key={i}
                {...fadeInUp}
                className="glass-card p-8 text-center"
              >
                <div className="w-16 h-16 bg-primary/10 rounded-2xl flex items-center justify-center mx-auto mb-6 text-primary">
                  <step.icon size={32} />
                </div>
                <h3 className="text-xl font-bold mb-3">{step.title}</h3>
                <p className="text-gray-400 leading-relaxed">{step.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Features Grid */}
      <section id="funcionalidades" className="py-20 px-4">
        <div className="max-w-7xl mx-auto">
          <div className="grid lg:grid-cols-2 gap-16 items-center">
            <motion.div {...fadeInUp}>
              <h2 className="text-3xl md:text-5xl font-bold mb-8 leading-tight">
                Tudo o que você precisa para <span className="text-primary">escala comercial</span>
              </h2>
              <div className="space-y-6">
                {[
                  { title: "Dashboard Inteligente", desc: "Acompanhe suas métricas de prospecção e evolução em tempo real.", icon: BarChart3 },
                  { title: "Filtros Avançados", desc: "Segmente por estados, cidades e centenas de micro-nichos.", icon: Search },
                  { title: "Scripts de Alta Conversão", desc: "Acesse nossa biblioteca de mensagens que realmente vendem.", icon: MessageCircle },
                  { title: "Sistema de Gamificação", desc: "Fique motivado com XP e conquistas enquanto bate suas metas.", icon: Trophy }
                ].map((feat, i) => (
                  <div key={i} className="flex gap-4">
                    <div className="mt-1 text-primary"><feat.icon size={24} /></div>
                    <div>
                      <h4 className="font-bold mb-1 text-lg">{feat.title}</h4>
                      <p className="text-gray-400">{feat.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>
            <motion.div 
              {...fadeInUp}
              className="relative"
            >
              <div className="aspect-square bg-gradient-to-br from-primary/20 to-transparent rounded-3xl overflow-hidden border border-white/10 flex items-center justify-center">
                 {/* Mock UI Element */}
                 <div className="w-4/5 h-4/5 bg-card rounded-2xl shadow-2xl border border-white/5 p-4 overflow-hidden">
                    <div className="flex items-center justify-between mb-4">
                      <div className="h-4 w-24 bg-white/5 rounded-full" />
                      <div className="h-4 w-4 bg-primary rounded-full" />
                    </div>
                    <div className="space-y-3">
                      {[1,2,3,4,5].map(i => (
                        <div key={i} className="h-12 bg-white/5 rounded-lg flex items-center px-3 gap-3">
                          <div className="w-8 h-8 rounded bg-primary/20 flex items-center justify-center text-[10px] text-primary">ID {i}</div>
                          <div className="h-2 w-1/2 bg-white/10 rounded" />
                        </div>
                      ))}
                    </div>
                 </div>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section id="preco" className="py-20 px-4">
        <div className="max-w-7xl mx-auto text-center">
          <h2 className="text-4xl font-bold mb-4 text-gradient">Acesso Vitalício</h2>
          <p className="text-gray-400 mb-12">Sem mensalidades. Pague uma vez, use para sempre.</p>
          
          <motion.div 
            {...fadeInUp}
            className="max-w-md mx-auto glass-card p-10 border-primary/20 relative"
          >
            <div className="absolute -top-4 left-1/2 -translate-x-1/2 bg-primary text-background text-xs font-black px-4 py-1 rounded-full">
              OFERTA LIMITADA
            </div>
            <div className="mb-6">
              <span className="text-gray-500 line-through">R$ 497,00</span>
              <div className="text-5xl font-black mt-2">R$ 197,00</div>
              <p className="text-primary text-sm font-bold mt-2">Ou 12x de R$ 19,66</p>
            </div>
            <ul className="text-left space-y-4 mb-10">
              {[
                "Extração Ilimitada de Leads",
                "Filtro Global (Brasil Inteiro)",
                "Biblioteca de Scripts Premium",
                "Exportação CSV Ilimitada",
                "Dashboard de Relatórios",
                "Suporte Prioritário",
                "Acesso Vitalício (Sem Mensalidade)"
              ].map((item, i) => (
                <li key={i} className="flex items-center gap-3 text-sm text-gray-300">
                  <CheckCircle2 size={18} className="text-primary" />
                  {item}
                </li>
              ))}
            </ul>
            <Link 
              to="/cadastro" 
              className="block w-full py-4 bg-primary text-background font-bold rounded-xl hover:scale-105 transition-transform"
            >
              Garantir Meu Acesso Agora
            </Link>
          </motion.div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-20 border-t border-white/5 bg-black/40">
        <div className="max-w-7xl mx-auto px-4 grid md:grid-cols-4 gap-12">
          <div className="col-span-2">
            <div className="flex items-center gap-2 mb-6 group cursor-default">
              <motion.div 
                whileHover={{ rotate: 10 }}
                className="w-9 h-9 bg-primary rounded-lg flex items-center justify-center font-black text-black shadow-md shadow-primary/20"
              >
                P
              </motion.div>
              <span className="text-xl font-black text-gradient tracking-tighter">Prospectaê</span>
            </div>
            <p className="text-gray-400 max-w-sm">
              Ajudamos empreendedores e empresas a encontrarem seus próximos clientes através da inteligência de dados e automação de prospecção.
            </p>
          </div>
          <div>
            <h4 className="font-bold mb-4">Plataforma</h4>
            <ul className="space-y-3 text-sm text-gray-500">
              <li><Link to="/login" className="hover:text-white transition-colors">Entrar</Link></li>
              <li><Link to="/cadastro" className="hover:text-white transition-colors">Criar Conta</Link></li>
              <li><a href="#" className="hover:text-white transition-colors">Termos de Uso</a></li>
              <li><a href="#" className="hover:text-white transition-colors">Privacidade</a></li>
            </ul>
          </div>
          <div>
            <h4 className="font-bold mb-4">Suporte</h4>
            <ul className="space-y-3 text-sm text-gray-500">
              <li><a href="mailto:contato@prospectae.com" className="hover:text-white transition-colors text-gradient">Fale Conosco</a></li>
              <li><a href="#" className="hover:text-white transition-colors">WhatsApp Suporte</a></li>
              <li><a href="#" className="hover:text-white transition-colors">FAQ</a></li>
            </ul>
          </div>
        </div>
        <div className="max-w-7xl mx-auto px-4 text-center mt-20 pt-8 border-t border-white/5 text-gray-600 text-xs">
          © 2026 Prospectaê - CNPJ 00.000.000/0000-00. Salvador, BA. Todos os direitos reservados.
        </div>
      </footer>
    </div>
  );
}
