<div align="center">

# 📋 Clipboard History

**Gerenciador moderno de histórico da área de transferência para Windows**

[![Electron](https://img.shields.io/badge/Electron-42.4.0-47848f?logo=electron&logoColor=white)](https://www.electronjs.org/)
[![Windows](https://img.shields.io/badge/Windows-10%2F11-0078d4?logo=windows&logoColor=white)](https://www.microsoft.com/windows)
[![License](https://img.shields.io/badge/License-MIT-green)](LICENSE)
[![Release](https://img.shields.io/github/v/release/pedropmeira/clipboard-history?color=7c6ef7)](https://github.com/pedropmeira/clipboard-history/releases/latest)

<br/>

![Clipboard History Screenshot](assets/icon.svg)

</div>

---

## ✨ Funcionalidades

- 🔍 **Monitoramento em tempo real** — captura automaticamente tudo que você copia
- 🏷️ **Detecção de tipo automática** — Texto, Link, Código e Caminho de arquivo
- ⭐ **Favoritos** — fixe itens importantes para acesso rápido
- 🔎 **Pesquisa instantânea** — encontre qualquer item no histórico
- 🌙 **Dark Mode por padrão** — interface inspirada em Discord, Notion e Windows 11
- 💾 **Persistência local** — histórico salvo entre sessões
- 📤 **Exportar** — TXT ou JSON
- ⌨️ **Atalho global** — `Ctrl+Shift+V` para abrir de qualquer lugar
- 🔔 **System Tray** — roda silenciosamente em segundo plano
- 🚀 **Iniciar com o Windows** — opcional nas configurações

---

## 📥 Download

Baixe a versão mais recente na aba [**Releases**](https://github.com/pedropmeira/clipboard-history/releases/latest):

| Arquivo | Descrição |
|---|---|
| `Clipboard History Setup 1.0.0.exe` | Instalador (recomendado) |
| `Clipboard History 1.0.0.exe` | Versão portátil (sem instalação) |

---

## 🖥️ Interface

### Visualização principal
- **Barra superior** — nome do app, busca e configurações
- **Sidebar** — filtros: Todos, Favoritos, Recentes (últimas 24h)
- **Cards** — cada item copiado com tipo, conteúdo e horário
- **Ações** — Copiar, Fixar e Excluir ao passar o mouse

### Tipos de conteúdo
| Badge | Tipo | Cor |
|---|---|---|
| `TEXTO` | Texto simples | Cinza |
| `LINK` | URLs e links | Azul |
| `CÓDIGO` | Trechos de código | Roxo |
| `CAMINHO` | Caminhos de arquivo | Verde |

---

## ⚙️ Configurações

Acesse pelo botão ⚙️ no canto inferior da sidebar:

- **Limite de itens** — número máximo de itens armazenados (padrão: 200)
- **Atalho global** — personalize o atalho de teclado
- **Iniciar com o Windows** — abrir automaticamente ao ligar o PC
- **Notificações** — ativar/desativar notificações ao copiar
- **Tema** — alternar entre tema escuro e claro
- **Exportar** — salvar histórico em TXT ou JSON

---

## 🛠️ Desenvolvimento

### Pré-requisitos
- [Node.js](https://nodejs.org/) 18+
- npm

### Instalar e rodar

```bash
# Clonar o repositório
git clone https://github.com/pedropmeira/clipboard-history.git
cd clipboard-history

# Instalar dependências
npm install

# Gerar ícones
node scripts/generate-icons.js

# Iniciar em modo desenvolvimento
start.bat
```

### Compilar executável

```bash
# Instalador + versão portátil (x64)
npm run build

# Apenas versão portátil
npm run build:portable
```

Os arquivos gerados ficam em `dist/`.

---

## 📁 Estrutura do projeto

```
clipboard-history/
├── src/
│   ├── main/
│   │   ├── main.js        # Processo principal (Electron)
│   │   └── preload.js     # Bridge segura renderer ↔ main
│   └── renderer/
│       ├── index.html     # Interface HTML
│       ├── style.css      # Estilos (dark theme, animações)
│       └── app.js         # Lógica da interface
├── assets/
│   ├── icon.png           # Ícone 256x256
│   └── tray-icon.png      # Ícone da bandeja 16x16
├── scripts/
│   ├── generate-icons.js  # Gerador de ícones PNG
│   └── generate-ico.js    # Gerador de ícone .ico
├── start.bat              # Atalho para desenvolvimento
└── package.json
```

---

## 🔧 Tecnologias

- **[Electron](https://www.electronjs.org/)** v42 — framework desktop
- **[electron-store](https://github.com/sindresorhus/electron-store)** — persistência local
- **[electron-builder](https://www.electron.build/)** — empacotamento e build
- HTML, CSS e JavaScript vanilla — sem frameworks adicionais

---

## 📄 Licença

MIT © [Pedro Meira](https://github.com/pedropmeira)

