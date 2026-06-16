import React, { createContext, useContext, useState, useEffect } from 'react';
import { User } from 'firebase/auth';
import { 
  initGoogleAuth, 
  googleSignIn, 
  googleSignOut, 
  createLeadsSpreadsheet, 
  saveLeadsToGoogleSheet, 
  LeadData 
} from '../services/googleSheetsService';
import { useUser } from './UserContext';

interface GoogleSheetsContextType {
  googleUser: User | null;
  googleToken: string | null;
  spreadsheetId: string | null;
  isConnected: boolean;
  loadingAuth: boolean;
  connectGoogle: () => Promise<boolean>;
  connectCustomGoogle: (clientId: string) => void;
  disconnectGoogle: () => Promise<void>;
  createSheetsTable: () => Promise<string>;
  saveToActiveSheet: (leads: LeadData[]) => Promise<boolean>;
  setManualSpreadsheetId: (id: string | null) => void;
}

const GoogleSheetsContext = createContext<GoogleSheetsContextType | undefined>(undefined);

export function GoogleSheetsProvider({ children }: { children: React.ReactNode }) {
  const { addXP } = useUser();
  const [googleUser, setGoogleUser] = useState<User | null>(null);
  const [googleToken, setGoogleToken] = useState<string | null>(null);
  const [spreadsheetId, setSpreadsheetId] = useState<string | null>(null);
  const [loadingAuth, setLoadingAuth] = useState(true);

  // Carrega ID salvo da planilha ativa no localStorage
  useEffect(() => {
    const savedId = localStorage.getItem('prospecta_active_spreadsheet_id');
    if (savedId) {
      setSpreadsheetId(savedId);
    }

    // Carrega credenciais personalizadas se houverem salvas
    const savedToken = localStorage.getItem('prospecta_custom_google_token');
    const isCustomAuth = localStorage.getItem('prospecta_custom_authorized_via_client') === 'true';
    if (savedToken && isCustomAuth) {
      setGoogleToken(savedToken);
      setGoogleUser({
        email: 'Conectado via Custom Client ID',
        displayName: 'Google Planilhas',
      } as unknown as User);
      setLoadingAuth(false);
    }
  }, []);

  // Inicializa o Listener de Autenticação do Firebase Auth para o Google
  useEffect(() => {
    const unsubscribe = initGoogleAuth(
      (user, token) => {
        const isCustomAuth = localStorage.getItem('prospecta_custom_authorized_via_client') === 'true';
        if (!isCustomAuth) {
          setGoogleUser(user);
          setGoogleToken(token);
          setLoadingAuth(false);
        }
      },
      () => {
        const isCustomAuth = localStorage.getItem('prospecta_custom_authorized_via_client') === 'true';
        if (!isCustomAuth) {
          setGoogleUser(null);
          setGoogleToken(null);
          setLoadingAuth(false);
        }
      }
    );
    return () => {
      if (typeof unsubscribe === 'function') {
        unsubscribe();
      }
    };
  }, []);

  // Escuta retornos da popup de login personalizado de Google Sheets
  useEffect(() => {
    const handleOauthMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;

      if (event.data?.type === 'GOOGLE_OAUTH_SUCCESS') {
        const token = event.data.token;
        setGoogleToken(token);
        const mockUser = {
          email: 'Conectado via Custom Client ID',
          displayName: 'Google Planilhas',
        } as unknown as User;
        setGoogleUser(mockUser);
        
        localStorage.setItem('prospecta_custom_google_token', token);
        localStorage.setItem('prospecta_custom_authorized_via_client', 'true');
        
        setLoadingAuth(false);
        addXP(100, 'Configurou sua própria API do Google Planilhas 🚀');
      } else if (event.data?.type === 'GOOGLE_OAUTH_FAILURE') {
        alert(`Erro na autenticação personalizada: ${event.data.error}`);
      }
    };

    window.addEventListener('message', handleOauthMessage);
    return () => window.removeEventListener('message', handleOauthMessage);
  }, [addXP]);

  const connectGoogle = async (): Promise<boolean> => {
    try {
      setLoadingAuth(true);
      const result = await googleSignIn();
      if (result) {
        // Garantir que removemos qualquer flag customizada ao usar o padrão
        localStorage.removeItem('prospecta_custom_google_token');
        localStorage.removeItem('prospecta_custom_authorized_via_client');
        
        setGoogleUser(result.user);
        setGoogleToken(result.accessToken);
        return true;
      }
      return false;
    } catch (error) {
      console.error('Falha de login no Google Sheets:', error);
      return false;
    } finally {
      setLoadingAuth(false);
    }
  };

  const connectCustomGoogle = (clientId: string) => {
    if (!clientId) {
      alert('Por favor, informe seu Client ID do Google Cloud.');
      return;
    }
    
    // Salva o custom client id para futuras conexões
    localStorage.setItem('prospecta_custom_google_client_id', clientId.trim());
    
    const redirectUri = `${window.location.origin}/oauth-callback`;
    const scopes = 'https://www.googleapis.com/auth/spreadsheets https://www.googleapis.com/auth/drive.file';
    
    const authUrl = `https://accounts.google.com/o/oauth2/v2/auth?client_id=${encodeURIComponent(clientId.trim())}&redirect_uri=${encodeURIComponent(redirectUri)}&response_type=token&scope=${encodeURIComponent(scopes)}&prompt=consent`;
    
    window.open(authUrl, 'oauth_popup', 'width=600,height=700');
  };

  const disconnectGoogle = async () => {
    try {
      setLoadingAuth(true);
      const isCustomAuth = localStorage.getItem('prospecta_custom_authorized_via_client') === 'true';
      if (isCustomAuth) {
        localStorage.removeItem('prospecta_custom_google_token');
        localStorage.removeItem('prospecta_custom_authorized_via_client');
      } else {
        await googleSignOut();
      }
      setGoogleUser(null);
      setGoogleToken(null);
    } catch (error) {
      console.error('Erro ao desconectar Google:', error);
    } finally {
      setLoadingAuth(false);
    }
  };

  const setManualSpreadsheetId = (id: string | null) => {
    if (id) {
      const cleanId = id.trim();
      setSpreadsheetId(cleanId);
      localStorage.setItem('prospecta_active_spreadsheet_id', cleanId);
    } else {
      setSpreadsheetId(null);
      localStorage.removeItem('prospecta_active_spreadsheet_id');
    }
  };

  const createSheetsTable = async (): Promise<string> => {
    if (!googleToken) {
      throw new Error('Google não conectado.');
    }
    try {
      const newId = await createLeadsSpreadsheet(googleToken);
      setSpreadsheetId(newId);
      localStorage.setItem('prospecta_active_spreadsheet_id', newId);
      // Ganha XP extra por configurar integração
      await addXP(50, 'Configurou integração com Google Planilhas');
      return newId;
    } catch (error) {
      console.error('Erro ao criar nova planilha:', error);
      throw error;
    }
  };

  const saveToActiveSheet = async (leads: LeadData[]): Promise<boolean> => {
    if (!googleToken) {
      alert('Google não conectado. Faça login para exportar!');
      return false;
    }

    let targetSpreadsheetId = spreadsheetId;
    try {
      if (!targetSpreadsheetId) {
        // Se não tem planilha ativa, cria uma automaticamente para não travar a jornada do usuario
        const confirmed = window.confirm(
          'Deseja criar automaticamente uma planilha "Prospectaê - Leads Importados" em seu Google Drive para salvar os dados?'
        );
        if (!confirmed) return false;
        
        targetSpreadsheetId = await createSheetsTable();
      }

      await saveLeadsToGoogleSheet(targetSpreadsheetId, googleToken, leads);
      await addXP(15 * leads.length, `Exportou ${leads.length} lead(s) para o Google Planilhas`);
      return true;
    } catch (error: any) {
      console.error('Erro ao salvar na planilha ativa:', error);
      alert(`Oops, erro ao salvar na planilha! Certifique-se de que a planilha existe ou crie uma nova.\nDetalhes: ${error?.message || error}`);
      return false;
    }
  };

  const isConnected = !!googleUser && !!googleToken;

  return (
    <GoogleSheetsContext.Provider
      value={{
        googleUser,
        googleToken,
        spreadsheetId,
        isConnected,
        loadingAuth,
        connectGoogle,
        connectCustomGoogle,
        disconnectGoogle,
        createSheetsTable,
        saveToActiveSheet,
        setManualSpreadsheetId
      }}
    >
      {children}
    </GoogleSheetsContext.Provider>
  );
}

export function useGoogleSheets() {
  const context = useContext(GoogleSheetsContext);
  if (context === undefined) {
    throw new Error('useGoogleSheets deve ser usado dentro de um GoogleSheetsProvider');
  }
  return context;
}
