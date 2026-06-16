import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { 
  LayoutDashboard, 
  Search, 
  Users, 
  FileText, 
  PieChart, 
  Trophy, 
  Menu,
  X,
  Sun,
  Moon
} from 'lucide-react';
import { supabase } from '@/src/lib/supabase';
import { cn } from '@/src/lib/utils';
import { motion, AnimatePresence } from 'motion/react';
import { useTheme } from '../contexts/ThemeContext';
import { useUser } from '../contexts/UserContext';

interface LayoutProps {
  children: React.ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const { profile } = useUser();
  const { theme, toggleTheme } = useTheme();
  const [isSidebarOpen, setIsSidebarOpen] = React.useState(true);
  const location = useLocation();

  const getLevel = (xp: number) => {
    if (xp >= 10000) return { title: 'Lenda Imortal', progress: 100 };
    if (xp >= 5000) return { title: 'Máquina de Vendas', progress: ((xp - 5000) / 5000) * 100 };
    if (xp >= 2000) return { title: 'Especialista', progress: ((xp - 2000) / 3000) * 100 };
    if (xp >= 500) return { title: 'Prospector', progress: ((xp - 500) / 1500) * 100 };
    return { title: 'Iniciante', progress: (xp / 500) * 100 };
  };

  const level = getLevel(profile?.xp_total || 0);

  const menuItems = [
    { icon: LayoutDashboard, label: 'Dashboard', path: '/dashboard' },
    { icon: Search, label: 'Prospector', path: '/prospector' },
    { icon: Users, label: 'Meus Leads', path: '/meus-leads' },
    { icon: FileText, label: 'Scripts', path: '/scripts' },
    { icon: PieChart, label: 'Relatórios', path: '/relatorios' },
    { icon: Trophy, label: 'Conquistas', path: '/conquistas' },
  ];

  return (
    <div className="flex min-h-screen bg-background">
      {/* Sidebar */}
      <aside 
        className={cn(
          "fixed inset-y-0 left-0 z-50 w-[240px] bg-sidebar border-r border-line transition-transform duration-300 lg:relative lg:translate-x-0",
          !isSidebarOpen && "-translate-x-full"
        )}
      >
        <div className="flex flex-col h-full p-6">
          <div className="flex flex-col gap-1 mb-8 px-2 group cursor-default">
            <div className="flex items-center gap-2">
              <motion.div 
                whileHover={{ rotate: 10, scale: 1.1 }}
                className="w-10 h-10 bg-gradient-to-br from-primary to-blue-600 rounded-xl flex items-center justify-center shadow-lg shadow-primary/20"
              >
                <Search size={22} className="text-black" strokeWidth={3} />
              </motion.div>
              <div className="flex flex-col">
                <span className="text-2xl font-black text-text-main tracking-tighter leading-none group-hover:text-primary transition-colors">
                  Prospecta<span className="text-primary italic">ê</span>
                </span>
                <div className="h-0.5 w-0 group-hover:w-full bg-primary transition-all duration-500" />
              </div>
            </div>
            <span className="text-[10px] text-text-muted font-bold uppercase tracking-wider mt-2 opacity-70">
              Seu próximo cliente está a um clique.
            </span>
          </div>

          <nav className="flex-1 space-y-1.5">
            {menuItems.map((item) => (
              <Link
                key={item.path}
                to={item.path}
                className={cn(
                  "flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all duration-200",
                  location.pathname === item.path 
                    ? "bg-card text-primary shadow-sm border border-line font-bold" 
                    : "text-text-muted hover:bg-card/50 hover:text-text-main"
                )}
              >
                <item.icon size={17} />
                <span className="text-sm font-semibold">{item.label}</span>
              </Link>
            ))}
          </nav>

          {/* Theme Switcher Toggle */}
          <button
            type="button"
            onClick={toggleTheme}
            className="flex items-center justify-between w-full px-3 py-2.5 rounded-xl border border-line bg-card hover:bg-card/80 text-text-muted hover:text-text-main transition-all text-xs font-bold cursor-pointer active:scale-95"
          >
            <span className="flex items-center gap-2">
              {theme === 'dark' ? <Moon size={14} className="text-primary animate-pulse" /> : <Sun size={14} className="text-yellow-500" />}
              <span>Modo {theme === 'dark' ? 'Escuro' : 'Claro'}</span>
            </span>
            <span className="text-[8px] font-black uppercase py-0.5 px-1.5 bg-background border border-line rounded select-none">
              Mudar
            </span>
          </button>

          <div className="mt-4 p-4 bg-bg-inner rounded-xl border border-line border-dashed">
            <p className="text-[10px] text-text-muted font-bold uppercase mb-2 tracking-widest">PERFIL: {profile?.nome}</p>
            <p className="text-sm font-bold text-primary">{level.title}</p>
            <div className="h-1 bg-black/10 dark:bg-white/5 rounded-full mt-2.5 overflow-hidden">
               <div 
                 className="h-full bg-primary rounded-full shadow-[0_0_8px_rgba(59,130,246,0.4)] transition-all duration-1000" 
                 style={{ width: `${level.progress}%` }}
               />
            </div>
            <p className="text-[9px] text-text-muted mt-2 font-bold uppercase">{profile?.xp_total || 0} XP TOTAIS</p>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Mobile Header */}
        <header className="flex items-center justify-between p-4 border-b border-line bg-sidebar lg:hidden">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center font-bold text-black font-extrabold">P</div>
            <span className="text-lg font-bold text-gradient">Prospectaê</span>
          </div>
          
          <div className="flex items-center gap-1">
            <button
              onClick={toggleTheme}
              className="p-2 text-text-muted hover:text-text-main hover:bg-card/40 transition-all rounded-lg cursor-pointer"
              title="Alternar Tema"
            >
              {theme === 'dark' ? <Moon size={18} className="text-primary" /> : <Sun size={18} className="text-yellow-500" />}
            </button>
            <button 
              onClick={() => setIsSidebarOpen(!isSidebarOpen)}
              className="p-2 text-text-muted hover:text-text-main hover:bg-card/40 transition-all rounded-lg"
            >
              {isSidebarOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto p-4 lg:p-8">
          <AnimatePresence mode="wait">
            <motion.div
              key={location.pathname}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
            >
              {children}
            </motion.div>
          </AnimatePresence>
        </div>
      </main>
    </div>
  );
}
