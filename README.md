# AppRacha MVP Mobile

MVP mobile para corrida urbana cronometrada com:

- UI dark racing otimizada para telas pequenas.
- Mapa interativo (OpenStreetMap + Leaflet) com geolocalização em tempo real.
- Criação de gates de largada/chegada no mapa.
- Cronometragem automática por proximidade GPS.
- Busca de gates por nome/cidade com ordenação por distância.
- Ranking Top 10 + melhor tempo do usuário.
- Cadastro/login básico mockado em localStorage.

## Rodar

```bash
npm install
npm run dev
```

## Arquitetura

- `src/App.tsx`: orquestra UI mobile + fluxo de corrida.
- `src/storage.ts`: persistência local mockada.
- `src/utils.ts`: distância geográfica e formatação de tempo.
- `src/types.ts`: contratos centrais (usuário, gate, tempo).
