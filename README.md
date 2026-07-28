# Biblioteca Virtual

Bootstrap inicial da Biblioteca Virtual da Tissage.

O projeto nasce como uma base Flutter para mobile e web, com foco inicial em:

- catalogo de livros
- organizacao fisica por pilhas
- emprestimos para pessoas internas e externas
- wishlist de proximos livros
- arquitetura preparada para um backend separado no futuro
- espaco para evoluir sugestoes por IA de pilha adequada para novos livros

## Estrutura

```text
lib/
  main.dart
  src/
    app/          # tema e composicao do app Flutter
    data/         # implementacoes de dados locais ou remotas
    domain/       # entidades, contratos e casos de uso
    features/     # telas e fluxos do produto
test/
  domain/         # testes da base de dominio
web/              # entrada web para uso no PC
```

## Como rodar

Este sandbox nao possui Flutter instalado. Em uma maquina com Flutter SDK:

```sh
flutter pub get
flutter run -d chrome
```

Para gerar os runners nativos de iOS e Android quando necessario:

```sh
flutter create --platforms=android,ios,web .
```

O codigo de produto esta em `lib/` e pode ser preservado ao gerar os runners.

## Preview web

A pasta `docs/` contem uma versao web estatica e navegavel para publicacao
imediata no GitHub Pages enquanto o app Flutter evolui.

Para testar localmente:

```sh
python3 -m http.server 8080 --directory docs
```

## Testes

```sh
flutter test
```
