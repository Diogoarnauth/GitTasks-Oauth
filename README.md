# GitTasks - Mini Projeto

**Objetivo**: O principal objetivo deste mini projeto foi desenvolver uma aplicação web chamada **GitTasks**, que integra o **GitHub** e a **Google Tasks API** para permitir a criação de tarefas baseadas em milestones de repositórios GitHub.

## Funcionalidade

A aplicação **GitTasks** permite aos utilizadores autenticados criar tarefas na Google Tasks a partir de **milestones de repositórios GitHub**. Os utilizadores autenticam-se através do **Google OpenID Connect** e, dependendo do seu papel (free, regular, ou premium), podem realizar diferentes ações, como visualizar milestones ou criar tarefas nas listas associadas.

### Requisitos principais:

1. **Autenticação**:
   - A autenticação é realizada através do **Google OpenID Connect**. Apenas utilizadores autenticados podem aceder aos serviços, excepto na rota de autenticação.
   
2. **Política de segurança**:
   - A aplicação utiliza **RBAC (Role-Based Access Control)** para gerir três papéis de utilizadores: **free**, **regular** e **premium**. 
     - **Free**: visualiza apenas milestones de repositórios GitHub.
     - **Regular**: cria tarefas a partir de milestones do GitHub numa lista predefinida.
     - **Premium**: cria tarefas numa lista personalizada, além das permissões do papel regular.
   
3. **Gestão de acessos**:
   - A política de controlo de acessos é implementada com a biblioteca **Casbin**. A política é carregada na aplicação e aplicada nos pontos de controlo de acessos (PEP).
   
4. **Armazenamento**:
   - Não é necessária uma base de dados. A aplicação guarda os dados dos utilizadores apenas em memória.

5. **Interação com GitHub e Google Tasks**:
   - A aplicação **não utiliza SDKs** da Google ou GitHub. Todos os pedidos HTTP para os serviços são feitos diretamente pela aplicação, através de **requisições HTTP**.

## Implementação

- **Tecnologias**: A aplicação foi implementada usando tecnologias web modernas e padrões como **OpenID Connect** para autenticação e **Casbin** para controlo de acessos.
- **Integração com GitHub**: Utiliza a **GitHub API** para aceder às milestones dos repositórios.
- **Integração com Google Tasks**: A criação de tarefas é feita através da **Google Tasks API**.

## Como Funciona

1. O utilizador faz **login com o Google** através de OpenID Connect.
2. Com base no papel atribuído, o utilizador pode:
   - Visualizar milestones de repositórios GitHub (papel free).
   - Criar tarefas numa lista predefinida (papel regular).
   - Criar tarefas numa lista personalizada (papel premium).
3. Os dados de autenticação são mantidos através de **cookies** no navegador.

---

## Fluxo de Autorização OAuth 2.0

A autenticação na aplicação **GitTasks** segue o fluxo de **Authorization Code Grant** do OAuth 2.0. Após o utilizador realizar o login através do Google (usando **OpenID Connect**), a aplicação solicita permissões para acessar milestones do GitHub e tarefas do Google Tasks. O fluxo de autorização é ilustrado abaixo:

<img width="1051" height="691" alt="image" src="https://github.com/user-attachments/assets/6ae0636f-dffe-4fed-a21b-61b18077df8d" />

Este processo garante que o utilizador autoriza a aplicação a acessar os seus dados sem compartilhar as suas credenciais diretamente com a aplicação.
