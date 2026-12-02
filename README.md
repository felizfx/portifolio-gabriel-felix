# Portfólio — Gabriel Felix

Site de página única em SvelteKit com uma cena 3D em voxel (Three.js via Threlte): a câmera viaja por um cenário conforme a rolagem e um olho mascote acompanha.

## Rodar

```bash
npm install
npm run dev        # desenvolvimento
npm run build      # gera o site estático em build/
npm run preview    # serve o build
npm run test       # testes unitários (Vitest)
npm run check      # checagem de tipos
```

Para publicar em um sub-caminho (ex.: GitHub Pages em `/portfolio`): `BASE_PATH=/portfolio npm run build`.

## Onde mexer

| Quero mudar… | Arquivo |
|---|---|
| Textos, experiências, skills, links | `src/lib/content/site.ts` (valores `TODO` aparecem como pendentes na página) |
| Cores, espaçamentos, tipografia | `src/lib/design-system/tokens.css` |
| Componentes reutilizáveis | `src/lib/design-system/` (veja todos em `/design-system`) |
| Desenho do olho | `src/lib/scene/shapes/eye.ts` |
| Objetos de cada seção | `src/lib/scene/shapes/` (`laptop`, `stairs`, `stack`, `envelope`) |
| Posição da câmera e do olho em cada seção | `src/lib/scene/stations.ts` |
| Ritmo da piscada, alcance do olhar | `src/lib/scene/blink.ts`, `src/lib/scene/gaze.ts` |
| Cenário de fundo, luz, névoa | `src/lib/scene/World.svelte` |
| Nível de detalhe no celular | `src/lib/scene/quality.ts` |

## Estrutura

```
src/lib/
  design-system/   tokens e componentes base
  content/         conteúdo do site
  sections/        as cinco seções da página
  layout/          navegação, progresso, pausa de animações, avisos
  scene/           cena 3D: formas, câmera, olho, mundo
  state/           rolagem e preferência de animação
```

Aliases de import: `#lib/...` aponta para `src/lib/...` (SvelteKit 3).

## Usabilidade (heurísticas de Nielsen)

1. **Status visível** — seção atual marcada na navegação, trilho que se preenche conforme a página rola, aviso de carregamento da cena, toast ao copiar o e-mail.
2. **Linguagem do usuário** — rótulos diretos em português, ícones conhecidos.
3. **Controle e liberdade** — pausar/retomar animações (fica salvo), rolagem nunca sequestrada, voltar ao topo.
4. **Consistência** — um design system só; mesmos padrões de foco e hover.
5. **Prevenção de erros** — copiar e-mail além do `mailto:`, alvos de toque de 44px, links externos sinalizados, conteúdo pendente nunca vira link quebrado.
6. **Reconhecer em vez de lembrar** — navegação sempre visível, rótulos de texto junto dos ícones.
7. **Eficiência** — navegação completa por teclado, "pular para o conteúdo", âncoras compartilháveis (`/#trajetoria`).
8. **Minimalismo** — uma ideia por seção; a cena 3D não tem rótulos e fica atrás do texto.
9. **Recuperação de erros** — sem WebGL o site mostra um olho estático e avisa; página 404 com caminho de volta.
10. **Ajuda** — dica "role para ver", explicação no botão de animações.

A cena 3D é decoração: todo o conteúdo está em HTML e funciona sem ela. Respeita `prefers-reduced-motion`.
