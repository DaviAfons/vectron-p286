
# Vectron P-286

> Computing Without Boundaries — 1989

![Version](https://img.shields.io/badge/version-1.0.0-green)
![HTML](https://img.shields.io/badge/HTML5-E34F26?logo=html5&logoColor=white)
![CSS](https://img.shields.io/badge/CSS3-1572B6?logo=css3&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?logo=javascript&logoColor=black)
![License](https://img.shields.io/badge/license-MIT-blue)

## Sobre o projeto

O Vectron P-286 é um simulador interativo de um computador
portátil fictício de 1989, inspirado nos equipamentos
comercializados durante a década de 1980.

O projeto busca reproduzir a experiência de utilização
de um computador antigo, desde sua inicialização até
a execução de programas, gerenciamento de arquivos,
manutenção de hardware e comunicação via modem.

Desenvolvido utilizando HTML, CSS e JavaScript puro,
sem frameworks ou dependências externas para execução.

## Especificações técnicas simuladas

| Componente | Especificação |
|---|---|
| Fabricante | Vectron Computer Corporation |
| Modelo | P-286 Portable |
| Ano | 1989 |
| Processador | Intel 80286 |
| Frequência | 12 MHz |
| Arquitetura | 16 bits |
| Memória RAM | 1024 KB |
| Disco rígido | 20 MB |
| Disquete | 3.5" - 1.44 MB |
| Monitor | Monocromático verde |
| BIOS | Vectron BIOS 1.04 |
| Sistema operacional | VEC-DOS 1.0 |
| Bateria | NiCd BP-120 |
| Interface serial | RS-232 |
| Modem | Vectron VM-2400 |
| Comunicação | Até 2400 bps |

## Funcionalidades

### Hardware

- Botões de alimentação e reinicialização.
- Teclado físico e virtual.
- Indicadores luminosos de atividade.
- Simulação de PC Speaker.
- Gerenciamento de bateria e alimentação externa.
- Monitoramento de temperatura.
- Simulação de falhas de hardware.

### BIOS e inicialização

- Sequência de inicialização POST.
- BIOS Setup Utility.
- Configuração da ordem de inicialização.
- Teste de memória.
- Configurações persistentes.
- Inicialização pelo disco rígido ou disquete virtual.

### VEC-DOS

Sistema operacional fictício inspirado nos sistemas
operacionais baseados em DOS.

- Interpretador de comandos.
- Histórico de comandos.
- Gerenciamento de arquivos e diretórios.
- Gerenciamento de memória.
- Informações e diagnósticos do sistema.
- Armazenamento persistente.

### Armazenamento

- Disco rígido virtual.
- Unidade de disquete virtual.
- Criação, leitura e edição de arquivos.
- Cópia, renomeação e exclusão.
- Formatação de disquetes.
- Proteção contra gravação.
- Importação e exportação de imagens de disquete.

### Aplicativos nativos

| Aplicativo | Comando | Função |
|---|---|---|
| VEC-EDIT | EDIT | Editor de texto |
| VEC-CALC | CALC | Calculadora |
| VEC-FILE | FILEMAN | Gerenciador de arquivos |
| VEC-DIAG | DIAG | Diagnóstico de hardware |
| VEC-TERM | TERM | Terminal de comunicação |

### Manutenção

- Simulação de falhas de componentes.
- Diagnóstico de hardware.
- Injeção manual de falhas.
- Falhas aleatórias opcionais.
- Reparação de componentes.
- Modo técnico de manutenção SERVICE.

### Comunicação

- Portas seriais COM1 e COM2.
- Modem externo VM-2400.
- Comandos Hayes AT.
- Simulação de discagem telefônica.
- Bulletin Board System (BBS).
- Publicação e leitura de mensagens.
- Biblioteca de arquivos.
- Transferência de arquivos para HDD e disquete.

## Como executar

Clone o repositório:

    git clone https://github.com/DaviAfons/vectron-p286.git

Acesse a pasta:

    cd vectron-p286

Inicie um servidor local:

    python3 -m http.server 8000

Abra no navegador:

    http://localhost:8000

Não é necessário instalar bibliotecas ou dependências.

## Primeiros passos

1. Pressione o botão POWER.
2. Aguarde a inicialização do computador.
3. Digite HELP para consultar os comandos disponíveis.
4. Explore os aplicativos e funcionalidades.

## Principais comandos

| Comando | Descrição |
|---|---|
| HELP | Lista os comandos disponíveis |
| ABOUT | Informações sobre o simulador |
| VER | Versão do VEC-DOS |
| SYSINFO | Informações do computador |
| CLS | Limpa a tela |
| DIR | Lista arquivos e diretórios |
| CD | Altera o diretório |
| MD | Cria um diretório |
| TYPE | Exibe o conteúdo de um arquivo |
| COPY | Copia arquivos |
| DEL | Exclui arquivos |
| MEM | Informações da memória |
| BATTERY | Informações da bateria |
| STATUS | Estado do hardware |
| SERVICE | Modo de manutenção |
| TERM | Terminal de comunicação |
| REBOOT | Reinicia o computador |
| SHUTDOWN | Desliga o computador |

## Conectando ao BBS

No VEC-DOS, execute:

    TERM

Dentro do terminal de comunicação, digite:

    AT
    ATI
    ATDT5551989

Aguarde a conexão e informe um nome de usuário.

A comunicação ocorre inteiramente dentro do simulador,
sem realizar chamadas telefônicas ou conexões reais.

## Tecnologias utilizadas

- HTML5
- CSS3
- JavaScript
- Web Storage API
- Web Audio API

## Conceitos aplicados

- Programação orientada a objetos.
- Modularização de software.
- Manipulação do DOM.
- Gerenciamento de estados.
- Estruturas de dados.
- Sistemas operacionais.
- Arquitetura de computadores.
- Sistemas de arquivos.
- Comunicação serial.
- Persistência de dados.
- Design responsivo.
- Testes funcionais e de regressão.

## Estrutura do projeto

    Vectron-P286/
    ├── index.html
    ├── README.md
    ├── LICENSE
    ├── css/
    ├── js/
    │   └── apps/
    └── assets/
        ├── images/
        ├── sounds/
        └── fonts/

## Limitações

O Vectron P-286 é um simulador educacional e recreativo.

Não realiza emulação real do processador Intel 80286,
não executa programas originais do MS-DOS e não utiliza
sistemas de arquivos FAT reais.

Os componentes, capacidades, falhas e comunicações
são representados por algoritmos JavaScript.

Os dados são armazenados localmente no navegador,
sujeitos aos limites de armazenamento disponíveis.

A Vectron Computer Corporation e seus produtos,
conforme apresentados neste projeto, são fictícios.

## Status do projeto

Versão 1.0.0

- 12 fases de desenvolvimento.
- Testes funcionais realizados.
- Testes de regressão realizados.
- Interface responsiva.
- Desenvolvimento inicial concluído.

## Autor

**Davi Afonso**

Estudante de Sistemas de Informação e Técnico
em Informática para Internet.

GitHub: https://github.com/DaviAfons

## Licença

Este projeto está licenciado sob a licença MIT.
Consulte o arquivo LICENSE para mais informações.

---

**VECTRON COMPUTER CORPORATION**

**COMPUTING WITHOUT BOUNDARIES**

*Inspired by 1989. Developed in 2026.*
