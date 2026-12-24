# Treino

Aplicativo web progressivo (PWA) minimalista, rápido e **mobile-first** para acompanhamento pessoal de treinos de musculação (modelo **ABC Push / Pull / Legs**) e cardio.

- **Sem login e sem backend:** 100% dos dados ficam salvos localmente no dispositivo (`localStorage`).
- **Dark Mode de alto contraste:** pensado para uso confortável com uma mão na academia.
- **Instalável no celular e offline:** suporte a `manifest.json` e Service Worker.

## 🔗 Link do App (GitHub Pages)

Acesse e instale no celular: **[https://joshua-brito.github.io/treino/](https://joshua-brito.github.io/treino/)**

> 🔒 **Privacidade & Demonstração Isolada:** o app funciona 100% localmente no navegador de cada pessoa (`localStorage`), sem banco de dados compartilhado. Quem acessa o link vê e usa apenas uma **instância/demonstração isolada no próprio dispositivo** — nenhuma alteração feita por visitantes afeta os treinos, PRs ou backups pessoais do dono do app.

---

## ✨ Funcionalidades

- **Check-in do dia & resumo semanal:** mini-calendário da semana (Seg–Dom), status visual quando o treino do dia já foi concluído e retomada automática de treinos em andamento.
- **Preenchimento retroativo:** esqueceu de registrar um dia? Basta tocar em um dia anterior na semana, usar o seletor de data na Home/treino ativo ou registrar direto pelo Calendário no Histórico.
- **Ciclo flexível ABC (Push / Pull / Legs):** acompanhamento de ciclo sem dia fixo da semana — você faz no seu ritmo até completar **A, B e C**. O app sugere automaticamente o próximo treino e ignora dias de apenas cardio na rotação.
  - **Treino A — PUSH** (Peito, Ombro, Tríceps)
  - **Treino B — PULL** (Costas, Ombro, Bíceps)
  - **Treino C — LEGS** (Quadríceps, Posterior, Glúteo, Panturrilha)
- **Execução com auto-save:** checkboxes grandes que riscam/esmaecem o exercício concluído, agrupamento por músculo, pré-preenchimento da última carga/repetições e salvamento automático em tempo real.
- **Detecção de PR (🏆 Personal Record):** identifica automaticamente quando você supera sua maior carga ou faz mais repetições na maior carga (com opção de marcar/desmarcar manualmente).
- **Cardio integrado ou avulso:** registre tipo (Esteira, Bicicleta, Escada, Caminhada, Corrida ou Outro), tempo (min), distância (km) e observações.
- **Gerenciador de fichas (CRUD):** crie, edite, exclua e reordene exercícios com grupo muscular e metas de séries/reps.
- **Histórico & Retrospectiva Anual:** calendário mensal com marcador de dias com PR, KPIs anuais (check-ins, PRs, tempo e km de cardio), gráfico de evolução por exercício (Recharts) e comparativo início vs. atual.
- **Backup em JSON:** exporte e importe todo o histórico com validação e prévia antes de restaurar — essencial para uso sem login.

---

## 🛠️ Tecnologias

- **Frontend:** React 19 + TypeScript + Vite
- **Estilização:** Tailwind CSS v4
- **Ícones:** Lucide React
- **Gráficos:** Recharts
- **Testes:** Vitest
- **Persistência:** `localStorage` + Backup JSON
- **Deploy:** GitHub Actions → GitHub Pages

---

## 📱 Como instalar no celular (PWA)

1. Abra **[https://joshua-brito.github.io/treino/](https://joshua-brito.github.io/treino/)** no celular.
2. **Android (Chrome):** toque no menu `⋮` → **Adicionar à tela inicial** / **Instalar app**.
3. **iPhone (Safari):** toque em **Compartilhar** → **Adicionar à Tela de Início**.

> 💡 Faça backups periódicos em **Configurações (⚙️) → Exportar Dados (JSON)** para guardar seu histórico caso troque de celular ou limpe o navegador.

---

## 💻 Como rodar localmente

```bash
npm install
npm run dev
```

No Windows PowerShell (caso a política de execução bloqueie `npm`), use `npm.cmd`:

```powershell
npm.cmd install
npm.cmd run dev
```

### Testes e build

```bash
npm test
npm run build
npm run preview
```

---

## 🚀 Atualizações automáticas (CI/CD)

Este repositório usa **GitHub Actions** ([deploy-pages.yml](.github/workflows/deploy-pages.yml)). Toda vez que você enviar alterações para a branch `main`:

```bash
git add .
git commit -m "feat: minha atualização"
git push
```

O workflow roda os testes, gera o build de produção (`dist/`) e publica automaticamente a nova versão no link do GitHub Pages.
