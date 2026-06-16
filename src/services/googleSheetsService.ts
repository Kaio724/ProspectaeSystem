import { initializeApp } from 'firebase/app';
import { getAuth, signInWithPopup, GoogleAuthProvider, onAuthStateChanged, User, signOut } from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';

// Inicializar aplicativo Firebase unico
const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);

const provider = new GoogleAuthProvider();
// Adicionar escopos necessarios aprovados para planilhas e drive
provider.addScope('https://www.googleapis.com/auth/spreadsheets');
provider.addScope('https://www.googleapis.com/auth/drive.file');

let isSigningIn = false;
let cachedAccessToken: string | null = null;

// Inicializa o listener de autenticação
export const initGoogleAuth = (
  onAuthSuccess?: (user: User, token: string) => void,
  onAuthFailure?: () => void
) => {
  return onAuthStateChanged(auth, async (user: User | null) => {
    if (user) {
      if (cachedAccessToken) {
        if (onAuthSuccess) onAuthSuccess(user, cachedAccessToken);
      } else if (!isSigningIn) {
        // Se temos o user mas não o token (ex: reload), precisamos reautenticar pelo login para pegar o token fresco
        cachedAccessToken = null;
        if (onAuthFailure) onAuthFailure();
      }
    } else {
      cachedAccessToken = null;
      if (onAuthFailure) onAuthFailure();
    }
  });
};

// Autenticação com o Google popup
export const googleSignIn = async (): Promise<{ user: User; accessToken: string } | null> => {
  try {
    isSigningIn = true;
    const result = await signInWithPopup(auth, provider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (!credential?.accessToken) {
      throw new Error('Falha ao obter o Access Token do Google Auth');
    }

    cachedAccessToken = credential.accessToken;
    return { user: result.user, accessToken: cachedAccessToken };
  } catch (error: any) {
    console.error('Erro no Google Sign-In:', error);
    throw error;
  } finally {
    isSigningIn = false;
  }
};

export const getAccessToken = async (): Promise<string | null> => {
  return cachedAccessToken;
};

export const googleSignOut = async () => {
  await signOut(auth);
  cachedAccessToken = null;
};

// Interface para um lead do Prospectaê
export interface LeadData {
  nome: string;
  nicho: string;
  cidade: string;
  estado: string;
  telefone: string;
  site: string;
  nota: string;
  avaliacoes: number;
  endereco: string;
  status: string;
  created_at?: string;
}

// Criar uma nova planilha de leads com cabeçalhos padrão
export const createLeadsSpreadsheet = async (token: string): Promise<string> => {
  const response = await fetch('https://sheets.googleapis.com/v4/spreadsheets', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      properties: {
        title: `Prospectaê - Leads Importados`
      },
      sheets: [
        {
          properties: {
            title: 'Leads'
          }
        }
      ]
    })
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Erro ao criar planilha: ${errorText}`);
  }

  const data = await response.json();
  const spreadsheetId = data.spreadsheetId;

  // Inserir os cabeçalhos padrão
  await appendValuesToSpreadsheet(spreadsheetId, token, 'Leads!A1:K1', [
    [
      'Nome da Empresa',
      'Nicho',
      'Cidade',
      'Estado',
      'Telefone / WhatsApp',
      'Site',
      'Nota de Avaliação',
      'Total de Avaliações',
      'Endereço Completo',
      'Status de Abordagem',
      'Data de Prospecção'
    ]
  ]);

  return spreadsheetId;
};

// Adiciona dados/linhas a planilha
export const appendValuesToSpreadsheet = async (
  spreadsheetId: string,
  token: string,
  range: string,
  values: any[][]
) => {
  const response = await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${encodeURIComponent(range)}:append?valueInputOption=USER_ENTERED`,
    {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        range,
        majorDimension: 'ROWS',
        values
      })
    }
  );

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Erro ao salvar dados na planilha: ${errorText}`);
  }

  return response.json();
};

// Envia um ou mais leads aprovados para a planilha ativa
export const saveLeadsToGoogleSheet = async (
  spreadsheetId: string,
  token: string,
  leads: LeadData[]
): Promise<void> => {
  const formattedValues = leads.map(lead => [
    lead.nome,
    lead.nicho,
    lead.cidade,
    lead.estado,
    lead.telefone,
    lead.site || 'Não possui',
    lead.nota,
    lead.avaliacoes,
    lead.endereco,
    lead.status || 'Novo',
    lead.created_at || new Date().toLocaleString('pt-BR')
  ]);

  await appendValuesToSpreadsheet(spreadsheetId, token, 'Leads!A:K', formattedValues);
};
