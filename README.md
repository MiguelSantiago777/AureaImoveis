# Site Áurea Empreendimentos

Site de imobiliária com painel administrativo. **Angular 22** no frontend, **Python (FastAPI)** no backend, banco **SQLite** e fotos em volume Docker. Tudo roda em **um container**.

## Subir

```powershell
copy .env.example .env      # ajuste ADMIN_EMAIL / ADMIN_PASSWORD
docker compose up -d --build
```

- Site: http://localhost:8080
- Painel: http://localhost:8080/admin (não há link público para ele)

Se `ADMIN_PASSWORD` ficar vazio, uma senha é gerada na primeira subida e aparece em `docker compose logs`. A senha pode ser trocada no painel, em **Configurações**.

Na primeira subida, com o banco vazio, os imóveis AU01, AU02 e AU03 são carregados com os dados do site atual. Descrição, quartos e vagas são **provisórios**: revise no painel.

## O que tem

**Site público**
- Topo com vídeo em loop (padrão: vídeo aéreo do Rio do Pexels, licença livre; dá pra enviar um vídeo próprio no painel), busca por texto + tipo + quartos
- Destaques em carrossel, todos os imóveis com filtro por quartos, imóveis por bairro, faixa de serviços, história, "Avaliar meu imóvel", dúvidas frequentes, rodapé e WhatsApp fixo
- Página do imóvel: galeria em tela cheia com miniaturas (teclado e swipe), dados, destaques, lazer, valores, mapa só do bairro, botões "Quero saber mais" e "Agendar visita"
- Pensado para celular primeiro: botões fixos no rodapé da ficha, galeria de deslizar

**Regras de privacidade**
- Rua, número e condomínio ficam só no banco. Não aparecem no HTML nem na API pública.
- Os botões de WhatsApp passam por `/go/whatsapp/...` e o servidor monta a mensagem com a rua na hora. Assim a rua só existe dentro da mensagem.

**Painel (`/admin`, com login)**
- Imóveis: cadastrar, editar, publicar/rascunho, destaque, situação (disponível/reservado/vendido)
- Fotos: enviar várias de uma vez (inclusive HEIC do iPhone), arrastar para ordenar, fixar capa, ocultar, cômodo de cada foto e botão **Ordenar pela regra da casa** (sala → varanda → corredor → jantar → cozinha → serviço → quartos → banheiros → lazer)
- Endereço privado com prévia da mensagem do WhatsApp
- **Ficha Mestre** completa (seções 1 a 6 do documento): identificação, regime de venda, autorização, proprietário, valores, comissão e rateio calculados, mídia e links, planejamento de campanha, prestação de contas com CPL e totais automáticos, diário de bordo. Botão imprimir.
- Leads do "Avaliar meu imóvel": status, anotações, botão de WhatsApp para o lead e exportação CSV (abre no Excel)
- Configurações: WhatsApp, contatos, textos e vídeo do topo, **Pixel da Meta**, troca de senha

**Desempenho e SEO**
- Fotos convertidas para WebP em 3 tamanhos (480/960/1600 px), com `srcset` e carregamento preguiçoso. Uma foto de 2400 px / 375 KB vira ~67 KB.
- O servidor injeta título, descrição, Open Graph (prévia no WhatsApp/Instagram/Facebook) e JSON-LD em cada página de imóvel; `sitemap.xml` e `robots.txt` automáticos
- Pixel da Meta: PageView, ViewContent, Search, Contact, Schedule e Lead

## Importar as fotos que já estão no PC

Organize uma pasta por imóvel com o código no início do nome (`AU01`, `AU02 - Barra`...). O cômodo é deduzido pelo nome do arquivo (sala, varanda, cozinha...) e a ordem da casa é aplicada:

```powershell
docker compose run --rm -v "C:/caminho/das/fotos:/import" web python -m app.import_photos /import
```

## Backup

Tudo (banco + fotos) fica no volume `aurea_data`:

```powershell
docker run --rm -v aurea_aurea_data:/data -v ${PWD}:/backup alpine tar czf /backup/aurea-backup.tgz -C /data .
```

## Antes de ir para produção

1. Definir no `.env`: `SITE_URL=https://www.dominio.com.br`, `COOKIE_SECURE=true`, uma senha forte
2. Colocar o container atrás de um proxy com HTTPS (Caddy, Nginx, Traefik ou Cloudflare Tunnel)
3. No painel: número real do WhatsApp, CRECI, redes sociais e ID do Pixel
4. Trocar o logo provisório (`frontend/src/app/shared/ui.ts`, componente `Logo`, e `frontend/public/favicon.svg`) pelo arquivo oficial
5. Opcional: SMTP no `.env` para receber cada lead também por e-mail

## Estrutura

```
backend/app/     FastAPI: main.py (site + SEO), public.py, admin.py, images.py, seed.py, import_photos.py
frontend/src/app site/ (páginas públicas), admin/ (painel), shared/ (componentes), core/ (API, login, Pixel)
Dockerfile       build do Angular + imagem Python
```
