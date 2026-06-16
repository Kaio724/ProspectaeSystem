import React, { useEffect } from 'react';

export default function OauthCallback() {
  useEffect(() => {
    try {
      // O hash vem como #access_token=...&token_type=...
      const hash = window.location.hash;
      if (hash) {
        const params = new URLSearchParams(hash.substring(1));
        const accessToken = params.get('access_token');
        if (accessToken) {
          if (window.opener) {
            window.opener.postMessage(
              { type: 'GOOGLE_OAUTH_SUCCESS', token: accessToken },
              window.location.origin
            );
            window.close();
            return;
          }
        }
      }
      
      // Se não houver hash, tenta pela query url (ex: caso de erro ou cancelamento)
      const queryParams = new URLSearchParams(window.location.search);
      const error = queryParams.get('error');
      if (error && window.opener) {
        window.opener.postMessage(
          { type: 'GOOGLE_OAUTH_FAILURE', error },
          window.location.origin
        );
        window.close();
        return;
      }
    } catch (e) {
      console.error('Erro no callback do OAuth:', e);
    }
  }, []);

  return (
    <div className="min-h-screen bg-[#0B0D13] text-white flex flex-col items-center justify-center p-6 text-center font-sans">
      <div className="w-12 h-12 border-4 border-emerald-500/20 border-t-emerald-500 rounded-full animate-spin mb-4" />
      <h2 className="text-lg font-bold">Conectando ao Google Planilhas...</h2>
      <p className="text-xs text-gray-400 mt-2">Esta janela será fechada automaticamente em instantes.</p>
    </div>
  );
}
