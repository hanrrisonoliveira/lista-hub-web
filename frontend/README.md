# Lista Hub

Estrutura base em React, TypeScript, Vite e Tailwind CSS.

## Executar

Requer Node.js 22.12+ ou 24 LTS e npm.

```sh
npm install
npm run dev
```

No PowerShell, caso a política de execução bloqueie `npm`, utilize `npm.cmd`.

```sh
npm run typecheck
npm run build
npm run preview
```

## Estrutura

```text
src/
  assets/          # Imagens e outros recursos
  components/     # Componentes compartilhados entre telas
    home/         # Componentes exclusivos da HomeScreen
  hooks/          # Hooks de estado e lógica de negócio
  screens/        # Telas completas
  services/       # Comunicação externa e integrações
  styles/         # Estilos exclusivos da aplicação web
  types/          # Tipos compartilhados
  App.tsx         # Composição da aplicação
  main.tsx        # Inicialização no navegador
```

Componentes exclusivos de uma tela ficam em `components/<nome-da-tela>/`.
Componentes usados por duas ou mais telas ficam em `components/`.

## Futura migração para React Native

Mantenha a lógica de negócio em hooks e serviços e os tipos compartilhados em
`types/`. Evite dependências de DOM, `window` ou `localStorage` nesses arquivos;
integrações específicas da plataforma devem ficar isoladas nos serviços.

A migração poderá reaproveitar essa lógica e os tipos. As telas, os componentes
HTML, os estilos Tailwind e a inicialização web precisarão ser adaptados para
os componentes e APIs do React Native. A estrutura atual não inclui navegação,
autenticação ou funcionalidades de negócio.
