-- Tabela de Usuários (Estendendo o Auth do Supabase)
CREATE TABLE IF NOT EXISTS public.usuarios (
    id UUID REFERENCES auth.users NOT NULL PRIMARY KEY,
    email TEXT,
    nome TEXT,
    status TEXT DEFAULT 'pendente', -- pendente, ativo
    plano TEXT DEFAULT 'vitalicio',
    xp_total INTEGER DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Tabela de Leads
CREATE TABLE IF NOT EXISTS public.leads (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    usuario_id UUID REFERENCES auth.users NOT NULL,
    nome TEXT NOT NULL,
    endereco TEXT,
    cidade TEXT,
    estado TEXT,
    nicho TEXT,
    telefone TEXT,
    whatsapp TEXT,
    site TEXT,
    nota DECIMAL,
    avaliacoes INTEGER,
    status TEXT DEFAULT 'Novo', -- Novo, Contatado, Respondeu, Fechado
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Tabela de Scripts
CREATE TABLE IF NOT EXISTS public.scripts (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    categoria TEXT NOT NULL,
    titulo TEXT NOT NULL,
    conteudo TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Tabela de Conquistas
CREATE TABLE IF NOT EXISTS public.conquistas (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    nome TEXT NOT NULL,
    descricao TEXT NOT NULL,
    xp_necessario INTEGER NOT NULL,
    badge_icon TEXT
);

-- Conquistas do Usuário
CREATE TABLE IF NOT EXISTS public.conquistas_usuario (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    usuario_id UUID REFERENCES auth.users NOT NULL,
    conquista_id UUID REFERENCES public.conquistas NOT NULL,
    desbloqueada_em TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Histórico de XP
CREATE TABLE IF NOT EXISTS public.xp_historico (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    usuario_id UUID REFERENCES auth.users NOT NULL,
    acao TEXT NOT NULL,
    xp_ganho INTEGER NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Habilitar Row Level Security (RLS)
ALTER TABLE public.usuarios ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.leads ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.conquistas_usuario ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.xp_historico ENABLE ROW LEVEL SECURITY;

-- Políticas de RLS
DROP POLICY IF EXISTS "Usuários podem ver seus próprios dados" ON public.usuarios;
CREATE POLICY "Usuários podem ver seus próprios dados" ON public.usuarios
    FOR SELECT USING (auth.uid() = id);

DROP POLICY IF EXISTS "Usuários podem ver seus próprios leads" ON public.leads;
CREATE POLICY "Usuários podem ver seus próprios leads" ON public.leads
    FOR SELECT USING (auth.uid() = usuario_id);

DROP POLICY IF EXISTS "Usuários podem inserir seus próprios leads" ON public.leads;
CREATE POLICY "Usuários podem inserir seus próprios leads" ON public.leads
    FOR INSERT WITH CHECK (auth.uid() = usuario_id);

DROP POLICY IF EXISTS "Usuários podem atualizar seus próprios leads" ON public.leads;
CREATE POLICY "Usuários podem atualizar seus próprios leads" ON public.leads
    FOR UPDATE USING (auth.uid() = usuario_id);

DROP POLICY IF EXISTS "Usuários podem deletar seus próprios leads" ON public.leads;
CREATE POLICY "Usuários podem deletar seus próprios leads" ON public.leads
    FOR DELETE USING (auth.uid() = usuario_id);

DROP POLICY IF EXISTS "Scripts são públicos" ON public.scripts;
CREATE POLICY "Scripts são públicos" ON public.scripts
    FOR SELECT USING (true);

DROP POLICY IF EXISTS "Conquistas são públicas" ON public.conquistas;
CREATE POLICY "Conquistas são públicas" ON public.conquistas
    FOR SELECT USING (true);

-- Trigger para criar perfil de usuário ao registrar
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO public.usuarios (id, email, nome)
    VALUES (new.id, new.email, new.raw_user_meta_data->>'nome');
    RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE PROCEDURE public.handle_new_user();
