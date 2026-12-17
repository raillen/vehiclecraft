# Layout base

```text
projeto/
├── src/
│   ├── core/            # regras puras, sem framework nem I/O
│   ├── features/<feature>/   # autocontidas e removíveis
│   ├── shared/          # só o realmente genérico
│   ├── infrastructure/  # banco, rede, arquivos, framework
│   └── interface/       # UI, CLI ou API (cliente do núcleo)
├── tests/               # espelha src/
├── docs/                # especificações e decisões (ADRs)
├── AGENTS.md            # regras do projeto
└── README.md
```

Adapte aos idiomas da stack (ex.: `internal/` em Go), mantendo a direção de dependência.
