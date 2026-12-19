// Configuração pública do app da casa.
// A chave publishable é feita para uso no navegador; a proteção dos dados
// depende das policies (RLS) do Supabase. Nunca coloque aqui a service_role.
window.APP_CONFIG = {
    supabaseUrl: 'https://vaskkqtlqpljmbujyoaq.supabase.co',
    supabasePublishableKey: 'sb_publishable_SzRyhnB5McL_HI9wakVxmA_TH6gtlrq',
    // Recursos que dependem do script SQL no Supabase.
    // Ligar (true) só depois de rodar o script e criar os usuários.
    recursos: {
        loginObrigatorio: false,
        recorrencia: false,
        comprovante: false
    }
};
