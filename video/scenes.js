// Roteiro do vídeo: ordem, textos e tipo de cada cena.
module.exports = [
  { id: 'intro', card: true, dur: 3.5 },
  { id: 'hero', n: '01', eyebrow: 'Página inicial', title: 'Vídeo de fundo e busca logo no topo', sub: 'Visual limpo e sofisticado, inspirado na Judice & Araujo', url: '/' },
  { id: 'vitrine', n: '02', eyebrow: 'Vitrine', title: 'Destaques, todos os imóveis, bairros e serviços', sub: 'Os serviços abrem o WhatsApp com a mensagem pronta', url: '/' },
  { id: 'busca', n: '03', eyebrow: 'Busca', title: 'Busca por bairro, tipo de imóvel e quartos', sub: 'Resultados filtrados na hora', url: '/imoveis' },
  { id: 'imovel', n: '04', eyebrow: 'Página do imóvel', title: 'Dados, valores, condomínio, IPTU e mapa do bairro', sub: 'Botões “Quero saber mais” e “Agendar visita” direto no WhatsApp', url: '/imovel/AU01' },
  { id: 'mobile', n: '05', eyebrow: 'Celular', title: 'Feito primeiro para o celular', mobile: true,
    bullets: ['Quase todo acesso vem dos anúncios no Instagram e Facebook', 'Galeria de deslizar e botões de WhatsApp sempre à mão', 'Fotos otimizadas para abrir rápido no 4G'] },
  { id: 'avaliar', n: '06', eyebrow: 'Proprietários', title: 'Formulário “Avaliar meu imóvel”', sub: 'Prioridade da empresa agora: atrair quem quer vender', url: '/#avaliar' },
  { id: 'painel', n: '07', eyebrow: 'Painel', title: 'Área administrativa com login', sub: 'Só a equipe acessa, ela não aparece para o público', url: '/admin' },
  { id: 'cadastro', n: '08', eyebrow: 'Cadastro', title: 'Anúncio, fotos e endereço protegido', sub: 'O endereço nunca aparece no site: a rua vai só na mensagem do WhatsApp', url: '/admin/imoveis' },
  { id: 'ficha', n: '09', eyebrow: 'Ficha Mestre', title: 'A Ficha Mestre do imóvel dentro do sistema', sub: 'Comissão e rateio calculados, campanhas com custo por lead e diário de bordo', url: '/admin/imoveis' },
  { id: 'leads', n: '10', eyebrow: 'Leads', title: 'Pedidos de avaliação organizados no painel', sub: 'Status, anotações, WhatsApp do cliente e exportação para planilha', url: '/admin/leads' },
  { id: 'summary', card: true, dur: 5 },
  { id: 'outro', card: true, dur: 5.5 },
];
